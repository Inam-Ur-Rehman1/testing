import React from 'react';

export function Camera({x,y,zoom,children}: React.PropsWithChildren<{
  x: number; y: number; zoom: number;
}>) {
  return <g transform={`translate(${x} ${y}) scale(${zoom}) translate(${-x} ${-y})`}>{children}</g>;
}
