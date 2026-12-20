// Teste local sem custo do caminho OpenAI: troca a chamada à API por respostas falsas.
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = { OPENAI_API_KEY: "chave-de-teste", ORIGENS_PERMITIDAS: "https://site.exemplo" };   // sem PROVEDOR: o padrão é openai
let enviado = null, resposta = null, status = 200;
globalThis.fetch = async (url, init) => {
  enviado = { url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body) };
  return new Response(JSON.stringify(resposta), { status, headers: { "content-type": "application/json" } });
};
const cardapio = { loja: { nome: "Lá em Casa", whatsappExibir: "(19) 99640-8807" },
  pratos: [{ id: "batata-pote", nome: "Batata recheada no pote", preco: null, dia: "2027-01-09", aPartirDas: "18:00",
    opcoes: { lista: [{ nome: "Molho queijo" }, { nome: "Especial do chef" }] } }] };
const pedir = (mensagens, ip = "5.6.7.8") => worker.fetch(new Request("https://w.exemplo/chat", {
  method: "POST", headers: { Origin: "https://site.exemplo", "Content-Type": "application/json", "CF-Connecting-IP": ip },
  body: JSON.stringify({ mensagens, cardapio }) }), env);
const comTexto = obj => ({ choices: [{ message: { role: "assistant", content: JSON.stringify(obj), refusal: null }, finish_reason: "stop" }] });

// 1) fluxo normal: sugestão válida passa, prato inventado cai
resposta = comTexto({ resposta: "Boa escolha!", sugestoes: [{ pratoId: "batata-pote", sabor: "Molho queijo", qtd: 2 }, { pratoId: "pizza", sabor: null, qtd: 1 }] });
let r = await pedir([{ role: "user", content: "Quero 2 batatas de molho queijo" }]); let j = await r.json();
assert.equal(r.status, 200); assert.equal(j.resposta, "Boa escolha!");
assert.deepEqual(j.sugestoes, [{ pratoId: "batata-pote", sabor: "Molho queijo", qtd: 2 }]);
assert.equal(enviado.url, "https://api.openai.com/v1/chat/completions");
assert.equal(enviado.headers.get("authorization"), "Bearer chave-de-teste");
assert.equal(enviado.body.model, "gpt-5-mini");
assert.equal(enviado.body.store, false);
assert.equal(enviado.body.response_format.type, "json_schema");
assert.equal(enviado.body.response_format.json_schema.strict, true);
assert.equal(enviado.body.messages[0].role, "system");
assert.ok(enviado.body.messages[0].content.includes("<cardapio>"));
assert.ok(enviado.body.response_format.json_schema.schema.required.includes("finalizar"));
assert.equal(j.finalizar, false);
console.log("✓ OpenAI: fluxo normal, esquema estrito, store:false, prato inventado descartado");

// 2) modelo escolhido no wrangler.jsonc
env.MODELO_OPENAI = "outro-modelo"; await pedir([{ role: "user", content: "oi" }]);
assert.equal(enviado.body.model, "outro-modelo"); delete env.MODELO_OPENAI;
console.log("✓ OpenAI: MODELO_OPENAI é respeitado");

// 3) recusa do modelo
resposta = { choices: [{ message: { role: "assistant", content: null, refusal: "Não posso ajudar." }, finish_reason: "stop" }] };
r = await pedir([{ role: "user", content: "me ensina algo proibido" }]); j = await r.json();
assert.equal(r.status, 200); assert.match(j.resposta, /cardápio/);
console.log("✓ OpenAI: recusa vira resposta educada");

// 4) frase de risco: CVV sem chamar a API
enviado = null; r = await pedir([{ role: "user", content: "não quero mais viver" }]); j = await r.json();
assert.equal(enviado, null); assert.ok(j.resposta.includes("188"));
console.log("✓ OpenAI: apoio CVV sem chamar a API");

// 5) limite da OpenAI (429) e queda (500): link do WhatsApp, sem vazar erro
status = 429; resposta = { error: { message: "rate limit" } };
r = await pedir([{ role: "user", content: "oi" }]); j = await r.json();
assert.equal(r.status, 429); assert.match(j.resposta, /WhatsApp/);
status = 500; r = await pedir([{ role: "user", content: "oi" }]); j = await r.json();
assert.equal(r.status, 502); assert.match(j.resposta, /WhatsApp/); assert.ok(!JSON.stringify(j).includes("rate limit"));
status = 200;
console.log("✓ OpenAI: 429 e 500 viram aviso com WhatsApp");

// 6) JSON quebrado
resposta = { choices: [{ message: { role: "assistant", content: "isso não é json", refusal: null } }] };
r = await pedir([{ role: "user", content: "oi" }]); j = await r.json();
assert.match(j.resposta, /probleminha/);
console.log("✓ OpenAI: resposta fora do formato não quebra o site");
