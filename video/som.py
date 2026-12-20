"""Trilha sintetizada (sem música de terceiros) para os dois reels da Lá em Casa.

Uso:  python3 som.py reel     -> video/saida/reel.wav      (tipo 1: batida 120 BPM, cortes secos)
      python3 som.py historia -> video/saida/historia.wav  (tipo 2: pop leve 100 BPM, estalos nos selos)
Só usa numpy. Os instantes dos efeitos batem com os roteiros de reel.html e reel-historia.html.
"""
import sys, os, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def zeros(seg): return np.zeros((int(seg * SR) + SR, 2))


def env(n, ataque=.003, queda=.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / queda)


def faixa(x, lo, hi):
    """Filtro passa-faixa por FFT (estático)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    m = np.convolve(m, np.hanning(41) / np.hanning(41).sum(), "same")
    return np.fft.irfft(X * m, len(x))


def por(mix, t, sinal, vol=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= len(mix): return
    s = sinal[: len(mix) - i] * vol
    if s.ndim == 1:
        l, r = np.sqrt(.5 * (1 - pan)), np.sqrt(.5 * (1 + pan))
        mix[i:i + len(s), 0] += s * l * 1.41; mix[i:i + len(s), 1] += s * r * 1.41
    else:
        mix[i:i + len(s)] += s


# ---------- instrumentos ----------
def bumbo(seg=.42, f0=130, f1=42):
    n = int(seg * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / .045)
    corpo = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .16)
    click = faixa(rng.standard_normal(n), 1500, 6000) * np.exp(-t / .004) * .5
    return np.tanh((corpo + click) * 1.6) * .9


def palma(seg=.25):
    n = int(seg * SR); t = np.arange(n) / SR
    r = faixa(rng.standard_normal(n), 900, 5500)
    e = np.exp(-t / .07) + .6 * (np.exp(-np.maximum(t - .011, 0) / .01) * (t > .011)) + .5 * (np.exp(-np.maximum(t - .022, 0) / .01) * (t > .022))
    return r * e * .55


def estalo(seg=.12):
    n = int(seg * SR); t = np.arange(n) / SR
    return faixa(rng.standard_normal(n), 1800, 9000) * np.exp(-t / .03) * .5


def chimbal(seg=.05, aberto=False):
    n = int((.25 if aberto else seg) * SR); t = np.arange(n) / SR
    return faixa(rng.standard_normal(n), 7000, 16000) * np.exp(-t / (.09 if aberto else .014)) * .32


def nota(freq, seg, forma="plucky", vol=.3):
    n = int(seg * SR); t = np.arange(n) / SR
    if forma == "baixo":
        s = np.sin(2 * np.pi * freq * t) + .35 * np.sin(4 * np.pi * freq * t)
        return s * env(n, .005, seg * .6) * vol
    if forma == "sino":
        s = np.sin(2 * np.pi * freq * t) + .4 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t / .15)
        return s * env(n, .002, .45) * vol
    if forma == "pad":
        s = sum(np.sin(2 * np.pi * freq * d * t + k) for k, d in enumerate((1, 1.004, .996, 2.002)))
        a = np.minimum(1, t / .25) * np.minimum(1, (seg - t) / .3)
        return s * a * vol * .25
    # plucky: soma de harmônicos que se apagam rápido
    s = sum(np.sin(2 * np.pi * freq * h * t) * np.exp(-t * (6 + 5 * h)) / h for h in range(1, 7))
    return s * env(n, .002, seg) * vol


def hz(nome):
    notas = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    return 440 * 2 ** ((notas[nome[:-1]] + 12 * (int(nome[-1]) + 1) - 69) / 12)


# ---------- efeitos ----------
def whoosh(seg=.35, sobe=True):
    n = int(seg * SR); t = np.arange(n) / SR
    r = rng.standard_normal(n); partes = []
    for i, (lo, hi) in enumerate([(300, 1200), (700, 2600), (1500, 5000), (3000, 9000)]):
        partes.append(faixa(r, lo, hi) * (np.sin(np.pi * np.clip((t / seg) * 1.6 - i * .2, 0, 1)) ** 2))
    s = sum(partes if sobe else partes[::-1])
    return s * np.sin(np.pi * t / seg) ** 1.5 * .5


def impacto(seg=1.2):
    n = int(seg * SR); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (38 + 60 * np.exp(-t / .05)) * t) * np.exp(-t / .35)
    ruido = faixa(rng.standard_normal(n), 80, 3000) * np.exp(-t / .12) * .6
    return np.tanh((sub + ruido) * 1.4) * .8


def pop(seg=.14, f=700):
    n = int(seg * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (f + 900 * t / seg) * t) * np.exp(-t / .035) * .45


def clique(seg=.06):
    n = int(seg * SR); t = np.arange(n) / SR
    return (faixa(rng.standard_normal(n), 2000, 8000) * np.exp(-t / .006) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t / .01)) * .45


def ding():
    return nota(hz("E6"), .9, "sino", .35) + np.pad(nota(hz("B6"), .78, "sino", .28), (int(.12 * SR), 0))[: int(.9 * SR)]


def subida(seg=1.0):
    n = int(seg * SR); t = np.arange(n) / SR
    r = rng.standard_normal(n); partes = [faixa(r, lo, lo * 3) * np.clip((t / seg) * 4 - i, 0, 1) for i, lo in enumerate((400, 1000, 2500, 5000))]
    return sum(partes) * (t / seg) ** 2 * .35


def digita(t0, t1):
    out = []; t = t0
    while t < t1:
        out.append(t); t += .045 + .03 * rng.random()
    return out


# ---------- trilhas ----------
def batida(mix, bpm, ini, fim, estilo):
    b = 60 / bpm; acordes = [["A3", "C4", "E4"], ["F3", "A3", "C4"], ["C4", "E4", "G4"], ["G3", "B3", "D4"]]
    baixos = ["A1", "F1", "C2", "G1"]
    passo = 0; t = ini
    while t < fim - .01:
        compasso = int(passo // 16) % 4; p = passo % 16
        if estilo == "reel":
            if p % 4 == 0: por(mix, t, bumbo(), .95)
            if p in (4, 12): por(mix, t, palma(), .7)
            if p % 2 == 1: por(mix, t, chimbal(aberto=(p % 4 == 2)), .55, .3)
            if p % 4 == 2: por(mix, t, nota(hz(baixos[compasso]), b * .45, "baixo", .55))
            if p in (0, 6, 10): [por(mix, t, nota(hz(n), b * .6, "plucky", .14), pan=(i - 1) * .5) for i, n in enumerate(acordes[compasso])]
        else:
            if p in (0, 7, 10): por(mix, t, bumbo(f0=110), .8)
            if p in (4, 12): por(mix, t, estalo(), .75, -.1)
            if p % 2 == 0 or p in (11, 15): por(mix, t, chimbal(), .4, .35)
            if p == 0: [por(mix, t, nota(hz(n), b * 16 * .98, "pad", .22), pan=(i - 1) * .6) for i, n in enumerate(acordes[compasso])]
            if p in (0, 3, 6, 10, 13): por(mix, t, nota(hz(baixos[compasso]), b * .7, "baixo", .45))
            if p in (2, 8, 14):
                melo = [["E5", "C5", "A4"], ["F5", "C5", "A4"], ["G5", "E5", "C5"], ["D5", "B4", "G4"]][compasso]
                por(mix, t, nota(hz(melo[(p // 6) % 3]), .5, "sino", .12), pan=.3)
        passo += 1; t += b / 4


def reel():
    mix = zeros(30)
    batida(mix, 120, 0, 28.5, "reel")
    for t in [.25, 1.5, 2.5, 5.0, 7.0, 13.0, 17.5, 18.5, 19.5, 22.5, 23.25, 27.0]: por(mix, t, impacto(), .7)
    for t in [1.3, 2.3, 3.8, 5.8, 6.8, 12.3, 14.3, 17.3, 20.3, 22.3, 24.8]: por(mix, t, whoosh(), .8)
    for t in [4.2, 21.6]: por(mix, t - .1, subida(.9), .8)
    for t in [10.8, 15.0, 26.3]: por(mix, t, clique(), .9)
    for t in digita(16.1, 17.3): por(mix, t, clique(.03), .25, .2)
    por(mix, 17.3, ding(), .8)
    for t in [20.5, 21.5]: por(mix, t, faixa(rng.standard_normal(int(.25 * SR)), 200, 8000) * env(int(.25 * SR), .001, .06) * .5, .8)
    return mix, 30.0


def historia():
    mix = zeros(30.6)
    batida(mix, 100, 0, 29.4, "historia")
    viradas = [2.8, 5.4, 7.8, 10.8, 14.6, 17.4, 20.2, 23.0, 25.8]
    for t in viradas: por(mix, t - .2, whoosh(.38), .75, pan=-.3)
    for t in [2.8, 20.2, 26.95]: por(mix, t, impacto(), .55)
    for t in [3.95, 6.6, 8.75, 9.05, 9.35, 11.4, 12.1, 15.1, 16.6, 18.0, 18.55, 21.55, 24.5]: por(mix, t, pop(f=600 + 300 * rng.random()), .7)
    for t in [11.25, 11.95, 12.65, 13.3, 13.95]: por(mix, t, nota(hz("A5"), .3, "sino", .2), pan=.2)
    for t in [2.1, 16.15]: por(mix, t, clique(), .9)
    for ini in (16.6, 23.1):
        for t in digita(ini, ini + 1.4): por(mix, t, clique(.03), .22, .2)
        por(mix, ini + 1.45, ding(), .7)
    por(mix, 19.3, subida(.9), .7)
    return mix, 30.6



def pedido():
    """Reel 3 (reel-pedido.html): 22,5 s a 120 BPM. Efeitos nos cortes, balões, toques e no cartão final."""
    mix = zeros(22.5)
    batida(mix, 120, 0, 21.5, "reel")
    for t in [0, 1.5, 3.55, 4.0, 5.95, 7.0, 9.0, 9.5, 11.45, 13.4, 14.0, 15.0, 16.0, 17.0, 18.6]: por(mix, t, impacto(), .7)
    for t in [0.45, 0.95, 1.95, 4.45, 4.95, 9.95, 13.95, 15.45, 17.95]: por(mix, t, whoosh(), .75)
    for t in [2.0, 2.4, 2.8, 3.2, 7.5, 7.75, 19.1, 19.6, 20.1]: por(mix, t, pop(f=600 + 300 * rng.random()), .75)
    for t in [5.85, 6.85]: por(mix, t, clique(), .9)
    for t in digita(10.35, 11.8): por(mix, t, clique(.03), .22, .2)
    for t in [12.0, 12.75]: por(mix, t, ding(), .7)
    por(mix, 4.55, subida(.45), .7); por(mix, 17.6, subida(.4), .6)
    return mix, 22.5


if __name__ == "__main__":
    qual = sys.argv[1] if len(sys.argv) > 1 else "reel"
    mix, dur = {"reel": reel, "historia": historia, "pedido": pedido}[qual]()
    mix = mix[: int(dur * SR)]
    n = len(mix); t = np.arange(n) / SR
    mix *= np.minimum(1, (dur - t) / 1.4)[:, None]          # some no fim
    mix = np.tanh(mix / np.abs(mix).max() * 1.3) * .89     # limita sem estourar
    os.makedirs(os.path.join(os.path.dirname(__file__) or ".", "saida"), exist_ok=True)
    caminho = os.path.join(os.path.dirname(__file__) or ".", "saida", qual + ".wav")
    with wave.open(caminho, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    print(caminho, f"{dur:.1f}s")
