"""Build the Account 1 master locally. No uploads, production state or API calls."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p/'public/voiceovers').is_dir() and (p/'scripts/upload_meta.py').exists())
SLUG = 'cg-parents-stayed-a1'
RATE = 48000
SECONDS = json.loads((HERE/'timeline.json').read_text())['seconds']
FRAMES = SECONDS * 60


def run(*args):
    subprocess.run(list(map(str, args)), cwd=ROOT, check=True)


def capture(*args):
    return subprocess.check_output(list(map(str, args)), cwd=ROOT, text=True)


def ff(*args):
    result = subprocess.run(
        ['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-xerror', *map(str, args)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-3000:])
    return result.stderr


def measure(*args):
    log = ff(*args, '-vn', '-af', 'loudnorm=I=-14:TP=-2.6:LRA=8:print_format=json',
             '-f', 'null', '-')
    return json.JSONDecoder().raw_decode(log[log.rindex('{'):])[0]


def require(value, reason):
    if not value:
        raise ValueError(reason)


def mix(work):
    run('node', HERE / 'sound.mjs', work)
    raw = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', work / 'mix.f32']
    scan = measure(*raw)
    params = ':'.join(f'measured_{k}={scan["input_" + k.lower()]}' for k in ('I', 'TP', 'LRA', 'thresh'))
    base = work / 'normalized.wav'
    filt = f'loudnorm=I=-14:TP=-2.6:LRA=8:{params}:offset={scan["target_offset"]}:linear=true'
    ff(*raw, '-af', filt, '-ar', RATE, '-c:a', 'pcm_f32le', base)
    gain = 0.0
    for n in range(4):
        track = work / f'track-{n}.m4a'
        ff('-i', base, '-af', f'volume={gain}dB,apad,atrim=end_sample={SECONDS*RATE}',
           '-c:a', 'aac', '-b:a', '256k', '-ar', RATE, track)
        stats = measure('-i', track)
        delta = -14 - float(stats['input_i'])
        if abs(delta) <= .05 and float(stats['input_tp']) <= -2.0:
            return track
        gain += delta
    raise ValueError(f'Encoded loudness or peak outside target {stats}')


def check(master, review):
    probe = json.loads(capture('ffprobe', '-v', 'error', '-count_frames', '-show_streams',
                               '-of', 'json', master))
    video, audio = probe['streams']
    for field, expected in dict(width=1080, height=1920, pix_fmt='yuv420p', color_space='bt709',
                                color_transfer='bt709', color_primaries='bt709', codec_name='h264',
                                avg_frame_rate='60/1', r_frame_rate='60/1',
                                nb_read_frames=str(FRAMES)).items():
        require(video.get(field) == expected, (field, video.get(field)))
    for stream in (video, audio):
        require(abs(float(stream['duration']) - SECONDS) < .001 and
                abs(float(stream['start_time'])) < .001, 'stream timing')
    require(audio['codec_name'] == 'aac' and audio['sample_rate'] == '48000', 'audio format')
    timestamps = capture('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_frames',
                         '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'csv=p=0', master)
    times = [float(x.split(',')[0]) for x in timestamps.splitlines() if re.match(r'^\d+\.', x)]
    require(len(times) == FRAMES and all(abs(t-i/60) < .00001 for i, t in enumerate(times)), 'CFR')
    log = ff('-i', master, '-vf', 'blackdetect=d=0.015:pix_th=0.04,freezedetect=n=-65dB:d=0.6',
             '-af', 'silencedetect=n=-59dB:d=0.75', '-f', 'null', '-')
    (review / 'decode.log').write_text(log)
    require(not re.search('black_start|freeze_start|silence_start', log), 'inspect decode.log')
    stats = measure('-i', master)
    require(abs(float(stats['input_i']) + 14) <= .05 and float(stats['input_tp']) <= -2, stats)
    (review / 'probe.json').write_text(json.dumps(dict(probe=probe, loudness=stats), indent=2))
    # One static camera. Inspect speaker handoffs and tear starts at +/-3 frames as well.
    lines = json.loads((HERE / 'dialogue.json').read_text())
    beats = [line['at'] + line['words'][0][1] for line in lines] + [lines[12]['at'] + 1.1, lines[14]['at']]
    frames = sorted({round(t*60)+d for t in beats for d in (-3, 0, 3)})
    select = '+'.join(f'eq(n\\,{n})' for n in frames)
    (review / 'handoffs.json').write_text(json.dumps(frames))
    for key, source in [('seconds', 'fps=1:start_time=0'), ('handoffs', 'select=' + select)]:
        run('ffmpeg', '-v', 'error', '-i', master, '-an', '-vf',
            source + ',scale=360:640:flags=lanczos,tile=4x3:padding=2',
            '-fps_mode', 'vfr', review / (key+'-%02d.png'))
        require(len(list(review.glob(key+'-*.png'))) == ((SECONDS if key=='seconds' else len(frames))+11)//12, key+' sheet count')


def main():
    out = Path(sys.argv[1]).resolve()
    require(not out.exists(), 'Choose a new empty output location')
    work, review = out / 'work', out / 'review'
    run('node', HERE / 'check.mjs')
    run('npx', '--no-install', 'tsc', '--noEmit', '-p', HERE)
    sys.path.insert(0, str(ROOT / 'scripts'))
    import upload_meta
    sidecar = HERE / (SLUG+'.json')
    problems = upload_meta.validate_race_clean(json.loads(sidecar.read_text()))
    social = upload_meta.social_txt(json.loads(sidecar.read_text()))
    problems.extend(upload_meta.social_txt_failures(social))
    require(not problems, problems)
    work.mkdir(parents=True)
    review.mkdir()
    track = mix(work)
    picture = work / 'picture.mp4'
    run('npx', '--no-install', 'remotion', 'render', HERE / 'index.tsx', 'ParentsStayed', picture,
        '--props='+str(work/'levels.json'), '--codec=h264', '--pixel-format=yuv420p', '--muted',
        '--color-space=bt709', '--crf=16', '--image-format=png', '--concurrency=1', '--timeout=120000')
    master = work / (SLUG+'.mp4')
    ff('-i', picture, '-i', track, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags',
       '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
       '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
       master)
    check(master, review)
    pair = out / 'for-dot-1'
    pair.mkdir()
    master.rename(pair / master.name)
    shutil.copyfile(sidecar, pair / sidecar.name)
    (pair / (SLUG + ".txt")).write_text(social, encoding="utf-8")
    rows = []
    for file in sorted(pair.iterdir()):
        with file.open('rb') as f:
            digest = hashlib.file_digest(f, 'sha256').hexdigest()
        rows.append(dict(name=file.name, size=file.stat().st_size, sha256=digest))
    (review / 'checksums.json').write_text(json.dumps(rows, indent=2))
    print('Automated checks passed. Pending Dot 1 review.', rows)


if __name__ == '__main__':
    main()
