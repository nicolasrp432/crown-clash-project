import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const out=process.env.CC_REVIEW_DIR
const bot=process.argv.includes('--doombot')
const role=bot?'Peón negro':process.argv.includes('--scarlet')?'Reina negra':'Reina blanca'
const scarlet=process.argv.includes('--scarlet')
const sue=process.argv.includes('--sue')
const hero=bot?'Doombot':scarlet?'Scarlet':sue?'Sue':'Prisma'
const title=bot?'Doombot':scarlet?'Bruja Escarlata':sue?'Sue Storm':'Prisma'
const reference=(sue||scarlet) && process.env.CC_REFERENCE ? readFileSync(process.env.CC_REFERENCE).toString('base64') : ''
const data=readFileSync(join(out,hero.toLowerCase()+'-v1.glb')).toString('base64')
const {outputFiles}=await build({entryPoints:[join(import.meta.dirname,'prisma-viewer.js')],bundle:true,format:'iife',minify:true,write:false})
writeFileSync(join(out,hero+'-3D.html'),`<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${role}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0a1325;color:#f6f1e5;font:15px system-ui;height:100dvh;display:grid;grid-template-columns:1fr minmax(290px,28%);overflow:auto}
main{position:relative;min-width:0;background:radial-gradient(ellipse at 50% 48%,#395571,#172940 55%,#0a1426 99%);min-height:0}
canvas{display:block;width:100%;height:100%;touch-action:none;position:absolute;cursor:grab}
header,footer{position:absolute;left:5%;right:5%;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
header{top:5%}footer{bottom:4%;color:#c3d6e5;font-size:12px}
#loading{position:absolute;inset:50% 10%;text-align:center}
strong,small{font-size:11px;letter-spacing:2px;color:#edc896;font-weight:600;text-transform:uppercase}
aside{display:flex;flex-direction:column;justify-content:center;padding:clamp(18px,3vw,54px);gap:20px;overflow:auto;border-left:1px solid #ffffff0f}
h1{font:normal clamp(38px,5vw,70px)/1 Georgia;margin:7px 0}
p{color:#bbcadc;line-height:1.55;margin:6px 0 0;font-size:14px}
nav,.controls{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.controls{grid-template-columns:1fr 1fr 1fr}
button{color:#daebf9;background:#15243a;border:1px solid #2d4058;padding:12px 5px;border-radius:9px;font:500 13px system-ui;cursor:pointer}
button[aria-pressed=true]{color:#102431;background:#8ee7e5;border-color:#bcf5f2}
button:hover{border-color:#e4c69f}
button:focus-visible,input:focus-visible{outline:2px solid #fff}
nav button:first-child{grid-column:span 2}
section{display:flex;align-items:center;justify-content:space-between}
input{display:block;accent-color:#86dedc;width:100%;cursor:pointer;margin:12px 0 0}
output{color:#a7bacd;font:13px monospace}
#play{padding:9px 16px}
@media(max-width:750px){body{display:block}main{height:56dvh;min-height:325px}aside{padding:17px 20px;gap:12px}nav{grid-template-columns:repeat(3,1fr)}nav button:first-child{grid-column:auto}h1{font-size:30px;display:inline;margin:0 12px}p,aside small{display:none}button{padding:9px 2px;font-size:12px}footer{font-size:10px}header{top:3%}footer{bottom:2%}}
#source{display:none;position:absolute;inset:12% auto 11% 2%;height:77%;width:35%;object-fit:contain;background:white;border-radius:12px}
.compare #source{display:block}
.compare canvas{left:37%;width:63%}
#compare{background:transparent;border-color:#967e58;color:#edc896}
#compare[aria-pressed=true]{background:#e5c494;color:#12243d}
@media(min-width:751px){h1{font-size:clamp(34px,4vw,70px)}aside{gap:clamp(8px,2vh,20px);padding:clamp(12px,2.1vw,48px);justify-content:safe center}}
@media(max-height:710px){button{padding:7px 4px}aside{gap:10px}}
${scarlet?`
body{background:#180f1b}
#source{background:transparent}
main.compare #source{height:80%;width:41%;top:10%}
main.compare canvas{left:43%;width:57%}
main{background:radial-gradient(ellipse at 49% 45%,#975568 0%,#4a283e 48%,#180f1b 92%)}
button{color:#fff3ec;background:#311d2b;border-color:#5c3344}
button[aria-pressed=true]{color:#30101b;background:#ffb1b8;border-color:#ffd0c9}
input{accent-color:#ef8796}
p,footer,output{color:#dab8bc}
aside h1{font-size:clamp(34px,3.8vw,60px);letter-spacing:-.03em}
@media(max-width:750px){aside h1{font-size:28px}footer{letter-spacing:0;font-size:9px}main{height:54dvh}}
`:''}
${bot?`
body{background:#091717}
main{background:radial-gradient(ellipse at 50% 44%,#477668,#193d39 48%,#071615 95%)}
button{color:#d7eae3;background:#132b29;border-color:#30534b}
button[aria-pressed=true]{color:#0a2520;background:#92efbd;border-color:#acefd1}
strong,small{color:#ecc888}
input{accent-color:#91efbb}
p,footer,output{color:#accbc0}
@media(min-width:751px){aside{gap:clamp(10px,2.6vh,28px)}h1{letter-spacing:-.04em}}
`:''}
</style>
<main><canvas aria-label="${title} en tres dimensiones"></canvas>${reference?'<img id="source" alt="Referencia de '+title+'" src="data:image/'+(scarlet?'png':'jpeg')+';base64,'+reference+'">':''}<header><strong>${bot?'♟':'♛'}　Crown &amp; Clash</strong><small>${bot||sue||scarlet?'Leyendas':'Estudio 01'}</small></header>
<div id="loading">Preparando el modelo…</div>
<footer><span>Arrastra para girar · Pellizca o usa la rueda para acercar</span><span>24 fps</span></footer></main>
<aside><div><small>${role} · Prototipo</small><h1>${title}</h1><p>${bot?'Propulsores y cañones de plasma':scarlet?'Magia del caos · Nueve animaciones':sue?'Campos de fuerza e invisibilidad':'Estudio de poderes con una figura original.'}</p></div>
${reference?'<button id="compare" aria-pressed="false">Comparar con la referencia</button>':''}
<nav aria-label="Animaciones"></nav>
<div><section><button id="play">Pausa</button><output></output></section><input id="frame" type="range" min="0" step="1" value="0" aria-label="Fotograma"></div>
<div class="controls"><button id="front">Frente</button><button id="face">Rostro</button><button id="turn" aria-pressed="false">Giro 360°</button></div></aside>
<script id="asset" type="application/octet-stream">${data}</script>
<script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`)
