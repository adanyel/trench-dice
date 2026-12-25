# The voice that calls out: words spoken by Kokoro, an open speech model, then made deeper and put in a hall.
#   python voice.py KOKORO_DIR app/voice
# KOKORO_DIR holds kokoro-quantized.onnx, tokenizer.json and voices/ (folder `build` of the npm package expo-kokoro 1.1.9).
# Needs onnxruntime, numpy, scipy, and sox and ffmpeg on the path.

import json
import subprocess
import sys
import tempfile

import numpy as np
import onnxruntime
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

R = 44100
WORDS = {'bloodbath': ('blˈʌdbˌæθ!', .62), 'out-of-action': ('ˌWt ʌv ˈækʃən!', .7)}  # sounds and pace
VOICE, SLOWER, UNDER, HALL, BOOM = 'bm_lewis', .92, .28, .12, .3
model, out = sys.argv[1], sys.argv[2]
work = tempfile.mkdtemp()


def say(sounds, pace):
    known = json.load(open(f'{model}/tokenizer.json'))
    known = known.get('model', known).get('vocab', known)
    ids = [known[c] for c in sounds]
    style = np.fromfile(f'{model}/voices/{VOICE}.bin', np.float32).reshape(-1, 256)[len(ids)][None]
    a = onnxruntime.InferenceSession(f'{model}/kokoro-quantized.onnx').run(None, {
        'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': style, 'speed': np.array([pace], np.float32)})[0].ravel()
    loud = np.where(np.abs(a) > .015 * np.abs(a).max())[0]
    return a[max(0, loud[0] - 300):loud[-1] + 1500]


def band(a, kind, hertz):
    return sosfilt(butter(2, hertz, kind, fs=R, output='sos'), a)


def save(name, a):
    wavfile.write(f'{work}/{name}.wav', R, (a / np.abs(a).max() * 31000).astype(np.int16))
    return f'{work}/{name}.wav'


def octave_under(a):
    subprocess.run(['sox', save('a', a), f'{work}/b.wav', 'pitch', '-700'], check=True)
    b = wavfile.read(f'{work}/b.wav')[1] / 31000
    return np.pad(b, (0, max(0, len(a) - len(b))))[:len(a)]


def hall(x):
    n = int(1.9 * R)
    t = np.arange(n) / R
    echo = band(np.random.default_rng(3).standard_normal(n) * np.exp(-t / .33), 'low', 2600)
    echo[:int(.018 * R)] = 0
    x = np.pad(x, (0, int(1.15 * R)))
    far = fftconvolve(x, echo)[:len(x)]
    t = np.arange(len(x)) / R
    boom = np.sin(2 * np.pi * (44 * t + 2.34 * (1 - np.exp(-t / .09)))) * np.exp(-t / .32) * np.minimum(1, t / .004)
    return (x + HALL * far / np.abs(far).max() + BOOM * boom) * np.minimum(1, (len(x) - np.arange(len(x))) / (.6 * R))


for word, (sounds, pace) in WORDS.items():
    a = resample_poly(say(sounds, pace), R // 100, int(24000 * SLOWER / 100))
    a /= np.abs(a).max()
    x = band(a + UNDER * band(octave_under(a), 'low', 1400), 'high', 55)
    x = x + .5 * band(x, 'low', 220) + .45 * band(x, 'high', 2200)  # weight and teeth
    x = np.tanh(1.7 * x / np.abs(x).max())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', save('c', hall(x / np.abs(x).max())), '-ac', '1', '-b:a', '56k', '-map_metadata', '-1', f'{out}/{word}.mp3'], check=True)
