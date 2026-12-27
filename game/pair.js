// ふたりで あそぶ：部屋の 画面（作る・コードで 入る・QR・役を えらぶ・はじめる）と、ゲームの 間の つなぎ
// 通信は net/link.js の 口だけ 使う。相手に 届くのは 数字だけ（役・タネ・こびとの 位置・ピンの 位置）＝字や 声は 送らない
import { link, cleanCode } from './net/link.js';
import { NET } from './data/net.js';
import { qrSvg } from './qr.js';
import { t } from './data/text.js';

const $ = id => document.getElementById(id);
const ERR = { down: 'pDown', none: 'pNone', full: 'pFull', ver: 'pVer', many: 'pMany', moved: 'pMoved' };

// h：{ start(seed, role, run)・stop(err)・mate(on)・resync()・pos(便り)・world(便り)・newSeed()・left()（自分で 出た） }
export function mountPair(h) {
  const app = $('app'), box = $('pair'), msg = $('pMsg'), codeIn = $('pCode');
  let run = 0, mateOn = false, selfOn = false, qr = ['', ''];
  const invite = code => location.origin + location.pathname + '?room=' + code;
  const press = (el, fn) => el.addEventListener('click', e => { e.preventDefault(); fn(e); });

  function render() {
    const s = link.s, me = link.me(), mate = link.mate(), inRoom = !!s.code && !s.err && s.you >= 0;
    $('pHome').hidden = inRoom; $('pRoom').hidden = !inRoom;
    msg.textContent = s.err ? t(ERR[s.err] || 'pDown') : s.busy ? t(s.code ? 'pJoining' : 'pMaking') : '';
    msg.classList.toggle('bad', !!s.err);
    $('pMake').disabled = $('pJoin').disabled = s.busy;
    $('pLeave').textContent = t(inRoom ? 'pLeave' : 'back');
    if (inRoom) {
      $('pCodeN').textContent = s.code;
      if (qr[0] !== s.code) { qr = [s.code, qrSvg(invite(s.code))]; $('pQr').innerHTML = qr[1]; }
      $('pInvite').hidden = !!mate;   // 相手が 来たら QR は しまう
      for (const b of box.querySelectorAll('.prole')) {
        const mine = me && me.role === b.dataset.r, theirs = mate && mate.role === b.dataset.r;
        b.classList.toggle('on', !!mine); b.querySelector('.who').textContent = mine ? t('pYou') : theirs ? t(mate.on ? 'pMate' : 'pMateOff') : '';
      }
      const ready = !!(mate && mate.on), host = link.isHost();
      $('pGo').hidden = !host; $('pGo').disabled = !ready || !s.on;
      $('pWait').textContent = !s.on ? t('pRetry') : !mate ? t('pWaitMate') : host ? '' : t('pWaitHost');
    }
    // ゲームの 間の 札（相手が いない・つなぎ直し中）
    const badge = $('mateBadge');
    badge.textContent = !run ? '' : !s.on ? t('pRetry') : !(mate && mate.on) ? t('pMateGone') : '';
    badge.hidden = !badge.textContent;
  }

  link.onChange = s => {
    const mate = link.mate(), on = !!(mate && mate.on);
    if (!s.code) $('leaveAsk').hidden = true;
    if (s.code && s.on && s.phase === 'run' && s.run !== run && link.me()) { run = s.run; mateOn = on; box.hidden = true; app.classList.add('pair'); h.start(s.seed, link.me().role, s.run); }
    else if (run && !s.code) { run = 0; app.classList.remove('pair'); h.stop(s.err); if (s.err) { box.hidden = false; } }   // 部屋を なくした
    if (run && on !== mateOn) { mateOn = on; h.mate(on); }
    else if (run && s.on && !selfOn) h.resync();   // 自分が つなぎ直した：いまの ようすを 送り直す
    selfOn = !!s.on;
    render();
  };
  link.onPos = m => { if (run) h.pos(m); };
  link.onWorld = m => { if (run) h.world(m); };

  press($('pMake'), () => link.create());
  press($('pJoin'), () => link.join(codeIn.value));
  codeIn.addEventListener('input', () => { if (!codeIn.isComposing) codeIn.value = cleanCode(codeIn.value); });
  codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); link.join(codeIn.value); } });
  for (const b of box.querySelectorAll('.prole')) press(b, () => link.role(b.dataset.r));
  press($('pGo'), () => link.go(h.newSeed()));
  press($('leaveNo'), () => { $('leaveAsk').hidden = true; });
  press($('leaveYes'), () => { $('leaveAsk').hidden = true; run = 0; app.classList.remove('pair'); link.leave(); render(); h.left(); });
  press($('pLeave'), () => { if (link.s.code || link.s.busy) link.leave(); else { box.hidden = true; } render(); });

  const P = {
    open() { box.hidden = false; if (link.s.err) link.s = { ...link.s, err: '' }; render(); },
    inRun: () => run > 0,
    role: () => (link.me() || {}).role || 'kobito',
    isHost: () => link.isHost(),
    // ゲームの 間に 出る：確かめの 札を 出す（「出る」で 出る・「やめる」で もどる）
    askLeave() { $('leaveAsk').hidden = false; },
    restart() { if (run && link.isHost()) link.go(h.newSeed()); },
    sendPos: o => link.pos(o),
    sendWorld: o => link.world(o),
  };

  // 招待の 住所（?room=コード）か、読みこみ直す 前に いた 部屋へ 入る
  const want = cleanCode(new URLSearchParams(location.search).get('room')) || link.saved();
  if (want.length === NET.codeLen) { box.hidden = false; link.join(want); }
  render();
  return P;
}
