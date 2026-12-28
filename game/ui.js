// 画面の わく（タイトル・上の 数・神さまの カード・こびとの ボタン）。中身の しくみは まだ 空（わくだけ）
import { applyText, t } from './data/text.js';
import { RULE } from './data/tune.js';

const $ = id => document.getElementById(id);

export function mountUi(h) {
  const app = $('app'), toastEl = $('toast'); let toastT = 0;
  applyText();

  const press = (el, fn) => el.addEventListener('click', e => { e.preventDefault(); fn(e); });
  const U = {};
  U.start = kind => { app.classList.remove('title'); (kind === 'peek' ? h.onPeek : h.onSolo)(); };
  press($('btnSolo'), () => U.start('solo'));
  press($('btnPeek'), () => U.start('peek'));
  press($('btnPair'), () => h.onPair());
  press($('btnRemap'), () => h.onRemap());
  press($('mapBtn'), () => h.onMap());
  press($('backBtn'), () => h.onBack());
  press($('homeBtn'), () => { if (h.onTitle() !== false) app.classList.add('title'); });
  U.play = () => app.classList.remove('title');
  U.home = () => app.classList.add('title');
  document.querySelectorAll('#cards .card').forEach((c, i) => press(c, () => h.onCard(i)));

  // S の とおりに 見せる
  U.view = S => {
    app.classList.toggle('v-kami', S.view === 'kami'); app.classList.toggle('v-kobito', S.view !== 'kami');
    app.classList.toggle('r-kami', S.role === 'kami');           // 神さま役（もどる ボタンを 出さない）
    app.classList.toggle('slow', S.playing && S.role === 'kobito' && S.view === 'kami');
    for (const e of document.querySelectorAll('.nCore')) e.textContent = `${S.cores}/${RULE.cores}`;
    $('homeBtn').textContent = t(S.solo ? 'toTitle' : 'pLeave');
    $('nWood').textContent = S.wood; $('nIron').textContent = S.iron;
    document.querySelectorAll('#cards .card').forEach((c, i) => c.classList.toggle('on', i === S.card));
  };
  U.seed = n => { $('seedN').textContent = n; };
  U.toast = msg => {
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 1800);
  };
  return U;
}
