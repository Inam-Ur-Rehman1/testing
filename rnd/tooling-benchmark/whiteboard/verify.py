"""Check the marker and ankle positions across the complete pilot."""

from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-gpu'])
    page = browser.new_page()
    for file in ['board.js','pilot.js']:
        page.add_script_tag(path=root/file)
    # Verify the 48-frame hold before video compression.
    assert page.evaluate("""() => {
      const end = frame(1199/60);
      for (let i = 1152; i < 1200; i++) {
        if (frame(i/60) !== end || pen) return false;
      }
      return frame(1151/60) !== end;
    }""")
    result = page.evaluate("""()=>{
      let frames=0, shoes=0, tips=0, ankle;
      const orig=stroke, paint=fill;
      stroke=(d,...args)=>{
        if(d.startsWith("M-12 -143L")){
          const p=path(d);const a=p.svg.getPointAtLength(p.len);
          ankle=new DOMPoint(a.x,a.y).matrixTransform(c.getTransform())
        }
        orig(d,...args)
      };
      fill=(d,color)=>{
        if(d.startsWith('M-9 4L-8')){
          const m=c.getTransform();
          if(Math.hypot(m.e-ankle.x,m.f-ankle.y)>.01)throw Error('ankle '+t);
          shoes++
        }
        paint(d,color)
      };
      canvas.toDataURL=()=>',';
      marker=(x,y)=>{
        const rgba=c.getImageData(x-3,y-3,7,7).data;
        if(!rgba.some((v,i)=>i%4===3&&v>0))throw Error('floating '+t);
        tips++
      };
      for(let i=0;i<1200;i++){
        frame(i/60);frames++;
        if(pen&&[[2.28,3.14],[6.57,7.34],[10.8,11.67],[15.28,16.24],[19.19,20]].some(([a,b])=>a<t&&t<b))throw Error('idle '+t)
      }
      return {frames,shoes,tips}
    }""")
    assert result["shoes"] == 358 and result["tips"] > 0, result
    print(result)
