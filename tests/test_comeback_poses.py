"""Support/contact regressions for the real-render Underdog pose fixes."""
import json
from pathlib import Path
import subprocess
import unittest
ROOT=Path(__file__).resolve().parent.parent
MODULE=(ROOT/'src/templates/stories/comebackPose.ts').as_uri()
def samples():
 code=f"import {{comebackPoses}} from '{MODULE}'; console.log(JSON.stringify(Array.from({{length:1159}},(_,i)=>comebackPoses(i/60))))"
 return json.loads(subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',code],capture_output=True,text=True,check=True).stdout)
class ComebackPoseTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.rows=samples()
 def test_seated_hips_rest_on_chairs_and_days_have_distinct_silhouettes(self):
  one,thirty,hundred=[self.rows[int(t*60)] for t in (0,5,10)]
  for role in ('red','violet'):
   self.assertEqual(thirty[role]['hip'][1],810)
   self.assertEqual(hundred[role]['hip'][1],810)
   self.assertGreater(thirty[role]['knees'][0][0]-thirty[role]['hip'][0],35) if role=='red' else self.assertLess(thirty[role]['knees'][0][0]-thirty[role]['hip'][0],-35)
   self.assertNotEqual(one[role]['knees'],thirty[role]['knees'])
   self.assertNotEqual(thirty[role]['shoulder'],hundred[role]['shoulder'])
 def test_setback_has_ground_contact_and_recovers(self):
  before,knee,after=[self.rows[int(t*60)] for t in (13,13.9,15)]
  self.assertEqual(knee['hero']['knees'][1][1],1223)
  self.assertGreater(knee['hero']['hip'][1]-before['hero']['hip'][1],50)
  self.assertGreater(knee['hero']['head'][1]-before['hero']['head'][1],75)
  self.assertLess(after['hero']['hip'][1],knee['hero']['hip'][1]-50)
  self.assertEqual(knee['hero']['hands'][1][1],1222)
 def test_every_frame_stays_inside_action_safe_zone(self):
  for row in self.rows:
   for role in ('hero','red','violet'):
    p=row[role]
    for xy in [p['hip'],p['shoulder'],p['head'],*p['knees'],*p['feet'],*p['hands']]:
     self.assertTrue(110<=xy[0]<=870,xy)
     self.assertTrue(440<=xy[1]<=1270,xy)
 def test_finale_heads_are_separate_and_clear_of_console(self):
  for row in self.rows[996:]:
   p=[row[r]['head'] for r in ('red','hero','violet')]
   self.assertGreater(p[1][0]-p[0][0],200)
   self.assertGreater(p[2][0]-p[1][0],200)
   self.assertLess(row['hero']['head'][0]+27,580)
   self.assertGreater(row['violet']['head'][0]-27,700)
 def test_connector_never_leaves_hero_hand(self):
  for row in self.rows:
   hand=row['hero']['hands'][1 if row['day']==1 else 0]
   self.assertLessEqual(abs(row['connector'][0]-hand[0]),15)
   self.assertAlmostEqual(row['connector'][1],hand[1])
