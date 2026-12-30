#!/usr/bin/env python3
"""Swipe Left to Survive sound effects. Layered from SFX Kit by Wyzowl (npm @fastmotion/sfx 0.7.0, sounds are CC0 1.0: free to use, no credit needed).
    npm pack @fastmotion/sfx && tar xzf fastmotion-sfx-*.tgz
    python3 tools/audio/build_sfx.py package/sounds assets/audio/sfx        needs numpy and ffmpeg"""
import sys, glob, os, subprocess, wave
import numpy as np
SRC, OUT = sys.argv[1:3]; R = 44100
F = {os.path.basename(f)[:-5]: f for f in glob.glob(SRC + '/**/*.flac', recursive=True)}
def S(name, rate=1., db=0., at=0., dur=0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', F[name], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = x / (abs(x).max() + 1e-9); x = x[max(0, np.argmax(abs(x) > .03) - 30):]          # no silence before the sound
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    if dur and len(x) > dur * R: n = int(dur * R); x = x[:n] * np.clip((n - np.arange(n)) / (n * .5), 0, 1) ** 1.5
    return np.r_[np.zeros(int(at * R)), x * 10 ** (db / 20)]
def save(name, *layers, rms=-16., peak=.89):
    x = np.zeros(max(map(len, layers)))
    for l in layers: x[:len(l)] += l
    w = min(len(x), int(.25 * R)); loud = max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, max(1, len(x) - w + 1), 1000))
    x = x * 10 ** (rms / 20) / loud; x = np.tanh(x / peak) * peak if abs(x).max() > peak else x
    e = np.nonzero(abs(x) > 10 ** (-56 / 20))[0][-1] + 1; x = x[:e]; n = min(e, 400); x[-n:] *= np.linspace(1, 0, n)
    with wave.open(f'{OUT}/{name}.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((x * 32767).astype('<i2').tobytes())
    print(f'{name:13s}{len(x) / R:5.2f}s  peak {abs(x).max():.2f}')
save('click', S('click-tap-medium', 1, 0), S('pop-small-in', 1.1, -5), rms=-23)
save('swipe', S('swipe-fast-firm', 1, 0), S('swish-soft', 1.2, -8), rms=-20)
save('notification', S('notification-message-in-clear', 1, 0), S('pop-small-bubble', 1.1, -9), rms=-18)                     # a LoveLoop message
save('match', S('pop-medium-bubble', 1, -5), S('notification-success-sparkle', 1, 0, .05), S('shimmer-medium-sparkle', 1, -9, .18), rms=-17)   # IT'S A MATCH
save('levelup', S('notification-success-fanfare', 1, 0), S('shimmer-short-bright', 1, -10, .22), rms=-17)
save('attack', S('swish-medium', 1.05, -3), S('impact-medium-firm', 1.1, 0, .07), S('pop-large-out', .9, -6, .07), rms=-16)   # unhinged, not violent
save('damage', S('impact-medium-soft', 1, 0), S('notification-failure-wobble', 1.1, -7, .06, .4), rms=-17)                     # a thump, then a sad little wobble
save('special', S('appear-poof', 1, 0), S('digital-signal-drop', 1, -9, .12), rms=-18)                                        # GHOSTED: poof, he's gone
