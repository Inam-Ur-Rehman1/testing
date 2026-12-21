import React from 'react';

const range = (n: number) => Array.from({length:n}, (_,i)=>i);
export function Room() {
  return <>
    <defs>
      <linearGradient id="oak" x2="0" y2="1">
        <stop stopColor="#aa6a3e"/><stop offset="1" stopColor="#412118"/>
      </linearGradient>
      <linearGradient id="brass" x2=".84" y2="1">
        <stop stopColor="#7b491f"/><stop offset=".38" stopColor="#ffdf94"/>
        <stop offset=".66" stopColor="#cc8941"/><stop offset="1" stopColor="#ffe3a2"/>
      </linearGradient>
      <linearGradient id="green">
        <stop stopColor="#041911"/><stop offset=".27" stopColor="#437b54"/>
        <stop offset=".43" stopColor="#235439"/><stop offset=".88" stopColor="#092117"/>
        <stop offset="1" stopColor="#52815b"/>
      </linearGradient>
      <radialGradient id="shade" cx=".46" cy=".42" r=".55">
        <stop stopColor="#ffc981" stopOpacity=".18"/><stop offset=".37" stopColor="#28111c" stopOpacity=".14"/>
        <stop offset=".72" stopColor="#0c0912" stopOpacity=".74"/><stop offset="1" stopColor="#07070c"/>
      </radialGradient>
      <radialGradient id="pool">
        <stop stopColor="#fff0ac" stopOpacity=".87"/><stop offset="1" stopColor="#ffbd69" stopOpacity="0"/>
      </radialGradient>
      <pattern id="ceramic" width="106" height="94" patternUnits="userSpaceOnUse">
        <rect width="106" height="94" fill="#705641"/>
        <rect x="2" y="2" width="102" height="90" rx="4" fill="#d6ba91"/>
        <path d="M4 88V5H101" fill="none" stroke="#fff2c8" strokeWidth="3" opacity=".5"/>
      </pattern>
      <filter id="patina" x="0" y="0" width="100%" height="100%">
        <feTurbulence baseFrequency=".045" numOctaves="3" seed="42" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <pattern id="grain" width="176" height="176" patternUnits="userSpaceOnUse">
        <rect width="176" height="176" filter="url(#patina)"/>
      </pattern>
    </defs>
    <rect width="1080" height="1920" fill="#540f21"/>
    <rect y="564" width="1080" height="517" fill="url(#ceramic)"/>
    <path d="M0 561H1080" stroke="#7f5d39" strokeWidth="13"/>
    <path d="M0 557H1080" stroke="#e5bb87" strokeWidth="3"/>
    <rect y="1081" width="1080" height="839" fill="#453128"/>
    <rect width="1080" height="1920" fill="url(#grain)" opacity=".27"/>
    {['M-20 112H320Q350 112 350 82V-30','M92 -20V390Q92 428 55 428H-10','M800 -20V204Q800 248 843 248H1100','M855 -10V166Q855 194 890 194H1100'].map(d=>
      <g key={d} fill="none">{['#160e12','#664137','#b48058'].map((c,i)=>
        <path key={c} d={d} stroke={c} strokeWidth={[36,27,5][i]} transform={i===2?'translate(-6 -6)':undefined}/>)}</g>)}
    {[80,154,326].map(y=><rect key={y} x="69" y={y} width="46" height="24" rx="4" fill="#996744" stroke="#342121" strokeWidth="6"/>)}
    <g transform="translate(852 700)">
      <rect width="211" height="396" fill="#343d35" stroke="#171915" strokeWidth="10"/>
      {range(3).map(i=><g key={i} transform={`translate(9 ${9+i*127})`}>
        <rect width="193" height="117" fill="#657063" stroke="#222" strokeWidth="6"/>
        <rect x="66" y="18" width="62" height="24" fill="#d5b779" stroke="#47352a" strokeWidth="5"/>
        <path d="M58 65V77H138V65" fill="none" stroke="#231d1a" strokeWidth="9"/>
      </g>)}
      <path d="M40 -5H160L115 -36L108 -146H94L83 -36Z" fill="#395846" stroke="#201c19" strokeWidth="7"/>
      <g transform="translate(100 -154)">
        {range(4).map(i=><path key={i} transform={`rotate(${i*90})`} d="M0 0Q-88 -41 -36 -79Q38 -96 0 0" fill="#34483e" stroke="#a18560" strokeWidth="3"/>)}
        {range(20).map(i=><path key={i} transform={`rotate(${i*18})`} d="M0 0L0 -101" stroke="#302522" strokeWidth="3"/>)}
        {[22,58,94,103].map(r=><circle key={r} r={r} stroke="#241d19" fill={r===22?'#b38a51':'none'} strokeWidth="5"/>)}
      </g>
    </g>
    <rect width="1080" height="1920" fill="url(#shade)"/>
    <ellipse cx="490" cy="1120" rx="496" ry="146" fill="url(#pool)" opacity=".44"/>
    <path d="M381 300L24 1100H956L599 300Z" fill="#ffce78" opacity=".09"/>
    <path d="M490 0V218" stroke="#100e0c" strokeWidth="12"/>
    <path d="M369 298Q379 243 458 230L465 200H515L522 230Q601 243 611 298Z" fill="url(#green)" stroke="#100e0b" strokeWidth="5"/>
    <ellipse cx="490" cy="299" rx="122" ry="16" fill="#ffdb8b" stroke="#122e1b" strokeWidth="9"/>
    <ellipse cx="490" cy="320" rx="244" ry="150" fill="url(#pool)"/>
    <ellipse cx="490" cy="309" rx="33" ry="22" fill="#fffce0"/>
    <g transform="translate(295 395)">
      <rect x="-8" y="-3" width="406" height="106" rx="10" fill="#271615"/>
      <rect width="390" height="91" rx="6" fill="url(#brass)"/>
      <rect x="7" y="7" width="376" height="77" rx="4" fill="none" stroke="#6a431e" strokeWidth="3"/>
      {[21,369].map(x=><circle key={x} cx={x} cy="46" r="6" fill="#57371b"/>)}
      <text x="195" y="65" textAnchor="middle" fontFamily="DejaVu Sans" fontWeight="bold" fontSize="53" fill="#321b12">CoachFlow</text>
    </g>
  </>;
}

export function Desk() {
  return <g strokeLinejoin="round">
    <ellipse cx="490" cy="1146" rx="383" ry="34" fill="#100b0b" opacity=".75"/>
    {[324,616].map(x=><path key={x} d={`M${x} 888v241h39V888Z`} fill="url(#oak)" stroke="#211714" strokeWidth="6"/>)}
    <rect x="319" y="916" width="342" height="90" fill="url(#oak)" stroke="#2f1913" strokeWidth="9"/>
    <path d="M297 899L334 855H646L683 899V930H297Z" fill="url(#oak)" stroke="#321e16" strokeWidth="6"/>
    <path d="M297 899H683" stroke="#e3ad72" strokeWidth="5"/>
    {range(21).map(i=><path key={i} d={`M${317+(i*113)%305} ${901+(i*13)%23}l${6+(i*17)%46} -2`} stroke="#f1bd79" strokeWidth="2" opacity=".45"/>)}
    <path d="M385 889L409 859L480 856L491 862L536 860L520 893Z" fill="#ca944a" stroke="#55381e" strokeWidth="3"/>
    <path d="M396 885L414 865L529 866L519 889Z" fill="#fff0cb"/>
    <path d="M389 886L416 870L535 870L516 895Z" fill="#e3b365"/>
  </g>;
}
