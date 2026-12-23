import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Dome } from './Dome';
import lock from './locked.json';
registerRoot(() => (
  <Composition
    id="DomeStudy"
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={lock.seconds * 60}
    component={Dome}
  />
));
