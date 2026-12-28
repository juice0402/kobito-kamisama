import { paintIcons } from './icons.js';
import { applyText, t } from './data/text.js';
import {CARDS} from './data/builds.js';
import { RULE } from './data/tune.js';

const $ = id => document.getElementById(id);

export function mountUi(h) {
  const app = $('app'), toastEl = $('toast'); let toastT = 0;
  applyText(); paintIcons();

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
  document.querySelectorAll('#cards .card').forEach((c, i) => press(c, () => h.onCard(Number(c.dataset.card ?? i))));
  press($('endRetry'), () => h.onRetry());
  // 第2の指では click が発生しない。離した場所まで確認して1回だけ切り替える。
  const release=(el,fn)=>{
    let pointer = null;
    el.onpointerdown = e => {
      if (pointer !== null || e.button !== 0) return;
      pointer = e.pointerId; el.setPointerCapture(pointer);
    };
    el.onpointerup = e => {
      if (pointer !== e.pointerId) return;
      pointer = null;
      if (el.contains(document.elementFromPoint(e.clientX,e.clientY))) fn();
    };
    el.onpointercancel = el.onlostpointercapture = e => {
      if (pointer === e.pointerId) pointer = null;
    };
    el.onclick = e => { if (e.detail === 0) fn(); };
  };
  release($('order'),h.onOrder);
  release($('switchGun'),h.onSwitch);
  const cards = [...document.querySelectorAll('#cards .card')];
  let handKey = '';
  U.hand = (hand,S) => {
    const key=hand.join(',');
    if (handKey===key) return;
    handKey=key;
    cards.forEach((c,i)=>{
      c.dataset.card=hand[i];
      c.querySelector('i').dataset.art=CARDS[hand[i]][2];
      c.querySelector('span').textContent=CARDS[hand[i]][0];
      c.title=CARDS[hand[i]][1];
    });
    paintIcons($('cards'));
    if (!hand.includes(S.card)) S.card=-1;
    U.view(S);
  };
  let delivered;
  U.reset = () => { delivered = null; };
  // 世界の 数（体力・資源・波）。o＝{ hp, hpMax, wood, iron, wave, waves, left, phase, near, cost, host }
  let endOn = -1;
  U.hud = o => {
    $('hpFill').style.width = Math.max(0, o.trip.life / o.maxLife * 100) + '%';
    $('life').textContent=o.trip.life+'/'+o.maxLife;
    $('order').disabled=$('place').disabled=!!o.trip.down;
    $('fall').hidden=!o.trip.down && !o.trip.ice;
    $('fall').textContent=o.trip.down?t('down').replace('{n}',Math.ceil(o.trip.down)):t('chill');
    $('nWood').textContent = o.wood; $('nIron').textContent = o.iron; $('mining').hidden = !o.near;
    $('haul').textContent = t('haul'+o.haul);
    $('mode').textContent = t(o.guard ? 'guard' : 'follow');
    $('command').textContent = t(o.guard ? 'here' : 'hold');
    $('order').setAttribute('aria-pressed',!!o.guard);
    ['nWood','nIron'].forEach((id,i) => {
      if (delivered && delivered[i] < o.deposits[i]) {
        const el = $(id).parentElement;
        el.classList.remove('delivered'); void el.offsetWidth; el.classList.add('delivered');
      }
    });
    delivered = [...o.deposits];
    $('wBar').style.setProperty('--progress', (100 * o.wave / o.waves) + '%');
    $('wNext').classList.toggle('urgent', !!o.next && o.left >= 0 && o.left <= 5);
    $('wHp').textContent = t('homeHp').replace('{n}', o.hp);
    $('wWave').textContent = t('wave').replace('{n}', o.wave).replace('{m}', o.waves);
    $('wNext').textContent = !o.next ? t('waveLast') : o.left < 0 ? t('waveBoss') :
      t('waveNext').replace('{area}',t(o.region)).replace('{team}', t(o.next.boss ? 'giant' : o.next.team)).replace('{s}', Math.ceil(o.left));
    if (o.phase !== endOn) {
      endOn = o.phase; $('endBox').hidden = !o.phase;
      if (o.phase) { $('endH').textContent = t(o.phase === 2 ? 'win' : 'lose'); $('endP').textContent = t(o.host ? (o.phase === 2 ? 'winSub' : 'loseSub') : 'endWait'); $('endRetry').hidden = !o.host; }
    }
  };

  // S の とおりに 見せる
  U.view = S => {
    app.classList.toggle('v-kami', S.view === 'kami'); app.classList.toggle('v-kobito', S.view !== 'kami');
    app.classList.toggle('r-kami', S.role === 'kami');           // 神さま役（もどる ボタンを 出さない）
    app.classList.toggle('slow', S.playing && S.role === 'kobito' && S.view === 'kami');
    for (const e of document.querySelectorAll('.nCore')) e.textContent = `${S.cores}/${RULE.cores}`;
    $('homeBtn').querySelector('span').textContent = t(S.solo ? 'toTitle' : 'pLeave');
    cards.forEach(c => {
      const i=Number(c.dataset.card);
      c.classList.toggle('on',i === S.card);
      c.setAttribute('aria-pressed', i === S.card);
    });
  };
  U.seed = n => { $('seedN').textContent = n; };
  U.toast = msg => {
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 1800);
  };
  return U;
}
