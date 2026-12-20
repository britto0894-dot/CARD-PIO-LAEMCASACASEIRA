// Grava um reel quadro a quadro e junta com a trilha.
// Uso: node gravar.js reel.html 30 saida/reel.wav saida/la-em-casa-reel-tipo1.mp4
//      node gravar.js "reel-historia.html?pov=1" 30.5 saida/historia.wav saida/la-em-casa-reel-tipo2-pov.mp4
// Grava a 60 quadros/s e mistura pares de quadros (desfoque de movimento), entregando 30 quadros/s.
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
const [arq, durS, som, saida] = process.argv.slice(2); const DUR = Number(durS), FPS = 60;
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + path.join(__dirname, arq));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  await p.evaluate(m => window.prontoMSG && prontoMSG(m), fs.readFileSync(path.join(__dirname, 'telas/mensagem.txt'), 'utf8'));
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', som,
    '-filter_complex', '[0:v]tmix=frames=2,fps=30,format=yuv420p[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]', '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', saida],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS);
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => quadro(t), i / FPS);
    const img = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`${arq}: ${(i / FPS).toFixed(1)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  console.log('pronto', saida, 'erros:', erros.length ? erros : 'nenhum');
})();
