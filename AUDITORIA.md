# Auditoria de segurança e privacidade (LGPD): 20/12/2026

**Feita no código real, com o servidor real (Cloudflare Worker rodando localmente com `wrangler dev`) e um navegador de verdade (iPhone 15 emulado).** A única parte simulada é a resposta da OpenAI: o teste usou uma chave falsa de propósito, para não gastar dinheiro nem mandar dados para fora.

## O que foi verificado e o resultado

| Área | Como testei | Resultado |
|---|---|---|
| Dependências | `npm audit` | 0 vulnerabilidades. Versões agora travadas (`package-lock.json`, sem `latest`). |
| Senhas e chaves no código | Busca por chaves (OpenAI, Anthropic, GitHub, AWS, chaves privadas) em todo o histórico do git dos dois repositórios | Nada encontrado. Só existe um exemplo `sk-ant-...` num comentário. |
| Fotos | Leitura dos metadados (EXIF/GPS) | Nenhuma localização ou autor nas imagens. |
| Cookies e dados no aparelho | Navegador real, depois de montar um pedido e usar o chat | 0 cookies. Nada fica guardado no aparelho, a não ser que o cliente marque “Lembrar só neste celular”: aí ficam só o nome e a forma de pagamento, no próprio navegador, com botão para apagar (testado). |
| Contato com outros sites | Registro de toda requisição do navegador | Só o próprio site. O WhatsApp só é aberto quando o cliente toca em enviar. |
| Injeção de código (XSS) | `<img onerror>` e `<script>` digitados no nome, nas observações e no chat | Aparecem como texto e não executam. O site não usa `innerHTML`. |
| Proteção dos scripts (CSP) | Cabeçalhos do servidor e erros no navegador | Só rodam os scripts do próprio site, conferidos por hash (antes: `unsafe-inline`). Também bloqueia o site dentro de iframe e o envio de formulários para fora. HTTPS obrigatório (HSTS). |
| Arquivos internos | Tentativas de abrir `/.env`, `/wrangler.jsonc`, `/src/index.js`, `/../` etc. | Todos 404. Só os arquivos públicos são servidos. |
| Uso do chat por outro site | `Origin` de outro domínio e sem `Origin` | 403. |
| Abuso e custo da IA | 15 mensagens seguidas do mesmo IP; vários IPs; pedido de 20 MB | Limite de 10 por minuto por IP; **novo** teto geral de 60 por minuto para todos somados; **novo** limite de 32 KB por pedido (413); **novo** chat só para conexões do Brasil (o site continua aberto a todos, inclusive ao Google). |
| Mensagem de risco (suicídio) | "quero me matar" | Mostra o CVV 188 e **não envia nada** ao servidor. |
| O que o chat envia | Conteúdo da requisição | Só a conversa e os itens da sacola, sem nome, telefone ou dados do aparelho. |
| Registros (logs) | Log do servidor depois dos testes | Nenhum texto de conversa registrado. Observabilidade desligada. |
| Pedido no WhatsApp | Link gerado | Vai só para wa.me/5519996408807, com o texto que o cliente vê antes de enviar. |
| Testes automáticos | `npm test` (28 verificações) e `npm run test:site` (20) | Todos passam. |

## Correções feitas nesta auditoria
1. CSP com hash dos scripts, sem `unsafe-inline`, e mais `object-src 'none'`, HSTS e `Cross-Origin-Opener-Policy`.
2. Teto geral de mensagens (`LIMITE_GERAL`), para o gasto com a IA ter limite mesmo com muitos IPs.
3. Pedido ao chat limitado a 32 KB.
4. Versões das dependências travadas, contra pacote adulterado.
5. Política de privacidade completada: hospedagem (Cloudflare), base legal do pedido (art. 7º, V), lista completa dos direitos do art. 18, prazo de resposta de 15 dias, canal no lugar de encarregado (DPO; pequeno negócio, Resolução CD/ANPD nº 2/2022), seção de segurança e de aviso de incidente.
6. `robots.txt`, `sitemap.xml` e endereço canônico do site.
7. **Termos de uso** (rodapé e sacola): o pedido só vale depois de confirmado no WhatsApp com valor e pagamento, disponibilidade, somente retirada, cancelamento, alergias, fotos ilustrativas, IA pode errar, uso proibido do site, Procon e consumidor.gov.br, foro do consumidor.
8. Rodapé com endereço, WhatsApp e (quando preenchido) nome e CNPJ ou CPF de quem vende.
10. **Checkout em etapas**: horário de retirada obrigatório (um por data ou período, sem aceitar horário antes do início nem que já passou), pagamento obrigatório (Pix ou dinheiro, com troco), prévia da mensagem e pedido organizado automaticamente no WhatsApp.
9. **Trava de publicação**: `npm run deploy` se recusa a publicar sem o nome e o CNPJ ou CPF de quem vende, e avisa quando faltam preços.

## Leis de consumo e da internet
| Exigência | Situação |
|---|---|
| Decreto 7.962/2013, art. 2º: nome e CNPJ/CPF, endereço e contato de quem vende | Endereço e WhatsApp já no rodapé e nos termos. **Falta o CNPJ ou CPF**: o site não publica sem ele. |
| CDC, arts. 6º, III e 31: preço claro na oferta | **Falta definir os preços.** Até lá o site diz "Valor a confirmar no WhatsApp" e os termos garantem que o cliente não paga nada que não tenha aceitado. O certo é preencher os preços antes de divulgar. |
| CDC: informação sobre riscos (alergias) | Aviso de cozinha compartilhada nos termos e no atendente. |
| CDC: canal de atendimento e reclamação | WhatsApp, Procon e consumidor.gov.br nos termos. |
| Marco Civil, art. 7º: informação clara sobre coleta e uso de dados | Política de privacidade completa. |
| Marco Civil, art. 15: guarda de registros de acesso por 6 meses (para empresa com fins econômicos) | **Ponto para o advogado ou contador decidir.** Hoje o site não guarda registros, para proteger a privacidade; a Cloudflare tem os dela. Se for exigido, dá para ligar um registro só de IP e horário, sem o conteúdo, e ajustar a política. |
| LGPD | Ver a política. Responsável: Rafael Cardoso. |

Esta auditoria é técnica. Não substitui um advogado: antes de divulgar, vale um profissional ler os Termos e a Política, principalmente por causa do art. 15 do Marco Civil.

## O que esta auditoria NÃO cobre (ainda não dá para testar daqui)
- **O site publicado.** Ainda não está no ar. Depois de publicar, repetir os testes de cabeçalhos e do chat no endereço real.
- **As contas.** Cloudflare, OpenAI, GitHub, Instagram e o WhatsApp do restaurante. A segurança delas depende de senha forte e de **verificação em duas etapas**, que só o dono pode ligar.
- **O celular do restaurante.** Os pedidos ficam no WhatsApp dele: bloqueio de tela e backup protegido.
- **O que a OpenAI, a Cloudflare e a Meta fazem** com os dados, que segue a política de cada uma (está dito na política do site).

## O que o dono precisa fazer antes de publicar e de ligar o chat
0. Preencher `razaoSocial` e `documento` (CNPJ ou CPF) e os preços no `index.html`.
1. Definir um **limite de gasto** na OpenAI (ex.: US$ 10/mês).
2. Ligar a **verificação em duas etapas** na Cloudflare, na OpenAI, no GitHub e no WhatsApp.
3. Guardar a chave da OpenAI **só** como segredo do Worker (`OPENAI_API_KEY`), nunca no código.
4. Quando um cliente pedir para apagar a conversa, apagar no WhatsApp e responder em até 15 dias.
