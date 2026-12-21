import timing from './timing.json';
import { dialogue } from '../lamp/timeline';
import chair from './chair/script.json';
import sheets from './sheets/script.json';
import sorry from './sorry/script.json';
import dinner from './chair/sync.json';
import home from './sheets/sync.json';
import table from './sorry/sync.json';

function scene(script: (string | number)[][], sync: typeof dinner, excerpt: number, tears: number[]) {
  return {
    turns: dialogue(script, sync.starts),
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
