#!/usr/bin/env node
/**
 * Visual QA harness: drives the dev build in headless Chrome over CDP and saves screenshots.
 * No dependencies (Node ≥ 22 has fetch + WebSocket).
 *
 *   npm run dev -- --port 5199 --strictPort   (in another terminal)
 *   node tools/qa/capture.mjs <scenario> [--url http://localhost:5199] [--out dir] [--mobile]
 *
 * Flags: --touch (coarse pointer) --gpu (real GPU via Metal) --uncapped (no vsync) --mobile --every <ms> --frames <n>
 * Select an army with --pack legends [--arena nexo]. For the viewer, use --faction b for the opposing model.
 * Scenarios: overlays | responsive | guard | botcancel | doombot | scarletcancel | scarlet | suecancel | sue | strange | legends | cpu | modes | perf | sounds | audio | orb | occluders | overview | select | move | capture | cancel | castle | check | kingduel | queenduel | bishopduel | knightduel | rookduel | camera | mate | all | viewer [--piece pawn|king|queen|bishop|knight|rook]
 * Clicks are REAL pointer events on the canvas (exercises raycast picking), positioned with
 * the dev-only window.__cc.squareToScreen bridge.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const scenario = args.find(a => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) ?? 'overview';
const url = flag('--url', 'http://localhost:5199');
const out = resolve(flag('--out', 'qa-shots'));
const mobile = args.includes('--mobile') || scenario === 'responsive';
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const viewport = mobile ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false };

mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'cc-qa-'));
// --gpu renders on the machine's real GPU (Metal through ANGLE) instead of SwiftShader; --uncapped
// also lifts vsync and the frame-rate limit, to measure headroom rather than the display's cap.
const gpu = args.includes('--gpu');
const uncapped = args.includes('--uncapped');
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--ignore-gpu-blocklist',
  ...(gpu ? ['--use-angle=metal', '--enable-gpu-rasterization'] : ['--enable-unsafe-swiftshader']),
  ...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
  '--autoplay-policy=no-user-gesture-required',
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
if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: args.includes('--touch') || scenario === 'responsive' });
// --cpu <n>: slow the main thread n× (a rough stand-in for a phone's CPU; the GPU is not slowed).
const cpuRate = Number(flag('--cpu', '1'));
if (cpuRate > 1) await send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
const isViewer = scenario === 'viewer';
const pack = flag('--pack', '');
const viewerQuery = new URLSearchParams({viewer: flag('--piece', 'pawn'), pack, side: flag('--faction', 'w')});
await send('Page.navigate', { url: isViewer ? `${url}/?${viewerQuery}` : url });
const readyCheck = isViewer ? '!!(window.__cc && window.__cc.viewer && window.__cc.viewer.ready())' : '!!(window.__cc && window.__cc.squareToScreen)';
const waitReady = async () => {
  const waitFor = async condition => {
    for (let i = 0; i < 200; i++) {
      if (await evaluate(condition).catch(() => false)) return;
      await sleep(150);
    }
    throw new Error('Timed out waiting for ' + condition);
  };
  await waitFor(isViewer ? readyCheck : '!!window.__cc?.ui');
  if (scenario === 'perf') {
    await sleep(2200);
    console.log('home', await evaluate(`JSON.stringify({quality:window.__cc.settings.getState().quality, canvases:document.querySelectorAll('canvas').length, webgl:performance.getEntriesByType('resource').some(e=>e.name.includes('three-vendor')), models:performance.getEntriesByType('resource').filter(e=>e.name.includes('.glb')).length})`));
  }
  // The start menu opens on load; game scenarios start on the board (the menu has its own scenario).
  if (pack && !isViewer) {
    const settings = { whiteArmy: pack, blackArmy: pack, pieces: 'heroes', scene: flag('--arena', 'nexo') };
    await evaluate(`window.__cc.settings.getState().set(${JSON.stringify(settings)})`);
  }
  if (!isViewer && !args.includes('--keep-menu') && scenario !== 'responsive') {
    await evaluate('window.__cc.ui.getState().setMenu(false)');
    await waitFor(readyCheck);
    await waitFor('!document.querySelector(".loading-screen")');
  }
  await sleep(1500);
};
await waitReady();
/** Back to the game after a scenario replaced the page (the sound sheet). */
const reloadGame = async () => { await send('Emulation.setDeviceMetricsOverride', viewport); await send('Page.navigate', { url }); await sleep(300); await waitReady(); };

async function queenCancel(scarlet) {
  const [from, to] = scarlet ? ['h4','e4'] : ['h5','e5'];
  const opening = scarlet ? [['e2','e4'],['e7','e5'],['d2','d4'],['d8','h4'],['d1','d3']]
    : [['e2','e4'],['e7','e5'],['d1','h5'],['d7','d5']];
  const start = scarlet ? 'e4 e5 d4 Qh4 Qd3' : 'e4 e5 Qh5 d5';
  const capture = scarlet ? ' Qxe4+' : ' Qxe5+';
  const name = scarlet ? 'scarlet' : 'sue';
  await evaluate("window.__cc.settings.getState().set({ whiteArmy: 'legends', blackArmy: 'legends', pieces: 'heroes', battles: 'full' })");
  await sleep(1200);
  for (const [from,to] of opening) {
    await move(from,to); await waitIdle();
  }
  for (const mode of ['undo','skip','reduced']) {
    const undo = () => evaluate('window.__cc.store.getState().undo()');
    if (mode === 'reduced') {
      await undo(); await sleep(1100);
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    }
    await move(from,to);
    if (mode === 'reduced') {
      await waitIdle();
      if (await evaluate('window.__ccVariant?.id') !== (scarlet ? 'scarlet-strike' : 'sue-pulse')) throw new Error('Reduced motion failed');
    } else {
      const deadline = Date.now()+6000;
      const active = scarlet ? 'window.__cc.magicAt("h4").Sigil > .75' : 'window.__cc.fieldsAt("h5")?.phase > .75';
      while (!await evaluate(active)) {
        if (Date.now() > deadline) throw new Error('No active spell before ' + mode);
        await sleep(40);
      }
      if (mode === 'undo') await undo();
      else await evaluate('(() => {const s = window.__cc.store.getState(); s.finishBattle(s.duel.id); s.finishBattle(s.duel.id)})()');
    }
    await waitIdle(); await sleep(1200);
    const square = mode === 'undo' ? from : to;
    const fx = JSON.parse(await evaluate(`JSON.stringify(window.__cc.${scarlet ? 'magicAt' : 'fieldsAt'}('${square}'))`));
    const history = await evaluate('window.__cc.store.getState().history.join(" ")');
    const off = await evaluate('JSON.stringify(window.__cc.misplaced())');
    console.log(mode, history, fx, off);
    const active = scarlet ? Math.max(fx.Sigil, fx.Ward, fx.Bolt) > .01 : fx?.phase !== 0 || fx.fields;
    if (history !== start + (mode==='undo' ? '' : capture) || active || off !== '[]') {
      throw new Error(name + ' did not reset after ' + mode);
    }
    await shot(name + '-' + mode);
  }
}

const scenarios = {
  async overlays() {
    if (scenario !== 'overlays') return;
    const { playScreens } = await import('./mobile.mjs');
    await playScreens({ evaluate, send, sleep, shot, viewport, flag });
  },
  async responsive() {
    if (scenario !== 'responsive') return; // requires a clean start and touch emulation
    const { mobileScreens } = await import('./mobile.mjs');
    await mobileScreens({ evaluate, send, sleep, shot, viewport, flag });
  },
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
    const poses = Object.fromEntries(Object.entries(manifest).map(([clip, { duration, impactTime, grabTime, releaseTime }]) => [clip,
      releaseTime !== undefined ? [round3(grabTime ?? releaseTime * 0.4), round3(releaseTime - 0.2), releaseTime]
      : impactTime !== undefined ? [round3(impactTime * 0.5), impactTime, round3(impactTime + (duration - impactTime) * 0.35)]
        : clip === 'Defeat' ? [round3(duration * 0.35), round3(duration * 0.7), duration]
          : [round3(duration * 0.3), round3(duration * 0.65)]]));
    const onlyClips = flag('--clip', null)?.split(',');
    // --side: profile view (the miniatures turn a quarter, facing screen right), to judge reach and blade angles.
    if (args.includes('--side')) { await evaluate('window.__cc.viewer.turn(-Math.PI / 2)'); await sleep(300); }
    for (const [clip, times] of Object.entries(poses)) for (const t of onlyClips && !onlyClips.includes(clip) ? [] : times) {
      const ok = await evaluate(`window.__cc.viewer.pose(${JSON.stringify(clip)}, ${t})`);
      if (!ok) throw new Error(`clip ${clip} could not be posed in the browser`);
      await sleep(250);
      await shot(`viewer-${clip.toLowerCase()}${args.includes('--side') ? '-side' : ''}-${String(Math.round(t * 1000)).padStart(4, '0')}`);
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
  suecancel: () => queenCancel(false),
  scarletcancel: () => queenCancel(true),
  async guard() {
    await evaluate("window.__cc.settings.getState().set({whiteArmy:'legends',blackArmy:'legends',pieces:'heroes',scene:'nexo'})");
    await sleep(1750);
    const files = ['b8','g8','c8','f8','a8','h8'];
    const read = square => evaluate(`JSON.stringify(window.__cc.guardAt('${square}'))`).then(JSON.parse);
    const guards = await Promise.all(files.map(read));
    if (new Set(guards.map(g=>g?.id)).size!==6 || guards.map(g=>g?.asset).join(' ')!=='Lancer Lancer Oracle Oracle Bastion Bastion') {
      throw Error('Wrong black back rank: '+JSON.stringify(guards));
    }
    await shot('guard-board');
    console.log('Board', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    // Sample in the browser, independent of how long a screenshot takes on the host.
    for (const [opening,reply,expected,attacks] of [
      [['e4','Nf6','Nc3'],['d2','d3'],'e4 Nf6 Nc3 Nxe4 d3 Nxc3',
        [['f6','e4','emerald-charge','Attack'],['e4','c3','emerald-sweep','Cleave']]],
      [['e4','e5','d4','Bc5','a3'],['c2','c3'],'e4 e5 d4 Bc5 a3 Bxd4 c3 Bxc3+',
        [['c5','d4','oracle-bolt','Attack'],['d4','c3','oracle-seal','Cast']]],
      [['h4','h5','g4','hxg4','h5'],['e2','e4'],'h4 h5 g4 hxg4 h5 Rxh5 e4 Rxh1',
        [['h8','h5','reactor-fist','Attack'],['h5','h1','reactor-quake','Bash']]],
    ]) {
      await evaluate(`window.__cc.store.getState().loadGame(${JSON.stringify(opening)},{kind:'local'})`);
      await sleep(1050);
      for (const [from,to,id,clip] of attacks) {
        const before = await read(from);
        await evaluate(`(() => {
          const samples=window.__guardSamples={events:[], powers:[]};
          const tick=()=>{
            const g=window.__cc.guardAt('${from}');
            if (!g || samples!==window.__guardSamples) return;
            if (samples.events.at(-1)!==g.clip) samples.events.push(g.clip);
            if (g.active && !samples.powers.includes(g.clip)) samples.powers.push(g.clip);
            requestAnimationFrame(tick);
          };
          tick();
        })()`);
        await move(from,to);
        const deadline=Date.now()+14000;
        for (let i=0; await phase()!=='idle'; i++) {
          const g=await read(from);
          if (g?.active || i%6===0) await shot(id+'-'+String(i).padStart(2,'0'));
          if (Date.now()>deadline) throw Error('Stalled '+id);
          await sleep(55);
        }
        await sleep(380);
        const sample=JSON.parse(await evaluate('JSON.stringify(window.__guardSamples)'));
        await evaluate('delete window.__guardSamples');
        const result=await read(to);
        console.log(id, sample, result);
        if (!result || result.id!==before?.id || result.active || !sample.powers.includes(clip)
            || !sample.events.includes('Victory') || await evaluate('window.__ccVariant?.id')!==id) {
          throw Error('Unexpected outcome for '+id);
        }
        if (clip==='Attack') { await move(...reply); await waitIdle(); }
      }
      await sleep(500);
      const played=await evaluate('window.__cc.store.getState().history.join(" ")');
      if (played!==expected || await evaluate('window.__cc.misplaced().length')) throw Error('Unexpected position after '+played);
      console.log(played);
    }
  },
  async botcancel() {
    await evaluate("window.__cc.settings.getState().set({ whiteArmy:'legends',blackArmy:'legends',pieces:'heroes',scene:'nexo' })");
    await sleep(1450);
    const play = async line => {
      for (const [from,to] of line) { await move(from,to); await waitIdle(); }
    };
    const check = async (square, expected) => {
      await waitIdle(10000); await sleep(1200);
      const bot = JSON.parse(await evaluate(`JSON.stringify(window.__cc.botAt('${square}'))`));
      const history = await evaluate('window.__cc.store.getState().history.join(" ")');
      console.log(history, bot);
      if (history !== expected || !bot || bot.shots || bot.jet>.01 || bot.glow || bot.target ||
          await evaluate('window.__cc.misplaced().length')) throw Error('Dirty state after '+expected);
    };
    await play([['d2','d4'],['e7','e5'],['c2','c3']]);
    for (const mode of ['undo','skip']) {
      await move('e5','d4');
      const deadline = Date.now()+6000;
      while (!await evaluate('window.__cc.botAt("e5")?.shots>0')) {
        if (Date.now()>deadline) throw Error('Missed live plasma');
        await sleep(25);
      }
      if (mode==='undo') await evaluate('window.__cc.store.getState().undo()');
      else await evaluate('(() => {const s=window.__cc.store.getState(), id=s.duel.id; s.finishBattle(id); s.finishBattle(id)})()');
      await check(mode==='undo'?'e5':'d4', mode==='undo'?'d4 e5 c3':'d4 e5 c3 exd4');
    }
    await evaluate('window.__cc.store.getState().undo()'); await sleep(1100);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await move('e5','d4'); await check('d4','d4 e5 c3 exd4');
    if (await evaluate('window.__ccVariant?.id')!=='bot-bash') throw Error('Expected reduced motion');
    await send('Emulation.setEmulatedMedia',{features:[]});
    await evaluate('window.__cc.store.getState().reset()'); await sleep(1000);
    await play([['a2','a3'],['e7','e5'],['a3','a4'],['e5','e4'],['d2','d4']]);
    await move('e4','d3'); await check('d3','a3 e5 a4 e4 d4 exd3');
    if (await evaluate('window.__ccVariant?.id')!=='ambush') throw Error('Expected en passant ambush');
  },
  async doombot() {
    await evaluate("window.__cc.settings.getState().set({ whiteArmy:'legends',blackArmy:'legends',pieces:'heroes',scene:'nexo' })");
    await sleep(1450);
    const read = square => evaluate(`JSON.stringify(window.__cc.botAt('${square}'))`).then(JSON.parse);
    const bots = await Promise.all([...('abcdefgh')].map(file => read(file+'7')));
    if (new Set(bots.map(b => b?.id)).size !== 8 || bots.some(b => !b || b.glow)) throw Error('Expected eight independent Doombots');
    console.log('Initial board', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await shot('bots-board');
    await move('d2','d4'); await waitIdle();
    await move('e7','e5');
    let flight = false;
    for (let i=0; i<35 && await phase()!=='idle'; i++) {
      const current = await read('e5') ?? await read('e7');
      if (current?.clip==='Move' && current.jet>.48 && !flight) {
        flight=true;
        await shot('bots-flight');
      }
      await sleep(20);
    }
    await waitIdle();
    if (!flight) throw Error('Missing thrusters');
    await move('c2','c3'); await waitIdle();
    for (const [from,to,id,clip,reply] of [
      ['e5','d4','bot-pulse','Attack',['g1','f3']],
      ['d4','c3','bot-salvo','Throw',['a2','a3']],
      ['c3','b2','bot-bash','Bash',null],
      ['c1','b2',null,'Defeat',null],
    ]) {
      await move(from,to);
      const clips=new Set();
      let travel=0, shots=0;
      for (let i=0; i<110 && await phase()!=='idle'; i++) {
        const sample=await read(id ? from : to);
        if (sample) {
          clips.add(sample.clip);
          travel=Math.max(travel,sample.range);
          shots=Math.max(shots,sample.shots);
          if (i%5===0 || sample.range>.28) await shot(`${id ?? 'bot-defence'}-${String(i).padStart(2,'0')}`);
        }
        await sleep(32);
      }
      await waitIdle(12000);
      console.log(id, [...clips], travel, shots);
      if (!clips.has(clip)) throw Error('Missing '+clip);
      if (id) {
        if (await evaluate('window.__ccVariant?.id')!==id || !clips.has('Victory')) throw Error('Unexpected bot duel');
        if (clip!=='Bash' && (travel<.32 || shots!==(clip==='Throw'?2:1))) throw Error('Check trajectory');
        await sleep(380);
        const rest=await read(to);
        if (!rest || rest.glow || rest.shots || rest.jet>.01 || rest.target) throw Error('Effects persisted '+JSON.stringify(rest));
      } else if (!clips.has('Block') || !clips.has('Hit')) throw Error('Missing defensive reaction');
      if (reply) { await move(...reply); await waitIdle(); }
    }
    await sleep(500);
    const history=await evaluate('window.__cc.store.getState().history.join(" ")');
    console.log(history);
    if (history!=='d4 e5 c3 exd4 Nf3 dxc3 a3 cxb2 Bxb2' || await evaluate('window.__cc.misplaced().length')) throw Error('Incorrect final position');
    await shot('bots-after');
  },
  async scarlet() {
    // Default deterministic choreography, including a checking capture. No forced variants.
    await evaluate("window.__cc.settings.getState().set({ whiteArmy: 'legends', blackArmy: 'legends', pieces: 'heroes', scene: 'nexo' })");
    await sleep(1400);
    for (const [from, to] of [['e2','e4'], ['e7','e5'], ['d2','d4'], ['d8','h4'], ['d1','d3']]) {
      await move(from, to); await waitIdle();
    }
    await shot('scarlet-board');
    for (const [from, to, variant, clip, power, reply] of [
      ['h4','e4','scarlet-chaos','Cast','Sigil',['f1','e2']],
      ['e4','g2','scarlet-orb','Throw','Bolt',['d3','g3']],
      ['g2','g3','scarlet-strike','Attack','Bolt',null],
      ['h2','g3',null,'Block','Ward',null],
    ]) {
      await move(from, to);
      const clips = new Set();
      const square = variant ? from : to;
      let peak = 0;
      for (let i = 0; i < 55 && await phase() !== 'idle'; i++) {
        // Once the capture commits, the destination identifies a different actor.
        const sample = await evaluate(`window.__cc.hasPiece('${from}') && JSON.stringify([
          window.__cc.clipAt('${square}')?.current, window.__cc.magicAt('${square}').${power}
        ])`);
        if (sample) {
          const [current, scale] = JSON.parse(sample);
          clips.add(current);
          peak = Math.max(peak, scale);
        }
        if (i % 3 === 0) await shot(`${variant ?? 'scarlet-ward'}-${String(i).padStart(2, '0')}`);
        await sleep(60);
      }
      await waitIdle();
      const actual = await evaluate('window.__ccVariant?.id');
      console.log(variant, actual, [...clips], power, peak);
      if (peak < .45 || (variant && actual !== variant) || !clips.has(clip)) throw new Error('Unexpected spell or clip at ' + to);
      if (variant) {
        if (!clips.has('Victory')) throw new Error('Missing victory before landing');
        await sleep(450);
        const rest = JSON.parse(await evaluate(`JSON.stringify(window.__cc.magicAt('${to}'))`));
        if (Math.max(rest.Bolt, rest.Ward, rest.Sigil) > .01 || Math.min(rest.Hex_R, rest.Hex_L) < .5) {
          throw new Error('Unexpected magic after capture ' + JSON.stringify(rest));
        }
      }
      if (reply) { await move(...reply); await waitIdle(); }
    }
    await sleep(500);
    const history = await evaluate('window.__cc.store.getState().history.join(" ")');
    if (history !== 'e4 e5 d4 Qh4 Qd3 Qxe4+ Be2 Qxg2 Qg3 Qxg3 hxg3' || await evaluate('window.__cc.misplaced().length')) {
      throw new Error('Unexpected final position after ' + history + ' ' + await evaluate('JSON.stringify(window.__cc.misplaced())'));
    }
    console.log(history);
    await shot('scarlet-after');
  },
  async sue() {
    // Default deterministic choreography, including a checking capture. No forced variants.
    await evaluate("window.__cc.settings.getState().set({ whiteArmy: 'legends', blackArmy: 'legends', pieces: 'heroes', scene: 'nexo' })");
    await sleep(1400);
    for (const [from, to] of [['e2','e4'], ['e7','e5'], ['d1','h5'], ['d7','d5']]) {
      await move(from, to); await waitIdle();
    }
    await shot('sue-board');
    for (const [from, to, variant, clip, reply] of [
      ['h5','e5','sue-veil','Promote',['f8','e7']],
      ['e5','g7','sue-field','Cast',['e7','f6']],
      ['g7','h8','sue-pulse','Attack',null],
    ]) {
      await move(from, to);
      const clips = new Set();
      let powered = false;
      for (let i = 0; i < 55 && await phase() !== 'idle'; i++) {
        clips.add(await evaluate(`window.__cc.clipAt('${from}')?.current`));
        const fx = JSON.parse(await evaluate(`JSON.stringify(window.__cc.fieldsAt('${from}'))`));
        powered ||= clip === 'Promote' ? fx?.phase > .9 : fx?.fields > 0;
        if (i % 3 === 0) await shot(`${variant}-${String(i).padStart(2, '0')}`);
        await sleep(60);
      }
      await waitIdle();
      const actual = await evaluate('window.__ccVariant?.id');
      console.log(variant, actual, [...clips], powered);
      if (!powered || actual !== variant || !clips.has(clip)) throw new Error('Unexpected spell or clip at ' + to);
      const rest = JSON.parse(await evaluate(`JSON.stringify(window.__cc.fieldsAt('${to}'))`));
      if (rest?.phase !== 0 || rest.fields !== 0) throw new Error('Power persisted after capture');
      if (reply) { await move(...reply); await waitIdle(); }
    }
    await sleep(500);
    const history = await evaluate('window.__cc.store.getState().history.join(" ")');
    if (history !== 'e4 e5 Qh5 d5 Qxe5+ Be7 Qxg7 Bf6 Qxh8' || await evaluate('window.__cc.misplaced().length')) {
      throw new Error('Unexpected final position after ' + history + ' ' + await evaluate('JSON.stringify(window.__cc.misplaced())'));
    }
    console.log(history);
    await shot('sue-after');
  },
  async strange() {
    // Default deterministic choreography, including a checking capture. No forced variants.
    await evaluate("window.__cc.settings.getState().set({ whiteArmy: 'legends', blackArmy: 'legends', pieces: 'heroes', scene: 'nexo' })");
    await sleep(1400);
    for (const [from, to] of [['e2','e4'], ['e7','e5'], ['f1','c4'], ['f8','c5']]) {
      await move(from, to); await waitIdle();
    }
    await shot('strange-board');
    for (const [from, to, variant, clip, reply] of [
      ['c4','f7','runes','Cast',['e8','e7']],
      ['f7','g8','bolt','Attack',['e7','f8']],
      ['g8','h7','beam','Attack',null],
    ]) {
      await move(from, to);
      const clips = new Set();
      for (let i = 0; i < 36 && await phase() !== 'idle'; i++) {
        clips.add(await evaluate(`window.__cc.clipAt('${from}')?.current`));
        if (i % 3 === 0) await shot(`strange-${variant}-${String(i).padStart(2, '0')}`);
        await sleep(60);
      }
      await waitIdle();
      const actual = await evaluate('window.__ccVariant?.id');
      console.log(variant, actual, [...clips]);
      if (actual !== variant || !clips.has(clip)) throw new Error('Unexpected spell or clip at ' + to);
      if (reply) { await move(...reply); await waitIdle(); }
    }
    await sleep(500);
    const history = await evaluate('window.__cc.store.getState().history.join(" ")');
    if (history !== 'e4 e5 Bc4 Bc5 Bxf7+ Ke7 Bxg8 Kf8 Bxh7' || await evaluate('window.__cc.misplaced().length')) {
      throw new Error('Unexpected final position after ' + history);
    }
    console.log(history);
    await shot('strange-after');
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
  async perf() {
    // Frame times measured with requestAnimationFrame on the running game (use --gpu for the real GPU).
    const renderer = await evaluate(`(() => { const gl = document.querySelector('canvas').getContext('webgl2'); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })()`);
    console.log('renderer:', renderer, '· viewport', `${viewport.width}x${viewport.height}@${viewport.deviceScaleFactor}`, uncapped ? '· uncapped' : '· vsync', cpuRate > 1 ? `· CPU ${cpuRate}× slower` : '');
    const sample = ms => evaluate(`new Promise(res => { const d = []; let last = performance.now(); const t0 = last; const f = now => { d.push(now - last); if (now - last > 34) (window.__ccHitches ??= []).push([+(last - t0).toFixed(0), +(now - last).toFixed(0)]); last = now; if (now - t0 < ${ms}) requestAnimationFrame(f); else res(d); }; requestAnimationFrame(f); })`);
    const rows = [];
    const measure = async (label, ms, during) => {
      const pending = sample(ms);
      if (during) await during();
      const d = (await pending).slice(2).sort((a, b) => a - b);
      const sum = d.reduce((a, b) => a + b, 0), q = p => d[Math.min(d.length - 1, Math.floor(d.length * p))];
      const row = { label, fps: +(d.length / (sum / 1000)).toFixed(1), median: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), worst: +d.at(-1).toFixed(1), over33: d.filter(x => x > 33.4).length, frames: d.length };
      const hitches = await evaluate('JSON.stringify(window.__ccHitches ?? []); '); await evaluate('window.__ccHitches = []');
      rows.push(row); console.log('perf', JSON.stringify(row), hitches !== '[]' ? `hitches [at ms, ms]: ${hitches}` : '');
    };
    await sleep(1500);
    await measure('strategic idle (32 pieces)', 5000);
    console.log('render info:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await evaluate(`window.__cc.camera.focus([0.7, 0.6, 3.92], 1.8, Math.PI)`); await sleep(1400);
    await measure('close-up (king, shadows in view)', 4000);
    await evaluate(`window.__cc.camera.home()`); await sleep(1400);
    for (const [f, t] of [['b1', 'c3'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    // --profile: CPU profile of the knight duel; prints the heaviest functions inside each hitch.
    const profiling = args.includes('--profile');
    if (profiling) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 200 }); await send('Profiler.start'); }
    await measure('knight duel (charge, dust, trails)', 4200, () => move('c3', 'd5'));
    if (profiling) {
      const { profile } = await send('Profiler.stop');
      const byId = new Map(profile.nodes.map(n => [n.id, n]));
      const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
      let t = profile.startTime; const times = profile.timeDeltas.map(d => (t += d));
      // The longest uninterrupted busy stretch (no idle sample): the hitch's task.
      const all = profile.samples.map((id, i) => [times[i], id]);
      const idle = id => byId.get(id).callFrame.functionName === '(idle)';
      let best = [0, -1], start = 0;
      for (let i = 0; i < all.length; i++) { if (idle(all[i][1])) { start = i + 1; continue; } if (all[i][0] - all[start][0] > (all[best[1]]?.[0] ?? 0) - (all[best[0]]?.[0] ?? 0)) best = [start, i]; }
      const window = all.slice(best[0], best[1] + 1), self = new Map(), total = new Map();
      console.log('longest busy stretch:', ((window.at(-1)[0] - window[0][0]) / 1000).toFixed(1), 'ms');
      for (const [, id] of window) {
        const f = byId.get(id).callFrame; const k = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber}`; self.set(k, (self.get(k) ?? 0) + 1);
        const seen = new Set(); for (let n = id; n; n = parent.get(n)) { const c = byId.get(n).callFrame; const key = `${c.functionName || '(anon)'} ${c.url.split('/').pop().split('?')[0]}:${c.lineNumber}`; if (!seen.has(key)) { seen.add(key); total.set(key, (total.get(key) ?? 0) + 1); } }
      }
      const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${(v * 0.2).toFixed(1)}ms ${k}`).join('\n  ');
      console.log(`hitch: ${window.length} samples\n self:\n  ${top(self)}\n inclusive:\n  ${top(total)}`);
    }
    await waitIdle();
    for (const [f, t] of [['d8', 'd5'], ['e2', 'e4']]) { await move(f, t); await waitIdle(); }
    await measure('queen duel (orbit camera)', 4400, () => move('d5', 'e4'));
    await waitIdle();
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('history:', JSON.stringify(history));
    if (pack === 'legends') {
      // No screenshots during measurement. Include the first draw of each field shader.
      await evaluate("window.__cc.store.getState().newGame({kind:'local'})");
      await sleep(1300);
      for (const [from,to] of [['e2','e4'],['e7','e5'],['d1','h5'],['d7','d5']]) {
        await move(from,to); await waitIdle();
      }
      for (const [from,to,variant,reply] of [
        ['h5','e5','sue-veil',['f8','e7']],
        ['e5','g7','sue-field',['e7','f6']],
        ['g7','h8','sue-pulse',null],
      ]) {
        await measure(variant, variant==='sue-veil' ? 5500 : 4100, () => move(from,to));
        await waitIdle();
        if (await evaluate('window.__ccVariant?.id') !== variant) throw new Error('Missing ' + variant);
        if (reply) { await move(...reply); await waitIdle(); }
      }
    }
    const worst = rows.reduce((a, b) => (b.p95 > a.p95 ? b : a));
    console.log('perf summary: min fps', Math.min(...rows.map(r => r.fps)), '· worst p95', worst.p95, 'ms in', worst.label);
  },
  async orb() {
    // The fallen bishop's orb gutters and goes dark (1.e4 d5 2.Bc4 dxc4); pieces in the way of the
    // lens are hidden during the duel and all come back after.
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['f1', 'c4']]) { await move(f, t); await waitIdle(); }
    const before = await evaluate('window.__cc.glowAt("c4")');
    await move('d5', 'c4');
    const samples = [];
    let hiddenMax = 0;
    for (let i = 0; i < 24; i++) {
      samples.push(await evaluate('window.__cc.glowAt("c4")'));
      const h = await evaluate('JSON.stringify(window.__cc.hiddenActors())').then(JSON.parse);
      hiddenMax = Math.max(hiddenMax, h.hidden.length);
      if (i % 4 === 1) await shot(`orb-${String(i).padStart(2, '0')}`);
      await sleep(90);
    }
    await waitIdle(); await sleep(700);
    const after = await evaluate('JSON.stringify(window.__cc.hiddenActors())').then(JSON.parse);
    console.log('orb glow: before', before, '→ during', samples.map(x => x === null ? '·' : x.toFixed(2)).join(' '));
    console.log('pieces hidden from the lens (max):', hiddenMax, '· hidden after the duel:', JSON.stringify(after.hidden));
    const low = Math.min(...samples.filter(x => x !== null));
    if (!(before > 1) || !(low < 0.1)) throw new Error('the fallen bishop orb did not go dark');
    if (after.hidden.length) throw new Error('pieces left hidden after the duel');
  },
  async occluders() {
    // Captures in a crowded board: which framing the lens picks (side, lift), what it hides, and that
    // everything comes back. Shots of the busiest moment of each duel.
    const duels = [
      ['queen in the ranks', [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5'], ['d8', 'd5'], ['b1', 'c3']], ['d5', 'd2']],
      ['knight into the pawns', [['g1', 'f3'], ['e7', 'e5'], ['f3', 'e5'], ['d7', 'd6'], ['e5', 'f7']], ['e8', 'f7']],
      ['rook up the file', [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']], ['h1', 'h6']],
      ['bishop across the board', [['e2', 'e3'], ['b7', 'b6'], ['d1', 'f3'], ['c8', 'b7'], ['a2', 'a3']], ['b7', 'f3']],
    ];
    const rows = [];
    for (const [label, setup, [f, t]] of duels) {
      await evaluate('window.__cc.store.getState().reset()'); await sleep(500);
      for (const [a, b] of setup) { await move(a, b); await waitIdle(8000).catch(async e => { throw new Error(`${label}: ${a}-${b} did not play (${e.message}); history ${await evaluate('JSON.stringify(window.__cc.store.getState().history)')}`); }); }
      console.log('duel:', label, f, '→', t);
      await move(f, t);
      let maxHidden = 0;
      for (let i = 0; i < 26; i++) {
        const h = await evaluate('JSON.stringify(window.__cc.hiddenActors())').then(JSON.parse);
        maxHidden = Math.max(maxHidden, h.hidden.length);
        if (i === 11) { await shot(`occluders-${label.split(' ')[0]}`); console.log('  lens', (await evaluate('JSON.stringify(window.__cc.cameraInfo().position.map(v => +v.toFixed(2)))')), 'nearest', await evaluate('JSON.stringify(window.__cc.nearLens())')); }
        await sleep(80);
      }
      await waitIdle(8000); await sleep(800);
      const framing = await evaluate('JSON.stringify(window.__ccFraming)').then(JSON.parse);
      console.log('  planned shots', JSON.stringify(framing.shots));
      const after = await evaluate('JSON.stringify(window.__cc.hiddenActors())').then(JSON.parse);
      rows.push({ label, plan: framing.plan, side: framing.side, lift: framing.lift, planned: framing.hidden.join(' ') || '—', maxHidden, after: after.hidden.length });
      if (after.hidden.length) throw new Error(`${label}: ${after.hidden} left hidden`);
    }
    console.table(rows);
  },
  async cpu() {
    // Against the CPU, through the menu like a player: the CPU answers, its pieces can't be moved by
    // the player, the level changes mid-game, undo gives back two plies, and its captures are duels.
    const state = () => evaluate('JSON.stringify((s => ({ history: s.history, mode: s.mode, thinking: s.thinking, phase: s.phase, duel: !!s.duel, selected: s.selected }))(window.__cc.store.getState()))').then(JSON.parse);
    const clickText = text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(text)})); if (!b) throw new Error('no button ' + ${JSON.stringify(text)}); b.click(); })()`);
    await evaluate('window.__cc.ui.getState().setMenu(true)'); await sleep(300);
    await clickText('Contra IA'); await sleep(200);
    await clickText('Escudero'); await evaluate('document.querySelector(".menu-group .segmented button").click()'); await shot('cpu-menu');
    await evaluate('document.querySelector(".menu-actions .menu-start").click()'); await sleep(500);
    let st = await state();
    console.log('mode:', JSON.stringify(st.mode));
    if (st.mode.kind !== 'cpu' || st.mode.human !== 'w' || st.mode.level !== 0) throw new Error('menu did not start a CPU game');
    await move('e2', 'e4');
    let sawThinking = false;
    for (let i = 0; i < 60; i++) { st = await state(); if (st.thinking) { sawThinking = true; if (i === 3) await shot('cpu-thinking'); } if (st.history.length === 2 && st.phase === 'idle') break; await sleep(100); }
    console.log('after 1.e4:', JSON.stringify(st.history), '· thinking shown:', sawThinking);
    if (st.history.length !== 2 || !sawThinking) throw new Error('the CPU did not answer');
    // Its pieces are not ours: clicking one selects nothing.
    await click('g8'); await sleep(200);
    if ((await state()).selected) throw new Error('the player could select a CPU piece');
    await evaluate(`[...document.querySelectorAll('.level-control button')][1].click()`); await evaluate(`[...document.querySelectorAll('.level-control button')][1].click()`);
    st = await state(); console.log('level after + +:', st.mode.level);
    if (st.mode.level !== 2) throw new Error('level control did not change the level');
    await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    st = await state(); console.log('after undo:', JSON.stringify(st.history));
    if (st.history.length !== 0) throw new Error('undo against the CPU did not give back both plies');
    // A free queen: 1.e4 e5 2.Nf3 Qh4?? — the CPU (White, Caballero) must take it with a duel.
    await evaluate(`window.__cc.store.getState().loadGame(['e4','e5','Nf3','Qh4'], { kind: 'cpu', human: 'b', level: 2 })`);
    let duelSeen = false;
    for (let i = 0; i < 120; i++) { st = await state(); if (st.duel) { if (!duelSeen) await sleep(900), await shot('cpu-duel'); duelSeen = true; } if (st.history.length === 5 && st.phase === 'idle') break; await sleep(100); }
    console.log('CPU reply to 2...Qh4??:', st.history.at(-1), '· duel:', duelSeen);
    if (st.history[4] !== 'Nxh4' || !duelSeen) throw new Error('the CPU did not take the hanging queen with a duel');
    // Playing Black from the start: the CPU opens.
    await evaluate(`window.__cc.store.getState().newGame({ kind: 'cpu', human: 'b', level: 4 })`);
    const t0 = Date.now();
    for (let i = 0; i < 80; i++) { st = await state(); if (st.history.length === 1 && st.phase === 'idle') break; await sleep(100); }
    console.log('Gran Maestre opens with', st.history[0], 'after', Date.now() - t0, 'ms');
    if (st.history.length !== 1) throw new Error('the CPU did not open as White');
    await shot('cpu-panel');
  },
  async modes() {
    // Save and continue after a reload; quick battles are faster; battles off keep the camera home.
    const state = () => evaluate('JSON.stringify((s => ({ history: s.history, mode: s.mode, phase: s.phase }))(window.__cc.store.getState()))').then(JSON.parse);
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    const timeCapture = async (battles, from, to) => {
      await evaluate(`window.__cc.settings.getState().set({ battles: '${battles}' })`);
      const t0 = Date.now(); let minDistance = 99;
      await move(from, to);
      while (Date.now() - t0 < 9000) {
        minDistance = Math.min(minDistance, (await evaluate('JSON.stringify(window.__cc.cameraInfo())').then(JSON.parse)).distance);
        if (Date.now() - t0 > 300 && await phase() === 'idle') break; await sleep(50);
      }
      return { ms: Date.now() - t0, minDistance: +minDistance.toFixed(2) };
    };
    const full = await timeCapture('full', 'e4', 'd5');
    await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    const quick = await timeCapture('quick', 'e4', 'd5');
    await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    const off = await timeCapture('off', 'e4', 'd5');
    console.log('capture exd5 — full:', JSON.stringify(full), '· quick:', JSON.stringify(quick), '· off:', JSON.stringify(off));
    if (!(quick.ms < full.ms * 0.8)) throw new Error('quick battles are not faster');
    if (!(off.ms < 2000) || off.minDistance < 10) throw new Error('battles off still took the camera or too long');
    const history = (await state()).history;
    if (history.at(-1) !== 'exd5' || history.length !== 3) throw new Error('capture did not commit once in each mode');
    await evaluate(`window.__cc.settings.getState().set({ battles: 'full' })`);
    // Reload: the menu offers to continue, and continuing restores the exact game.
    await send('Page.navigate', { url }); await sleep(300);
    for (let i = 0; i < 120; i++) { if (await evaluate(readyCheck).catch(() => false)) break; await sleep(150); }
    await sleep(1200);
    const offer = await evaluate(`document.querySelector('.menu-resume')?.innerText ?? ''`);
    await shot('modes-continue');
    console.log('menu after reload:', JSON.stringify(offer.replace(/\n+/g, ' | ')));
    if (!/Continuar/.test(offer)) throw new Error('no continue offer after reload');
    await evaluate(`document.querySelector('.menu-resume').click()`); await sleep(1500);
    const restored = (await state()).history;
    console.log('restored:', JSON.stringify(restored));
    if (JSON.stringify(restored) !== JSON.stringify(history)) throw new Error('continue did not restore the game');
    await shot('modes-restored');
  },
  async sounds() {
    // Every effect rendered offline in the browser (same recipes as live): level, length, a WAV and a
    // spectrogram each, and a contact sheet. Faction and weight variants where the recipe has them.
    const variants = [];
    for (const name of JSON.parse(await evaluate('JSON.stringify(window.__cc.audio.names)'))) {
      if (['select', 'glide', 'arcaneCharge', 'arcaneBolt', 'arcaneImpact', 'dissolve', 'triumph', 'fanfare'].includes(name)) variants.push([name, { color: 'w' }], [name, { color: 'b' }]);
      else if (name === 'fall' || name === 'hurt') variants.push([name, { weight: 0.95 }], [name, { weight: 1.7 }]);
      else variants.push([name, {}]);
    }
    const dir = join(out, 'sfx'); mkdirSync(dir, { recursive: true });
    const rows = [], problems = [];
    for (const [name, params] of variants) {
      const seconds = ['toll', 'fanfare', 'draw'].includes(name) ? 6 : 3;
      const r = JSON.parse(await evaluate(`(async () => {
        const r = await window.__cc.audio.render(${JSON.stringify(name)}, ${JSON.stringify(params)}, ${seconds});
        const i16 = new Int16Array(r.data.length);
        for (let i = 0; i < r.data.length; i++) i16[i] = Math.max(-1, Math.min(1, r.data[i])) * 32767;
        const u8 = new Uint8Array(i16.buffer); let bin = '';
        for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return JSON.stringify({ peak: r.peak, rms: r.rms, audible: r.audible, end: r.end, nonFinite: r.nonFinite, b64: btoa(bin) });
      })()`));
      const label = name + (params.color ? `-${params.color}` : params.weight ? `-w${params.weight}` : '');
      const pcm = Buffer.from(r.b64, 'base64'), header = Buffer.alloc(44);
      header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVEfmt ', 8); header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22); header.writeUInt32LE(44100, 24); header.writeUInt32LE(88200, 28);
      header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
      const wav = join(dir, `${label}.wav`); writeFileSync(wav, Buffer.concat([header, pcm]));
      spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-lavfi', `atrim=0:${Math.min(seconds, Math.max(0.4, r.audible + 0.1))},showspectrumpic=s=360x150:legend=0:scale=log:color=magma:fscale=log`, join(dir, `${label}.png`)]);
      const row = { label, peak: +r.peak.toFixed(3), rms: +r.rms.toFixed(4), audible: +r.audible.toFixed(2), end: +r.end.toFixed(2) };
      rows.push(row);
      if (r.nonFinite) problems.push(`${label}: ${r.nonFinite} non-finite samples`);
      if (r.peak < 0.02) problems.push(`${label}: nearly silent (peak ${row.peak})`);
      if (r.peak > 1.2) problems.push(`${label}: too hot before the limiter (peak ${row.peak})`);
      if (r.audible > seconds - 0.05) problems.push(`${label}: still sounding at the end of the render`);
      if (r.audible > r.end + 0.02) problems.push(`${label}: rings ${row.audible}s, recipe said it ends at ${row.end}s`);
    }
    console.table(rows);
    // Contact sheet: every spectrogram with its name and numbers, screenshotted in this same browser.
    const cells = rows.map(r => `<figure><img src="data:image/png;base64,${readFileSync(join(dir, `${r.label}.png`)).toString('base64')}"><figcaption><b>${r.label}</b> peak ${r.peak} · ${r.audible}s</figcaption></figure>`).join('');
    const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#0b1018;color:#e7d9c3;font:12px system-ui;padding:14px}h1{font:600 16px system-ui;margin:0 0 10px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}figure{margin:0;background:#141e2c;border:1px solid #2a3547;border-radius:6px;padding:6px}img{width:100%;height:92px;display:block;object-fit:fill;image-rendering:auto}figcaption{margin-top:4px;color:#9fb0bf}b{color:#f0d9a8}</style><h1>Crown &amp; Clash · sound effects (offline render, log-frequency spectrograms)</h1><main>${cells}</main>`;
    const { frameTree } = await send('Page.getFrameTree');
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
    const height = await evaluate('document.documentElement.scrollHeight');
    await send('Emulation.setDeviceMetricsOverride', { ...viewport, height });
    await sleep(300); await shot('sfx-sheet');
    await reloadGame();
    if (problems.length) throw new Error('sound problems:\n  ' + problems.join('\n  '));
  },
  async audio() {
    // Live game: every sound is asked for at its moment and actually played (context unlocked by the
    // first real click). Cue times are logged by wrapping the store's battleCue.
    await evaluate(`(() => { const cues = window.__cueLog = []; const s = window.__cc.store.getState(); const orig = s.battleCue;
      window.__cc.store.setState({ battleCue: (id, cue) => { cues.push([cue, performance.now()]); orig(id, cue); } }); window.__cc.audio.engine.trace.length = 0; })()`);
    const trace = async () => JSON.parse(await evaluate('JSON.stringify(window.__cc.audio.engine.trace)'));
    const reset = () => evaluate('window.__cc.audio.engine.trace.length = 0; window.__cueLog.length = 0');
    const problems = [];
    // Selection and deselection.
    await click('e2'); await sleep(150); await click('e2'); await sleep(150);
    let t = await trace();
    console.log('select/deselect:', t.map(x => `${x.name}${x.played ? '' : '(dropped)'}`).join(' '));
    if (t[0]?.name !== 'select' || !t[0].played || t[1]?.name !== 'deselect') problems.push('select/deselect not heard');
    // A pawn walks (footfalls), the knight leaps (leap + hoof).
    await reset(); await move('e2', 'e4'); await waitIdle(); await move('g8', 'f6'); await waitIdle();
    t = await trace();
    console.log('moves:', t.map(x => x.name).join(' '));
    if (t.filter(x => x.name === 'step').length < 2 || !t.some(x => x.name === 'leap') || !t.some(x => x.name === 'hoof')) problems.push('move sounds missing');
    // Duels of three families: each sound at its cue.
    const duel = async (from, to, label, impactSound) => {
      await reset(); await move(from, to); await waitIdle(8000); await sleep(400);
      const tr = await trace(), cues = JSON.parse(await evaluate('JSON.stringify(window.__cueLog)'));
      const impact = cues.find(c => c[0] === 'impact')?.[1];
      const hit = tr.find(x => x.name === impactSound);
      const offset = hit && impact !== undefined ? hit.at - impact : NaN;
      console.log(`${label}:`, tr.map(x => `${x.name}@${impact !== undefined ? Math.round(x.at - impact) : '?'}`).join(' '), `· ${impactSound} vs impact cue: ${offset.toFixed(1)} ms`);
      if (!(Math.abs(offset) < 20)) problems.push(`${label}: ${impactSound} off the impact cue by ${offset} ms`);
      if (tr.some(x => !x.played)) problems.push(`${label}: dropped ${tr.filter(x => !x.played).map(x => x.name)}`);
      const v = JSON.parse(await evaluate('JSON.stringify(window.__ccVariant ?? {})'));
      const needs = v.defeat === 'launch' || v.defeat === 'disintegrate' ? ['hurt', 'dissolve', 'triumph'] : ['hurt', 'fall', 'dissolve', 'triumph'];
      for (const need of needs) if (!tr.some(x => x.name === need)) problems.push(`${label}: no ${need}`);
    };
    const play = async moves => { for (const [f, t] of moves) { await move(f, t); await waitIdle(8000); } };
    const fresh = async () => { await evaluate('window.__cc.store.getState().reset()'); await sleep(600); };
    await fresh(); await play([['e2', 'e4'], ['d7', 'd5']]);
    if (args.includes('--stacks')) await evaluate(`(() => { const e = window.__cc.audio.engine; const orig = e.play.bind(e); window.__stacks = []; e.play = (n, o, i) => { if (n === 'step') window.__stacks.push(new Error().stack.split('\\n').slice(2, 9).join(' | ')); return orig(n, o, i); }; })()`);
    await duel('e4', 'd5', 'pawn (light-melee)', 'clash');
    if (args.includes('--stacks')) console.log(await evaluate('JSON.stringify(window.__stacks, null, 1)'));
    await duel('d8', 'd5', 'queen (finisher)', 'clash');
    await fresh(); await play([['b1', 'c3'], ['d7', 'd5']]);
    await duel('c3', 'd5', 'knight (mounted charge)', 'lanceHit');
    await fresh(); await play([['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']]);
    await duel('h1', 'h6', 'rook (heavy smash)', 'smash');
    await fresh(); await play([['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['f8', 'c5']]);
    await duel('c4', 'f7', 'bishop (arcane)', 'arcaneImpact');
    t = await trace();
    const triumph = t.findIndex(x => x.name === 'triumph'), check = t.findIndex(x => x.name === 'check');
    console.log('after Bxf7+: check', check > triumph ? 'after the duel' : check < 0 ? 'missing' : 'too early');
    if (!(check > triumph)) problems.push('check sting not after the duel');
    // Checkmate: the bell as the king surrenders, the fanfare with the winner; no check sting.
    await fresh(); await reset();
    await play([['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4']]);
    await reset(); await move('d8', 'h4');
    for (let i = 0; i < 80 && !(await evaluate(`!!document.querySelector('.ending-overlay')`)); i++) await sleep(100);
    t = await trace();
    const toll = t.find(x => x.name === 'toll'), fanfare = t.find(x => x.name === 'fanfare');
    console.log('mate:', t.map(x => x.name).join(' '), '· fanfare after toll:', fanfare && toll ? Math.round(fanfare.at - toll.at) : '?', 'ms');
    if (!toll || !fanfare || t.some(x => x.name === 'check')) problems.push('mate sounds wrong');
    await reset(); await evaluate(`[...document.querySelectorAll('.ending-actions button')].find(b => b.textContent.includes('Deshacer')).click()`); await sleep(300);
    t = await trace();
    if (!t.some(x => x.name === 'rewind')) problems.push('undo is silent');
    // Mute (M key) stops everything and is remembered.
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'm', code: 'KeyM', text: 'm' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'm', code: 'KeyM' });
    await reset(); await click('d2'); await sleep(150); await click('d2');
    t = await trace();
    const stored = await evaluate(`localStorage.getItem('crown-clash.audio')`);
    console.log('muted:', t.map(x => `${x.name}${x.played ? '' : '(muted)'}`).join(' '), '· stored', stored);
    if (t.some(x => x.played) || !/"muted":true/.test(stored ?? '')) problems.push('mute did not silence or was not stored');
    await evaluate(`window.__cc.audio.settings.getState().toggleMute()`);
    console.log('context:', await evaluate('window.__cc.audio.engine.running'));
    if (problems.length) throw new Error('audio problems:\n  ' + problems.join('\n  '));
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
    if (!/JAQUE MATE/.test(dialog) || !/Victoria de Negras/.test(dialog) || !dialog.includes('Qh4#')) throw new Error('no checkmate result screen');
    await evaluate(`[...document.querySelectorAll('.ending-actions button')].find(b => b.textContent.includes('Deshacer')).click()`);
    await sleep(1200); await shot('mate-undone');
    const after = JSON.parse(await evaluate('JSON.stringify(window.__cc.clipAt("e1"))'));
    const open = await evaluate(`!!document.querySelector('.ending-overlay')`);
    const history = JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)'));
    console.log('after undo: history', JSON.stringify(history), '· king', JSON.stringify(after), '· dialog open', open);
    if (open || history.length !== 3 || after?.current === 'Defeat') throw new Error('undo did not restore the position after the mate');
  },
  async phone() {
    // Phone layout (run with --mobile): the page never scrolls while playing, the board fills the
    // screen, camera lock keeps the board centred after every capture, and the panel opens as a sheet over it.
    const scroll = () => evaluate('JSON.stringify({ y: window.scrollY, doc: document.documentElement.scrollHeight, inner: window.innerHeight, board: (() => { const r = document.querySelector(".board-area").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })() })');
    const cam = async () => JSON.parse(await evaluate('JSON.stringify(window.__cc.cameraInfo())'));
    // Force mobile cameraLock on (emulated Chrome desktop pointer may not match pointer: coarse).
    await evaluate('document.querySelector(".cam-lock")?.getAttribute("aria-pressed") !== "true" && document.querySelector(".cam-lock")?.click()');
    await sleep(350);
    const homeCam = await cam();
    await shot('phone-start');
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5'], ['d8', 'd5'], ['b1', 'c3'], ['d5', 'e5']]) {
      await move(f, t); await waitIdle(9000);
      const s = JSON.parse(await scroll());
      const c = await cam();
      const posDrift = Math.hypot(c.position[0] - homeCam.position[0], c.position[1] - homeCam.position[1], c.position[2] - homeCam.position[2]);
      const tgtDrift = Math.hypot(c.target[0] - homeCam.target[0], c.target[1] - homeCam.target[1], c.target[2] - homeCam.target[2]);
      console.log(`after ${f}-${t}:`, JSON.stringify(s), `cam drift pos=${posDrift.toFixed(3)} tgt=${tgtDrift.toFixed(3)}`);
      if (s.y !== 0 || s.doc > s.inner + 1) throw new Error(`the page scrolled or overflows: ${JSON.stringify(s)}`);
      if (posDrift > 0.08 || tgtDrift > 0.08) throw new Error(`camera drifted off-centre after ${f}-${t}: posDrift=${posDrift} tgtDrift=${tgtDrift}`);
    }
    await shot('phone-after-moves');
    await evaluate(`document.querySelector('.peek-toggle').click()`); await sleep(400);
    await shot('phone-sheet-open');
    const s = JSON.parse(await scroll());
    if (s.y !== 0) throw new Error('opening the sheet scrolled the page');
    await evaluate(`document.querySelector('.sheet-scrim').click()`); await sleep(300);
    await move('f1', 'e2'); await waitIdle(); await move('e5', 'e4'); await waitIdle();
    await move('c3', 'e4'); await sleep(1600); await shot('phone-duel'); await waitIdle(9000);
  },
  async variants() {
    // F9: every staging variant, forced in turn, filmed around the blow; afterwards every actor must
    // stand upright on its square (nothing left lifted, tilted, faded or carried past its square).
    const only = flag('--variant', null);
    const cases = [
      ['strike', [['e2', 'e4'], ['d7', 'd5']], ['e4', 'd5']],
      ['leap', [['e2', 'e4'], ['d7', 'd5']], ['e4', 'd5']],
      ['ambush', [['e2', 'e4'], ['a7', 'a6'], ['e4', 'e5'], ['d7', 'd5']], ['e5', 'd6']],
      ['shield-bash', [['e2', 'e4'], ['d7', 'd5']], ['e4', 'd5']],
      ['royal-cleave', [['e2', 'e4'], ['d7', 'd5'], ['e1', 'e2'], ['d5', 'e4'], ['e2', 'e3'], ['a7', 'a6']], ['e3', 'e4']],
      ['bolt', [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['a7', 'a6']], ['c4', 'f7']],
      ['beam', [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['a7', 'a6']], ['c4', 'f7']],
      ['runes', [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['a7', 'a6']], ['c4', 'f7']],
      ['charge', [['b1', 'c3'], ['d7', 'd5']], ['c3', 'd5']],
      ['ride-by', [['b1', 'c3'], ['d7', 'd5']], ['c3', 'd5']],
      ['hammer', [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']], ['h1', 'h6']],
      ['quake', [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']], ['h1', 'h6']],
      ['boulder', [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['h7', 'h6']], ['h1', 'h6']],
      ['combo', [['e2', 'e4'], ['d7', 'd5'], ['d1', 'f3'], ['a7', 'a6']], ['f3', 'f7']],
      ['blade-dance', [['e2', 'e4'], ['d7', 'd5'], ['d1', 'f3'], ['a7', 'a6']], ['f3', 'f7']],
    ].filter(([id]) => !only || only.split(',').includes(id));
    const rows = [];
    for (const [id, setup, [f, t]] of cases) {
      await evaluate(`(() => { window.__ccForceVariant = ${JSON.stringify(id)}; window.__cc.store.getState().newGame({ kind: 'local' }); })()`);
      await sleep(600);
      for (const [a, b] of setup) { await move(a, b); await waitIdle(); }
      if (args.includes('--undo')) {
        // Undo mid-duel at several moments: both actors must go back exactly where they stood.
        for (const ms of [700, 1300, 1900]) {
          await move(f, t); await sleep(ms);
          await evaluate('window.__cc.store.getState().undo()'); await sleep(1400);
          const off = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
          if (off.length) throw new Error(`undo of ${id} after ${ms} ms left ${JSON.stringify(off)}`);
        }
      }
      await move(f, t);
      const t0 = Date.now();
      await frames(`variant-${id}`, 12, 170);
      await waitIdle(12000);
      const seconds = (Date.now() - t0) / 1000;
      await sleep(900);
      const picked = JSON.parse(await evaluate('JSON.stringify(window.__ccVariant ?? null)'));
      const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
      rows.push({ id, picked: picked?.id, history: JSON.parse(await evaluate('JSON.stringify(window.__cc.store.getState().history)')).at(-1), seconds: +seconds.toFixed(1), misplaced: misplaced.length ? JSON.stringify(misplaced) : '—' });
      if (picked?.id !== id) throw new Error(`variant ${id} was not played (got ${picked?.id})`);
      if (misplaced.length) throw new Error(`after ${id}: actors left out of place ${JSON.stringify(misplaced)}`);
    }
    await evaluate('window.__ccForceVariant = undefined');
    console.table(rows);
  },
  async scenes() {
    // F13: the orbital station, with the characters and with classic pieces; the capture teleports
    // the piece away; draw calls against the stone hall; everything back on its square after undo.
    const check = (ok, what) => { if (!ok) throw new Error(what); console.log('ok ·', what); };
    const misplaced = async () => JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    const info = async () => JSON.parse(await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await sleep(600);
    const hall = await info();
    await evaluate(`window.__cc.settings.getState().set({ scene: 'orbital' })`); await sleep(1500);
    const station = await info();
    console.log('draw calls / triangles · hall', hall.calls, hall.triangles, '· station', station.calls, station.triangles);
    await shot('scenes-orbital-heroes');
    await click('e2'); await sleep(450); await shot('scenes-orbital-select');
    await click('e4'); await frames('scenes-orbital-pulse', 5, 110); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5'); await sleep(1900); await shot('scenes-orbital-duel'); await waitIdle(12000); await sleep(500);
    check(!(await misplaced()).length, 'a duel on the station leaves everyone on their squares');
    // Classic pieces on the deck.
    await evaluate(`(() => { window.__cc.settings.getState().set({ pieces: 'classic' }); window.__cc.store.getState().newGame({ kind: 'local' }); })()`); await sleep(1500);
    await shot('scenes-orbital-classic');
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5']]) { await move(f, t); await waitIdle(); }
    await move('e4', 'd5'); await sleep(250); await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    check(!(await misplaced()).length && await evaluate('window.__cc.hasPiece("d5")'), 'undo mid-teleport restores the piece');
    await move('e4', 'd5'); await frames('scenes-orbital-derez', 8, 70); await waitIdle(); await sleep(400);
    check(!(await misplaced()).length, 'after the teleport every piece stands on its square');
    await evaluate(`window.__cc.camera.focus([0, 0.5, 2.5], 3.2, Math.PI)`); await sleep(1400); await shot('scenes-orbital-classic-close');
    await evaluate('window.__cc.camera.home()');
    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', pieces: 'heroes' })`); await sleep(800);
  },
  async classic() {
    // F12: classic pieces. Close-ups of the set, a move, a capture knocked over (and undone half-way),
    // the king tipped over at mate, and no character model downloaded when the game starts classic.
    const check = (ok, what) => { if (!ok) throw new Error(what); console.log('ok ·', what); };
    const misplaced = async () => JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    await evaluate(`window.__cc.settings.getState().set({ pieces: 'classic' })`); await sleep(900);
    await shot('classic-overview');
    for (const [sq, d, name] of [['e1', 2.6, 'white-back'], ['e8', 2.6, 'black-back'], ['d2', 2.2, 'pawns']]) {
      await evaluate(`window.__cc.camera.focus([${'abcdefgh'.indexOf(sq[0]) - 3.5}, 0.5, ${4.5 - Number(sq[1])}], ${d}, ${sq[1] === '8' ? 0 : Math.PI})`);
      await sleep(1300); await shot(`classic-${name}`);
    }
    await evaluate('window.__cc.camera.home()'); await sleep(1200);
    await click('g1'); await sleep(200); await click('f3'); await frames('classic-knight-hop', 5, 80); await waitIdle();
    for (const [f, t] of [['d7', 'd5'], ['e2', 'e4']]) { await move(f, t); await waitIdle(); }
    // Capture, undone mid-fall: both pieces must stand back on their squares.
    await move('d5', 'e4'); await sleep(520); await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    let bad = await misplaced();
    check(!bad.length && (await evaluate('window.__cc.hasPiece("e4") && window.__cc.hasPiece("d5")')), `undo mid-capture restores both pieces ${JSON.stringify(bad)}`);
    await move('d5', 'e4'); await frames('classic-capture', 8, 70); await waitIdle(); await sleep(400);
    bad = await misplaced();
    check(!bad.length, `after the capture every piece stands on its square ${JSON.stringify(bad)}`);
    // Fool's mate: the white king is tipped over; undo stands him up.
    await evaluate(`window.__cc.store.getState().loadGame(['f3','e5','g4'], { kind: 'local' })`); await sleep(900);
    await move('d8', 'h4'); await waitIdle(); await sleep(2200); await shot('classic-mate-king'); await sleep(2600);
    const tipped = await evaluate(`window.__cc.misplaced().find(m => m.square === 'e1')?.why.join() ?? 'upright'`);
    check(tipped.includes('tilted'), `the mated king lies on his side (${tipped})`);
    await evaluate(`document.querySelector('.ending-actions button') && [...document.querySelectorAll('.ending-actions button')].find(b => b.textContent.includes('Retomar') || b.textContent.includes('Deshacer'))?.click()`);
    await evaluate('window.__cc.store.getState().undo()'); await sleep(900);
    bad = await misplaced();
    check(!bad.length, `undoing the mate stands the king up ${JSON.stringify(bad)}`);
    // A fresh load with classic pieces downloads no character models.
    await send('Page.navigate', { url }); await sleep(300); await waitReady();
    const glbs = await evaluate(`performance.getEntriesByType('resource').filter(r => r.name.endsWith('.glb')).length`);
    check(glbs === 0, `no character models downloaded in classic mode (${glbs})`);
    check(!(await evaluate(`!!document.querySelector('.loading-screen')`)), 'no loading screen left on');
    await evaluate(`window.__cc.settings.getState().set({ pieces: 'heroes' })`);
  },
  async profiles() {
    // F11: /login, a new profile, its own settings and saved game, a result counted, /logout, and the
    // direct paths. Starts as the guest in a fresh browser profile.
    const click$ = sel => evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel.split('|')[0])})].find(e => ${sel.includes('|') ? `e.textContent.includes(${JSON.stringify(sel.split('|')[1])})` : 'true'}); if (!el) throw new Error('missing ' + ${JSON.stringify(sel)}); el.click(); return true; })()`);
    const exists = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
    const check = (ok, what) => { if (!ok) throw new Error(what); console.log('ok ·', what); };
    const prof = expr => evaluate(`JSON.stringify(window.__cc.profiles.getState().${expr})`).then(v => v === undefined ? undefined : JSON.parse(v));
    const type = async text => { await send('Input.insertText', { text }); await sleep(120); };
    const path = () => evaluate('location.pathname');
    await evaluate('window.__cc.ui.getState().setMenu(true)'); await sleep(400);
    check((await evaluate(`document.querySelector('.profile-chip strong')?.textContent`)) === 'Invitado', 'the menu shows the guest');
    await click$('.profile-chip button|Entrar'); await sleep(400);
    check(await path() === '/login' && await exists('.profile-editor'), '/login opens on a new profile when there is none');
    await type('Ana'); await click$('.crest-picker button|♛'); await click$('.color-picker button'); await sleep(250);
    await shot('profiles-new');
    await click$('.menu-start|Crear'); await sleep(500);
    const ana = await prof('active');
    check(!!ana && await path() === '/' && await exists('.menu-overlay .profile-chip'), 'the new profile is signed in and the menu opens');
    await shot('profiles-menu');
    // Her settings are her own: quick battles for Ana; then a game she wins against the CPU (level 1).
    await evaluate(`window.__cc.settings.getState().set({ battles: 'quick' })`);
    await evaluate('window.__cc.ui.getState().setMenu(false)');
    await evaluate(`window.__cc.store.getState().loadGame(['f3','e5','g4'], { kind: 'cpu', human: 'b', level: 1 })`); await sleep(900);
    await move('d8', 'h4'); await waitIdle(9000); await sleep(5200);
    check((await prof('profiles'))[0].stats.cpu[1].won === 1, 'the win against the Soldado is counted');
    // A game in progress, then /logout: the board clears for the next player and the screen asks who plays.
    await evaluate(`window.__cc.store.getState().loadGame(['e4','e5','Nf3'], { kind: 'local' })`); await sleep(600);
    await evaluate(`window.__cc.navigate('logout')`); await sleep(500);
    check(await path() === '/login' && !(await prof('active')), '/logout signs out and lands on /login');
    check((await evaluate('window.__cc.store.getState().history.length')) === 0, 'the board is cleared after signing out');
    check((await evaluate('window.__cc.settings.getState().battles')) === 'full', "the guest's settings are back");
    // A second profile, made from the picker.
    await click$('.profile-pick|Nuevo perfil'); await sleep(300); await type('Leo'); await click$('.menu-start|Crear'); await sleep(500);
    check((await prof('profiles')).length === 2, 'a second profile');
    await evaluate(`window.__cc.navigate('login')`); await sleep(400); await shot('profiles-pick');
    // Back to Ana: her settings and her game in progress return.
    await click$('.profile-pick|Ana'); await sleep(600);
    check((await evaluate('window.__cc.settings.getState().battles')) === 'quick', "Ana's settings return");
    check(await exists('.menu-resume'), "Ana's game is offered to continue");
    await click$('.profile-chip button|Cambiar'); await sleep(300);
    await click$('.profile-edit'); await sleep(300); await shot('profiles-edit');
    check(await exists('.record-table'), 'the profile page shows the record');
    // Direct paths: a reload at /login, and the start page asks who plays when nobody is signed in.
    await send('Page.navigate', { url: `${url}/logout` }); await sleep(2500);
    check(await path() === '/login' && !(await prof('active')), 'opening /logout directly signs out');
    await send('Page.navigate', { url }); await sleep(2500);
    check(await path() === '/login' && await exists('.profile-list'), 'with profiles and nobody signed in, the game asks who plays');
    await click$('.menu-links button|invitado'); await sleep(400);
    check(await path() === '/' && !(await prof('active')), 'playing as the guest');
    await shot('profiles-guest');
  },
  async screens() {
    // A previous profile review can leave a submenu covering the board.
    await evaluate("window.__cc.ui.getState().setMenu(false, 'main')");
    await sleep(400);
    // F10: confirmations, resign, draws, menu pages and the new settings.
    const st = expr => evaluate(`JSON.stringify(window.__cc.store.getState().${expr})`).then(JSON.parse);
    const click$ = sel => evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel.split('|')[0])})].find(e => ${sel.includes('|') ? `e.textContent.includes(${JSON.stringify(sel.split('|')[1])})` : 'true'}); if (!el) throw new Error('missing ' + ${JSON.stringify(sel)}); el.click(); return true; })()`);
    const exists = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
    const check = (ok, what) => { if (!ok) throw new Error(what); console.log('ok ·', what); };
    check(!(await exists('.loading-screen')), 'the loading screen is gone once the models are in');
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5']]) { await move(f, t); await waitIdle(); }
    // Restart asks first; cancel keeps the game.
    await click$('.button-row button|Reiniciar'); await sleep(250); await shot('screens-confirm-reset');
    check(await exists('.confirm-overlay'), 'restart asks for confirmation');
    await click$('.confirm-actions button|Cancelar'); await sleep(200);
    check((await st('history')).length === 2, 'cancelling keeps the game');
    // Resign (local: the side to move, White) → ceremony → result screen.
    await click$('.conclude-row button|Rendirse'); await sleep(250);
    await click$('.confirm-actions button|Rendirse');
    check((await st('concluded'))?.kind === 'resign', 'resignation recorded');
    await sleep(4600); await shot('screens-resign-result');
    const title = await evaluate(`document.querySelector('#ending-title')?.textContent`);
    check(title === 'Victoria de Negras', `result after resigning: ${title}`);
    // Take it back from the result screen.
    await click$('.ending-actions button|Retomar'); await sleep(600);
    check(!(await st('concluded')) && !(await exists('.ending-overlay')), 'resignation taken back');
    // Draw offer in a two-player game: the other side accepts.
    await click$('.conclude-row button|tablas'); await sleep(250); await shot('screens-draw-offer');
    await click$('.confirm-actions button|Aceptar'); await sleep(1500);
    const draw = await evaluate(`document.querySelector('#ending-title')?.textContent`);
    check(draw === 'Tablas acordadas', `agreed draw screen: ${draw}`);
    await click$('.ending-actions button|Retomar'); await sleep(400);
    // Against the CPU: it takes a draw when it is losing, so play Black a queen down (the CPU, White, is winning).
    await evaluate(`window.__cc.store.getState().loadGame(['e4','e5','Qh5','Qg5','Qxg5'], { kind: 'cpu', human: 'b', level: 2 })`);
    await sleep(2000); await waitIdle(12000); await sleep(400);
    await click$('.conclude-row button|tablas'); await sleep(300);
    const hint = await evaluate(`document.querySelector('.panel .peek-text small')?.textContent`);
    check(/rechaza las tablas/.test(hint) && !(await st('concluded')), `the CPU turns the draw down when it is winning (${hint})`);
    // Hints off: no destination markers.
    await evaluate(`window.__cc.settings.getState().set({ hints: false })`);
    const history = await st('history');
    const square = history.length % 2 === 0 ? 'g1' : 'g8';
    await click(square); await sleep(400); await shot('screens-hints-off');
    await click(square); await sleep(200);
    await evaluate(`window.__cc.settings.getState().set({ hints: true, coordinates: false })`); await sleep(700); await shot('screens-no-coordinates');
    await evaluate(`window.__cc.settings.getState().set({ coordinates: true })`);
    // The menu: starting a new game over a live one asks first; how to play; credits.
    await evaluate(`window.__cc.ui.getState().setMenu(true)`); await sleep(400);
    await click$('.menu-option|Dos jugadores'); await sleep(250); await shot('screens-menu-abandon');
    check(await exists('.confirm-overlay'), 'a new game over a live one asks first');
    await click$('.confirm-actions button|Cancelar'); await sleep(200);
    await click$('.menu-links button|Cómo se juega'); await sleep(300); await shot('screens-how-to-play');
    await click$('.menu-back|Atrás'); await sleep(200);
    await click$('.menu-links button|Créditos'); await sleep(300); await shot('screens-credits');
    await click$('.menu-back|Atrás'); await sleep(200);
    await click$('.menu-option|Dos jugadores'); await sleep(250); await click$('.confirm-actions button|Empezar'); await sleep(800);
    check((await st('history')).length === 0 && (await st('mode')).kind === 'local', 'new two-player game after confirming');
    // Rotate: after White's move the view swings to Black's end.
    await evaluate(`window.__cc.settings.getState().set({ rotate: true })`);
    await move('d2', 'd4'); await waitIdle(); await sleep(1800); await shot('screens-rotated');
    const cam = JSON.parse(await evaluate('JSON.stringify(window.__cc.cameraInfo())'));
    check(cam.position[2] < 0, `the view turned to Black's end (camera z ${cam.position[2].toFixed(2)})`);
    await evaluate(`window.__cc.settings.getState().set({ rotate: false })`);
  },
  async castle() {
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4'], ['f8', 'c5']]) { await move(f, t); await waitIdle(); }
    await move('e1', 'g1'); await frames('castle', 14, 180); await waitIdle(); await sleep(1200); await shot('castle-after');
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after castling:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('castling left actors out of place');
  },
  async promotion() {
    // F9: the pawn walks to the last rank as a pawn and turns into a queen there, in a pillar of light;
    // then a capture-promotion after a duel. 1.h4 g5 2.hxg5 Nf6 3.g6 Rg8 4.gxh7?? no: g7 then gxh8=Q.
    for (const [f, t] of [['h2', 'h4'], ['g7', 'g5'], ['h4', 'g5'], ['g8', 'f6'], ['g5', 'g6'], ['a7', 'a6'], ['g6', 'g7'], ['a6', 'a5']]) { await move(f, t); await waitIdle(); }
    await move('g7', 'g8');
    await sleep(500);
    await evaluate(`document.querySelector('.promotion-choices button')?.click()`);
    await frames('promotion', 10, 140);
    await waitIdle(9000); await sleep(600);
    const shown = await evaluate(`JSON.stringify(window.__cc.clipAt('g8'))`);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after promotion:', await evaluate('JSON.stringify(window.__cc.store.getState().history.slice(-1))'), 'clip', shown, 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('promotion left actors out of place');
    if (pack === 'legends') {
      const both = await evaluate(`['d1','g8'].every(s => window.__cc.fieldsAt(s)?.phase === 0)`);
      if (!both) throw new Error('Promotion should leave two visible white queens');
    }
  },
  async phaseD() {
    // CC-190 / CC-191 / CC-192: Clocks, Portal Chess (3D portals + warp), Tactical Puzzles & Replay Bar.
    await evaluate(`window.__cc.store.getState().newGame({ kind: 'local' }, { variant: 'portals', timeControl: 'blitz-3' })`);
    await sleep(700);
    await shot(mobile ? 'phaseD-mobile-clocks' : 'phaseD-portals-live');
    if (mobile) {
      const m = JSON.parse(await evaluate(`JSON.stringify({ y: window.scrollY, doc: document.documentElement.scrollHeight, inner: window.innerHeight, clocks: document.querySelectorAll('.clock-pill').length })`));
      console.log('mobile clocks+portals:', JSON.stringify(m));
      if (m.y !== 0 || m.doc > m.inner + 1 || m.clocks !== 2) throw new Error(`mobile clocks regression: ${JSON.stringify(m)}`);
      return;
    }
    // Enter a portal on a clean position and inspect the glowing landing pads + jump banner.
    const entered = JSON.parse(await evaluate(`JSON.stringify((() => {
      const s = window.__cc.store;
      const fen = '7k/8/8/8/8/8/Q3Q3/K6R w - - 0 1';
      s.getState().newGame({ kind: 'local' }, { variant: 'portals', timeControl: 'blitz-3', startFen: fen });
      const files = 'abcdefgh';
      for (const from of ['a2', 'e2', 'h1']) {
        for (let r = 3; r <= 6; r++) for (const f of files) {
          const to = f + r;
          s.getState().select(from); s.getState().select(to);
          if (s.getState().phase === 'portaling') return { from, via: to, dest: s.getState().portal.destinations[0], count: s.getState().portal.destinations.length };
          if (s.getState().history.length) s.getState().undo();
        }
      }
      return null;
    })())`));
    console.log('portal entry:', JSON.stringify(entered));
    if (!entered) throw new Error('failed to enter an active portal');
    await sleep(600);
    await shot('phaseD-portals-jump');
    // Execute the warp and verify actors settle cleanly.
    await evaluate(`window.__cc.store.getState().select(${JSON.stringify(entered.dest)})`);
    await waitIdle(6000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after portal warp:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('portal warp left actors out of place');

    // Tactical puzzles picker + live puzzle with hint + Mate-in-1 solve.
    await evaluate(`window.__cc.ui.getState().setMenu(true)`); await sleep(350);
    await evaluate(`Array.from(document.querySelectorAll('.menu-tabs button')).find(b => b.textContent.includes('Retos')).click()`);
    await sleep(400);
    await shot('phaseD-puzzles-menu');
    await evaluate(`document.querySelector('.puzzle-item')?.click()`);
    await sleep(700);
    await evaluate(`Array.from(document.querySelectorAll('.puzzle-banner button')).find(b => b.textContent.includes('Pista'))?.click()`);
    await sleep(450);
    await shot('phaseD-puzzle-live');
    await evaluate(`(() => { const s = window.__cc.store.getState(); s.select('d1'); if (window.__cc.store.getState().selected !== 'd1') s.select('d1'); s.select('d8'); })()`);
    await waitIdle(6000); await sleep(500);
    const puzzleStatus = await evaluate(`window.__cc.store.getState().puzzle?.status`);
    console.log('puzzle after Rd8#:', puzzleStatus);
    if (puzzleStatus !== 'solved') throw new Error(`expected solved puzzle, got ${puzzleStatus}`);

    // Finished-game Replay Bar scrubbing on the live 3D board.
    await evaluate(`(() => { const s = window.__cc.store.getState(); s.loadGame(['f3', 'e5', 'g4', 'Qh4#'], { kind: 'local' }); s.setReplayPly(2); })()`);
    await sleep(600);
    await shot('phaseD-replay');
  },
  async phaseE() {
    // CC-200 / CC-201 / CC-202: 3D Armory, Orbital Sci-Fi Mechs pack & Mix-and-Match duel.
    await evaluate(`window.__cc.ui.getState().setMenu(true)`); await sleep(350);
    await evaluate(`document.querySelector('.armory-entry')?.click()`);
    await sleep(700);
    // Switch White to Orbital Mechs inside the Armory to inspect the spinning 3D Sovereign Titan!
    await evaluate(`Array.from(document.querySelectorAll('.armory-pack-pick')).find(b => b.textContent.includes('Mechas Orbitales'))?.click()`);
    await sleep(1600);
    await shot('phaseE-armory');

    // Full Orbital Mechs vs Orbital Mechs on the Orbital Station!
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ scene: 'orbital', pieces: 'heroes', whiteArmy: 'orbital', blackArmy: 'orbital' });
      window.__cc.ui.getState().setMenu(false);
    })()`);
    await sleep(1800);
    console.log('orbital mechs renderInfo:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await shot('phaseE-orbital-arena');

    // Mix & Match: White = Reino de Marfil (Medieval), Black = Legión Ónix (Orbital Mechs) on Orbital Station!
    await evaluate(`window.__cc.settings.getState().set({ whiteArmy: 'medieval', blackArmy: 'orbital' })`);
    await sleep(1400);
    await shot('phaseE-mixmatch');

    // Play a live Mix & Match capture duel (Ivory Pawn vs Onyx Orbital Vanguard Droid!)
    await move('e2', 'e4'); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5');
    await sleep(1400);
    await shot('phaseE-mixmatch-duel');
    await waitIdle(8000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after mix-and-match duel:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('mix-and-match duel left actors out of place');

    // Restore default medieval + reino settings cleanly.
    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', whiteArmy: 'medieval', blackArmy: 'medieval' })`);
  },
  async phaseF() {
    // CC-210..CC-213: Icon-first 3-tab hub, Cripta Volcánica + Infernal Skeletons,
    // Santuario de Mármol + Monumental Stone Statues, 4-army Armory & live Mix & Match 2-way duel.
    await evaluate(`window.__cc.ui.getState().setMenu(true, 'main')`);
    await sleep(450);
    await shot('phaseF-menu-hub');

    // Open Armory tab & inspect Legión Infernal on turntable.
    await evaluate(`window.__cc.ui.getState().setMenu(true, 'armory')`);
    await sleep(550);
    await evaluate(`Array.from(document.querySelectorAll('.armory-pack-pick')).find(b => b.textContent.includes('Legión Infernal'))?.click()`);
    await sleep(1600);
    await shot('phaseF-armory4');

    // Arena 3: Cripta Volcánica + Full Legión Infernal!
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ scene: 'cripta', pieces: 'heroes', whiteArmy: 'infernal', blackArmy: 'infernal' });
      window.__cc.ui.getState().setMenu(false);
    })()`);
    await sleep(1900);
    console.log('cripta + infernal renderInfo:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await shot('phaseF-cripta-infernal');

    // Arena 4: Santuario de Mármol + Full Piedra Monumental!
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ scene: 'santuario', pieces: 'heroes', whiteArmy: 'monumental', blackArmy: 'monumental' });
    })()`);
    await sleep(1900);
    console.log('santuario + monumental renderInfo:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await shot('phaseF-santuario-monumental');

    // Live Mix & Match 2-way counter-clash duel: Infernal Pawn (Brasa) vs Monumental Pawn (Basalto) in Cripta!
    await evaluate(`window.__cc.settings.getState().set({ scene: 'cripta', whiteArmy: 'infernal', blackArmy: 'monumental' })`);
    await sleep(1400);
    await move('e2', 'e4'); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5');
    await sleep(1600);
    await shot('phaseF-duel');
    await waitIdle(9000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after phaseF duel:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('phaseF duel left actors out of place');

    // Restore default medieval + reino settings cleanly.
    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', whiteArmy: 'medieval', blackArmy: 'medieval' })`);
  },
  async phaseG() {
    // CC-220..223: iPhone 14 zero-horizontal-overflow check across all 4 tabs, full Profile Hub,
    // procedural PBR surface maps & cinema multi-angle slash/shockwave duel.
    await evaluate(`(() => {
      const p = window.__cc.profiles.getState();
      if (!p.profiles.length) {
        const id = p.create('Nico', 'k', 0);
        p.signIn(id);
        p.record('demo-1', { kind: 'checkmate', winner: 'w' }, { kind: 'cpu', human: 'w', level: 1 }, { variant: 'standard', plies: 26, army: 'infernal', history: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'] });
      }
      window.__cc.settings.getState().set({ scene: 'cripta', whiteArmy: 'infernal', blackArmy: 'monumental', pieces: 'heroes' });
      window.__cc.ui.getState().setMenu(true, 'main');
    })()`);
    await sleep(500);

    const checkNoOverflow = async (label) => {
      const box = JSON.parse(await evaluate(`(() => {
        const card = document.querySelector('.menu-card');
        const r = card ? card.getBoundingClientRect() : { left: 0, right: 0, width: 0, top: 0 };
        const ov = document.querySelector('.menu-overlay');
        return JSON.stringify({
          innerW: window.innerWidth,
          docScrollW: document.documentElement.scrollWidth,
          ovScrollW: ov ? ov.scrollWidth : 0,
          ovClientW: ov ? ov.clientWidth : 0,
          cardLeft: Math.round(r.left),
          cardRight: Math.round(r.right),
          cardTop: Math.round(r.top),
        });
      })()`));
      console.log(`phaseG overflow [${label}]:`, JSON.stringify(box));
      if (box.docScrollW > box.innerW + 1 || box.ovScrollW > box.ovClientW + 1 || box.cardRight > box.innerW + 1 || box.cardLeft < -1) {
        throw new Error(`horizontal overflow detected on ${label}: ${JSON.stringify(box)}`);
      }
      if (box.cardTop < 0) {
        throw new Error(`top of menu-card clipped on ${label}: cardTop=${box.cardTop}`);
      }
    };

    await checkNoOverflow('play');
    await shot('phaseG-play');

    await evaluate(`window.__cc.ui.getState().setMenu(true, 'profile')`);
    await sleep(450);
    await checkNoOverflow('profile');
    await shot('phaseG-profile');

    await evaluate(`window.__cc.ui.getState().setMenu(true, 'armory')`);
    await sleep(1100);
    await checkNoOverflow('armory');
    await shot('phaseG-armory');

    await evaluate(`window.__cc.ui.getState().setMenu(true, 'puzzles')`);
    await sleep(400);
    await checkNoOverflow('puzzles');
    await shot('phaseG-puzzles');

    // Close menu and verify PBR textured Monumental vs Infernal cinema duel!
    await evaluate(`window.__cc.ui.getState().setMenu(false)`);
    await sleep(1200);
    await move('e2', 'e4'); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5');
    await sleep(2350);
    await shot('phaseG-cinema-duel');
    await waitIdle(9000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after phaseG cinema duel:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('phaseG cinema duel left actors out of place');

    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', whiteArmy: 'medieval', blackArmy: 'medieval' })`);
  },
  async phaseH() {
    // CC-224..226: Monopoly GO! Vinyl-Toy Doomsday asymmetric pack (Heroes vs Doom Legion) + Nexo del Destino arena.
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ scene: 'nexo', pieces: 'heroes', whiteArmy: 'doomsday', blackArmy: 'doomsday' });
      window.__cc.ui.getState().setMenu(true, 'armory');
    })()`);
    await sleep(1600);
    await shot('phaseH-armory-hero');

    // Switch Armory preview to Black side to inspect Soberano del Destino (Doctor Doom homage) on turntable!
    await evaluate(`Array.from(document.querySelectorAll('.armory-side-tabs button'))[1]?.click()`);
    await sleep(1600);
    await shot('phaseH-armory-doom');

    // Close menu to inspect full 32-piece Doomsday Heroes vs Doom Legion on Nexo del Destino arena!
    await evaluate(`window.__cc.ui.getState().setMenu(false)`);
    await sleep(1800);
    console.log('nexo + doomsday renderInfo:', await evaluate('JSON.stringify(window.__cc.renderInfo())'));
    await shot('phaseH-nexo-arena');

    // Live Doomsday duel: Vanguard Pawn vs Latverian Doombot Pawn!
    await move('e2', 'e4'); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5');
    await sleep(2300);
    await shot('phaseH-doomsday-duel');
    await waitIdle(9000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after doomsday duel:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('doomsday duel left actors out of place');

    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', whiteArmy: 'chunky', blackArmy: 'chunky' })`);
  },
  async phaseK() {
    // Phase K (CC-236..238): Verify all 3 new Chunky Toy 3D packs (Orbital, Infernal, Monumental),
    // preserved Original Medieval edition, boosted board contrast, and a Mix & Match duel.
    const combos = [
      ['orbital', 'chunky_orbital', 'phaseK-chunky-orbital'],
      ['cripta', 'chunky_infernal', 'phaseK-chunky-infernal'],
      ['santuario', 'chunky_monumental', 'phaseK-chunky-monumental'],
      ['reino', 'medieval', 'phaseK-original-medieval'],
    ];
    for (const [scene, army, label] of combos) {
      await evaluate(`(() => {
        window.__cc.settings.getState().set({ scene: '${scene}', pieces: 'heroes', whiteArmy: '${army}', blackArmy: '${army}' });
        window.__cc.ui.getState().setMenu(false);
      })()`);
      await sleep(1700);
      console.log(`${label} renderInfo:`, await evaluate('JSON.stringify(window.__cc.renderInfo())'));
      await shot(label);
    }

    // Live Mix & Match duel: Calaveras Brasa (chunky_infernal) vs Bots Galácticos (chunky_orbital) on Volcán!
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ scene: 'cripta', pieces: 'heroes', whiteArmy: 'chunky_infernal', blackArmy: 'chunky_orbital' });
      window.__cc.store.getState().newGame({ kind: 'local' });
    })()`);
    await sleep(1500);
    await move('e2', 'e4'); await waitIdle();
    await move('d7', 'd5'); await waitIdle();
    await move('e4', 'd5');
    await sleep(2200);
    await shot('phaseK-mixmatch-duel');
    await waitIdle(9000); await sleep(400);
    const misplaced = JSON.parse(await evaluate('JSON.stringify(window.__cc.misplaced())'));
    console.log('after phaseK duel:', await evaluate('JSON.stringify(window.__cc.store.getState().history)'), 'misplaced', JSON.stringify(misplaced));
    if (misplaced.length) throw new Error('phaseK duel left actors out of place');

    await evaluate(`window.__cc.settings.getState().set({ scene: 'reino', whiteArmy: 'chunky', blackArmy: 'chunky' })`);
  },
  async legends() {
    // Exercise the same entry point as a player, even if --pack was passed.
    await evaluate(`(() => {
      window.__cc.settings.getState().set({ whiteArmy: 'chunky', blackArmy: 'chunky', scene: 'reino' });
      window.__cc.ui.getState().setMenu(true, 'main');
    })()`);
    await sleep(900);
    await shot('legends-home');
    await evaluate("document.querySelector('.dash-spot-inspect').click()");
    await sleep(1600);
    const active = await evaluate(`(() => {
      const { whiteArmy, blackArmy, scene, pieces } = window.__cc.settings.getState();
      return whiteArmy === 'legends' && blackArmy === 'legends' && scene === 'nexo' && pieces === 'heroes';
    })()`);
    if (!active) throw new Error('Leyendas was not equipped from the home screen');
    await shot('legends-armory');
    await evaluate("window.__cc.ui.getState().setMenu(false)");
    await sleep(1400);
    await shot('legends-board');
    await move('g1', 'f3'); await waitIdle();
    await shot('legends-knight');
    if (!await evaluate('window.__cc.store.getState().history[0] === "Nf3"')) throw new Error('Wolverine did not land');
    await evaluate(`(() => {
      window.__cc.store.getState().loadGame(['h4','g5','hxg5','h6'], { kind: 'local' });
      window.__ccForceVariant = 'boulder';
    })()`);
    await sleep(1500);
    await move('h1', 'h6'); await frames('legends-hammer', 16, 110); await waitIdle();
    const ok = await evaluate(`(() => {
      window.__ccForceVariant = undefined;
      const history = window.__cc.store.getState().history;
      const variant = window.__ccVariant;
      return variant?.id === 'boulder' && !variant.spell && history.length === 5 &&
        history.at(-1) === 'Rxh6' && !window.__cc.misplaced().length;
    })()`);
    if (!ok) throw new Error('Thor hammer, capture or placement failed');
    await shot('legends-after');
  },
};

try {
  const list = scenario === 'all' ? Object.keys(scenarios) : [scenario];
  for (const name of list) {
    if (name === 'viewer' && !isViewer) continue;
    // Every scenario starts as a fresh two-player game with default battles.
    if (!isViewer) await evaluate(`(() => { window.__cc.settings.getState().set({ battles: 'full' }); window.__cc.store.getState().newGame({ kind: 'local' }); })()`);
    await sleep(1300);   // the lens may swing back to White's end after a game played as Black
    // Hero studies equip specific armies. Keep unrelated regression cases on their original packs.
    if (name === 'guard' || name === 'botcancel' || name === 'doombot' || name === 'scarletcancel' || name === 'scarlet' || name === 'suecancel' || name === 'sue' || name === 'strange') {
      const previous = await evaluate(`JSON.stringify((({ whiteArmy, blackArmy, pieces, scene }) =>
        ({ whiteArmy, blackArmy, pieces, scene }))(window.__cc.settings.getState()))`);
      try {
        await scenarios[name]();
      } finally {
        if (name === 'botcancel' || name === 'suecancel' || name === 'scarletcancel') await send('Emulation.setEmulatedMedia',{features:[]});
        await evaluate(`window.__cc.settings.getState().set(${previous})`);
      }
    } else await scenarios[name]();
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
