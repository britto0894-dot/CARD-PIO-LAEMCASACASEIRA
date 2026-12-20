import { createHash } from "node:crypto";
// Copia só os arquivos públicos do site para publico/ (o que o Worker serve).
// Fica de fora: atendente/, video/, componentes.html, AGENTS.md, prévias e o .zip.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
const raiz = new URL("../", import.meta.url), dest = new URL("./publico/", import.meta.url);
rmSync(dest, { recursive: true, force: true }); mkdirSync(dest);
for (const p of ["css", "img", "logo"]) cpSync(new URL(p, raiz), new URL(p, dest), { recursive: true });
mkdirSync(new URL("fonts", dest));
for (const f of ["Inter-Regular.woff2", "Inter-Medium.woff2", "Inter-SemiBold.woff2", "InterDisplay-Light.woff2", "InterDisplay-Medium.woff2", "InterDisplay-Black.woff2", "LICENCA-Inter.txt"])
  cpSync(new URL("fonts/" + f, raiz), new URL("fonts/" + f, dest));
// liga o atendente no mesmo endereço
let html = readFileSync(new URL("index.html", raiz), "utf8");
const linha = /const ATENDENTE_URL = ".*";/;
if (!linha.test(html)) throw new Error("ATENDENTE_URL não encontrado no index.html");
html = html.replace(linha, 'const ATENDENTE_URL = ".";');
writeFileSync(new URL("index.html", dest), html);
// cardápio oficial para o atendente: o Worker usa este arquivo e ignora o cardápio que chega do navegador
const pegar = (nome, fim) => { const i = html.indexOf(`const ${nome} = `); const j = html.indexOf(fim, i); if (i < 0 || j < 0) throw new Error(nome + " não encontrado"); return html.slice(i + `const ${nome} = `.length, j + fim.length - 1); };
const loja = vm.runInNewContext("(" + pegar("LOJA", "\n};") + ")"), pratos = vm.runInNewContext("(" + pegar("PRATOS", "\n];") + ")");
if (!loja.nome || !Array.isArray(pratos) || !pratos.length) throw new Error("cardápio vazio");
// Travas legais para publicar (npm run deploy usa --publicar): sem isso o site não vai ao ar
const falta = [];
if (!loja.razaoSocial || !loja.documento) falta.push("razaoSocial e documento (CNPJ ou CPF) no LOJA do index.html: o Decreto 7.962/2013 exige identificar quem vende");
if (/rel="canonical" href="https:\/\/SEU-DOMINIO/.test(html)) falta.push("endereço do site (canonical) ainda é SEU-DOMINIO");
const semPreco = pratos.flatMap(p => p.opcoes?.lista?.length ? p.opcoes.lista.filter(o => o.preco == null && p.preco == null).map(o => `${p.nome} (${o.nome})`) : (p.preco == null ? [p.nome] : []));
if (semPreco.length) console.warn("AVISO: sem preço no site: " + semPreco.join("; ") + ". O Código de Defesa do Consumidor (art. 31) pede preço claro na oferta: preencha antes de divulgar.");
if (falta.length && process.argv.includes("--publicar")) { console.error("NÃO PUBLICADO. Falta:\n- " + falta.join("\n- ")); process.exit(1); }
if (falta.length) console.warn("AVISO (bloqueia a publicação): " + falta.join("; "));
writeFileSync(new URL("cardapio.json", dest), JSON.stringify({ loja, pratos }));
// CSP sem 'unsafe-inline' para scripts: só rodam os scripts deste index.html, conferidos pelo hash
const htmlFinal = readFileSync(new URL("index.html", dest), "utf8");
const hashes = [...htmlFinal.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
if (!hashes.length) throw new Error("nenhum script encontrado para a CSP");
writeFileSync(new URL("_headers", dest), "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n  Cross-Origin-Opener-Policy: same-origin\n  Strict-Transport-Security: max-age=31536000\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src " + hashes.join(" ") + "; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\n");
// para o Google achar o site
const SITE = "https://laemcasa.laemcasacaseira.workers.dev";
writeFileSync(new URL("robots.txt", dest), `User-agent: *\nAllow: /\nDisallow: /chat\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(new URL("sitemap.xml", dest), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url></urlset>\n`);
console.log("publico/ pronto");
