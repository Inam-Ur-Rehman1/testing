import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { Phone } from './Phone';
const Reel = () => <Phone frame={34 * 60 + useCurrentFrame()} />;
const Study = () => <Phone frame={useCurrentFrame()} />;
const settings = { width: 1080, height: 1920, fps: 60 };
registerRoot(() => (
  <>
    <Composition id="PhoneReel" component={Reel} durationInFrames={300} {...settings} />
    <Composition id="PhoneStudy" component={Study} durationInFrames={5400} {...settings} />
  </>
));
