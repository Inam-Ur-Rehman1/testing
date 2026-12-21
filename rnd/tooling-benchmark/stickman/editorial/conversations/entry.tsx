import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { stories } from './stories';
import { Scene } from './Scene';

const format = { width: 1080, height: 1920, fps: 60 };
const shots = (Object.keys(stories) as (keyof typeof stories)[]).map(story => {
  const { mouth, sample } = stories[story];
  const Study = () => <Scene frame={useCurrentFrame()} story={story} />;
  const Reel = () => <Scene frame={sample + useCurrentFrame()} story={story} />;
  return (
    <React.Fragment key={story}>
      <Composition id={story+'Study'} component={Study} durationInFrames={mouth.length} {...format} />
      <Composition id={story+'Reel'} component={Reel} durationInFrames={300} {...format} />
    </React.Fragment>
  );
});
registerRoot(() => <>{shots}</>);
