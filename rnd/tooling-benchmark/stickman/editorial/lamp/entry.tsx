import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { sampleStart } from './timeline';
import { Lamp } from './Lamp';
const Reel = () => <Lamp frame={sampleStart + useCurrentFrame()} />;
const Study = () => <Lamp frame={useCurrentFrame()} />;
const settings = { width: 1080, height: 1920, fps: 60 };
registerRoot(() => (
  <>
    <Composition id="LampReel" component={Reel} durationInFrames={300} {...settings} />
    <Composition id="LampStudy" component={Study} durationInFrames={6240} {...settings} />
  </>
));
