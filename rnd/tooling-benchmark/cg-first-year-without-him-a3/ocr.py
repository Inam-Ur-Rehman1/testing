import sys,subprocess as sp,os
sys.argv=['film.py','unused.png','0']
exec(open('film.py').read().split('if len(sys.argv)>2:')[0])
indices=[round(60*(v[0]+.20)) for v in phrases]
vf="select='"+'+'.join('eq(n,%d)'%f for f in indices)+"',crop=780:150:100:1220,negate"
raw=sp.check_output(['ffmpeg','-v','error','-threads','2','-i','cg-first-year-without-him-a3.mp4','-vf',vf,'-fps_mode','vfr','-pix_fmt','gray','-f','rawvideo','-'])
os.environ['OMP_THREAD_LIMIT']='1'
for i,(_,rows,_) in enumerate(phrases):
    size=780*150
    txt=sp.check_output(['tesseract','stdin','stdout','--psm','6'],input=b'P5\n780 150\n255\n'+raw[i*size:i*size+size]).decode().strip().replace('\n',' ')
    actual=' '.join(' '.join(row) for row in rows)
    if txt!=actual:print(i,actual,txt)
print(len(phrases),'cards')
