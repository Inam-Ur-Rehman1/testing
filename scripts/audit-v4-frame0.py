#!/usr/bin/env python3
"""Local v4 still review + same pixel thresholds as the existing race frame-0 audit. Never writes history or Drive."""
import argparse
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/"output"/"v4-audit"
TIMES=("0","0.1","0.5","4.2","9","13.4","13.9","14.4","16.6","18.3","18.7","19.28")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--json',default='examples/v4-stories.json')
    parser.add_argument('--opening-only',action='store_true')
    args=parser.parse_args()
    times=TIMES[:3] if args.opening_only else TIMES
    spec=importlib.util.spec_from_file_location("race_audit",ROOT/"scripts/audit-race-frame0.py")
    audit=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    vids=json.loads((ROOT/args.json).read_text())["videos"]
    subprocess.run(["node","scripts/render-stills.mjs","--json",args.json,*[v["id"]+"="+",".join(times) for v in vids]],cwd=ROOT,check=True)
    OUT.mkdir(parents=True,exist_ok=True)
    failures=[]
    for v in vids:
        still=lambda s: ROOT/"output"/"stills"/f"{v['id']}-{s}s.png"
        # Adapt only the audit's reporting descriptor; the production fixture has no race field.
        descriptor={"id":v["id"],"race":{"layout":v["template"],"racers":[None]* (3 if v["template"]=="underdog-comeback" else 4)}}
        result=audit.audit(descriptor,lambda _,s:still(s))
        for k in ("empty","black","fade","moving"):
            result[k]=float(result[k])
        failures.extend(result["fails"])
        (OUT/f"{v['id']}.json").write_text(json.dumps(result,indent=2))
        print(json.dumps(result))
        sheet=Image.new("RGB",(240*6,450*2),"#101827")
        for i,s in enumerate(times):
            frame=Image.open(still(s)).convert("RGB").resize((240,427))
            x,y=(i%6)*240,(i//6)*450
            sheet.paste(frame,(x,y));ImageDraw.Draw(sheet).text((x+8,y+430),s+"s",fill="white")
        sheet.save(OUT/f"{v['id']}-beats.png")
    if failures:
        raise SystemExit("Frame-0 audit failed: "+"; ".join(failures))
    print(f"{len(vids)}/{len(vids)} standalone story frame-0 audits pass; beat sheets in output/v4-audit")

if __name__=="__main__":
    main()
