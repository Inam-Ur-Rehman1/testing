import React from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {sampleFrame} from './timeline';
import {LeakyBucket} from './LeakyBucket';
const Reel = () => <LeakyBucket frame={sampleFrame(useCurrentFrame())}/>;
const Study = () => <LeakyBucket frame={useCurrentFrame()}/>;
const settings = {width:1080,height:1920,fps:60};
registerRoot(()=> <>
  <Composition id="BucketReel" component={Reel} durationInFrames={300} {...settings}/>
  <Composition id="BucketStudy" component={Study} durationInFrames={1200} {...settings}/>
</>);
