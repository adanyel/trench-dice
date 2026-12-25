# Makes the recorded calls deep: cuts each take, evens it out, lowers it, adds an octave below, dirt and an echo.
#   python voice.py RECORDINGS_DIR app/voice [name ...]
# The recordings, one WAV at 44.1 kHz for each phrase with three takes in it, are not in the repository.
# Needs numpy, scipy, and sox and ffmpeg on the path.

import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

R = 44100
TAKES = {  # start and end in seconds
    'bloodbath': [(.48, 1.63), (2.24, 3.38), (4.13, 5.32)], 'finish-him': [(.42, 1.62), (2.40, 3.62), (4.48, 5.90)],
    'out-of-action': [(.42, 1.39), (2.12, 3.1), (3.82, 5.14)], 'death': [(.2, .95), (2.18, 2.95), (4.18, 5.02)],
    'go-to-hell': [(1.69, 2.45), (3.56, 4.35), (5.6, 6.5)], 'piece-of-cake': [(1.02, 2.34), (3.48, 4.66), (5.68, 6.77)],
    'you-are-death': [(.57, 1.87), (2.51, 3.8), (4.49, 5.65)], 'laugh': [(.5, 1.75), (2.42, 3.55), (4.43, 5.6)],
}
WAYS = {  # slower, octave below (loudness, cents), dirt, echo, boom
    'deep': (.82, .3, -700, 1.6, .13, .28), 'demon': (.7, .62, -1200, 2.5, .2, .38),
}
work = tempfile.mkdtemp()


def band(a, kind, hertz):
    return sosfilt(butter(2, hertz, kind, fs=R, output='sos'), a)


def level(a, n):
    return np.sqrt(np.convolve(a ** 2, np.ones(n) / n, 'same'))


def lower(a, cents):
    wavfile.write(f'{work}/a.wav', R, (a / np.abs(a).max() * 28000).astype(np.int16))
    subprocess.run(['sox', f'{work}/a.wav', f'{work}/b.wav', 'pitch', str(cents)], check=True)
    b = wavfile.read(f'{work}/b.wav')[1] / 28000
    return np.pad(b, (0, max(0, len(a) - len(b))))[:len(a)]


def make(a, slower, under, cents, dirt, echo, boom):
    a = band(a, 'high', 75)
    loud = level(a, 1764)
    a = a * np.convolve(np.clip((loud / loud.max() - .012) / .03, 0, 1), np.ones(1500) / 1500, 'same')  # silence between words
    a[:700] *= np.linspace(0, 1, 700)
    a[-2500:] *= np.linspace(1, 0, 2500)
    a = resample_poly(a, 100, int(slower * 100))
    a /= np.abs(a).max()
    loud = level(a, 1100)
    a = a / (loud + .12 * loud.max()) ** .45
    a /= np.abs(a).max()
    x = band(a + under * band(lower(a, cents), 'low', 1500), 'high', 50)
    x = x + .45 * band(x, 'low', 230) + .6 * band(x, 'high', 2000)  # weight and teeth
    x = np.tanh(dirt * x / np.abs(x).max())
    x = np.pad(x / np.abs(x).max(), (0, int(1.1 * R)))
    t = np.arange(int(1.9 * R)) / R
    walls = band(np.random.default_rng(3).standard_normal(len(t)) * np.exp(-t / .36), 'low', 2200)
    walls[:int(.02 * R)] = 0
    far = fftconvolve(x, walls)[:len(x)]
    t = np.arange(len(x)) / R
    thud = np.sin(2 * np.pi * (46 * t + 2.6 * (1 - np.exp(-t / .09)))) * np.exp(-t / .32) * np.minimum(1, t / .004)
    x = (x + echo * far / np.abs(far).max() + boom * thud) * np.minimum(1, (len(x) - np.arange(len(x))) / (.6 * R))
    loud = level(x, 2205)
    x = np.tanh(1.15 * .2 * x / np.sqrt(np.mean(x[loud > .3 * loud.max()] ** 2)))  # all equally loud
    return x * min(1, .96 / np.abs(x).max())


source, out, *only = sys.argv[1:]
for words, takes in TAKES.items():
    if only and words not in only:
        continue
    a = wavfile.read(f'{source}/{words}.wav')[1] / 32768
    for i, (start, end) in enumerate(takes, 1):
        for way, settings in WAYS.items():
            x = make(a[max(0, int((start - .05) * R)):int((end + .1) * R)].copy(), *settings)
            wavfile.write(f'{work}/c.wav', R, (x * 32767).astype(np.int16))
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{work}/c.wav', '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', f'{out}/{words}-{i}-{way}.mp3'], check=True)
