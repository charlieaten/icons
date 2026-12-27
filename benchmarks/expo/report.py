from pathlib import Path
import csv,json
rows=list(csv.DictReader(open('../summary.csv')))
assert len(rows)==12 and all(r['launches']=='3' for r in rows)
for r in rows:
 for k in r:
  if k not in ('api','font'):r[k]=float(r[k])
html="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>IconLab • Expo benchmark</title>
<style>
body{margin:0 auto;max-width:1080px;padding:5vw 4vw;color:#153138;font:16px/1.55 -apple-system,system-ui,sans-serif;background:#fafbf9}
h1{font-size:clamp(32px,6vw,58px);line-height:1.06;letter-spacing:-.045em;margin:15px 0}h2{font-size:23px;margin:36px 0 10px}
small,th{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#366961}p{max-width:800px}section{border-top:1px solid #cadad6;margin-top:28px}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}td,th{text-align:right;padding:9px 8px;border-bottom:1px solid #d5dfdc}
td:first-child,th:first-child{text-align:left;text-transform:capitalize}tr.chosen{background:#def2e9}
label{display:inline-block;margin:6px 18px 8px 0;cursor:pointer}input{accent-color:#006b59}select{font:inherit;padding:4px}#bars{margin:18px 0}#bars div{display:grid;grid-template-columns:95px 1fr 106px;align-items:center;gap:12px;margin:10px 0;text-transform:capitalize}b{font-variant-numeric:tabular-nums;text-align:right}i{display:block;height:18px;background:#007367;border-radius:3px}code{font-size:14px}strong{color:#00624e}
</style>
<small>IconLab &nbsp; / &nbsp; iOS release benchmark</small>
<h1>Three ways to render 400 icons</h1>
<p>Expo 59.0.7 · React Native 0.89.1 · Hermes · iPhone 18 Pro simulator · iOS 27.3</p>
<p>Eight designs repeat across a 20 × 20 grid. The app uses 2,204 visible Lucide icons. Each configuration ran in three fresh processes with ten measured remounts per launch.</p>
<section><h2>Native · compare the APIs</h2>
<label><input type=checkbox checked id=tree> Metro tree shaking</label>
<label><input type=checkbox checked id=sub> Subset font</label>
<select id=metric aria-label="Metric"><option value=total_bytes>Hermes + TTF, bytes</option><option value=hermes_bytes>Hermes, bytes</option><option value=commit_ms>Layout effect, ms</option><option value=layout_ms>Layout callback, ms</option><option value=layout_p95_ms>Layout callback p95, ms</option><option value=peak_MiB>Peak footprint, MiB</option><option value=increase_MiB>Footprint increase, MiB</option></select>
<div id=bars></div>
<p id=note></p></section>
<section><h2>Native · all configurations</h2><div style="overflow:auto"><table>
<thead><tr><th>API</th><th>Metro</th><th>HBC B</th><th>TTF B</th><th>Effect ms</th><th>Layout ms</th><th>p95 ms</th><th>Peak MiB</th><th>Δ MiB</th></tr></thead><tbody id="native"></tbody></table></div></section>
<section><h2>Web · SVG tree shaking</h2>
<p>Minified ESM bundles include the example and its generated inline SVG components. React is external. Compare esbuild output at the same icon counts with and without tree shaking.</p>
<label>Icons used <select id="count"><option>1</option><option selected>8</option><option>64</option></select></label>
<div style="overflow:auto"><table><thead><tr><th>API</th><th>Tree shaking</th><th>SVGs retained</th><th>JS bytes</th><th>Gzip bytes</th></tr></thead><tbody id="web"></tbody></table></div></section>
<section><h2>How to read the numbers</h2>
<p><strong>Size.</strong> The full production Hermes bytecode file includes the app and runtime JavaScript. The TTF is a separate asset. Totals exclude native frameworks, app packaging and compression. Metro on enables Expo graph optimization and tree shaking together. An unused export disappeared from the named APIs, while its glyph-map key remained until the font was subsetted.</p>
<p><strong>Timing.</strong> Each run warms eight icons for one second and discards the first 400-icon mount. Effect measures the time from a state update to React’s layout effect. Layout measures the same start to the container’s native onLayout callback. Both are medians of 30 samples. The p95 uses nearest rank. Neither is a GPU presentation time or a frame rate.</p>
<p><strong>Memory.</strong> A native sampler reads task_vm_info.phys_footprint every 50 ms. Peak shows the median of three launch peaks during the mount sequence including a 450 ms final hold. Δ uses each run’s median footprint in the preceding 300 ms as its baseline. The measurement covers the entire app process.</p>
<p><strong>Scope.</strong> The simulator runs one selected bundle per launch from a shared release binary. Small timing differences can reflect scheduling or memory collection. The comparison covers repeated mounts, not cold start, scrolling or Android.</p></section>
<script>
const data=DATA, browserRows=WEBROWS
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
function draw(){
 document.querySelector('#web').innerHTML=browserRows.filter(r=>r.count===+count.value).map(r=>'<tr><td>'+r.mode+'</td><td>'+(r.treeShaking?'on':'off')+'</td><td>'+fmt(r.retained)+'</td><td>'+fmt(r.bytes)+'</td><td>'+fmt(r.gzip)+'</td></tr>').join('')
 const match=r=>r.metro===+tree.checked&&r.font===(sub.checked?'sub':'full')
 const rows=data.filter(match), k=metric.value, max=Math.max(...data.map(r=>r[k]))
 bars.innerHTML=rows.map(r=>'<div>'+r.api+'<i style="width:'+100*r[k]/max+'%"></i><b>'+fmt(r[k])+'</b></div>').join('')
 note.textContent="Spread across APIs is "+fmt(Math.max(...rows.map(r=>r[k]))-Math.min(...rows.map(r=>r[k])))+" "+k.split('_').pop()+". Bars start at zero and use a common scale across configurations."
 document.querySelector('#native').innerHTML=data.map(r=>'<tr class="'+(match(r)?'chosen':'')+'"><td>'+r.api+'</td><td>'+(r.metro?'on':'off')+'</td>'+['hermes_bytes','font_bytes','commit_ms','layout_ms','layout_p95_ms','peak_MiB','increase_MiB'].map(k=>'<td>'+fmt(r[k])+'</td>').join('')+'</tr>').join('')
}
document.onchange=draw;draw()
</script></html>"""
Path('../IconLab.html').write_text(html.replace('DATA',json.dumps(rows)).replace('WEBROWS',Path('../web.json').read_text()))
