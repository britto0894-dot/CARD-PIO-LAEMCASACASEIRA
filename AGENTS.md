# AGENTS.md — Lá em Casa Comida Caseira

Instruções para agentes de código (Codex, Claude Code e outros) que trabalham neste projeto.
Leia tudo antes de mudar qualquer arquivo. Escreva textos, comentários e mensagens de commit em português do Brasil.

## O que é

Site e cardápio digital do restaurante **Lá em Casa Comida Caseira**, do Chef Rafael Cardoso, em Conchal – SP.
Atende **somente retirada**. O pedido é montado no site e enviado pelo próprio cliente no WhatsApp.
**O site ainda não está no ar.** Em qualquer material de divulgação, diga "em breve" e não mostre endereço de site.

| Caminho | O que tem |
|---|---|
| `index.html` | O site inteiro, sem servidor. Dados nos blocos `LOJA`, `PRATOS`, `ATENDENTE_URL` e `ATENDENTE_IA` do script |
| `css/lae.css` | Estilos e tokens de design (cores, espaços, raios, fontes), usados pelo site e pela biblioteca |
| `componentes.html` | Biblioteca de componentes: exemplo ao vivo, código e regras de cada peça. Use antes de criar algo novo |
| `fonts/`, `logo/`, `img/` | Fontes no próprio site (Inter, Inter Display, Anton, Nunito), logo A em SVG e fotos ilustrativas dos pratos |
| `atendente/` | Atendente com IA opcional (Cloudflare Worker): OpenAI por padrão, ou Anthropic |
| `video/` | Reels 9:16 de divulgação ("em breve"). Veja `video/ROTEIRO.md` |

## Regras que não podem ser quebradas

1. **Nada carregado de fora.** Nada de Google Fonts, CDN, analytics, pixel, cookies ou mapa embutido. Fontes e imagens ficam no projeto.
   A política de privacidade promete isso. Se precisar mudar, mude a política junto (função `montarPolitica` no `index.html`).
2. **Não invente fatos.** Sem preço, promoção, desconto, depoimento, avaliação, "mais pedido", urgência falsa ou história do chef que não foram passados pelo dono.
   Preço desconhecido aparece como "Valor a confirmar no WhatsApp" (`preco: null`).
3. **Fotos são ilustrativas** e precisam do selo "Imagem ilustrativa" (Código de Defesa do Consumidor).
4. **LGPD.** O site não coleta dados. O pedido fica só na memória do navegador. Quem recebe dados (WhatsApp, IA, Cloudflare) aparece na política.
5. **Atendente com IA:**
   - `ATENDENTE_IA` no `index.html` e `PROVEDOR` em `atendente/wrangler.jsonc` têm que dizer a mesma IA (`"openai"` ou `"anthropic"`). A política e o aviso do chat usam esse nome.
   - Chave de API **nunca** no site nem no git: só como segredo do Worker (`npx wrangler secret put OPENAI_API_KEY`).
   - Logs do Worker ficam desligados. Não use `console.log` com conteúdo de conversa.
   - O aviso "você vai conversar com uma IA" aparece antes de qualquer mensagem.
   - Frase de risco (suicídio, autolesão) mostra o CVV 188 no próprio navegador e não envia nada.
   - Sugestões da IA são conferidas contra o cardápio antes de virar botão.
6. **Acessibilidade.** Contraste AA, foco visível, `aria-*` nos controles e largura mínima de 320 px sem rolagem lateral.

## Design

- Cores do site: fundo `#060907`, lima `#A6EE1E`, vermelho `#F03A2E`, amarelo `#FFD21F`. Cores dos anúncios: verde `#073B26`, lima `#C8F54B`, coral `#FF5A3D`, creme `#FFF7E6`.
- Use as variáveis de `css/lae.css` (`--lima`, `--raio`, `--esp-5`…), nunca valores soltos.
- Antes de criar um componente, procure em `componentes.html`. Se criar um novo, documente-o lá também.

## Como testar

```bash
# atendente (sem custo, respostas simuladas)
cd atendente && npm install && npm test

# atendente com IA de verdade (custa centavos; precisa da chave)
OPENAI_API_KEY=... node test/clientes.mjs

# site: abrir index.html no navegador, montar um pedido e conferir a mensagem do WhatsApp.
# Conferir no DevTools > Rede que nenhuma requisição sai para outros sites.
```

Antes de dizer que terminou: teste no celular (390 px) e em 320 px, confira se não há erro no console e se nada é carregado de fora.
