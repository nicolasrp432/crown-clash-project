import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.env.CC_REVIEW_DIR;
if (!out) throw Error('Set CC_REVIEW_DIR to the local review folder');
const hd = process.argv.includes('--study');
const files = ['lancer', 'oracle', 'bastion'].map(role => ({
  manifest: JSON.parse(readFileSync(hd ? join(out, role+'-v1.manifest.json') : 'src/scene/characters/legends/' + role + '.manifest.json', 'utf8')),
  binary: readFileSync(hd ? join(out,role+'-v1.glb') : 'public/models/legends/' + role + '.glb').toString('base64'),
}));
const {outputFiles} = await build({entryPoints:[join(import.meta.dirname,'guard.js')],bundle:true,format:'iife',minify:true,write:false});
writeFileSync(join(out,hd?'Guardia-HD.html':'Guardia-3D.html'),`<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guardia de Doom · Crown &amp; Clash</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#091320;color:#f6f1e5;font:15px system-ui;min-height:100dvh;display:grid;grid-template-columns:1fr clamp(305px,28%,400px)}
main{position:relative;min-width:0;background:radial-gradient(ellipse at 50% 46%,#45717b,#193441 58%,#071121 99%);min-height:0}
canvas{display:block;width:100%;height:100%;touch-action:none;position:absolute;cursor:grab}
header,footer{position:absolute;left:5%;right:5%;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
header{top:5%}footer{bottom:4%;color:#c3d6e5;font-size:12px}
aside{padding:clamp(20px,3vw,48px);display:flex;flex-direction:column;justify-content:center;gap:24px;border-left:1px solid #735f404d}
h1{font:normal clamp(27px,2.4vw,36px) Georgia,serif;margin:8px 0}
small,header{font-weight:600;letter-spacing:.16em;color:#efcd8c;text-transform:uppercase;font-size:11px}
nav,section{display:grid;gap:7px;grid-template-columns:1fr 1fr}
button{color:#d8e9f1;min-height:43px;cursor:pointer;background:#15273d;border:1px solid #30445e;border-radius:8px;font:inherit;font-size:13px;font-weight:600}
button:hover{border-color:#e3c484}
button[aria-pressed=true],#play{background:#f2d394;border-color:#eec375;color:#1b2731}
output{align-self:center;text-align:center;font-variant-numeric:tabular-nums}
input{width:100%;accent-color:#ecc47e;margin-top:14px}
#loading{position:absolute;inset:47% auto auto 50%;transform:translateX(-50%);text-align:center}
@media(max-width:740px){body{grid-template-columns:1fr;grid-template-rows:minmax(40dvh,290px) auto}aside{padding:16px;gap:12px}nav{grid-template-columns:repeat(4,1fr)}header{font-size:10px}button{font-size:12px}h1{font-size:24px;margin:3px 0}footer{font-size:10px}section{gap:4px}aside small{font-size:10px}}
</style>
<main><canvas aria-label="Maqueta 3D giratoria de la Guardia de Doom"></canvas>
<header><span>Crown &amp; Clash</span><span>Leyendas</span></header>
<div id="loading">Cargando las figuras…</div>
<footer>Arrastra para girar · Pellizca o usa la rueda para acercar</footer></main>
<aside><div><small id="role"></small><h1></h1></div>
<nav id="pieces" aria-label="Piezas"></nav>
<nav id="clips" aria-label="Animaciones"></nav>
<div><section><button id="play">Pausa</button><output></output></section>
<input id="frame" type="range" min="0" step="1" value="0" aria-label="Fotograma"></div>
<section><button id="front">Vista frontal</button><button id="turn" aria-pressed="false">Giro 360°</button></section></aside>
<script id="assets" type="application/json">${JSON.stringify(files)}</script>
<script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`);
