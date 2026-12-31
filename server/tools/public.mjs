// 試しの ページ：ゲームの ファイル（index.html・assets・engine・game）を server/public へ 写す（出す 前に 回す）
// 写した index.html には、game/main.js から たどれる モジュールを ぜんぶ modulepreload に 書き足す。
// ＝import を 1段ずつ たどって 待つ 回数（いまは 4段）が なくなり、はじめから ならべて 取りに 行ける（回線の おそい 端末の 起動が 早く なる）。
// リポジトリの index.html は その まま（手で 合わせる 行を ふやさない）。node tools/public.mjs --list で、書き足す 一覧だけを 見られる。
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';
const root = new URL('../../', import.meta.url), out = new URL('../public/', import.meta.url);

// はじめから 読む モジュール（import … from '…'・import '…'・export … from '…'）。あとから 読む import('…') は 入れない
export function modules(entry = 'game/main.js', read = f => readFileSync(new URL(f, root), 'utf8')) {
  const seen = new Set([entry]), list = [entry];
  for (let i = 0; i < list.length; i++) {
    const at = list[i], code = read(at).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of code.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s+(?:[\w$*{},\s]+?\sfrom\s*)?(['"])(\.{1,2}\/[^'"]+)\1/g)) {
      const next = posix.normalize(posix.join(posix.dirname(at), m[2]));
      if (!seen.has(next) && existsSync(new URL(next, root))) { seen.add(next); list.push(next); }
    }
  }
  return list;
}
export function preload(html, list) {
  const have = new Set([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]));
  const add = list.filter(f => !have.has(f)).map(f => `<link rel="modulepreload" href="${f}">`).join('\n');
  const mark = '<link rel="modulepreload" href="game/main.js">\n';
  if (!html.includes(mark)) throw Error('index.html に game/main.js の modulepreload の 行が ない');
  return add ? html.replace(mark, mark + add + '\n') : html;
}

if (import.meta.url === new URL(process.argv[1], 'file:').href) {
  const list = modules();
  if (process.argv.includes('--list')) console.log(list.join('\n'));
  else {
    rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
    for (const f of ['index.html', 'assets', 'engine', 'game']) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
    const page = new URL('index.html', out);
    writeFileSync(page, preload(readFileSync(page, 'utf8'), list));
    console.log('public を 作った（modulepreload ' + list.length + '本）');
  }
}
