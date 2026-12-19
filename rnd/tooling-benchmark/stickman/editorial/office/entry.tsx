import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { sampleFrame } from './timeline';
import { BestWorker } from './BestWorker';
const Reel = () => <BestWorker frame={sampleFrame(useCurrentFrame())} />;
const Study = () => <BestWorker frame={useCurrentFrame()} />;
const settings = { width: 1080, height: 1920, fps: 60 };
registerRoot(() => (
  <>
    <Composition id="OfficeReel" component={Reel} durationInFrames={300} {...settings} />
    <Composition id="OfficeStudy" component={Study} durationInFrames={1200} {...settings} />
  </>
));
