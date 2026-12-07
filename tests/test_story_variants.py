"""Variant contract: every hazard keeps its material ledger and every prop has an explicit meaning."""
import json
from pathlib import Path
import subprocess
import unittest

ROOT=Path(__file__).resolve().parent.parent
MODULE=(ROOT/'src/templates/stories/story.ts').as_uri()

def probe(js):
    code=f"import * as s from '{MODULE}';\n"+js
    return json.loads(subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',code],capture_output=True,text=True,check=True).stdout)

class StoryVariantTests(unittest.TestCase):
    def test_every_material_ledger_at_every_frame(self):
        rows=probe("console.log(JSON.stringify(s.MEDIA.map(m=>({m,frames:Array.from({length:1159},(_,i)=>s.chamberState(i/60,m))}))))")
        for row in rows:
            for state in row['frames']:
                initial=0 if row['m']=='closing-walls' else 720*42
                self.assertAlmostEqual(initial+state['inlet']-state['drained'],state['stored'])
                self.assertGreaterEqual(state['stored'],0)
                self.assertGreaterEqual(state['surface'],480)
                self.assertGreaterEqual(state['ceilingY'],480)
                self.assertLessEqual(state['ceilingY'],830)
                self.assertEqual(state['parts']['leftGripAttached']+state['parts']['leftGripLoose'],1)
            self.assertEqual(row['frames'][-1]['stored'],0)
            self.assertEqual(row['frames'][-1]['ceilingY'],480)
            self.assertEqual(row['frames'][-1]['wallOffset'],0)

    def test_cast_changes_visible_name_and_color(self):
        data=probe("const o=s.storyOptions({palette:'mint',cast:[{role:'hero',name:'COURAGE',color:'#abcdef'}]}); console.log(JSON.stringify([s.storyActor(o,'hero','PERSISTENCE',0),s.storyActor(o,'rage','RAGE',2)]))")
        self.assertEqual(data[0],{'name':'COURAGE','color':'#abcdef'})
        self.assertEqual(data[1],{'name':'RAGE','color':'#a5b4fc'})

    def test_unknown_or_ambiguous_inputs_fail_instead_of_aliasing(self):
        failures=probe("console.log(JSON.stringify([{setting:'firefighter'},{medium:'lava'},{mechanism:'magic'},{palette:'missing'},{cast:[{role:'hero',name:'A'},{role:'hero',name:'B'}]},{cast:[{role:'hero',name:'THIS NAME IS FAR TOO LONG'}]},{cast:[{role:'hero',name:'CALM',color:'url(secret)'}]}].map(o=>{try{s.storyOptions(o);return false}catch{return true}})))")
        self.assertTrue(all(failures))

    def test_day_cards_hold_for_silent_phone_readability(self):
        self.assertEqual(probe("console.log(JSON.stringify([0,4.2,8.9,9,13.9,16.6,19.28].map(s.montageDay)))"),[1,30,30,100,100,365,365])

    def test_fixture_covers_all_real_geometry_combinations(self):
        rows=json.loads((ROOT/'examples/v4-story-variants.json').read_text())['videos']
        self.assertEqual(len(rows),12)
        self.assertEqual({v['story']['setting'] for v in rows[:3]},{'observatory','radio-station','greenhouse'})
        self.assertEqual({(v['story']['medium'],v['story']['mechanism']) for v in rows[3:]},{(m,c) for m in ['water','sand','closing-walls'] for c in ['valve','hatch','ladder']})
        for v in rows:
            self.assertEqual(v['voice'],'none')
            self.assertNotIn('race',v)
