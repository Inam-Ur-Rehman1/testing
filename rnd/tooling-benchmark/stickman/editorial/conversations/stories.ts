import timing from './timing.json';
import { lockedDialogue } from '../lamp/timeline';
import chair from './chair/locked.json';
import sheets from './sheets/locked.json';
import sorry from './sorry/locked.json';
import dinner from './chair/sync.json';
import home from './sheets/sync.json';
import table from './sorry/sync.json';

function scene(script: typeof chair, sync: typeof dinner, excerpt: number, tears: number[]) {
  return {
    turns: lockedDialogue(script, sync.starts),
    mouth: sync.mouth,
    sample: excerpt * 60,
    tears: tears.map(s => s * 60),
  };
}

export const stories = {
  Chair: scene(chair, dinner, timing.Chair.sample, timing.Chair.tears),
  Sheets: scene(sheets, home, timing.Sheets.sample, timing.Sheets.tears),
  Sorry: scene(sorry, table, timing.Sorry.sample, timing.Sorry.tears),
};
