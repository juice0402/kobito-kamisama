import { paintIcons,modelArt } from './icons.js';
import { applyText, t } from './data/text.js';
import {screws,gears} from './materials.js';
import {CARDS} from './data/builds.js';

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
      if (pointer !== null || e.button !== 0 || e.clientX < 10 || e.clientX > innerWidth-10) return;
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
  release($('switchTrap'),h.onSwitchTrap);
  release($('switchGun'),h.onSwitch);
  const cards = [...document.querySelectorAll('#cards .card')];
  let handKey = '';
  U.hand = (hand,S) => {
    const key=hand.join(',');
    if (handKey===key) return;
    handKey=key;
    cards.forEach((c,i)=>{
      c.dataset.card=hand[i];
      c.querySelector('i').dataset.art=modelArt(CARDS,hand[i]);
      c.querySelector('span').textContent=CARDS[hand[i]][0];
      c.title=CARDS[hand[i]][1];
    });
    paintIcons($('cards'));
    if (!hand.includes(S.card)) S.card=-1;
    U.view(S);
  };
  let delivered;
  U.reset = () => { delivered = null; endOn=-1; $('endBox').hidden=true; };
  // ふたり共通の拠点耐久値。
  let endOn = -1;
  U.hud = o => {
    const base = $('baseHp');
    $('hpFill').style.width = Math.max(0, Math.min(100, o.hp / o.hpMax * 100)) + '%';
    base.classList.toggle('hurt',o.hp*3<=o.hpMax);
    base.setAttribute('aria-valuenow',o.hp);
    base.setAttribute('aria-valuemax',o.hpMax);
    $('life').textContent=o.hp+'/'+o.hpMax;
    $('fall').hidden=!o.trip.ice;
    $('fall').textContent=t('chill');
    const res=o.res||[o.wood,o.iron,0,0],delivery=[screws(o.deposits),gears(res)];
    $('nWood').textContent=screws(res); $('nIron').textContent=gears(res); $('mining').hidden = !o.near;
    ['nWood','nIron'].forEach((id,i) => {
      if (delivered && delivered[i] < delivery[i]) {
        const el = $(id).parentElement;
        el.classList.remove('delivered'); void el.offsetWidth; el.classList.add('delivered');
      }
    });
    delivered=delivery;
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
    const exit=$('homeBtn'), label=t(S.solo ? 'toTitle' : 'pLeave');
    exit.querySelector('span').textContent=label;
    exit.setAttribute('aria-label',label);
    exit.title=label;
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
