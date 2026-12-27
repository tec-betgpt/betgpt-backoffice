<template>
  <Card v-if="!tracker">
    <CardHeader>
      <CardTitle class="text-base">Ativar o Elevate Pulse</CardTitle>
      <CardDescription>
        Gera a chave e o código para colocar no site. Depois de instalado, o Pulse mostra quem está no site, as páginas
        visitadas, pesquisas e favoritos, e permite pop-ups e chat.
      </CardDescription>
    </CardHeader>
    <CardContent class="pt-0">
      <Button :disabled="isBusy" @click="activate">
        <Spinner v-if="isBusy" class="mr-2 size-4" />
        Ativar e gerar o código
      </Button>
    </CardContent>
  </Card>

  <Card v-else>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="space-y-1">
        <CardTitle class="text-base">Instalação</CardTitle>
        <CardDescription>Tudo o que o Pulse precisa saber sobre o site. Mudanças valem a partir da próxima página aberta.</CardDescription>
      </div>
      <div class="flex shrink-0 items-center gap-2 text-sm">
        <Label for="pulse-active" class="text-muted-foreground">{{ tracker.is_active ? "Coletando" : "Pausado" }}</Label>
        <Switch id="pulse-active" :model-value="tracker.is_active" :disabled="isBusy" @update:model-value="toggleActive" />
      </div>
    </CardHeader>
    <CardContent class="space-y-6 pt-0">
      <section class="space-y-2">
        <h3 class="text-sm font-medium">1. Código do site</h3>
        <p class="text-xs text-muted-foreground">
          Cole antes do &lt;/head&gt; de todas as páginas, ou numa tag "HTML personalizado" do Google Tag Manager disparada em
          todas as páginas.
        </p>
        <div class="relative">
          <pre class="max-h-48 overflow-auto rounded-md bg-muted p-4 pr-28 text-xs whitespace-pre-wrap break-all">{{ tracker.snippet }}</pre>
          <Button size="sm" variant="outline" class="absolute right-2 top-2" @click="copy(tracker.snippet, 'Código copiado')">
            <Copy class="size-4" />
            Copiar
          </Button>
        </div>
      </section>

      <div class="divide-y rounded-lg border">
        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">2. Domínios do site</p>
            <p class="text-xs text-muted-foreground">
              Só esses domínios (e os subdomínios deles) podem enviar dados com esta chave. Os links das campanhas que
              apontam para eles levam o clique junto, e a visita fica ligada à campanha.
            </p>
            <p class="text-sm">
              <span v-if="tracker.allowed_domains.length" class="font-mono text-xs">{{ tracker.allowed_domains.join(", ") }}</span>
              <span v-else class="text-yellow-600 dark:text-yellow-400">Qualquer domínio. Recomendado informar.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="openDomains">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">3. Jogador logado</p>
            <p class="text-xs text-muted-foreground">
              Onde o site guarda o id do jogador. É o que liga a visita ao cadastro (o mesmo id externo das integrações).
            </p>
            <p class="text-sm">
              <span v-if="tracker.identify_source?.key" class="font-mono text-xs">{{ identifyLabel }}</span>
              <span v-else class="text-yellow-600 dark:text-yellow-400">Não configurado: só visitas anônimas.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="openIdentify">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">4. Botão de favoritar jogo (opcional)</p>
            <p class="text-xs text-muted-foreground">Registra "favoritou" e "desfavoritou" com o nome do jogo.</p>
            <p class="text-sm">
              <span v-if="tracker.favorite_config?.selector" class="font-mono text-xs">{{ tracker.favorite_config.selector }}</span>
              <span v-else class="text-muted-foreground">Não configurado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="openFavorite">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">5. Consentimento (LGPD)</p>
            <p class="text-xs text-muted-foreground">Se o site tem banner de cookies, o Pulse só coleta depois que o visitante aceita.</p>
            <p class="text-sm">
              <span v-if="tracker.consent_config?.mode === 'required'">Exige consentimento · {{ consentLabel }}</span>
              <span v-else class="text-muted-foreground">Não exige: coleta desde a primeira página.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="openConsent">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">6. Apostas e depósitos pelo WebSocket (opcional)</p>
            <p class="text-xs text-muted-foreground">Mensagens que o site recebe em tempo real viram eventos, como "apostou" e "depositou".</p>
            <p class="text-sm">
              <span v-if="socketRules.length" class="font-mono text-xs">{{ socketRules.join(" · ") }}</span>
              <span v-else class="text-muted-foreground">Não configurado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="socketOpen = true">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">Apostas e depósitos pelo dataLayer do GTM (opcional)</p>
            <p class="text-xs text-muted-foreground">Eventos que o site manda ao Tag Manager viram eventos, como "apostou" e "depositou".</p>
            <p class="text-sm">
              <span v-if="dataLayerRules.length" class="font-mono text-xs">{{ dataLayerRules.join(" · ") }}</span>
              <span v-else class="text-muted-foreground">Não configurado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="dataLayerOpen = true">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">Consultas à API do site (opcional)</p>
            <p class="text-xs text-muted-foreground">
              Dados que o site já carrega completam os eventos acima, como o tipo da conta (demo ou real) de cada aposta.
            </p>
            <p class="text-sm">
              <span v-if="lookupNames.length" class="font-mono text-xs">{{ lookupNames.join(" · ") }}</span>
              <span v-else class="text-muted-foreground">Não configurado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="lookupsOpen = true">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">7. Inbox (opcional)</p>
            <p class="text-xs text-muted-foreground">Um ícone no site com as mensagens do jogador logado, enviadas pelas campanhas de Inbox.</p>
            <p class="text-sm">
              <span v-if="tracker.notification_config?.enabled">
                Ligado · {{ tracker.notification_config.icon === "bell" ? "sino" : "envelope" }} ·
                <span v-if="tracker.notification_config.selector" class="font-mono text-xs">{{ tracker.notification_config.selector }}</span>
                <span v-else>flutuando à direita</span>
              </span>
              <span v-else class="text-muted-foreground">Desligado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" @click="openNotices">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">8. Web Push (opcional)</p>
            <p class="text-xs text-muted-foreground">
              Notificação no navegador do jogador, mesmo com o site fechado. Enviada pelas campanhas de Web Push.
            </p>
            <p class="text-sm">
              <span v-if="tracker.push_available === false" class="text-muted-foreground">Indisponível: faltam as chaves no servidor</span>
              <span v-else-if="tracker.push_config?.enabled">
                Ligado{{ tracker.push_config.worker === "site" ? ", pelo service worker do site" : "" }} · {{ (tracker.push_subscribers ?? 0).toLocaleString("pt-BR") }}
                {{ tracker.push_subscribers === 1 ? "jogador inscrito" : "jogadores inscritos" }}
              </span>
              <span v-else class="text-muted-foreground">Desligado</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" :disabled="tracker.push_available === false" @click="openPush">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">Chave</p>
            <p class="font-mono text-xs break-all">{{ tracker.public_key }}</p>
          </div>
          <Button size="sm" variant="ghost" class="text-destructive" @click="rotateOpen = true">Trocar chave</Button>
        </div>
      </div>
    </CardContent>
  </Card>

  <Dialog v-model:open="domainsOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Domínios do site</DialogTitle>
        <DialogDescription>Um por linha. Pode colar o endereço completo; guardamos só o domínio. Vazio aceita qualquer site.</DialogDescription>
      </DialogHeader>
      <Textarea v-model="domainsText" rows="5" class="font-mono text-sm" placeholder="meusite.com.br&#10;www.meusite.com" />
      <DialogFooter>
        <Button variant="outline" @click="domainsOpen = false">Cancelar</Button>
        <Button :disabled="isBusy" @click="saveDomains">
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="identifyOpen">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Jogador logado</DialogTitle>
        <DialogDescription>
          Abra o site logado, inspecione (F12) e procure em Application/Armazenamento onde fica o id do usuário. Só o id
          sai do navegador; tokens nunca.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Onde fica</Label>
            <Select v-model="identifyForm.storage">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="localStorage">localStorage</SelectItem>
                <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                <SelectItem value="cookie">Cookie</SelectItem>
                <SelectItem value="window">Variável global (window)</SelectItem>
                <SelectItem value="request">Token das chamadas à API do site</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label>{{ identifyKeyLabel }}</Label>
            <Input v-model="identifyForm.key" class="font-mono" :placeholder="identifyForm.storage === 'request' ? 'api.meusite.com' : 'user'" maxlength="200" />
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div v-if="identifyForm.storage !== 'request'" class="space-y-1.5">
            <Label>Caminho até o id (opcional)</Label>
            <Input v-model="identifyForm.path" class="font-mono" placeholder="data.user.id" maxlength="200" />
            <p class="text-xs text-muted-foreground">Quando o valor é um objeto ou JSON. Separe por ponto.</p>
          </div>
          <div class="space-y-1.5">
            <Label>{{ identifyForm.storage === "request" ? "Campo do JWT *" : "Campo do JWT (opcional)" }}</Label>
            <Input v-model="identifyForm.jwt" class="font-mono" placeholder="sub" maxlength="100" />
            <p class="text-xs text-muted-foreground">Quando o valor é um token JWT: o campo com o id.</p>
          </div>
          <div class="space-y-1.5">
            <Label>Prefixo do id (opcional)</Label>
            <Input v-model="identifyForm.prefix" class="font-mono" placeholder="lead_" maxlength="50" />
            <p class="text-xs text-muted-foreground">Quando o postback manda o id com um prefixo na frente.</p>
          </div>
        </div>
        <p v-if="identifyForm.storage === 'request'" class="text-xs text-muted-foreground">
          Para sites que guardam o login só na memória: o Pulse lê o token que o site manda à própria API (F12 › Rede ›
          cabeçalho Authorization) e envia só o campo do id.
        </p>
        <div class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Se o site não guarda o id em lugar nenhum, o time do site pode avisar o Pulse direto após o login:
          <code class="mt-1 block font-mono text-foreground">elevate('identify', 'ID_DO_JOGADOR')</code>
          e no logout <code class="font-mono text-foreground">elevate('reset')</code>.
        </div>
      </div>
      <DialogFooter class="gap-2">
        <Button variant="ghost" class="mr-auto" :disabled="isBusy" @click="saveIdentify(true)">Remover</Button>
        <Button variant="outline" @click="identifyOpen = false">Cancelar</Button>
        <Button
          :disabled="isBusy || !identifyForm.key.trim() || (identifyForm.storage === 'request' && !identifyForm.jwt.trim())"
          @click="saveIdentify(false)"
        >
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="favoriteOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Botão de favoritar jogo</DialogTitle>
        <DialogDescription>
          Seletores CSS do site do cliente (inspecione o elemento no navegador). Com isso o Pulse registra "favoritou" e
          "desfavoritou" com o nome do jogo.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <div class="space-y-1.5">
          <Label>Botão de favoritar *</Label>
          <Input v-model="favoriteForm.selector" class="font-mono" placeholder=".icon-favorite" maxlength="200" />
          <p class="text-xs text-muted-foreground">O botão ou ícone que o jogador clica. Vazio desliga o registro.</p>
        </div>
        <div class="space-y-1.5">
          <Label>Quando o jogo já está favoritado (opcional)</Label>
          <Input v-model="favoriteForm.active_selector" class="font-mono" placeholder=".is-favorite, [aria-pressed=true]" maxlength="200" />
          <p class="text-xs text-muted-foreground">
            Seletor que só existe no botão quando o jogo já é favorito. Sem ele, o Pulse deduz pelo ícone (vazio ou cheio).
          </p>
        </div>
        <div class="space-y-1.5">
          <Label>Nome do jogo (opcional)</Label>
          <Input v-model="favoriteForm.name_selector" class="font-mono" placeholder=".game-title" maxlength="200" />
          <p class="text-xs text-muted-foreground">
            Onde está o nome do jogo, perto do botão ou na página. Sem ele, o Pulse usa o título ou a imagem mais próxima.
          </p>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="favoriteOpen = false">Cancelar</Button>
        <Button :disabled="isBusy" @click="saveFavorite">
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="consentOpen">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Consentimento (LGPD)</DialogTitle>
        <DialogDescription>
          Com consentimento exigido, antes do aceite o Pulse não grava nada no navegador nem envia dados do visitante. Se o
          visitante recusar ou revogar depois, o Pulse para e apaga o que tinha guardado.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <RadioGroup v-model="consentForm.mode" class="space-y-2">
          <div class="flex items-start gap-2">
            <RadioGroupItem id="consent-none" value="none" class="mt-0.5" />
            <Label for="consent-none" class="font-normal">Não exige: o site não pede consentimento para análise</Label>
          </div>
          <div class="flex items-start gap-2">
            <RadioGroupItem id="consent-required" value="required" class="mt-0.5" />
            <Label for="consent-required" class="font-normal">Exige consentimento do visitante</Label>
          </div>
        </RadioGroup>

        <template v-if="consentForm.mode === 'required'">
          <div class="space-y-1.5">
            <Label>Banner de cookies do site</Label>
            <Select :model-value="consentPreset" @update:model-value="applyPreset(String($event))">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="preset in consentPresets" :key="preset.id" :value="preset.id">{{ preset.label }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="consentPreset === 'manual'" class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            O time do site chama, quando o visitante aceita:
            <code class="mt-1 block font-mono text-foreground">elevate('consent', true)</code>
            e quando recusa ou revoga: <code class="font-mono text-foreground">elevate('consent', false)</code>.
          </div>
          <p v-else-if="consentPreset === 'google'" class="text-xs text-muted-foreground">
            Usa o último <span class="font-mono">analytics_storage</span> enviado ao Google (gtag ou GTM).
          </p>
          <div v-else class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Onde fica</Label>
              <Select v-model="consentForm.storage" :disabled="consentPreset !== 'custom'">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cookie">Cookie</SelectItem>
                  <SelectItem value="localStorage">localStorage</SelectItem>
                  <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                  <SelectItem value="window">Variável global (window)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label>Nome</Label>
              <Input v-model="consentForm.key" class="font-mono" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
            <div class="space-y-1.5">
              <Label>Caminho (opcional)</Label>
              <Input v-model="consentForm.path" class="font-mono" placeholder="categorias.analise" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
            <div class="space-y-1.5">
              <Label>Aceitou quando contém</Label>
              <Input v-model="consentForm.match" class="font-mono" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
          </div>
        </template>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="consentOpen = false">Cancelar</Button>
        <Button :disabled="isBusy || !consentValid" @click="saveConsent">
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <PulseSocketRulesDialog
    v-model:open="socketOpen"
    :config="tracker?.socket_config"
    :lookups="lookupNames"
    :busy="isBusy"
    @save="saveSocket"
  />
  <PulseSocketRulesDialog
    v-model:open="dataLayerOpen"
    source="datalayer"
    :config="tracker?.datalayer_config"
    :lookups="lookupNames"
    :busy="isBusy"
    @save="saveDataLayer"
  />
  <PulseLookupsDialog v-model:open="lookupsOpen" :config="tracker?.lookup_config" :busy="isBusy" @save="saveLookups" />

  <Dialog v-model:open="noticesOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Inbox</DialogTitle>
        <DialogDescription>Aparece só para o jogador logado. As mensagens são enviadas em Campanhas, no canal Inbox.</DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <label class="flex items-center gap-3 text-sm">
          <Switch v-model:checked="noticesForm.enabled" />
          Mostrar o Inbox no site
        </label>
        <div class="space-y-1.5">
          <Label>Ícone</Label>
          <div class="flex gap-2">
            <Button
              v-for="option in noticeIcons"
              :key="option.value"
              type="button"
              size="sm"
              :variant="noticesForm.icon === option.value ? 'default' : 'outline'"
              :disabled="!noticesForm.enabled"
              @click="noticesForm.icon = option.value"
            >
              <component :is="option.icon" class="mr-2 size-4" />
              {{ option.label }}
            </Button>
          </div>
        </div>
        <div class="space-y-1.5">
          <Label>Onde encaixar (opcional)</Label>
          <Input v-model="noticesForm.selector" class="font-mono" placeholder="header .user-actions" maxlength="200" :disabled="!noticesForm.enabled" />
          <p class="text-xs text-muted-foreground">
            Seletor CSS do elemento do topo do site onde o ícone entra. Vazio, ou se não achar o elemento, ele fica flutuando
            à direita, logo abaixo do topo, como o envelope da betsync.
          </p>
        </div>
        <div class="space-y-1.5">
          <Label>Cor</Label>
          <div class="flex items-center gap-2">
            <input v-model="noticesForm.color" type="color" class="h-9 w-12 cursor-pointer rounded border" :disabled="!noticesForm.enabled" />
            <Input v-model="noticesForm.color" class="w-32 font-mono" maxlength="7" :disabled="!noticesForm.enabled" />
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="noticesOpen = false">Cancelar</Button>
        <Button :disabled="isBusy || (noticesForm.enabled && !/^#[0-9a-fA-F]{6}$/.test(noticesForm.color))" @click="saveNotices">
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="pushOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Web Push</DialogTitle>
        <DialogDescription>
          O jogador logado recebe um convite para ativar as notificações. As mensagens são enviadas em Campanhas, no canal Web Push.
        </DialogDescription>
      </DialogHeader>
      <div class="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
        <label class="flex items-center gap-3 text-sm">
          <Switch v-model:checked="pushForm.enabled" />
          Convidar os jogadores a ativar
        </label>
        <RadioGroup v-model="pushForm.worker" class="space-y-2" :disabled="!pushForm.enabled">
          <div class="flex items-start gap-2">
            <RadioGroupItem id="push-own" value="own" class="mt-0.5" />
            <Label for="push-own" class="font-normal leading-snug">
              Arquivo nosso no site
              <span class="block text-xs text-muted-foreground">Para site próprio do cliente, onde dá para publicar um arquivo.</span>
            </Label>
          </div>
          <div class="flex items-start gap-2">
            <RadioGroupItem id="push-site" value="site" class="mt-0.5" />
            <Label for="push-site" class="font-normal leading-snug">
              Service worker que o site já tem
              <span class="block text-xs text-muted-foreground">
                Para sites de plataforma (ex.: /sw.js). Só funciona com o push da plataforma desligado no painel dela: quem ela
                já inscreveu continua com ela.
              </span>
            </Label>
          </div>
        </RadioGroup>
        <div v-if="pushForm.worker === 'site'" class="space-y-1.5 rounded-md border bg-muted/40 p-3">
          <Label>Arquivo do service worker do site</Label>
          <Input v-model="pushForm.file" class="font-mono" placeholder="/sw.js" maxlength="120" :disabled="!pushForm.enabled" />
          <p class="text-xs text-muted-foreground">
            O service worker do site precisa mostrar notificações no formato padrão (título, texto, ícone e link). O das
            plataformas que conhecemos já faz isso.
          </p>
        </div>
        <div v-else class="space-y-1.5 rounded-md border bg-muted/40 p-3">
          <p class="text-sm font-medium">Arquivo no site do cliente</p>
          <p class="text-xs text-muted-foreground">
            Publicar na raiz do domínio um arquivo com o nome abaixo e só esta linha. Se o site já tiver outro service worker,
            o Web Push não liga, para não substituir o dele: nesse caso, use a outra opção.
          </p>
          <div class="space-y-1.5">
            <Label>Nome do arquivo</Label>
            <Input v-model="pushForm.file" class="font-mono" placeholder="/elevate-sw.js" maxlength="120" :disabled="!pushForm.enabled" />
          </div>
          <div class="relative">
            <pre class="overflow-x-auto rounded bg-background p-2 pr-10 font-mono text-xs">{{ tracker?.push_worker }}</pre>
            <Button size="sm" variant="ghost" class="absolute right-1 top-1" @click="copy(tracker?.push_worker ?? '', 'Conteúdo copiado')">
              <Copy class="size-4" />
            </Button>
          </div>
        </div>
        <div class="space-y-1.5">
          <Label>Título do convite</Label>
          <Input v-model="pushForm.prompt_title" placeholder="Ative as notificações" maxlength="80" :disabled="!pushForm.enabled" />
        </div>
        <div class="space-y-1.5">
          <Label>Texto do convite</Label>
          <Textarea
            v-model="pushForm.prompt_text"
            rows="2"
            placeholder="Receba avisos de bônus e novidades direto no seu navegador."
            maxlength="200"
            :disabled="!pushForm.enabled"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label>Botão</Label>
            <Input v-model="pushForm.prompt_button" placeholder="Ativar" maxlength="30" :disabled="!pushForm.enabled" />
          </div>
          <div class="space-y-1.5">
            <Label>Mostrar após (segundos)</Label>
            <Input v-model.number="pushForm.prompt_delay" type="number" min="0" max="600" :disabled="!pushForm.enabled" />
          </div>
        </div>
        <div class="space-y-1.5">
          <Label>Cor do botão</Label>
          <div class="flex items-center gap-2">
            <input v-model="pushForm.color" type="color" class="h-9 w-12 cursor-pointer rounded border" :disabled="!pushForm.enabled" />
            <Input v-model="pushForm.color" class="w-32 font-mono" maxlength="7" :disabled="!pushForm.enabled" />
          </div>
        </div>
        <p class="text-xs text-muted-foreground">Quem recusar o convite só vê de novo depois de 7 dias.</p>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="pushOpen = false">Cancelar</Button>
        <Button :disabled="isBusy || !pushFormValid" @click="savePush">
          <Spinner v-if="isBusy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <AlertDialog v-model:open="rotateOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Trocar a chave?</AlertDialogTitle>
        <AlertDialogDescription>
          A chave atual para de funcionar na hora e o site deixa de enviar dados até o código novo ser instalado. Use só
          se a chave foi usada em outro site sem querer.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" @click="rotateKey">
          Trocar chave
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import { Bell, Copy, Mail } from "lucide-vue-next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import PulseLookupsDialog from "@/components/pulse/PulseLookupsDialog.vue";
import PulseSocketRulesDialog from "@/components/pulse/PulseSocketRulesDialog.vue";
import SiteTracking, { type SiteLookupConfig, type SiteSocketConfig, type SiteTrackerSettings, type SiteTrackingSettingsPayload } from "@/services/siteTracking";

const props = defineProps<{ projectId: number; tracker: SiteTrackerSettings | null }>();
const emit = defineEmits<{ changed: [] }>();

const isBusy = ref(false);
const domainsOpen = ref(false);
const domainsText = ref("");
const identifyOpen = ref(false);
const identifyForm = ref({ storage: "localStorage", key: "", path: "", jwt: "", prefix: "" });
const favoriteOpen = ref(false);
const favoriteForm = ref({ selector: "", active_selector: "", name_selector: "" });
const rotateOpen = ref(false);
const socketOpen = ref(false);
const dataLayerOpen = ref(false);
const lookupsOpen = ref(false);
const noticesOpen = ref(false);
const noticeIcons = [
  { value: "envelope", label: "Envelope", icon: Mail },
  { value: "bell", label: "Sino", icon: Bell },
] as const;
const noticesForm = ref<{ enabled: boolean; selector: string; color: string; icon: "envelope" | "bell" }>({
  enabled: false,
  selector: "",
  color: "#16a34a",
  icon: "envelope",
});

const openNotices = () => {
  const config = props.tracker?.notification_config;
  noticesForm.value = {
    enabled: Boolean(config?.enabled),
    selector: config?.selector ?? "",
    color: config?.color ?? "#16a34a",
    icon: config?.icon === "bell" ? "bell" : "envelope",
  };
  noticesOpen.value = true;
};

const saveNotices = async () => {
  const form = noticesForm.value;
  const payload = form.enabled
    ? { enabled: true, selector: form.selector.trim() || null, color: form.color, icon: form.icon }
    : { enabled: false };
  if (await save({ notification_config: payload }, form.enabled ? "Inbox ligado" : "Inbox desligado")) noticesOpen.value = false;
};

const pushOpen = ref(false);
const pushForm = ref({ enabled: false, worker: "own" as "own" | "site", file: "", prompt_title: "", prompt_text: "", prompt_button: "", prompt_delay: 8 as number | "", color: "#16a34a" });
const pushFormValid = computed(() => {
  const form = pushForm.value;
  if (!form.enabled) return true;
  const delay = form.prompt_delay === "" ? 8 : Number(form.prompt_delay);
  return (
    /^#[0-9a-fA-F]{6}$/.test(form.color) &&
    (form.worker === "site" ? /^\/[\w\-/.]*\.js$/.test(form.file.trim()) : !form.file.trim() || /^\/[\w\-/.]*\.js$/.test(form.file.trim())) &&
    Number.isInteger(delay) && delay >= 0 && delay <= 600
  );
});

const openPush = () => {
  const config = props.tracker?.push_config;
  pushForm.value = {
    enabled: Boolean(config?.enabled),
    worker: config?.worker === "site" ? "site" : "own",
    file: config?.file ?? "",
    prompt_title: config?.prompt_title ?? "",
    prompt_text: config?.prompt_text ?? "",
    prompt_button: config?.prompt_button ?? "",
    prompt_delay: config?.prompt_delay ?? 8,
    color: config?.color ?? "#16a34a",
  };
  pushOpen.value = true;
};

const savePush = async () => {
  const form = pushForm.value;
  const text = (value: string) => value.trim() || null;
  const payload = form.enabled
    ? {
        enabled: true,
        worker: form.worker,
        file: text(form.file),
        prompt_title: text(form.prompt_title),
        prompt_text: text(form.prompt_text),
        prompt_button: text(form.prompt_button),
        prompt_delay: form.prompt_delay === "" ? 8 : Number(form.prompt_delay),
        color: form.color,
      }
    : { enabled: false };
  if (await save({ push_config: payload }, form.enabled ? "Web Push ligado" : "Web Push desligado")) pushOpen.value = false;
};

const socketRules = computed(() =>
  (props.tracker?.socket_config?.rules ?? []).filter((rule) => rule.event).map((rule) => `${rule.message} → ${rule.event}`),
);

const saveSocket = async (config: SiteSocketConfig | null) => {
  if (await save({ socket_config: config }, config ? "Regras do WebSocket salvas" : "Regras do WebSocket removidas")) socketOpen.value = false;
};

const dataLayerRules = computed(() =>
  (props.tracker?.datalayer_config?.rules ?? []).filter((rule) => rule.event).map((rule) => `${rule.message} → ${rule.event}`),
);

const saveDataLayer = async (config: SiteSocketConfig | null) => {
  if (await save({ datalayer_config: config }, config ? "Regras do dataLayer salvas" : "Regras do dataLayer removidas")) dataLayerOpen.value = false;
};

const lookupNames = computed(() => (props.tracker?.lookup_config?.lookups ?? []).map((lookup) => lookup.name));

const saveLookups = async (config: SiteLookupConfig | null) => {
  if (await save({ lookup_config: config }, config ? "Consultas salvas" : "Consultas removidas")) lookupsOpen.value = false;
};

type ConsentStorage = "cookie" | "localStorage" | "sessionStorage" | "window" | "google";
type ConsentPreset = { id: string; label: string; storage?: ConsentStorage; key?: string; match?: string };

// Banners mais comuns: onde cada um guarda o aceite da categoria de análise.
const consentPresets: ConsentPreset[] = [
  { id: "cookieyes", label: "CookieYes", storage: "cookie", key: "cookieyes-consent", match: "analytics:yes" },
  { id: "onetrust", label: "OneTrust", storage: "cookie", key: "OptanonConsent", match: "C0002:1" },
  { id: "cookiebot", label: "Cookiebot", storage: "cookie", key: "CookieConsent", match: "statistics:true" },
  { id: "complianz", label: "Complianz", storage: "cookie", key: "cmplz_statistics", match: "allow" },
  { id: "google", label: "Modo de consentimento do Google", storage: "google" },
  { id: "manual", label: "O site avisa o Pulse pelo código" },
  { id: "custom", label: "Outro banner (configurar)" },
];

const consentOpen = ref(false);
const consentPreset = ref("cookieyes");
const consentForm = ref({ mode: "none", storage: "cookie" as ConsentStorage, key: "", path: "", match: "" });

const presetFor = (config: { storage?: string | null; key?: string | null; match?: string | null } | null | undefined) => {
  if (!config?.storage) return "manual";
  const found = consentPresets.find(
    (preset) => preset.id !== "custom" && preset.storage === config.storage && (preset.storage === "google" || (preset.key === config.key && preset.match === config.match)),
  );
  return found?.id ?? "custom";
};

const consentLabel = computed(() => consentPresets.find((preset) => preset.id === presetFor(props.tracker?.consent_config))?.label ?? "");

const consentValid = computed(() => {
  if (consentForm.value.mode !== "required" || ["manual", "google"].includes(consentPreset.value)) return true;
  return Boolean(consentForm.value.key.trim() && consentForm.value.match.trim());
});

const applyPreset = (id: string) => {
  consentPreset.value = id;
  const preset = consentPresets.find((item) => item.id === id);
  if (!preset || id === "custom" || id === "manual") return;
  consentForm.value = { ...consentForm.value, storage: preset.storage ?? "cookie", key: preset.key ?? "", path: "", match: preset.match ?? "" };
};

const openConsent = () => {
  const config = props.tracker?.consent_config;
  consentForm.value = {
    mode: config?.mode ?? "none",
    storage: (config?.storage as ConsentStorage) ?? "cookie",
    key: config?.key ?? "",
    path: config?.path ?? "",
    match: config?.match ?? "",
  };
  consentPreset.value = config ? presetFor(config) : "cookieyes";
  if (!config) applyPreset("cookieyes");
  consentOpen.value = true;
};

const saveConsent = async () => {
  const form = consentForm.value;
  let payload: SiteTrackingSettingsPayload["consent_config"] = { mode: "none" };
  if (form.mode === "required") {
    if (consentPreset.value === "manual") payload = { mode: "required" };
    else if (consentPreset.value === "google") payload = { mode: "required", storage: "google" };
    else payload = { mode: "required", storage: form.storage, key: form.key, path: form.path || null, match: form.match };
  }
  if (await save({ consent_config: payload }, "Consentimento salvo")) consentOpen.value = false;
};

const identifyLabel = computed(() => {
  const source = props.tracker?.identify_source;
  if (!source?.key) return "";
  const storage = source.storage === "request" ? "token da API" : source.storage;
  const id = [source.jwt ? `jwt:${source.jwt}` : null, source.prefix ? `prefixo ${source.prefix}` : null];
  return [storage, source.key, source.path, ...id].filter(Boolean).join(" › ");
});

const identifyKeyLabel = computed(() => {
  const labels: Record<string, string> = { window: "Nome da variável", cookie: "Nome do cookie", request: "Endereço da API" };
  return labels[identifyForm.value.storage] ?? "Chave";
});

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as any)?.response?.data;
  const first = data?.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : null;
  return first || data?.message || fallback;
};

const run = async (task: () => Promise<unknown>, success: string) => {
  isBusy.value = true;
  try {
    await task();
    toast.success(success);
    emit("changed");
    return true;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível salvar.") });
    return false;
  } finally {
    isBusy.value = false;
  }
};

const save = (payload: SiteTrackingSettingsPayload, success: string) =>
  run(() => SiteTracking.updateSettings(props.projectId, payload), success);

const activate = () => run(() => SiteTracking.activate(props.projectId), "Elevate Pulse ativado");

const toggleActive = (value: boolean) => save({ is_active: value }, value ? "Coleta retomada" : "Coleta pausada");

const copy = async (text: string, message: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Erro", { description: "Não foi possível copiar. Selecione o texto e copie manualmente." });
  }
};

const openDomains = () => {
  domainsText.value = (props.tracker?.allowed_domains ?? []).join("\n");
  domainsOpen.value = true;
};

const saveDomains = async () => {
  const domains = domainsText.value.split(/[\n,;\s]+/).map((item) => item.trim()).filter(Boolean);
  if (await save({ allowed_domains: domains }, "Domínios salvos")) domainsOpen.value = false;
};

const openIdentify = () => {
  const source = props.tracker?.identify_source;
  identifyForm.value = {
    storage: source?.storage ?? "localStorage",
    key: source?.key ?? "",
    path: source?.path ?? "",
    jwt: source?.jwt ?? "",
    prefix: source?.prefix ?? "",
  };
  identifyOpen.value = true;
};

const saveIdentify = async (remove: boolean) => {
  const form = identifyForm.value;
  const payload = remove ? null : { ...form, path: form.storage === "request" ? "" : form.path };
  if (await save({ identify_source: payload }, remove ? "Identificação removida" : "Identificação salva")) identifyOpen.value = false;
};

const openFavorite = () => {
  const config = props.tracker?.favorite_config;
  favoriteForm.value = {
    selector: config?.selector ?? "",
    active_selector: config?.active_selector ?? "",
    name_selector: config?.name_selector ?? "",
  };
  favoriteOpen.value = true;
};

const saveFavorite = async () => {
  if (await save({ favorite_config: { ...favoriteForm.value } }, "Botão de favoritar salvo")) favoriteOpen.value = false;
};

const rotateKey = () => run(() => SiteTracking.rotateKey(props.projectId), "Chave trocada. Instale o código novo no site.");
</script>
