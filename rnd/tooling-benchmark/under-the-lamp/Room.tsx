import React from "react";

export const Room = React.memo(function Room() {
  return <svg width="1080" height="1920" style={{position:"absolute"}}>
    <defs>
      <radialGradient id="lampLight" cx=".5" cy=".41" r=".58">
        <stop stopColor="#ffcd7b" stopOpacity=".58"/><stop offset=".53" stopColor="#e78b39" stopOpacity=".18"/>
        <stop offset="1" stopColor="#09080b" stopOpacity=".88"/>
      </radialGradient>
      <linearGradient id="brass">
        <stop stopColor="#9d672d"/><stop offset=".42" stopColor="#ffe0a3"/><stop offset="1" stopColor="#a26b35"/>
      </linearGradient>
      <linearGradient id="glass">
        <stop stopColor="#0d201b"/><stop offset=".36" stopColor="#487650"/><stop offset=".65" stopColor="#183d2a"/><stop offset="1" stopColor="#070f0a"/>
      </linearGradient>
      <linearGradient id="fade" x2="0" y2="1">
        <stop stopColor="#493321"/><stop offset=".34" stopColor="#131011"/><stop offset="1" stopColor="#08070a"/>
      </linearGradient>
      <pattern id="tiles" width="112" height="78" patternUnits="userSpaceOnUse">
        <rect width="112" height="78" fill="#43382a"/>
        <rect x="2" y="2" width="108" height="74" fill="#b89e78" rx="4"/>
        <path d="M6 70V6H105" stroke="#ead7ae" opacity=".32" fill="none" strokeWidth="3"/>
      </pattern>
      <filter id="dust"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" stitchTiles="stitch"/></filter>
      <pattern id="stain" width="210" height="210" patternUnits="userSpaceOnUse">
        <rect width="210" height="210" filter="url(#dust)"/>
      </pattern>
    </defs>
    <rect width="1080" height="1050" fill="#521d21"/>
    <rect y="468" width="1080" height="572" fill="url(#tiles)"/>
    <path d="M0 468H1080M0 1035H1080" stroke="#392922" strokeWidth="12"/>
    <rect y="1040" width="1080" height="880" fill="url(#fade)"/>
    {[72,126].map(y=><g transform={'translate(0 '+y+')'} key={y}>
      <path d="M0 0H1080" stroke="#161312" strokeWidth="33"/>
      <path d="M0 -7H1080" stroke="#564339" strokeWidth="5"/>
      {[124,798,985].map(x=><rect key={x} x={x} y="-23" width="22" height="46" fill="#241d18"/>)}
    </g>)}
    <rect width="1080" height="1220" fill="url(#stain)" opacity=".22"/>
    <rect width="1080" height="1260" fill="url(#lampLight)"/>
    <g transform="translate(963 420)" fill="#1d1915" stroke="#846041" strokeWidth="3">
      <rect x="-79" y="148" width="181" height="495" fill="#312722"/>
      {[160,310,460].map(y=><g key={y}><rect x="-69" y={y} width="160" height="137" rx="5"/><rect x="-23" y={y+29} width="67" height="15" rx="6"/></g>)}
      <path d="M-55 146L-23 129L-12 70H12L25 129L57 146Z"/>
      <circle r="97"/>
      {[0,120,240].map(v=><path transform={'rotate('+v+')'} key={v} d="M0 0Q-80 -65 -13 -85Q53 -83 0 0" fill="#61442f"/>)}
      {Array.from({length:12},(_,i)=><path key={i} d="M0 -96V96" transform={'rotate('+i*15+')'}/>)}
      <circle r="69" fill="none"/><circle r="19"/>
    </g>
    <path stroke="#100f0d" strokeWidth="9" d="M540 0V187"/>
    <path fill="url(#glass)" stroke="#857351" strokeWidth="3" d="M384 266Q391 225 475 205L493 161H587L605 205Q689 225 696 266Z"/>
    <ellipse cx="540" cy="266" rx="156" ry="19" fill="#ffc06e"/>
    <ellipse cx="540" cy="267" rx="127" ry="13" fill="#fff6cb"/>
    <path d="M400 273L107 1000H973L680 273Z" fill="#ffd890" opacity=".08"/>
    <rect x="337" y="341" width="406" height="108" fill="#351b12" rx="7"/>
    <rect x="337" y="331" width="406" height="108" fill="url(#brass)" stroke="#432c13" strokeWidth="6" rx="7"/>
    {[356,724].map(x=><circle key={x} cx={x} cy="383" r="6" fill="#513614"/>)}
    <text x="540" y="404" fontFamily="Georgia, serif" fontWeight="bold" textAnchor="middle" fontSize="61" fill="#2f1a10">CoachFlow</text>
    {[false,true].map(side=><g key={String(side)} transform={side?'translate(1080 0) scale(-1 1)':undefined}>
      <ellipse cx="275" cy="1127" rx="177" ry="18" opacity=".5"/>
      <path d="M162 1120L184 939L151 712L170 710L203 928H343L371 1120H350L326 951H203L181 1120Z" fill="#412719" stroke="#a5764f" strokeWidth="4"/>
      <rect x="166" y="924" width="199" height="26" rx="8" fill="#884d28" stroke="#381e15" strokeWidth="6"/>
    </g>)}
  </svg>;
});

export function Desk(){
  return <g>
    <path fill="#392317" stroke="#71432b" strokeWidth="4" d="M379 1137V892H701V1137H668V976H412V1137Z"/>
    <path fill="#ac7441" stroke="#4b2d19" strokeWidth="5" d="M346 904L390 850H690L734 904Z"/>
    <rect x="346" y="904" width="388" height="31" fill="#63351f"/>
    <rect x="346" y="904" width="388" height="31" fill="url(#stain)" opacity=".27"/>
    <path fill="#e9bc71" stroke="#694629" strokeWidth="3" d="M460 887L478 862L589 858L610 882Z"/>
    <path stroke="#fff0cf" strokeWidth="4" d="M468 882L599 877"/>
    <path d="M362 911h68m9 0h21m110 0h120m-180 11h-41m173-3h78" stroke="#ac7748" strokeWidth="3"/>
  </g>;
}
