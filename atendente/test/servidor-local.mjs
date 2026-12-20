// Servidor local para testar site + atendente juntos, sem custo: o Worker de verdade, a pasta publico/ e a OpenAI simulada.
// Uso: node montar.mjs && node test/servidor-local.mjs   → http://localhost:8787
import http from "node:http"; import { readFile } from "node:fs/promises"; import { extname } from "node:path";
import worker from "../src/index.js";
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain" };
const ASSETS = { async fetch(req) { let p = new URL(req.url).pathname; if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(new URL("../publico" + decodeURIComponent(p), import.meta.url)); return new Response(b, { headers: { "Content-Type": TIPOS[extname(p)] || "application/octet-stream", ...CABECALHOS } }); }
  catch { return new Response("não encontrado", { status: 404 }); } } };
// as mesmas regras de segurança que a Cloudflare aplica (publico/_headers)
const CABECALHOS = Object.fromEntries((await readFile(new URL("../publico/_headers", import.meta.url), "utf8")).split("\n").slice(1).filter(l => l.trim()).map(l => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
export const recebidos = [];
// OpenAI simulada: responde conforme a última mensagem do cliente e lê o pedido que veio no prompt
const fetchReal = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://api.openai.com/")) return fetchReal(url, init);
  const b = JSON.parse(init.body); const ultima = b.messages.at(-1).content.toLowerCase();
  const pedido = JSON.parse(b.messages[0].content.match(/<pedido>\n(.*)\n<\/pedido>/)[1]);
  recebidos.push({ ultima, pedido });
  let r = { resposta: "Posso ajudar com o cardápio!", sugestoes: [], finalizar: false };
  if (/batata/.test(ultima)) r = { resposta: "Boa! Batata recheada no pote, sabor Especial do chef. Quer adicionar?", sugestoes: [{ pratoId: "batata-pote", sabor: "Especial do chef", qtd: 2 }], finalizar: false };
  if (/dobradinha/.test(ultima)) r = { resposta: "Anotado: 1 Dobradinha com arroz.", sugestoes: [{ pratoId: "dobradinha", sabor: null, qtd: 1 }], finalizar: false };
  if (/só isso|terminei|fechar/.test(ultima)) r = pedido.length ? { resposta: "Perfeito! Toque em “Revisar pedido e enviar pelo WhatsApp”, confira seu nome e horário e envie.", sugestoes: [], finalizar: true } : { resposta: "Seu pedido está vazio. O que você quer pedir?", sugestoes: [], finalizar: false };
  return new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content: JSON.stringify(r), refusal: null } }] }), { headers: { "content-type": "application/json" } });
};
const env = { PROVEDOR: "openai", OPENAI_API_KEY: "chave-de-teste", ORIGENS_PERMITIDAS: "", ASSETS };
export const servidor = http.createServer(async (req, res) => {
  const corpo = req.method === "POST" ? await new Promise(r => { let d = ""; req.on("data", c => d += c); req.on("end", () => r(d)); }) : undefined;
  const r = await worker.fetch(new Request("http://localhost:8787" + req.url, { method: req.method, headers: { ...req.headers, "CF-Connecting-IP": "127.0.0.1" }, body: corpo }), env);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8787);
