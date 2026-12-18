"""Local review renderer. Requires Playwright, Chromium and FFmpeg."""
import base64, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-gpu'])
    page = browser.new_page()
    for file in ['board.js','pilot.js']:
        page.add_script_tag(path=root/file)
    def jpeg(t):
        return base64.b64decode(page.evaluate('frame',t))
    for i,t in enumerate([1.6,2.55,6.75,10.85,15.7,19.9]):
        Path(f'proof{i}.jpg').write_bytes(jpeg(t))
    with subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','board.mp4'],stdin=subprocess.PIPE) as proc:
        for i in range(1200):
            proc.stdin.write(jpeg(i/60))
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('encode failed')
    browser.close()
