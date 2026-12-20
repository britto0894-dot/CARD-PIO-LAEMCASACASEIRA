// Teste local sem custo: substitui a chamada à API por uma resposta falsa e confere o comportamento.
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = { PROVEDOR: "anthropic", ANTHROPIC_API_KEY: "chave-de-teste", ORIGENS_PERMITIDAS: "https://site.exemplo" };
let enviado = null, respostaFalsa = null;
const fetchReal = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  enviado = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
  return new Response(JSON.stringify(respostaFalsa), { status: 200, headers: { "content-type": "application/json", "request-id": "teste" } });
};
const cardapio = { loja: { nome: "Lá em Casa", whatsappExibir: "(19) 99640-8807" },
  pratos: [{ id: "batata-pote", nome: "Batata recheada no pote", preco: null, dia: "2027-01-09", aPartirDas: "18:00",
    opcoes: { lista: [{ nome: "Molho queijo" }, { nome: "Especial do chef" }] } }] };
const pedir = (mensagens, origem = "https://site.exemplo") => worker.fetch(new Request("https://w.exemplo/chat", {
  method: "POST", headers: { Origin: origem, "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4" },
  body: JSON.stringify({ mensagens, cardapio }) }), env);

// 1) Fluxo normal com sugestão válida + uma inventada (deve ser descartada)
respostaFalsa = { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn",
  content: [{ type: "text", text: JSON.stringify({ resposta: "Boa escolha!", sugestoes: [{ pratoId: "batata-pote", sabor: "Molho queijo", qtd: 2 }, { pratoId: "pizza", sabor: null, qtd: 1 }] }) }],
  usage: { input_tokens: 10, output_tokens: 10 } };
let r = await pedir([{ role: "user", content: "Quero 2 batatas de molho queijo" }]);
let j = await r.json();
assert.equal(r.status, 200); assert.equal(j.resposta, "Boa escolha!");
assert.deepEqual(j.sugestoes, [{ pratoId: "batata-pote", sabor: "Molho queijo", qtd: 2 }]);
assert.match(enviado.url, /\/v1\/messages/);
assert.equal(enviado.body.model, "claude-opus-5-5");
assert.equal(enviado.body.fallbacks, "default");
assert.equal(enviado.body.output_config.format.type, "json_schema");
assert.ok(enviado.body.system.includes("<cardapio>"));
assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://site.exemplo");
console.log("✓ fluxo normal; cabeçalho beta:", new Headers(enviado.headers).get("anthropic-beta"));

// 2) Mensagem de risco: responde CVV sem chamar a API
enviado = null;
r = await pedir([{ role: "user", content: "eu quero morrer" }]); j = await r.json();
assert.equal(enviado, null); assert.ok(j.resposta.includes("188")); assert.equal(j.apoio, true);
console.log("✓ apoio CVV sem chamar a API");

// 3) Origem não permitida
r = await pedir([{ role: "user", content: "oi" }], "https://outro.site"); assert.equal(r.status, 403);
console.log("✓ origem bloqueada");

// 4) Recusa do modelo
respostaFalsa = { ...respostaFalsa, stop_reason: "refusal", content: [] };
r = await pedir([{ role: "user", content: "oi" }]); j = await r.json();
assert.ok(j.resposta.includes("cardápio")); console.log("✓ recusa tratada");

// 5) Limite por IP
let ultimo; for (let i = 0; i < 31; i++) ultimo = await pedir([{ role: "user", content: "eu quero morrer" }]);
assert.equal(ultimo.status, 429); console.log("✓ limite por IP");
globalThis.fetch = fetchReal;
