"""Check the marker and ankle positions across the complete pilot."""

from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-gpu'])
    page = browser.new_page()
    for file in ['board.js','pilot.js']:
        page.add_script_tag(path=root/file)
    # Check the camera path in board units and the visible ink at each landing.
    assert page.evaluate("""() => {
      let prev=camera(0);
      for(let i=1;i<1200;i++){
        const v=camera(i/60);
        // Cubic smoothstep peaks at 1.5 times the mean speed.
        const maxStep = 1.5 * Math.hypot(190,660) / (1.23*60);
        if(Math.hypot(v.x-prev.x,v.y-prev.y)>maxStep) return false;
        prev=v;
      }
      for(const [time,x,y,w,h] of [[5,0,280,65,390],[9,80,0,390,125],
                                  [19.9,200,40,320,80],[19.9,466,155,74,450]]){
        frame(time);
        const pixels=c.getImageData(2*x,2*y,2*w,2*h).data;
        let inkCount=0;
        for(let i=0;i<pixels.length;i+=4) if(pixels[i]<100)inkCount++;
        if(inkCount<1000) return false;
      }
      return true;
    }""")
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
    assert result["shoes"] == 808 and result["tips"] > 0, result
    print(result)
