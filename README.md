# Lá em Casa Comida Caseira — cardápio digital

Site do cardápio (em breve), com pedido pelo WhatsApp e atendente de IA opcional.

- `index.html`: o site. Funciona sozinho e não carrega nada de fora.
- `componentes.html`: biblioteca de componentes. `css/lae.css` tem os estilos.
- `logo/`: a logo (proposta A) e as variações.
- `atendente/`: Worker da Cloudflare que serve o site e o chat (OpenAI ou Anthropic). Testes: `npm test`; publicar: `npm run deploy`. A chave fica só como segredo do Worker, nunca no código.
- `video/`: os dois Reels 9:16 ("em breve") e o roteiro. Regere os vídeos com os comandos de `video/ROTEIRO.md`.
- `previas/`: capturas de tela.

Regras para quem for editar o projeto (pessoas ou agentes como o Codex): `AGENTS.md`.
