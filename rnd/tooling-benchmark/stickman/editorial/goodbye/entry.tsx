import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Goodbye } from './Goodbye';
import lock from './locked.json';
registerRoot(() => (
  <Composition
    id="GoodbyeStudy"
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={lock.seconds * 60}
    component={Goodbye}
  />
));
