// Site + atendente juntos, num celular simulado: conversa, adiciona pratos, finaliza e confere a mensagem do WhatsApp.
// Sem custo (OpenAI simulada). Uso: node montar.mjs && node test/ponta-a-ponta.mjs
import { createRequire } from "node:module";
import { servidor, recebidos } from "./servidor-local.mjs";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }
const b = await pw.chromium.launch(); const ctx = await b.newContext({ ...pw.devices["iPhone 15"] }); const p = await ctx.newPage();
const externos = [], erros = []; let ok = true;
p.on("request", r => { if (!r.url().startsWith("http://localhost:8787")) externos.push(r.url()); });
p.on("pageerror", e => erros.push(e.message)); p.on("console", m => m.type() === "error" && erros.push(m.text()));
const conf = (nome, cond) => { console.log((cond ? "✓ " : "✗ ") + nome); ok &&= !!cond; };
const falar = async t => { const n = await p.locator(".msg.ia").count(); await p.fill("#chatTexto", t); await p.press("#chatTexto", "Enter"); await p.waitForFunction(n => document.querySelectorAll(".msg.ia:not(.digitando)").length > n, n); };

await p.goto("http://localhost:8787/"); await p.waitForTimeout(500);
conf("site servido pelo Worker, botão do atendente visível", await p.isVisible("#chatFab"));
await p.click("#chatFab"); conf("aviso de IA antes da conversa, citando a OpenAI", (await p.textContent("#chatAviso")).includes("OpenAI"));
await p.click("#chatComecar");
await falar("terminei"); conf("“terminei” com sacola vazia não mostra botão de finalizar", !(await p.isVisible(".finalizar")));
await falar("quero 2 batatas especial do chef");
conf("sugestão vira botão", await p.isVisible(".sug"));
await p.click(".sug >> nth=-1"); conf("botão de finalizar aparece depois de adicionar", await p.isVisible(".finalizar"));
await falar("e uma dobradinha"); await p.click(".sug >> nth=-1");
conf("a IA recebeu o pedido atual (2 batatas)", JSON.stringify(recebidos.at(-1).pedido) === JSON.stringify([{ pratoId: "batata-pote", sabor: "Especial do chef", qtd: 2 }]));
await falar("é só isso");
conf("a IA vê batata e dobradinha na sacola", recebidos.at(-1).pedido.length === 2);
conf("“é só isso” mostra o botão de finalizar com 3 itens", (await p.textContent(".finalizar")).includes("3 itens"));
conf("só um botão de finalizar na conversa", (await p.locator(".finalizar").count()) === 1);
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
await p.click(".finalizar");
conf("abre a sacola com o foco no nome", await p.evaluate(() => document.querySelector("#dlgSacola").open && document.activeElement.id === "fNome"));
await p.fill("#fNome", "Ana"); 
const [nova] = await Promise.all([ctx.waitForEvent("page").catch(() => null), p.click("#enviar")]);
const href = await p.getAttribute("#enviar", "href"); const msg = decodeURIComponent(href.split("text=")[1] || "");
conf("link do WhatsApp com o número da loja", href.includes("5519996408807"));
conf("mensagem com 2 batatas Especial do chef e 1 dobradinha e o nome", /2x Batata recheada no pote.*Especial do chef/.test(msg) && /1x Dobradinha/.test(msg) && msg.includes("Ana"));
nova && await nova.close();
await p.goto("http://localhost:8787/"); await p.waitForTimeout(300);
const cab = (await (await ctx.request.get("http://localhost:8787/")).headers());
conf("regras de segurança (CSP) ativas", (cab["content-security-policy"] || "").includes("connect-src 'self'"));
conf("nada carregado de fora do site", externos.filter(u => !u.startsWith("https://wa.me") && !u.startsWith("https://api.whatsapp")).length === 0);
conf("sem erros no console", erros.length === 0); if (erros.length) console.log(erros);
await b.close(); servidor.close(); process.exit(ok ? 0 : 1);
