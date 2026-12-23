"""The tracks of play.swift, the synthesized sounds and the hall. python3 mix.py score.json stems out.wav"""
import json, subprocess, sys
import numpy as np

SR = 48000
score = json.load(open(sys.argv[1]))
M = score["marks"]
END = int(M["end"] * SR)
rng = np.random.default_rng(3)


def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{sys.argv[2]}/{name}.wav", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    return np.pad(a, ((0, max(0, END - len(a))), (0, 0)))[:END]


def band(x, low, high, soft=0.3):
    """A band-pass with soft edges, in octaves."""
    n = len(x)
    F = np.fft.rfft(x, axis=0)
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1e-3)
    g = 1 / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft))
    return np.fft.irfft(F * (g[:, None] if x.ndim == 2 else g), n, axis=0)


def convolve(x, h):
    n = 1 << int(np.ceil(np.log2(len(x) + len(h))))
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(h, n, axis=0), n, axis=0)[: len(x)]


def seconds(s):
    return np.arange(int(s * SR)) / SR


def noise(s):
    return rng.standard_normal(int(s * SR))


def add(bus, t, sound, gain=1.0, pan=0.0):
    at = int(t * SR)
    if sound.ndim == 1:
        a = (pan + 1) * np.pi / 4
        sound = sound[:, None] * np.array([np.cos(a), np.sin(a)]) * 1.2
    sound = sound[: max(0, END - at)]
    bus[at : at + len(sound)] += sound * gain


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


# The music. Gains bring the instruments to one level: the ensemble's samples are much quieter.
GAIN = {"bassoon": (1.0, -0.15), "clarinet": (0.8, 0.12), "flute": (0.75, 0.2), "brass": (0.8, 0.25), "tuba": (0.9, 0.1), "strings": (4.2, -0.1), "harp": (0.55, -0.4), "glock": (0.45, 0.35), "kit": (1.15, 0.0), "pizz": (1.0, -0.25), "timpani": (1.0, 0.1)}
music = np.zeros((END, 2))
for name, (gain, pan) in GAIN.items():
    a = load(name)
    if name in ("strings", "brass", "clarinet"):
        a = band(a, 70, 20000)
    music += a * gain * np.array([1 - max(0, pan), 1 + min(0, pan)])

t = seconds(2.2)
hall = np.stack([noise(2.2) * np.exp(-t * 3.6) for _ in range(2)], 1)
hall[: int(0.012 * SR)] = 0
hall = band(hall, 220, 6500)
hall /= np.sqrt((hall**2).sum(0))
wet = convolve(music, hall)

when = np.arange(END) / SR


def ramp(points):
    return np.interp(when, [p[0] for p in points], [p[1] for p in points])[:, None]


hp, last = M["headphones"], M["last"]
# Before the headphones it is a small dry room; then the whole hall opens.
width = ramp([(0, 1), (M["cut"], 1), (M["cut"] + 0.01, 0.25), (hp - 0.01, 0.25), (hp + 0.02, 1.15), (hp + 9, 1)])
space = ramp([(0, 0.22), (M["cut"], 0.22), (M["cut"] + 0.01, 0.1), (hp, 0.1), (hp + 0.02, 0.24), (last, 0.24), (last + 0.3, 0.5)])
level = ramp([(0, 0.95), (M["cut"], 0.95), (M["cut"] + 0.01, 1.75), (hp - 0.02, 1.75), (hp, 1.6), (M["light"], 1.6), (M["fast"], 1.45), (M["fire"] - 0.02, 1.15), (M["fire"], 0.95), (M["home"] + 1, 0.95), (M["home"] + 1.5, 0.62), (M["end"], 0.62)])
room = music + wet * space
mid = room.mean(1, keepdims=True)
room = (mid + (room - mid) * width) * level
# The hook is cut like with a knife, the hall with it.
cut = int(M["cut"] * SR)
hook = room[:cut].copy()
hook[-240:] *= np.linspace(1, 0, 240)[:, None]
after = music.copy()
# Nothing of the hook rings on: the silence is a real one.
after[: int((M["type"] - 0.05) * SR)] = 0
room = (after + convolve(after, hall) * space)
mid = room.mean(1, keepdims=True)
room = (mid + (room - mid) * width) * level
room[:cut] = hook
# More air: the reel is heard from a phone.
music = room + 0.75 * band(room, 2200, 15000)

fx = np.zeros((END, 2))


def key(place, loud):
    """A soft mechanical key: the tick of the switch, then the case."""
    t = seconds(0.09)
    tick = unit(band(noise(0.09), 1800, 7000)) * np.exp(-t * 420)
    base = 250 + 120 * place + rng.uniform(-15, 15)
    body = np.sin(2 * np.pi * base * t) * np.exp(-t * 75) + 0.6 * np.sin(2 * np.pi * base * 2.37 * t) * np.exp(-t * 110)
    thud = unit(band(noise(0.09), 120, 700)) * np.exp(-t * 90)
    return (tick * 0.7 + body * 0.35 + thud * 0.5) * loud


for k in score["keys"]:
    place = k.get("place", 0.5)
    place = 0.5 if isinstance(place, str) else place
    big = k["t"] < M["cut"] or k["t"] >= M["fast"]
    gain = 0.16 if big else 0.36 if k["t"] < M["pointer"] else 0.18
    if k.get("solo"):
        gain = 0.42
    add(fx, k["t"], key(place, k["loud"]), gain, place - 0.5)
    add(fx, k["t"] + k["d"], key(place, k["loud"])[: int(0.03 * SR)], gain * 0.25, place - 0.5)


def tick(f, s=0.03):
    t = seconds(s)
    return unit(band(noise(s), f * 0.6, f * 1.6)) * np.exp(-t * 330) + 0.4 * np.sin(2 * np.pi * f * 0.4 * t) * np.exp(-t * 260)


for c in M["clicks"]:
    add(fx, c["t"], tick(3200), 0.4, c["side"] * 0.6 - 0.3)
    add(fx, c["t"] + c["d"], tick(4300), 0.22, c["side"] * 0.6 - 0.3)


def whoosh(s, low, high, peak=0.6):
    """Noise through a band that goes up and comes back."""
    n = int(s * SR)
    x = np.zeros(n)
    t = np.linspace(0, 1, n)
    raw = noise(s)
    shape = np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.5)
    for i in range(12):
        f = low * (high / low) ** (i / 11)
        x += band(raw, f * 0.8, f * 1.25) * np.exp(-((shape - i / 11) ** 2) * 14)
    return unit(x * shape)


for step in M["steps"][1:4]:
    add(fx, step - 0.16, whoosh(0.24, 900, 3000), 0.035)
add(fx, hp - 0.42, whoosh(0.5, 300, 2600, 0.85), 0.2)
t = seconds(0.4)
add(fx, hp, np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 40)) * t) * np.exp(-t * 14) + 0.35 * unit(band(noise(0.4), 200, 1400)) * np.exp(-t * 45), 0.34)
add(fx, M["light"] - 0.3, whoosh(0.5, 500, 5000, 0.6), 0.12)
for i, pan in ((0, -0.5), (1, 0.5)):
    at = M["airpods"] + i * 0.02
    add(fx, at, tick(2400, 0.05), 0.4, pan)
    add(fx, at + 0.035, tick(3600, 0.05), 0.24, pan)

# Sleigh bells with the hat.
t = seconds(0.35)
for i, gap in enumerate((0, 0.12, 0.24, 0.42)):
    bells = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * rng.uniform(9, 18)) for f in rng.uniform(3600, 9200, 16)) / 16
    add(fx, M["hat"] + gap, bells * (1 + 0.5 * np.sin(2 * np.pi * 37 * t)), 0.5 * (0.8**i), -0.2 + 0.13 * i)
add(fx, M["hat"], unit(band(noise(0.12), 200, 1500)) * np.exp(-seconds(0.12) * 50), 0.16)


def crackle(s):
    x = 0.22 * unit(band(noise(s), 120, 900)) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * seconds(s)))
    for at in rng.uniform(0, s - 0.03, int(s * 26)):
        pop = tick(rng.uniform(1500, 5200), 0.02) * rng.uniform(0.1, 0.7) ** 2
        i = int(at * SR)
        x[i : i + len(pop)] += pop[: len(x) - i]
    return x


t = seconds(0.7)
fwoomp = unit(band(noise(0.7), 60, 700)) * np.minimum(1, t * 40) * np.exp(-t * 6) + 0.8 * np.sin(2 * np.pi * (48 + 40 * np.exp(-t * 14)) * t) * np.exp(-t * 7)
t = seconds(1.2)
sizzle = unit(band(noise(1.2), 2500, 9000)) * np.minimum(1, t * 60) * np.exp(-t * 3.2)
fx[cut - 240 : cut] *= np.linspace(1, 0, 240)[:, None]
fx[cut : int(M["sleep"] * SR)] = 0
add(fx, M["cut"] + 0.02, sizzle, 0.06)


def blip(freqs, s=0.16, fall=26):
    """A small wooden note, or several in a row."""
    t = seconds(s)
    return np.concatenate([(np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 40)) * np.exp(-t * fall) for f in freqs])


# The eyes shut and open.
add(fx, M["cut"] + 0.5, blip([1250], 0.06, 90), 0.1)
add(fx, M["cut"] + 0.66, blip([1560], 0.06, 90), 0.1)
# "!"
add(fx, M["wake"] + 0.05, blip([880, 1318], 0.07, 30), 0.16)
for at in M["alerts"]:
    add(fx, at, blip([392, 294], 0.11, 16), 0.42)
for i, at in enumerate(M["stabs"]):
    add(fx, at, blip([330 + 30 * i], 0.12, 18), 0.4)
add(fx, M["fire"], fwoomp, 0.5)
burning = crackle(last + 0.7 - M["fire"])
burning[-int(0.6 * SR) :] *= np.linspace(1, 0, int(0.6 * SR))
add(fx, M["fire"], burning, 0.3)
t = seconds(1.1)
add(fx, last + 0.45, unit(band(noise(1.1), 2200, 9000)) * np.minimum(1, t * 25) * np.exp(-t * 4.5), 0.09)
add(fx, M["home"] - 0.1, whoosh(1.5, 150, 1100, 0.45), 0.13)


def purr(s):
    """Breaths in and out of a 25 Hz rattle; the middle is there for the speakers of a phone."""
    t = seconds(s)
    breath = np.sin(np.pi * ((t * 0.95) % 1)) ** 0.6
    rate = 25 + 2.5 * np.sign(np.sin(np.pi * t * 0.95))
    beat = np.maximum(0, np.sin(2 * np.pi * np.cumsum(rate) / SR)) ** 3
    return (unit(band(noise(s), 90, 420)) + 0.35 * unit(band(noise(s), 400, 1300))) * beat * breath


quiet = purr(M["wake"] - M["sleep"])
quiet[-2400:] *= np.linspace(1, 0, 2400)
add(fx, M["sleep"], quiet, 0.36)
sleeping = purr(M["end"] - M["home"] - 0.9)
sleeping[: SR // 2] *= np.linspace(0, 1, SR // 2)
sleeping[-SR // 3 :] *= np.linspace(1, 0, SR // 3)
add(fx, M["home"] + 0.9, sleeping, 0.34)

# The price lands.
t = seconds(0.3)
add(fx, M["free"], np.sin(2 * np.pi * (85 + 70 * np.exp(-t * 45)) * t) * np.exp(-t * 17) + 0.3 * tick(2600, 0.3), 0.24)

mix = music * 0.9 + fx
mix = np.tanh(mix * 1.25) / 1.25
mix[-int(0.25 * SR) :] *= np.linspace(1, 0, int(0.25 * SR))[:, None]
print("peak", np.abs(mix).max())
# What the bars behind the cat show: the real sound, 16 bands, 60 times a second.
edges = np.geomspace(60, 9000, 17)
size = 4096
freq = np.fft.rfftfreq(size, 1 / SR)
padded = np.pad(mix.mean(1), (size // 2, size))
bands = np.array([[np.log1p(np.abs(np.fft.rfft(padded[i : i + size] * np.hanning(size)))[(freq >= a) & (freq < b)].max()) for a, b in zip(edges, edges[1:])] for i in range(0, END, SR // 60)])
part = bands[int(hp * 60) : int(M["light"] * 60)]
bands = np.clip((bands - part.min(0)) / (part.max(0) - part.min(0) + 1e-9), 0, 1)
json.dump(np.round(bands, 3).tolist(), open(sys.argv[3] + ".json", "w"))
names = [("hook", 0, M["cut"]), ("stare", M["cut"], M["sleep"]), ("wake", M["sleep"], M["type"]), ("type", M["type"], M["pointer"]), ("pointer", M["pointer"], hp), ("phones", hp, M["light"]), ("light", M["light"], M["fast"]), ("fast", M["fast"], M["fire"]), ("fire", M["fire"], M["home"]), ("home", M["home"], M["free"] - 0.4), ("free", M["free"], M["free"] + 1)]
db = lambda x: 20 * np.log10(np.sqrt((x**2).mean()) + 1e-9)
for name, a, b in names:
    s = slice(int(a * SR), int(b * SR))
    print(f"{name:8} all {db(mix[s]):6.1f}  music {db(music[s] * 0.9):6.1f}  sounds {db(fx[s]):6.1f} dB")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "alimiter=limit=0.89:level=false:attack=2:release=60", "-c:a", "pcm_s24le", sys.argv[3]], input=mix.astype(np.float32).tobytes(), check=True)
