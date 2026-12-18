import React, {useLayoutEffect, useRef} from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {createBoard} from '../engine/board';
import {draw} from './story';

const Almost = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<ReturnType<typeof createBoard> | null>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    paint.current ??= createBoard(canvas.current!);
    paint.current(frame / 60, draw);
  }, [frame]);
  return <canvas ref={canvas} width={1080} height={1920}/>;
};
registerRoot(() => <Composition id="CostOfAlmost" component={Almost}
  durationInFrames={1200} width={1080} height={1920} fps={60}/>);
