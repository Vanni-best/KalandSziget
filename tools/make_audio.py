"""Озвучка всіх фраз гри угорським голосом Piper «Anna» (CC0).
   node tools/check.js --clips clips.json
   python tools/make_audio.py clips.json hu_HU-anna-medium.onnx audio/v [номер_частини кількість_частин]
Готові файли пропускаються, тож після змін у текстах дороблюються лише нові фрази."""
import json, os, re, subprocess, sys
import numpy as np, onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
src, model, out = sys.argv[1:4]
part, parts = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 1)
os.makedirs(out, exist_ok=True)
voice = PiperVoice.load(model)
o = ort.SessionOptions(); o.intra_op_num_threads = 1; o.inter_op_num_threads = 1
voice.session = ort.InferenceSession(model, sess_options=o, providers=['CPUExecutionProvider'])
SR = voice.config.sample_rate
MIN_VOICE = .3

def trim(x):
    env = np.convolve(np.abs(x), np.ones(220) / 220, 'same'); on = np.where(env > 0.012)[0]
    return x[max(0, on[0] - int(.03 * SR)):on[-1] + int(.09 * SR)] if len(on) else x

def say(text):
    short = len(text) <= 14 and ' ' not in text
    t = text if re.search(r'[.!?,:…]$', text) else text + '.'
    gap = np.zeros(int(.18 * SR), np.float32); scale = 1.22 if short else 1.1
    while True:
        chunks = []
        for c in voice.synthesize(t, SynthesisConfig(length_scale=scale, noise_scale=.5, noise_w_scale=.333)):
            a = np.frombuffer(c.audio_int16_bytes, np.int16).astype(np.float32) / 32768
            chunks += ([gap] if chunks else []) + [trim(a)]
        x = np.concatenate(chunks); y = x / max(1e-6, np.abs(x).max())
        voiced = (np.convolve(np.abs(y), np.ones(441) / 441, 'same') > .05).mean() * len(y) / SR
        if voiced >= MIN_VOICE or scale > 3: break
        scale *= 1.25                                               # дуже короткі звуки («u», «o») розтягуємо, щоб дитина розчула
    loud = x[np.abs(x) > .01]
    x = x * (10 ** (-17 / 20) / np.sqrt(np.mean(loud ** 2)))      # однакова гучність усіх фраз
    x = np.tanh(x * 1.0) * .98                                      # м'яке обмеження піків
    n = int(.012 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return np.concatenate([np.zeros(int(.03 * SR), np.float32), x, np.zeros(int(.06 * SR), np.float32)])

items = sorted(json.load(open(src, encoding='utf-8')).items())[part::parts]
for i, (cid, text) in enumerate(items):
    path = os.path.join(out, cid + '.mp3')
    if os.path.exists(path) and os.path.getsize(path) > 600: continue
    pcm = (np.clip(say(text), -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', '-write_xing', '1', path], input=pcm, check=True)
print('готово', part, len(items))
