"""Score dry Kokoro speech with the pinned CoachFlow recording, then add the sip."""
import hashlib
import subprocess

import numpy as np
from mix_sips import decode, mix, windows

SHA = '436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730'


def master(voice, lock, music, out):
    if hashlib.sha256(music.read_bytes()).hexdigest() != SHA:
        raise ValueError('Expected CoachFlow Official.mp3')
    track = decode(music, 2)
    n = 2 * len(voice)
    if n > len(track):
        fade = np.linspace(0, 1, 48000)[:, None]
        bridge = track[-48000:] * (1 - fade) + track[:48000] * fade
        track = np.concatenate([track[:-48000], bridge, track[48000:]])
    track = track[:n].astype('<f4', copy=False)
    assert track.shape == (n, 2)
    # Smooth per-frame gain around dialogue and equalise the recording over each phrase.
    energy = np.mean(track.reshape(-1, 800, 2)**2, axis=(1, 2))
    rms = np.sqrt(np.convolve(energy, np.ones(120)/120, mode='same'))
    gain = np.full(len(rms), .014)
    for s in lock['scenes']:
        a = s['start_frame']
        gain[max(0, a-5):a+s['speech_frames']+4] = .0095
    gain = np.convolve(gain, np.ones(17)/17, mode='same') / np.maximum(rms, .035)
    gain[:21] *= np.linspace(0, 1, 21)
    gain[-60:] *= np.linspace(1, 0, 60)
    track *= np.interp(np.arange(n)/800, np.arange(len(gain)), gain)[:, None]
    raw = subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1',
        '-i','-','-ar','48000','-f','f32le','-'], input=voice.astype('f').tobytes())
    track += np.frombuffer(raw, 'f')[:, None]
    source = out/'bed.flac'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i','-',
        '-af','acompressor=threshold=0.10:ratio=3:attack=4:release=90:makeup=2,alimiter=limit=0.40:level=false:latency=true',
        '-sample_fmt','s16',source],input=track.tobytes(),check=True)
    windows[lock['id']] = lock['sips']
    mix(lock['id'],source,out/(lock['id']+'.flac'))
