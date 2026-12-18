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
    for i,t in enumerate([1.54,3.27,6.54,10,11.3,13.24,14.55,15.61,16.05,19.95]):
        data=page.evaluate("t=>{paint(t,draw);return canvas.toDataURL('image/jpeg',.96)}",t)
        Path(f"qa{i}.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
    print(page.evaluate("""()=>{
      // Compare the selected job with its two untouched neighbors.
      const crop=(x,y,w,h)=>ctx.getImageData(2*x,2*y,2*w,2*h).data
      const dark=area=>area.reduce((n,v,i)=>n+Number(i%4===0 && v<100),0)
      paint(14.44,draw)
      const open=dark(crop(222,222,14,15))
      const pending=crop(286,245,178,132)
      paint(16.52,draw)
      if(dark(crop(222,222,14,15))<=open)throw Error('missing last stroke')
      if(dark(crop(65,725,410,102)))throw Error('payment shown before delivery')
      paint(19.2,draw)
      if(dark(crop(65,725,410,102))<2000)throw Error('no payment')
      const stillPending=crop(286,245,178,132)
      if(pending.some((v,i)=>v!==stillPending[i]))throw Error('other jobs changed')
      let count=0,last,hold
      const preview=document.createElement("canvas")
      preview.width=54;preview.height=96
      const small=preview.getContext("2d",{willReadFrequently:true})
      for(let i=0;i<1200;i++){
        const point=paint(i/60,draw)
        small.drawImage(canvas,0,0,54,96)
        const pixels=small.getImageData(0,0,54,96).data
        if(!pixels.some((v,j)=>j%4===0 && v<160)) throw Error('empty board '+i)
        if(point){
          const [x,y]=point
          if(!Number.isFinite(x+y)||x<0||y<0||x>1080||y>1920)throw Error('tip '+i)
          const ink=ctx.getImageData(x-3,y-3,7,7).data
          if(!ink.some((v,j)=>j%4===0 && v<125)) throw Error('floating marker '+i)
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
