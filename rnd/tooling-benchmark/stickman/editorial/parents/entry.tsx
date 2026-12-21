import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { sampleStart } from '../lamp/timeline';
import { Lamp } from './Parents';
const Reel = () => <Lamp frame={sampleStart + useCurrentFrame()} />;
const Study = () => <Lamp frame={useCurrentFrame()} />;
const settings = { width: 1080, height: 1920, fps: 60 };
registerRoot(() => (
  <>
    <Composition id="ParentsReel" component={Reel} durationInFrames={300} {...settings} />
    <Composition id="ParentsStudy" component={Study} durationInFrames={8760} {...settings} />
  </>
));
