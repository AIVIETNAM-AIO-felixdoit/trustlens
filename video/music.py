# Procedural soundtrack + SFX + voice mix for the TrustLens promo (royalty-free: everything is synthesized)
import numpy as np, json, subprocess, wave

SR = 44100
END = 97.7
N = int(SR * (END + 0.5))
rng = np.random.default_rng(7)
V = 'd:/buildchallenge4.0/video'

BPM = 100; BEAT = 60 / BPM
DROP = 13.4            # logo impact, beat grid anchored here
BREAK = 83.0           # breakdown (tech scene)
OUTRO = 90.2

def t_arr(d): return np.arange(int(d * SR)) / SR
def add(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(buf) - i]
    buf[i:i + len(x)] += g * x
def env_adsr(n, a=.005, d=.1, s=.6, r=.2, hold=None):
    t = np.arange(n) / SR; tot = n / SR
    hold = tot - r if hold is None else hold
    e = np.where(t < a, t / a, np.where(t < a + d, 1 - (1 - s) * (t - a) / d, s))
    rel = np.clip((t - hold) / r, 0, 1)
    return e * (1 - rel)
def lp(x, cutoff):  # one-pole low-pass (cutoff can be array)
    a = np.exp(-2 * np.pi * np.asarray(cutoff) / SR) * np.ones(len(x))
    y = np.empty_like(x); acc = 0.0
    # vectorised enough for our sizes via chunks
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc; y[i] = acc
    return y
def lp_fast(x, cutoff):
    # static one-pole low pass using lfilter-free recursion via FFT approximation
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X * H, len(x))
def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1 / np.sqrt(1 + (cutoff / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X * H, len(x))
def saw(f, t, det=0.0):
    ph = (f * (1 + det)) * t
    return 2 * (ph - np.floor(ph + .5))
def note(m): return 440 * 2 ** ((m - 69) / 12)

music = np.zeros((N, 2))
L = lambda: np.zeros(N)

# ---------------- chords: Am - F - C - G  (2 bars each) ----------------
PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
BASS = [45, 41, 36, 43]
BAR = 4 * BEAT
def chord_at(t):
    k = int(np.floor((t - DROP) / (2 * BAR))) % 4
    return k

# ---------------- pad (whole piece) ----------------
pad = L()
start = DROP - 8 * BAR
tt = start
while tt < END:
    k = chord_at(tt + 0.01); dur = 2 * BAR
    t = t_arr(dur + 1.0)
    x = np.zeros_like(t)
    for m in PROG[k] + [PROG[k][0] - 12]:
        for d in (-.004, .0, .005):
            x += saw(note(m), t, d)
    x *= env_adsr(len(t), a=.8, d=.5, s=.8, r=1.0, hold=dur)
    add(pad, x / 12, tt)
    tt += dur
pad = lp_fast(pad, 1400)
padgain = np.interp(np.arange(N) / SR, [0, 2, DROP - .2, DROP, BREAK, OUTRO, END - 2, END], [0, .55, .8, .5, .75, .9, .6, 0])
pad *= padgain

# ---------------- intro drone + pulse ----------------
intro = L()
t = t_arr(DROP)
drone = (np.sin(2 * np.pi * 55 * t) + .5 * np.sin(2 * np.pi * 110.3 * t)) * np.interp(t, [0, 3, DROP - .5, DROP], [0, .5, .7, 0])
add(intro, drone * .5, 0)
# ticking pulse from 4.4
b = DROP - np.ceil((DROP - 4.4) / (BEAT / 2)) * (BEAT / 2)
while b < DROP - .05:
    tk = t_arr(.05); click = rng.standard_normal(len(tk)) * np.exp(-tk * 120)
    add(intro, hp_fast(np.pad(click, (0, 200)), 4000)[:len(tk)] * .25, b)
    b += BEAT / 2
# heartbeat sub
b = DROP - np.ceil((DROP - 4.4) / BEAT) * BEAT
while b < DROP - .1:
    tk = t_arr(.35); f = 60 * np.exp(-tk * 6) + 38
    add(intro, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 9) * .55, b)
    b += BEAT
# riser 10.4 -> 13.4
rd = DROP - 10.2; t = t_arr(rd)
noise = rng.standard_normal(len(t))
riser = hp_fast(noise, 900) * (t / rd) ** 2.2 * .35
f = 200 + 1400 * (t / rd) ** 2
riser += np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / rd) ** 2 * .12
add(intro, riser, 10.2)

# ---------------- groove ----------------
drums = L(); bass = L(); arp = L()
def kick():
    t = t_arr(.45); f = 140 * np.exp(-t * 28) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.0
def clap():
    t = t_arr(.25); n = rng.standard_normal(len(t))
    e = np.exp(-t * 30) + .6 * np.exp(-np.maximum(t - .012, 0) * 30) * (t > .012)
    return hp_fast(n * e, 1200) * .45
def hat(open_=False):
    t = t_arr(.25 if open_ else .06); n = rng.standard_normal(len(t))
    return hp_fast(n, 7000) * np.exp(-t * (12 if open_ else 60)) * .22
K, C, H, HO = kick(), clap(), hat(), hat(True)

def groove_level(t):
    if DROP <= t < BREAK: return 1.0
    if OUTRO <= t < OUTRO + 2 * BAR: return .8
    return 0.0
nbeats = int((END - DROP) / BEAT) + 1
for i in range(nbeats):
    bt = DROP + i * BEAT
    g = groove_level(bt)
    if g == 0: continue
    soft = 0.7 if bt < 20.6 else 1.0     # gentler right after the drop while the logo/hero shows
    add(drums, K, bt, .95 * g)
    if i % 2 == 1: add(drums, C, bt, .8 * g * soft)
    for s in range(2):
        add(drums, H, bt + s * BEAT / 2 + (BEAT / 4 if s == 0 else 0) * 0, .9 * g * soft)
    add(drums, H, bt + BEAT / 4, .45 * g * soft); add(drums, H, bt + 3 * BEAT / 4, .45 * g * soft)
    if i % 8 == 7: add(drums, HO, bt + BEAT / 2, .7 * g)
    # bass: offbeat 8ths
    k = chord_at(bt + .01); f0 = note(BASS[k])
    for off in (BEAT / 2,):
        t = t_arr(BEAT / 2 * .95)
        x = (saw(f0, t) * .6 + np.sin(2 * np.pi * f0 * t)) * env_adsr(len(t), .004, .08, .7, .05)
        add(bass, x * .45 * g, bt + off)
    add(bass, np.sin(2 * np.pi * f0 / 2 * t_arr(BEAT * .45)) * env_adsr(int(BEAT * .45 * SR), .004, .1, .6, .08) * .4 * g, bt)

# arpeggio 16ths (also in breakdown)
step = BEAT / 4
nst = int((END - DROP) / step)
pat = [0, 1, 2, 3, 2, 1, 0, 2]
for i in range(nst):
    st = DROP + i * step
    if st > OUTRO + 2 * BAR: break
    lvl = 1.0 if (20.6 <= st < BREAK) else .8 if BREAK <= st < OUTRO else .5 if st < 20.6 else .6
    k = chord_at(st + .01); notes = PROG[k] + [PROG[k][0] + 12]
    m = notes[pat[i % 8]] + 12
    t = t_arr(.22)
    x = (saw(note(m), t) * .5 + np.sin(2 * np.pi * note(m) * t)) * np.exp(-t * 16)
    add(arp, x * .16 * lvl, st)
arp = lp_fast(arp, 3800)
bass = lp_fast(bass, 900)

# breakdown riser into outro
rd = OUTRO - (OUTRO - 2.2); t = t_arr(2.2)
br = hp_fast(rng.standard_normal(len(t)), 1200) * (t / 2.2) ** 2.5 * .3
add(drums, br, OUTRO - 2.2)

# impacts
def impact(g=1.0):
    t = t_arr(3.0); f = 70 * np.exp(-t * 3) + 28
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    crash = hp_fast(rng.standard_normal(len(t)), 3000) * np.exp(-t * 2.2) * .35
    return (boom * 1.1 + crash) * g
add(drums, impact(), DROP)
add(drums, impact(.8), OUTRO)

# ---------------- stereo, reverb ----------------
def reverb(x, dur=2.2, mix=.25):
    t = t_arr(dur); ir = rng.standard_normal(len(t)) * np.exp(-t * 3.2); ir[0] = 0
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
    y /= np.max(np.abs(y)) + 1e-9
    return y * mix * np.max(np.abs(x))
padL = pad + reverb(pad, mix=.4); padR = np.roll(pad, 300) + reverb(np.roll(pad, 150), mix=.4)
arpL = arp + reverb(arp, 1.6, .5); arpR = np.roll(arp, int(SR * step * .75)) * .7 + reverb(arp, 1.6, .5)
music[:, 0] = padL * .9 + arpL + bass + drums + intro
music[:, 1] = padR * .9 + arpR + bass + drums + intro

# ---------------- SFX ----------------
sfx = np.zeros(N)
def ding():
    t = t_arr(1.2)
    return (np.sin(2 * np.pi * 1318.5 * t) + .5 * np.sin(2 * np.pi * 1975.5 * t) + .25 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 5) * .35
def whoosh(d=.55):
    t = t_arr(d); n = rng.standard_normal(len(t))
    e = np.sin(np.pi * t / d) ** 2
    return hp_fast(lp_fast(n, 2500), 300) * e * .35
def pop():
    t = t_arr(.12); f = 600 + 900 * np.exp(-t * 40)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35) * .25
for s in (.55, 1.35, 2.05): add(sfx, ding(), s)
for s in (4.4, 16.3, 20.6, 34.4, 41.0, 53.2, 59.85, 65.35, 75.2, 82.9): add(sfx, whoosh(), s - .3)
meta = json.load(open(f'{V}/vo/meta.json'))
VO = {'s1': .5, 's2': 4.7, 's3': 13.7, 's4': 20.7, 's5': 28.2, 's6': 34.6, 's6b': 41.3, 's7': 53.5, 's8': 60.1, 's9': 65.6, 's10': 75.5, 's11': 83.3, 's12': 90.6}
def wt(k, w):
    for x in meta[k]['words']:
        if ''.join(c for c in x['w'].lower() if c.isalpha()) == w: return VO[k] + x['t']
for w in ('parents', 'grandparents', 'students'): add(sfx, pop(), wt('s2', w) - .1)
for i in range(6): add(sfx, pop() * .8, 83.2 + i * .22)
for w in ('private', 'explainable', 'free'): add(sfx, pop(), wt('s11', w) - .08)
for w in ('pause', 'check', 'stay'): add(sfx, pop(), wt('s12', w) - .08)
# results "alert" stingers when scores appear
def sting(up=True):
    t = t_arr(.5)
    fs = [880, 1108.7, 1318.5] if up else [523.3, 659.3, 784]
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 7) * (t >= i * .05) for i, f in enumerate(fs)) * .12
add(sfx, sting(), 27.75); add(sfx, sting(False), 45.0); add(sfx, sting(), 57.4); add(sfx, sting(False), 62.8); add(sfx, sting(), 67.8)

# ---------------- voice ----------------
voice = np.zeros(N)
for k, st in VO.items():
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{V}/vo/{k}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
    add(voice, np.frombuffer(raw, dtype=np.float32).astype(np.float64), st)
voice = voice / (np.max(np.abs(voice)) + 1e-9) * .92
# gentle voice compression-ish + presence
voice = np.tanh(voice * 1.6) / np.tanh(1.6)

# ducking envelope
env = np.abs(voice)
win = int(.12 * SR); k = np.ones(win) / win
env = np.convolve(env, k, mode='same')
env = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
# smooth release
rel = int(.35 * SR); env = np.convolve(env, np.ones(rel) / rel, mode='same')
duck = 1 - .5 * np.clip(env * 1.4, 0, 1)

mnorm = music / (np.max(np.abs(music)) + 1e-9)
mix = mnorm * .5 * duck[:, None] + voice[:, None] * 1.0 + sfx[:, None] * .9
fade = np.clip((END - np.arange(N) / SR) / 1.4, 0, 1)
mix *= fade[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix /= np.max(np.abs(mix)) / .95

def wav(path, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
wav(f'{V}/mix.wav', mix)
wav(f'{V}/music_only.wav', mnorm * .8 * fade[:, None])
print('ok', mix.shape[0] / SR)
