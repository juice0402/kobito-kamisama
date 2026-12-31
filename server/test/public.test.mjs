// 試しの ページを 作る 道具（tools/public.mjs）：はじめから 読む モジュールを もれなく 先読みに 書けるか
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modules, preload } from '../tools/public.mjs';

const root = new URL('../../', import.meta.url);
test('game/main.js から たどれる モジュールを 集める', () => {
  const list = modules();
  assert.equal(list[0], 'game/main.js');
  for (const f of ['assets/three.887e3381.js', 'engine/core.js', 'game/sim.js', 'game/opening.js', 'game/data/text.js']) assert.ok(list.includes(f), f);
  assert.equal(new Set(list).size, list.length);
  assert.ok(list.every(f => f.endsWith('.js') && !f.startsWith('..')));
});
test('コメントの 中と あとから 読む import() は 入れない・行を またぐ import は 入れる', () => {
  const main = "import './sim.js';\n// import './state.js'\n/* import x from './raids.js' */\nconst later=()=>import('./waves.js');\nexport {y} from './royals.js'\nimport {\n  a,\n  b\n} from './random.js'";
  assert.deepEqual(modules('game/main.js', f => f === 'game/main.js' ? main : ''), ['game/main.js', 'game/sim.js', 'game/royals.js', 'game/random.js']);
});
test('index.html に 書き足す・2回 かけても ふえない', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8'), list = modules(), once = preload(html, list);
  assert.equal([...once.matchAll(/rel="modulepreload"/g)].length, list.length);
  assert.equal(preload(once, list), once);
  assert.ok(once.indexOf('game/sim.js') < once.indexOf('<script type="module"'));
});
