import os,re
R=lambda p:open(p,encoding='utf-8').read() if os.path.exists(p) else ''
tracks=R('src/tracks.txt').replace('\\','\\\\').replace('`','\\`')
char=R('src/character.svg')
if char:
    char=re.sub(r'<\?xml.*?\?>','',char).strip()
    char=re.sub(r'<svg\b','<svg id="char" class="in-up" style="animation-delay:.75s" role="img" aria-label="Illustration of me standing on top of the planet"',char,1)
else: char='<div id="char" style="width:90px;background:#f1f0ea"></div>'
css=R('src/shell.css')+'\n'+R('src/lab.css')+'\n'+R('src/games.css')
html=R('src/shell.html').replace('__CHAR__',char)+'\n'+R('src/lab.html')
pre='const RAW = `'+tracks+'`;\nconst $ = s=>document.querySelector(s), $$ = s=>[...document.querySelectorAll(s)];\nconst REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;\nconst esc=s=>s.replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[m]));\n'
scripts=[R('src/data.js'),R('scene.bundle.js'),R('pages.bundle.js')]
# main script: pre + lab + shell; bundles go in their own scoped script tags
main=pre+'\n'+R('src/games.js')+'\n'+R('src/lab.js')+'\n'+R('src/shell.js')+'\n'+R('src/char.js')+'\n'+R('src/cursor.js')+'\n'+R('src/resume.js')+'\n'+R('src/sfx.js')
# bundles/data must load BEFORE main; but pre defines globals pages.js may not need
head='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Krishna Kumar — CS student, ML &amp; systems</title>
<meta name="description" content="Krishna Kumar: B.Tech CSE (AI &amp; ML), Christ University, Bengaluru. Drag the planet to explore: LoRA from scratch, a forecasting benchmark, forest-loss mapping, voice-first job matching.">
<meta name="claude:search" content="Krishna Kumar portfolio: interactive 3D planet, CS student, ML research projects (LoRA from scratch, forecasting benchmark), KaamSetu, CanopyWatch, MindMom, internships.">
<meta property="og:title" content="Krishna Kumar: Learn. Ship."><meta property="og:type" content="website"><meta name="theme-color" content="#050505">
<link rel="canonical" href="https://krishna-cpp.github.io/"><meta property="og:url" content="https://krishna-cpp.github.io/">
<meta property="og:description" content="CS student in Bengaluru. Drag a hand-built WebGL planet to explore ten ML and systems projects, then play a round of Loss Landscape.">
<meta property="og:image" content="https://krishna-cpp.github.io/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Krishna Kumar's portfolio: the words Learn and Ship around a drawn character standing on a planet">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Krishna Kumar: Learn. Ship."><meta name="twitter:image" content="https://krishna-cpp.github.io/og-image.png">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Person","name":"Krishna Kumar","jobTitle":"B.Tech CSE (AI & ML) student","alumniOf":"Christ University","email":"krishnasingh1007.k@gmail.com","address":{"@type":"PostalAddress","addressLocality":"Bengaluru","addressCountry":"IN"},"sameAs":["https://github.com/Krishna-cpp","https://www.linkedin.com/in/krishna-kumar-2aba79315"]}</script>
<style>'''+css+'''</style></head><body>
'''+html+'\n'
body=''.join('<script>'+x.replace('</script','<\\/script')+'</script>\n' for x in scripts if x)
body+='<script>'+main.replace('</script','<\\/script')+'</script>\n</body></html>'
open('index.html','w',encoding='utf-8',newline='\n').write(head+body)
print('built',len(head+body))
