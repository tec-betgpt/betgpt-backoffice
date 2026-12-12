import api from "@/services/base";

export interface PulseSocketConfig {
  key: string;
  host: string;
  port: number;
  tls: boolean;
}

type Handler = (event: string, data: any) => void;

/**
 * Cliente mínimo do protocolo Pusher (falado pelo Reverb) para os canais do Elevate Pulse.
 * Canais "private-" são autorizados pela API com o login do backoffice.
 */
export function createPulseSocket(config: PulseSocketConfig) {
  let socket: WebSocket | null = null;
  let socketId: string | null = null;
  let retry = 0;
  let stopped = false;
  const channels = new Map<string, Handler>();
  const listeners = new Set<(connected: boolean) => void>();

  function send(event: string, data: unknown) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event, data }));
  }

  async function join(channel: string) {
    if (!socketId) return;
    if (!channel.startsWith("private-")) {
      send("pusher:subscribe", { channel });
      return;
    }
    try {
      const { data } = await api.post(
        "/broadcasting/auth",
        { socket_id: socketId, channel_name: channel },
        { baseURL: import.meta.env.VITE_PUBLIC_API_URL, silent: true },
      );
      send("pusher:subscribe", { channel, auth: data.auth });
    } catch {
      // sem permissão ou sem rede: a tela segue atualizando sozinha
    }
  }

  function notify(connected: boolean) {
    listeners.forEach((listener) => listener(connected));
  }

  function connect() {
    if (stopped || socket) return;
    const url = `${config.tls ? "wss" : "ws"}://${config.host}:${config.port}/app/${config.key}?protocol=7&client=elevate-backoffice&version=1`;
    socket = new WebSocket(url);
    socket.onmessage = (message) => {
      let data: any;
      try {
        data = JSON.parse(message.data);
      } catch {
        return;
      }
      if (data.event === "pusher:connection_established") {
        socketId = JSON.parse(data.data).socket_id;
        retry = 0;
        channels.forEach((_, channel) => join(channel));
        notify(true);
      } else if (data.event === "pusher:ping") {
        send("pusher:pong", {});
      } else if (channels.has(data.channel) && !String(data.event).startsWith("pusher")) {
        let payload = data.data;
        if (typeof payload === "string") {
          try {
            payload = JSON.parse(payload);
          } catch {
            // texto puro
          }
        }
        channels.get(data.channel)?.(data.event, payload ?? {});
      }
    };
    socket.onclose = () => {
      socket = null;
      socketId = null;
      notify(false);
      if (!stopped) setTimeout(connect, Math.min(60, 2 ** Math.min(retry++, 6)) * 1000);
    };
  }

  return {
    subscribe(channel: string, handler: Handler) {
      channels.set(channel, handler);
      if (socketId) join(channel);
      else connect();
    },
    onConnection(listener: (connected: boolean) => void) {
      listeners.add(listener);
    },
    get connected() {
      return socketId !== null;
    },
    close() {
      stopped = true;
      channels.clear();
      socket?.close();
    },
  };
}
