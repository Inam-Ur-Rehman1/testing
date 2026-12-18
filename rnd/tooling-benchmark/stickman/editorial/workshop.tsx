import React from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {ApplauseTrap} from './ApplauseTrap';
import {sampleFrame, duration} from './applause';

const Sample = () => <ApplauseTrap frame={sampleFrame(useCurrentFrame())}/>;
const Study = () => <ApplauseTrap frame={useCurrentFrame()}/>;
const settings = {width:1080, height:1920, fps:60};
registerRoot(() => <>
  <Composition id="TrapSample" component={Sample} durationInFrames={300} {...settings}/>
  <Composition id="TrapStudy" component={Study} durationInFrames={duration} {...settings}/>
</>);
