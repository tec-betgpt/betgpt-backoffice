import { describe, expect, it } from "vitest";
import { sanitizeTelegramHtml, telegramVisibleLength } from "./telegramHtml";

describe("sanitizeTelegramHtml", () => {
  it("mantém o template do fluxo do n8n", () => {
    const html = "🔹🔹 Entrada confirmada 🔹🔹\n\n🐉 Fortune Dragon\n🔥 Nº de Jogadas: 12\n"
      + '🖥 Link da plataforma: <a href="https://links.example.com/c/abc">FORTUNE DRAGON</a>';
    expect(sanitizeTelegramHtml(html)).toBe(html);
  });

  it("troca apelidos e quebras de linha", () => {
    expect(sanitizeTelegramHtml("<p><strong>Oi</strong> <em>tudo</em></p>bem<br/><del>x</del>"))
      .toBe("<b>Oi</b> <i>tudo</i>\nbem\n<s>x</s>");
  });

  it("remove tags e atributos que o Telegram não aceita", () => {
    expect(sanitizeTelegramHtml('<span style="color:red">texto</span> <b class="x" onclick="y">forte</b><script>alert(1)</script>'))
      .toBe("texto <b>forte</b>alert(1)");
    expect(sanitizeTelegramHtml('<img src=x onerror="alert(1)">ok')).toBe("ok");
  });

  it("escapa o texto solto e converte entidades", () => {
    expect(sanitizeTelegramHtml("2 < 3 && 5 > 4 &nbsp;fim")).toBe("2 &lt; 3 &amp;&amp; 5 &gt; 4  fim");
    expect(sanitizeTelegramHtml("a &amp; b")).toBe("a &amp; b");
  });

  it("fecha as tags na ordem certa", () => {
    expect(sanitizeTelegramHtml("<b><i>x</b>y")).toBe("<b><i>x</i></b>y");
    expect(sanitizeTelegramHtml("<b>x")).toBe("<b>x</b>");
    expect(sanitizeTelegramHtml("x</i>")).toBe("x");
  });

  it("link sem endereço válido fica só com o texto", () => {
    expect(sanitizeTelegramHtml('<a href="{{link}}">clique <b>aqui</b></a>')).toBe("clique <b>aqui</b>");
    expect(sanitizeTelegramHtml('<a href="javascript:alert(1)">x</a>')).toBe("x");
    expect(sanitizeTelegramHtml('<a href="https://a.com/?q=&quot;x&quot;">ok</a>')).toBe('<a href="https://a.com/?q=&quot;x&quot;">ok</a>');
  });

  it("na prévia abre o link em outra aba", () => {
    expect(sanitizeTelegramHtml('<a href="https://a.com">a</a>', { preview: true }))
      .toBe('<a href="https://a.com" target="_blank" rel="noopener noreferrer">a</a>');
  });

  it("conta só o texto visível", () => {
    expect(telegramVisibleLength("<b>a&amp;b</b> 🐉")).toBe(5);
  });
});
