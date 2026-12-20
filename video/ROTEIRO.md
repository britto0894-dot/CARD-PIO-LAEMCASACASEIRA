# Reels da Lá em Casa (site em breve)

Dois anúncios em 9:16 (1080x1920, 30 s, 30 quadros/s, com trilha própria). O site ainda não está no ar:
os vídeos dizem "em breve", não mostram endereço de site e mandam o cliente para o WhatsApp e o Instagram.

| Arquivo | Estilo |
|---|---|
| `saida/la-em-casa-reel-tipo1.mp4` | Texto grande em movimento, batida de 120 BPM, celular atual mostrando o site, "EM BREVE" carimbado |
| `saida/la-em-casa-reel-tipo2.mp4` | Historinha: frases curtas, celular flutuando, selos em volta da tela |
| `saida/la-em-casa-reel-tipo2-pov.mp4` | O tipo 2 passando num monitor, num quarto escuro, com legenda "POV" |
| `saida/la-em-casa-reel-tipo3.mp4` | Só música, 22,5 s: palavras gigantes no ritmo, balões do vai-e-volta, celular em 3D com as telas reais do pedido novo (horário 19:30, Pix) e a mensagem organizada chegando |
| `saida/la-em-casa-reel-tipo3-pov.mp4` | O mesmo reel 3 passando num monitor em quarto escuro, com a luz da tela iluminando o teclado e a legenda "POV: marquei a janta pras 19:30 e nem precisei ligar…" |

## Locução sugerida para o tipo 2 (gravar por cima, no celular ou no CapCut)

| Tempo | Fala |
|---|---|
| 0:00 | Abri o cardápio da Lá em Casa… |
| 0:03 | e o cardápio virou site! |
| 0:05 | Calma, ainda não tá no ar! |
| 0:08 | Especial do Chef, com dia e hora. |
| 0:11 | No cardápio tem dobradinha, batata recheada de strogonoff, de molho queijo ou o Especial do Chef. |
| 0:15 | Monta o pedido e manda no zap. |
| 0:17 | Sem app, sem cadastro, é só retirar! |
| 0:20 | Mas segura a fome: o site chega em breve! |
| 0:23 | Enquanto isso, o pedido é pelo WhatsApp. |
| 0:26 | Pensou em comida caseira? Chama a Lá em Casa! 19 99640-8807. |

## Legenda para o post

> O cardápio da Lá em Casa vai virar site! 🏠🍲 Especial do Chef com dia e hora, escolhe o sabor e manda o pedido pronto no WhatsApp. Site em breve, enquanto isso chama no zap: (19) 99640-8807. Somente retirada · Jd. Esperança, Conchal-SP. Imagens ilustrativas.

## Regras que os vídeos seguem

- Sem preço, promoção, data de lançamento ou depoimento inventado.
- Fotos de prato são ilustrativas e o vídeo diz isso.
- A mensagem de WhatsApp mostrada é um exemplo, e o vídeo diz isso.

## Como gerar de novo

```
python3 som.py reel && python3 som.py historia
node gravar.js reel.html 30 saida/reel.wav saida/la-em-casa-reel-tipo1.mp4
node gravar.js reel-historia.html 30.5 saida/historia.wav saida/la-em-casa-reel-tipo2.mp4
node gravar.js "reel-historia.html?pov=1" 30.5 saida/historia.wav saida/la-em-casa-reel-tipo2-pov.mp4
```

## Reel 3 · "Seu pedido na sua hora" (sem narração)

Ângulo novo, sem repetir os reels 1 e 2: o pedido chega pronto, com horário de retirada e forma de pagamento.

| Tempo | Na tela |
|---|---|
| 0:00 | SEU · PEDIDO · NA SUA · **HORA.** (uma palavra por batida) |
| 0:02 | Balões: "Tem batata hoje?", "Que horas fica?", "Aceita Pix?", "Alô???" e o carimbo VAI E VOLTA |
| 0:04 | CHEGA · DISSO. |
| 0:05 | Celular com a sacola real: marca **19:30**, toca em **Pix** ("Você escolhe.") |
| 0:09 | SEM LIGAR. SEM REPETIR. |
| 0:10 | A mensagem real montando no WhatsApp (selo "exemplo"): CHEGA TUDO ORGANIZADO · HORA CERTA · PIX COMBINADO · PRONTO. |
| 0:14 | FEITO EM CASA. PRA SUA CASA. |
| 0:16 | SITE NOVO · EM BREVE (selo girando) |
| 0:18 | BORA PRO ZAP! · 19 99640-8807 · Lá em Casa • Conchal-SP • Só retirada · @laemcasacaseira |

Legenda sugerida:

> Seu pedido, na sua hora. ⏰ No site novo da Lá em Casa você marca o horário de retirada, escolhe Pix ou dinheiro e o pedido chega organizadinho no nosso WhatsApp. Site em breve! Enquanto isso, chama no zap: (19) 99640-8807. Somente retirada · Jd. Esperança, Conchal-SP.

Gerar de novo: `python3 som.py pedido && node gravar.js reel-pedido.html 22.5 saida/pedido.wav saida/la-em-casa-reel-tipo3.mp4`

Versão POV: `node gravar.js "reel-pedido.html?pov=1" 22.5 saida/pedido.wav saida/la-em-casa-reel-tipo3-pov.mp4`

Para filmar as cenas reais, siga `ROTEIRO-GRAVACAO.md`.
