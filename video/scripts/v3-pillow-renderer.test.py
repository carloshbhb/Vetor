import importlib.util,tempfile,unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location("v3_renderer",Path(__file__).with_name("v3-pillow-renderer.py"));r=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(r)
class Tests(unittest.TestCase):
 def test_ease(self):
  self.assertAlmostEqual(r.ease_out_cubic(.5),.875)
 def test_smoke(self):
  d={"meta":{"format_mode":"shorts","fps":30,"resolution":{"width":1080,"height":1920},"safe_zones":{"top":.12,"bottom":.22,"right":.15,"left":.08},"skin_preset":{"background":"#0A0D12","card":"#141923","text":"#F8FAFC","accent":"#00E5FF"},"total_duration_sec":1},"beats":[{"beat_id":"v3-001","start_sec":0,"duration_sec":1,"render_engine":"remotion_2d_kinetic","shot_treatment":"hero_callout","on_screen_text":"O detalhe importa","highlight_token":"detalhe","narration":"O detalhe importa"}]}
  with tempfile.TemporaryDirectory()as p:
   out=Path(p)/"x.mp4";x=r.render_storyboard(d,str(out),scale=.18,max_frames=3);self.assertGreater(out.stat().st_size,1000);self.assertEqual(x["fps"],30)
if __name__=="__main__":unittest.main()
