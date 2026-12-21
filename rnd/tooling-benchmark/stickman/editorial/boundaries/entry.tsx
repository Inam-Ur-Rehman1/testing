import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { darkLamp } from '../../../../../src/templates/race/DarkLamp';
import type { RaceSpec } from '../../../../../src/templates/race/spec';
import lock from './locked.json';
import sync from './sync.json';
import timing from './timing.json';

const voiceover = lock.scenes.map((scene, index) => {
  const { start, speaker, acts } = scene;
  const duration_sec = timing[index].dur;
  const cues = sync.starts[index].map(frame => frame / 60 - start);
  const words = scene.tts_text.split(/\s+/).map((word, j) => {
    const offset = cues[j];
    return [word, offset, Math.min(offset + 0.42, cues[j + 1] ?? duration_sec)];
  });
  return {
    at: timing[index].at, dur: duration_sec, speaker, acts, words,
    text: scene.tts_text, caption: scene.caption_text,
    caption_words: scene.caption_text.split(/\s+/).map((word, j) => [word, cues[j]]),
  };
});
const race = { set: 'option7', cup: lock.cup, sips: lock.sips, seconds: lock.seconds,
  voiceover, accent: ['silence', 'safe', 'limits', 'light'] } as unknown as RaceSpec;

// Picture only. The matched FLAC already contains both contact effects.
const Study = () => (
  <div className="account-four">
    <style>{'.account-four > div > div {top:1280px!important;left:100px!important;width:790px!important;font-size:48px!important}'}</style>
    <darkLamp.Scene race={race} />
  </div>
);
registerRoot(() => <Composition id="BoundariesStudy" component={Study} durationInFrames={lock.seconds * 60}
  width={1080} height={1920} fps={60} />);
