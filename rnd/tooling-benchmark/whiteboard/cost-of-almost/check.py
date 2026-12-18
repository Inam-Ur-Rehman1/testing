"""Inspect every frame on the same Canvas renderer used by Remotion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64

root = Path(__file__).parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--disable-gpu"])
    page = browser.new_page()
    for script in [root.parent/"engine/board.js", root/"story.js"]:
        page.add_script_tag(content=script.read_text().replace("export ", ""))
    page.evaluate("""() => {
      window.canvas=document.createElement('canvas')
      window.ctx=canvas.getContext('2d',{willReadFrequently:true})
      window.paint=createBoard(canvas)
    }""")
    for i,t in enumerate([0.9,3.3,6.84,9.9,11,13.29,15.55,16.8,18.4,19.95]):
        data=page.evaluate("t=>{paint(t,draw);return canvas.toDataURL('image/jpeg',.96)}",t)
        Path(f"qa{i}.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
    print(page.evaluate("""()=>{
      let count=0,last,hold
      for(let i=0;i<1200;i++){
        const point=paint(i/60,draw)
        if(point){
          const [x,y]=point
          if(!Number.isFinite(x+y)||x<0||y<0||x>1080||y>1920)throw Error('tip '+i)
          count++
        }
        const view=camera(i/60,moves)
        if(last && Math.hypot(view.x-last.x,view.y-last.y)>15)throw Error('cut '+i)
        last=view
        if(i>=1152){
          const image=canvas.toDataURL('image/jpeg',.95)
          if(point || (hold && image!==hold))throw Error('hold '+i)
          hold=image
        }
      }
      return {frames:1200,markerFrames:count,hold:48}
    }"""))
    browser.close()
