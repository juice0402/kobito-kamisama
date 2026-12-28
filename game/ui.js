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
  press($('endRetry'), () => h.onRetry());
  // 掘る：押して いる 間 ずっと（連打でも 同じ 速さ）
  const dig = $('actDig'); U.digging = false;
  const digOff = () => { U.digging = false; dig.classList.remove('hold'); };
  dig.addEventListener('pointerdown', e => { e.preventDefault(); U.digging = true; dig.classList.add('hold'); h.onDig(); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) dig.addEventListener(k, digOff);
  window.addEventListener('blur', digOff); document.addEventListener('visibilitychange', digOff);

  // 世界の 数（体力・資源・波）。o＝{ hp, hpMax, wood, iron, wave, waves, left, phase, near, cost, host }
  let endOn = -1;
  U.hud = o => {
    $('hpFill').style.width = Math.max(0, o.hp / o.hpMax * 100) + '%';
    $('nWood').textContent = o.wood; $('nIron').textContent = o.iron; $('cost0').textContent = o.cost;
    $('wHp').textContent = t('homeHp').replace('{n}', o.hp);
    $('wWave').textContent = t('wave').replace('{n}', o.wave).replace('{m}', o.waves);
    $('wNext').textContent = o.wave >= o.waves ? t('waveLast') : t('waveNext').replace('{s}', Math.ceil(o.left));
    dig.classList.toggle('ready', o.near); document.querySelector('#cards .card').classList.toggle('poor', o.iron < o.cost);
    if (o.phase !== endOn) {
      endOn = o.phase; $('endBox').hidden = !o.phase;
      if (o.phase) { $('endH').textContent = t(o.phase === 2 ? 'win' : 'lose'); $('endP').textContent = t(o.host ? (o.phase === 2 ? 'winSub' : 'loseSub') : 'endWait'); $('endRetry').hidden = !o.host; digOff(); }
    }
  };

  // S の とおりに 見せる
  U.view = S => {
    app.classList.toggle('v-kami', S.view === 'kami'); app.classList.toggle('v-kobito', S.view !== 'kami');
    app.classList.toggle('r-kami', S.role === 'kami');           // 神さま役（もどる ボタンを 出さない）
    app.classList.toggle('slow', S.playing && S.role === 'kobito' && S.view === 'kami');
    for (const e of document.querySelectorAll('.nCore')) e.textContent = `${S.cores}/${RULE.cores}`;
    $('homeBtn').textContent = t(S.solo ? 'toTitle' : 'pLeave');
    document.querySelectorAll('#cards .card').forEach((c, i) => c.classList.toggle('on', i === S.card));
  };
  U.seed = n => { $('seedN').textContent = n; };
  U.toast = msg => {
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 1800);
  };
  return U;
}
