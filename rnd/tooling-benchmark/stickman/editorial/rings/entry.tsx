import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { sampleStart } from '../lamp/timeline';
import { Lamp } from './Rings';
const Reel = () => <Lamp frame={sampleStart + useCurrentFrame()} />;
const Study = () => <Lamp frame={useCurrentFrame()} />;
const settings = { width: 1080, height: 1920, fps: 60 };
registerRoot(() => (
  <>
    <Composition id="RingsReel" component={Reel} durationInFrames={300} {...settings} />
    <Composition id="RingsStudy" component={Study} durationInFrames={5400} {...settings} />
  </>
));
