import sys,time,json,random,subprocess
from pathlib import Path
docs=Path(subprocess.check_output(['xcrun','simctl','get_app_container',sys.argv[1],'local.icons.benchlab','data'],text=True).strip())/'Documents'
out=Path('../bigraw')
out.mkdir(exist_ok=True)
result=docs/'result.json'
for i in range(3):
 cases=sorted(f.stem for f in Path('../bigbundles').glob('*/*.jsbundle'))
 random.Random(430+i).shuffle(cases)
 for case in cases:
  dest=out/f'{case}-{i}.json'
  if dest.exists(): continue
  (docs/'selection').write_text(case)
  prior=result.stat().st_mtime_ns if result.exists() else 0
  print('READY',case,i,flush=True)
  until=time.time()+90
  while not result.exists() or result.stat().st_mtime_ns==prior:
   if time.time()>until: raise TimeoutError(case)
   time.sleep(.08)
  time.sleep(.12)
  data=json.loads(result.read_text())
  assert data['variant']==case and data['native'] and data['hermes'] and len(data['times'])==11
  data['memory']=[list(map(int,line.split(','))) for line in (docs/'memory.csv').read_text().splitlines()]
  assert data['memory'][0][0]<data['baseline'] and data['memory'][-1][0]>=data['end']-60
  dest.write_text(json.dumps(data))
print('DONE')
