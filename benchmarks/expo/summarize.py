import csv,json,statistics,math
from pathlib import Path
from statistics import median
def save(name,rows):
 with Path('../'+name+'.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]))
  w.writeheader()
  w.writerows(rows)
def summary(values):
 return round(median(values),2)
def p95(values):
 return round(sorted(values)[math.ceil(len(values)*.95)-1],2)
rows=[]
runs=[]
for bundle in sorted(Path('../bigbundles').glob('*/*.jsbundle')):
 mode,font,tree=bundle.stem.split('-')
 b=bundle.read_bytes()
 assert b[:8]==bytes.fromhex('c61fbc03c103191f')
 assert (b'lucide-alarm-clock' in b)==(font=='full')
 if mode!='string': assert (b'LucideAlarmClock' in b)==(font=='full' and tree=='0')
 ttf,=bundle.parent.rglob('*.ttf')
 condition=dict(api=mode,font=font,metro=int(tree))
 files=sorted(Path('../bigraw').glob(bundle.stem+'-*.json'))
 if not files:continue
 commits=[]; layouts=[]; peaks=[]; deltas=[]; bases=[]
 for f in files:
  d=json.loads(f.read_text())
  assert d['native'] and d['hermes']
  c=[i['commit'] for i in d['times'][1:]]
  l=[i['layout'] for i in d['times'][1:]]
  baseline=median([v for t,v in d['memory'] if d['baseline']-300<=t<d['baseline']])/1048576
  peak=max(v for t,v in d['memory'] if d['baseline']<=t<=d['end'])/1048576
  commits+=c; layouts+=l; peaks.append(peak); bases.append(baseline); deltas.append(peak-baseline)
  runs.append(dict(**condition,run=f.stem[-1],commit_ms=summary(c),layout_ms=summary(l),baseline_MiB=round(baseline,2),peak_MiB=round(peak,2),increase_MiB=round(peak-baseline,2)))
 size=ttf.stat().st_size
 rows.append(dict(**condition,launches=len(files),hermes_bytes=len(b),font_bytes=size,total_bytes=len(b)+size,commit_ms=summary(commits),layout_ms=summary(layouts),layout_p95_ms=p95(layouts),baseline_MiB=summary(bases),peak_MiB=summary(peaks),increase_MiB=summary(deltas)))
assert len(rows)==12 and all(row['launches']==3 for row in rows), 'Expected 36 completed launches'
save('summary',rows)
save('launches',runs)
