import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Advice } from './Advice';
import lock from './locked.json';
registerRoot(() => (
  <Composition
    id="AdviceStudy"
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={lock.seconds * 60}
    component={Advice}
  />
));
