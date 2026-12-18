/** Check the same routes after rotating a live touch viewport. No production hooks. */
export async function mobileScreens({ evaluate, send, sleep, shot, viewport, flag }) {
  const wait = async condition => {
    for (let n = 0; n < 180; n++) {
      if (await evaluate(condition)) return;
      await sleep(100);
    }
    throw new Error(condition);
  };
  const tap = async selector => {
    const sel = JSON.stringify(selector);
    await wait('!!document.querySelector(' + sel + ')');
    const { x, y } = await evaluate(`(() => {
      const el = document.querySelector(${sel});
      el.scrollIntoView({block:'center',behavior:'instant'});
      const r = el.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    })()`);
    await send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{ x, y }] });
    await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
    await sleep(370);
  };
  const sizes = flag('--sizes', '320x568,390x844,844x390,768x1024,1024x768').split(',');
  const problems = [];
  const check = async (id, name) => {
    const issues = await evaluate(`(() => {
      const result = [];
      const root = document.querySelector('.menu-overlay') ?? document.querySelector('.app-shell');
      for (const el of root.querySelectorAll('button, input, select, .lobby-scroll, .panel, .armory-viewport, .board-area')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.x < -1 || r.right > innerWidth+1 || el.scrollWidth > el.clientWidth+3 && el.tagName !== 'INPUT')
          result.push([el.className || el.textContent.slice(0,20), Math.round(r.x), Math.round(r.right), el.scrollWidth-el.clientWidth]);
      }
      if (!root.matches('.menu-overlay')) {
        const rect = document.querySelector('.topbar-menu').getBoundingClientRect();
        if (rect.height < 30 || rect.top < 0 || rect.bottom > innerHeight) result.push('menu inaccessible');
        if (document.documentElement.scrollHeight > innerHeight + 1) result.push('page scroll');
      }
      return result;
    })()`);
    if (issues.length) { console.log(id, name, issues); problems.push([id,name]); }
    await shot(id+'-'+name);
  };
  await wait('!!document.querySelector(".dash-spot-btn")');
  const models = () => evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes(".glb")).length');
  if (await models() || await evaluate('!!document.querySelector("canvas")')) throw Error('Home initialized the 3D board');
  // The harness always uses an ephemeral profile. Cover both picker and editor.
  await evaluate("window.__cc.profiles.getState().create('Prueba', 'k', 0)");
  await evaluate("document.querySelector('.dash-spot-btn').click()");
  const home = '.menu-tabs button:first-child';
  for (const size of sizes) {
    const [width,height] = size.split('x').map(Number);
    await send('Emulation.setDeviceMetricsOverride', {...viewport, width, height});
    await sleep(360);
    await check(size,'home');
    for (const [page,sel] of [['cpu','.mode-card:nth-child(2)'],['setup','.lobby-options button:last-child'],['help','.menu-links button:first-child'],['credits','.menu-links button:last-child'],['puzzles','.menu-tabs button:nth-child(3)'],['profile','.menu-tabs button:nth-child(4)'],['settings','.menu-tabs button:nth-child(5)'],['armory','.menu-tabs button:nth-child(2)']]) {
      await tap(sel);
      await wait('!!document.querySelector(".lobby-'+page+'")');
      if (page === 'armory') { await wait('!!document.querySelector(".armory-viewport canvas")'); await sleep(900); }
      await check(size,page);
      await tap(home);
    }
    await tap('.profile-chip button:last-child');
    await wait('!!document.querySelector(".profile-overlay")');
    await check(size,'login');
    await tap('.profile-new');
    await check(size,'create');
    await evaluate('window.__cc.navigate("game")');
    await sleep(350);
  }
  console.log('models before playing:', await models());
  await tap('.mode-card:first-child');
  await wait('!!window.__cc?.squareToScreen && !document.querySelector(".loading-screen")');
  await sleep(750);
  for (const size of sizes) {
    const [width,height] = size.split('x').map(Number);
    await send('Emulation.setDeviceMetricsOverride', {...viewport,width,height});
    await sleep(750);
    await check(size,'game');
    if (await evaluate('document.querySelector(".peek-toggle").offsetHeight > 0')) {
      await tap('.peek-toggle');
      await check(size,'sheet');
      await tap('.peek-toggle');
    }
  }
  await tap('.topbar-menu');
  await wait('!!document.querySelector(".lobby-return")');
  await sleep(450);
  const frame = () => evaluate('window.__cc.renderInfo().frame');
  const first = await frame();
  await sleep(750);
  if (first !== await frame()) throw Error('Board rendered behind menu');
  await tap('.lobby-return');
  await sleep(400);
  if (first === await frame()) throw Error('Board failed to resume');
  if (problems.length) throw Error(JSON.stringify(problems));
  console.log('Passed:', sizes, 'board paused and resumed.');
}

export async function playScreens({ evaluate, send, sleep, shot, viewport, flag }) {
  const problems = [];
  const atSizes = async (label, selector) => {
    for (const id of flag('--sizes','320x568,568x320,390x844,844x390').split(',')) {
      const [width,height] = id.split('x').map(Number);
      await send('Emulation.setDeviceMetricsOverride', { ...viewport, width, height });
      await sleep(740);
      const issues = await evaluate(`(() => {
        const panel = document.querySelector('${selector}');
        if (!panel) return ['missing panel'];
        const issues = [];
        for (const el of [panel, ...panel.querySelectorAll('button')]) {
          const r = el.getBoundingClientRect();
          if (r.left < -1 || r.right > innerWidth+1 || r.width < 1 || r.top < -1 || r.bottom > innerHeight + 1)
            issues.push(el.className || el.textContent);
        }
        if (['puzzle','portal'].includes('${label}')) {
          const rect = panel.getBoundingClientRect();
          for (const file of 'abcdefgh') for (let rank=1;rank<=8;rank++) {
            const { x, y } = window.__cc.squareToScreen(file + rank);
            if (x > rect.left && x < rect.right && y > rect.top && y < rect.bottom) issues.push('covered '+file+rank);
          }
        }
        return issues;
      })()`);
      if (issues.length) problems.push({id,label,issues});
      await shot(id+'-'+label);
    }
  };
  const act = body => evaluate(`(() => {const store = window.__cc.store;const s = store.getState(); ${body}})()`);
  await act("s.startPuzzle('m1-backrank');s.revealPuzzleHint()");
  await atSizes('puzzle','.puzzle-banner');
  await act(`
    s.newGame({kind:'local'}, {variant:'portals',timeControl:'blitz-3',startFen:'7k/8/8/8/8/8/Q3Q3/K6R w - - 0 1'});
    for (const origin of ['a2','e2','h1']) for (const file of 'abcdefgh') for (let rank=3;rank<=6;rank++) {
      s.select(origin);s.select(file+rank);
      if (store.getState().portal) return;
      if (store.getState().history.length) s.undo();
    }
  `);
  await atSizes('portal','.portal-banner');
  await act("s.newGame({kind:'local'},{startFen:'7k/P7/8/8/8/8/8/4K3 w - - 0 1'});s.select('a7');s.select('a8')");
  await atSizes('promotion','.promotion-overlay');
  await act("s.loadGame(['e4','e5','Nf3'],{kind:'local'});s.agreeDraw()");
  await sleep(3000);
  await atSizes('result','.ending-overlay');
  await evaluate("document.querySelector('.ending-actions button:nth-child(2)').click()");
  await atSizes('replay','.replay-bar');
  if (problems.length) throw Error(JSON.stringify(problems));
}
