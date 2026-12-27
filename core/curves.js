import svgpath from 'svgpath'

// Degree elevation preserves the locus of each quadratic Bézier exactly.
// Normalize shorthand before converting, since S/T depend on the preceding command.
export function cubicFallback(svg) {
  return svg.replace(/(<path\b[^>]*?\sd\s*=\s*)(["'])([^"']+)\2/gi,(attr,prefix,quote,d)=>{
    if (!/[qt]/i.test(d)) return attr
    const path = svgpath(d)
    if (path.err) return attr
    path.abs().unshort().iterate(([command,cx,cy,x1,y1],index,x0,y0)=>{
      if (command !== 'Q') return
      return [['C',x0+(cx-x0)*2/3,y0+(cy-y0)*2/3,
        x1+(cx-x1)*2/3,y1+(cy-y1)*2/3,x1,y1]]
    })
    return prefix+quote+path.toString()+quote
  })
}
