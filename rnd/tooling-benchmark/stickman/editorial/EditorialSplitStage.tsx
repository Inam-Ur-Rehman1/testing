import React from 'react';

// Keep both actors centered within the Shorts action column, not the canvas.
export function EditorialSplitStage({left, right}: {left: React.ReactNode; right: React.ReactNode}) {
  return <>
    <defs>
      <clipPath id="left"><rect width="490" height="1920"/></clipPath>
      <clipPath id="right"><rect x="490" width="590" height="1920"/></clipPath>
    </defs>
    <g clipPath="url(#left)"><g transform="translate(295 0)">{left}</g></g>
    <g clipPath="url(#right)"><g transform="translate(685 0)">{right}</g></g>
    <rect x="484" width="12" height="1920" fill="#16131c"/>
  </>;
}
