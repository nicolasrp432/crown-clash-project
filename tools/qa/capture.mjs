#!/usr/bin/env node
/**
 * Visual QA harness: drives the dev build in headless Chrome over CDP and saves screenshots.
 * No dependencies (Node ≥ 22 has fetch + WebSocket).
 *
 *   npm run dev -- --port 5199 --strictPort   (in another terminal)
 *   node tools/qa/capture.mjs <scenario> [--url http://localhost:5199] [--out dir] [--mobile]
 *
 * Scenarios: overview | select | move | capture | cancel | castle | check | kingduel | queenduel | bishopduel | knightduel | rookduel | camera | mate | all | viewer [--piece pawn|king|queen|bishop|knight|rook]
 * Clicks are REAL pointer events on the canvas (exercises raycast picking), positioned with
 * the dev-only window.__cc.squareToScreen bridge.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const scenario = args.find(a => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) ?? 'overview';
const url = flag('--url', 'http://localhost:5199');
const out = resolve(flag('--out', 'qa-shots'));
const mobile = args.includes('--mobile');
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const viewport = mobile ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false };

mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'cc-qa-'));
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  `--window-size=${viewport.width},${viewport.height}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not ready */ }
    await sleep(150);
  }
  throw new Error('Chrome did not expose a debugging target');
}

const ws = new WebSocket(await connect());
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
const consoleLines = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.consoleAPICalled') consoleLines.push(`[${msg.params.type}] ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
  if (msg.method === 'Runtime.exceptionThrown') consoleLines.push(`[exception] ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, m => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async name => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  const file = join(out, `${mobile ? 'm-' : ''}${name}.png`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log('saved', file);
};
// --every <ms> overrides frame spacing; --frames <n> multiplies the frame count (dense VFX inspection).
const everyOverride = Number(flag('--every', '0'));
const countScale = Number(flag('--frames', '1'));
const frames = async (name, count, everyMs) => {
  const n = Math.round(count * countScale), every = everyOverride || everyMs;
  for (let i = 0; i < n; i++) { await shot(`${name}-${String(i).padStart(2, '0')}`); await sleep(every); }
};
const phase = () => evaluate('window.__cc.store.getState().phase');
const waitIdle = async (timeout = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < timeout) { if (await phase() === 'idle') return; await sleep(60); } throw new Error('timeout waiting for idle, phase=' + await phase()); };
const click = async square => {
  // Click a piece on its body (like a player would), an empty square on its surface.
  const p = await evaluate(`window.__cc.squareToScreen(${JSON.stringify(square)}, window.__cc.hasPiece(${JSON.stringify(square)}) ? 0.75 : undefined)`);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1, buttons: type === 'mousePressed' ? 1 : 0 });
  }
  await sleep(40);
};
const move = async (from, to) => { await click(from); await click(to); };

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', viewport);
if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: false });
const isViewer = scenario === 'viewer';
await send('Page.navigate', { url: isViewer ? `${url}/?viewer=${flag('--piece', 'pawn')}` : url });
const readyCheck = isViewer ? '!!(window.__cc && window.__cc.viewer && window.__cc.viewer.ready())' : '!!(window.__cc && window.__cc.squareToScreen)';
for (let i = 0; i < 120; i++) { if (await evaluate(readyCheck).catch(() => false)) break; await sleep(150); }
await sleep(1500);

const scenarios = {
  async overview() {
    await shot('overview');
    console.log('render info:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
  },
  async select() {
    await click('g1'); await sleep(450); await shot('select-knight'); await click('g1');
    // Capture markers + check highlight: 1.e4 d5 2.Bb5+ then select c7 pawn's options.
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['f1', 'b5']]) { await move(f, t); await waitIdle(); }
    await click('c7'); await sleep(450); await shot('select-in-check');
  },
  async move() {
    await click('e2'); await sleep(300); await click('e4'); await frames('move-pawn', 6, 90); await waitIdle();
    await move('g8', 'f6'); await frames('move-knight', 8, 80); await waitIdle(); await shot('after-moves');
  },
  async capture() {
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    await move('e4', 'd5');
    await frames('capture', 18, 110);
    await waitIdle(); await shot('capture-after');
    const s = await evaluate('JSON.stringify(window.__cc.store.getState().history)');
    console.log('history after capture:', s);
  },
  async cancel() {
    // Undo mid-duel must restore both actors; skip must commit exactly once.
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    await move('e4', 'd5'); await sleep(700);
    await evaluate('window.__cc.store.getState().undo()');
    await sleep(900); await shot('cancel-after-undo');
    console.log('after undo:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    await move('e4', 'd5'); await sleep(500);
    await evaluate('(() => { const s = window.__cc.store.getState(); s.finishBattle(s.duel.id); s.finishBattle(s.duel?.id); })()');
    await sleep(900); await shot('cancel-after-skip');
    console.log('after skip:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'phase', await phase());
  },
  async viewer() {
    // Freeze both factions on key frames of every clip (requires the dev viewer route).
    // Key times come from the generated manifest, so every character is checked the same way.
    const manifest = JSON.parse(await evaluate('JSON.stringify(window.__cc.viewer.manifest())'));
    const available = JSON.parse(await evaluate('JSON.stringify(window.__cc.viewer.clips())'));
    console.log('clips in browser:', JSON.stringify(available));
    const missing = Object.keys(manifest).filter(c => !available.includes(c));
    if (missing.length) throw new Error(`clips in the manifest but not in the browser: ${missing}`);
    const round3 = x => Math.round(x * 1000) / 1000;
    const poses = Object.fromEntries(Object.entries(manifest).map(([clip, { duration, impactTime }]) => [clip,
      clip === 'Attack' && impactTime !== undefined ? [round3(impactTime * 0.5), impactTime, round3(impactTime + (duration - impactTime) * 0.35)]
        : clip === 'Defeat' ? [round3(duration * 0.35), round3(duration * 0.7), duration]
          : [round3(duration * 0.3), round3(duration * 0.65)]]));
    for (const [clip, times] of Object.entries(poses)) for (const t of times) {
      const ok = await evaluate(`window.__cc.viewer.pose(${JSON.stringify(clip)}, ${t})`);
      if (!ok) throw new Error(`clip ${clip} could not be posed in the browser`);
      await sleep(250);
      await shot(`viewer-${clip.toLowerCase()}-${String(Math.round(t * 1000)).padStart(4, '0')}`);
    }
  },
  async check() {
    // 1.e4 d5 2.Bb5+: the black king must switch to his alarmed loop, then calm down after ...c6.
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['f1', 'b5']]) { await move(f, t); await waitIdle(); }
    await sleep(900);
    const during = JSON.parse(await evaluate('JSON.stringify(window.__cc.clipAt("e8"))'));
    await shot('check-king-alarm');
    await move('c7', 'c6'); await waitIdle(); await sleep(900);
    const after = JSON.parse(await evaluate('JSON.stringify(window.__cc.clipAt("e8"))'));
    await shot('check-resolved');
    console.log('king in check:', JSON.stringify(during), '→ after ...c6:', JSON.stringify(after));
    if (during && (during.current !== 'Check' || after.current !== 'Idle')) throw new Error('king did not switch Check ↔ Idle');
  },
  async kingduel() {
    // The king fights too: 1.e4 d5 2.Ke2 dxe4 3.Ke3 a6 4.Kxe4 (light-melee duel with the king's clips).
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['e1', 'e2'], ['d5', 'e4'], ['e2', 'e3'], ['a7', 'a6']]) { await move(f, t); await waitIdle(); }
    await move('e3', 'e4');
    await frames('kingduel', 16, 110);
    await waitIdle(); await shot('kingduel-after');
    console.log('history after king capture:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
  },
  async queenduel() {
    // Both queens fight (queen-finisher: combo, pirouette, lunge): 1.e4 d5 2.exd5 Qxd5 (Arcane queen),
    // 3.Qf3 e5 4.Qxf7+ (Ivory queen, and the check sends the black king into his alarm loop).
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5']]) { await move(f, t); await waitIdle(); }
    await move('d8', 'd5'); await frames('queenduel-arcane', 14, 110); await waitIdle();
    for (const [f, t] of [['d1', 'f3'], ['e7', 'e5']]) { await move(f, t); await waitIdle(); }
    await move('f3', 'f7'); await frames('queenduel-ivory', 14, 110); await waitIdle(); await shot('queenduel-after');
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('history after queen captures:', JSON.stringify(history));
    if (history.at(-1) !== 'Qxf7+' || history[3] !== 'Qxd5') throw new Error('queen captures did not commit exactly once');
  },
  async bishopduel() {
    // Both bishops cast (arcane: ranged bolt from 1.3 squares): 1.e4 e5 2.Bc4 Bc5 3.Bxf7+ (Ivory bishop)
    // Ke7 4.d3 Bxf2+ (Arcane bishop). Each capture also checks a king.
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['f8', 'c5']]) { await move(f, t); await waitIdle(); }
    await move('c4', 'f7'); await frames('bishopduel-ivory', 14, 110); await waitIdle();
    for (const [f, t] of [['e8', 'e7'], ['d2', 'd3']]) { await move(f, t); await waitIdle(); }
    await move('c5', 'f2'); await frames('bishopduel-arcane', 14, 110); await waitIdle(); await shot('bishopduel-after');
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('history after bishop captures:', JSON.stringify(history));
    if (history.at(-1) !== 'Bxf2+' || history[4] !== 'Bxf7+') throw new Error('bishop captures did not commit exactly once');
  },
  async knightduel() {
    // Both knights charge (mounted-charge): 1.Nc3 d5 2.Nxd5 (Ivory knight takes a pawn) Nf6 3.e3 Nxd5
    // (the Arcane knight takes the Ivory knight: the defender plays the knight's own Defeat).
    for (const [f, t] of [['b1', 'c3'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    await move('c3', 'd5'); await frames('knightduel-ivory', 14, 110); await waitIdle();
    for (const [f, t] of [['g8', 'f6'], ['e2', 'e3']]) { await move(f, t); await waitIdle(); }
    await move('f6', 'd5'); await frames('knightduel-arcane', 16, 110); await waitIdle(); await shot('knightduel-after');
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('history after knight captures:', JSON.stringify(history));
    if (history.at(-1) !== 'Nxd5' || history[2] !== 'Nxd5' || history.length !== 6) throw new Error('knight captures did not commit exactly once');
  },
  async rookduel() {
    // Both golems smash (heavy-smash): 1.h4 g5 2.hxg5 h6 3.Rxh6 (Ivory rook takes a pawn) Rxh6
    // (the Arcane rook takes the Ivory rook: the defender plays the rook's own Defeat).
    for (const [f, t] of [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']]) { await move(f, t); await waitIdle(); }
    await move('h1', 'h6'); await frames('rookduel-ivory', 16, 110); await waitIdle();
    await move('h8', 'h6'); await frames('rookduel-arcane', 18, 110); await waitIdle(); await shot('rookduel-after');
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('history after rook captures:', JSON.stringify(history));
    if (history.at(-1) !== 'Rxh6' || history[4] !== 'Rxh6' || history.length !== 6) throw new Error('rook captures did not commit exactly once');
  },
  async camera() {
    // The player's lens: double click a piece to fly close, wheel toward a point, drag to orbit
    // (a drag never selects), R to return to the whole-board view.
    const info = () => evaluate('JSON.stringify(window.__cc.cameraInfo())').then(JSON.parse);
    const start = await info();
    const king = await evaluate(`window.__cc.squareToScreen('e1', 0.75)`);
    for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, x: king.x, y: king.y, button: 'left', clickCount, buttons: type === 'mousePressed' ? 1 : 0 });
    }
    await sleep(1300); await shot('camera-focus-king');
    const focused = await info();
    const selectedAfterDouble = await evaluate('window.__cc.store.getState().selected');
    // Wheel toward the middle of the view (zoom goes to the point under the cursor).
    const mid = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.45 }; })()`);
    for (let i = 0; i < 4; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: mid.x, y: mid.y, deltaX: 0, deltaY: -240 }); await sleep(60); }
    await sleep(900); await shot('camera-wheel-in');
    const wheeled = await info();
    const cx = mid.x, cy = mid.y;
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1, buttons: 1 });
    for (let i = 1; i <= 12; i++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + i * 22, y: cy - i * 4, button: 'left', buttons: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx + 264, y: cy - 48, button: 'left', clickCount: 1, buttons: 0 });
    await sleep(900); await shot('camera-orbit');
    const orbited = await info();
    const selectedAfterDrag = await evaluate('window.__cc.store.getState().selected');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR', text: 'r' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR' });
    await sleep(1300); await shot('camera-home');
    const home = await info();
    const d = x => Math.round(x.distance * 100) / 100;
    console.log('positions: focus', focused.position.map(v => v.toFixed(2)).join(','), 'wheel', wheeled.position.map(v => v.toFixed(2)).join(','), 'orbit', orbited.position.map(v => v.toFixed(2)).join(','));
    console.log('camera distances: start', d(start), '→ focus', d(focused), '→ wheel', d(wheeled), '→ orbit', d(orbited), '→ home', d(home));
    console.log('selected after double click:', selectedAfterDouble, '· after drag:', selectedAfterDrag);
    if (!(focused.distance < 3)) throw new Error('double click did not bring the camera close');
    if (!(wheeled.distance < focused.distance)) throw new Error('wheel did not zoom in');
    if (Math.abs(home.distance - start.distance) > 0.3) throw new Error('R did not return to the board view');
    if (selectedAfterDouble !== 'e1') throw new Error('double click toggled the selection');
  },
  async mate() {
    // Fool's mate: 1.f3 e5 2.g4 Qh4#. The white king surrenders on camera, the Arcane queen celebrates,
    // then the result screen; undo stands the king back up and closes it.
    for (const [f, t] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4']]) { await move(f, t); await waitIdle(); }
    await move('d8', 'h4');
    await frames('mate', 14, 300);
    const during = JSON.parse(await evaluate('JSON.stringify(window.__cc.clipAt("e1"))'));
    let dialog = '';
    for (let i = 0; i < 60 && !dialog; i++) { dialog = await evaluate(`document.querySelector('.ending-overlay')?.innerText ?? ''`); if (!dialog) await sleep(100); }
    await sleep(900); await shot('mate-result');
    console.log('king clip after the mate:', JSON.stringify(during), '· dialog:', JSON.stringify(dialog.replace(/\n+/g, ' | ')));
    if (during?.current !== 'Defeat') throw new Error('the mated king did not surrender (Defeat)');
    if (!/JAQUE MATE/.test(dialog) || !/Orden Arcana/.test(dialog)) throw new Error('no checkmate result screen');
    await evaluate(`[...document.querySelectorAll('.ending-actions button')].find(b => b.textContent.includes('Deshacer')).click()`);
    await sleep(1200); await shot('mate-undone');
    const after = JSON.parse(await evaluate('JSON.stringify(window.__cc.clipAt("e1"))'));
    const open = await evaluate(`!!document.querySelector('.ending-overlay')`);
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('after undo: history', JSON.stringify(history), '· king', JSON.stringify(after), '· dialog open', open);
    if (open || history.length !== 3 || after?.current === 'Defeat') throw new Error('undo did not restore the position after the mate');
  },
  async castle() {
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4'], ['f8', 'c5']]) { await move(f, t); await waitIdle(); }
    await move('e1', 'g1'); await frames('castle', 10, 120); await waitIdle(); await shot('castle-after');
  },
};

try {
  const list = scenario === 'all' ? Object.keys(scenarios) : [scenario];
  for (const name of list) {
    if (name === 'viewer' && !isViewer) continue;
    if (!isViewer) await evaluate('window.__cc.store.getState().reset()');
    await sleep(500);
    await scenarios[name]();
  }
} catch (err) {
  console.error('QA failed:', err.message);
  process.exitCode = 1;
} finally {
  if (consoleLines.length) console.log('--- browser console ---\n' + consoleLines.join('\n'));
  ws.close();
  chrome.kill();
  await new Promise(r => { chrome.once('exit', r); setTimeout(r, 2000); });
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temp dir, OS cleans it */ }
}
