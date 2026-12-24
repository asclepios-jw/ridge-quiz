{
const $ = id => document.getElementById(id), SVG = 'http://www.w3.org/2000/svg';
const HIT = '#ff8b73', INK = '#f6f5f2', BG = '#0a0a0b', SOFT = '#a9a8a4';
let game, at, done;

const el = (t, a = {}, ...k) => { const e = document.createElementNS(SVG, t); for (const n in a) e.setAttribute(n, a[n]); e.append(...k); return e; };
const path = p => { let d = 'M'; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : '') + p[i] + ' ' + p[i + 1]; return d; };
// 가까운 능선일수록 어둡게 깔고, 하늘과 닿는 선을 가장 밝게
const tone = (r, km) => .34 + .4 * Math.min(1, km / r.d);

function draw(r, open) {
  // 좁은 화면에서는 봉우리 둘레만 크게 보여 준다
  const w = $('pic').clientWidth || 1000, wide = w < 600 ? 720 : 1000, x0 = Math.min(1000 - wide, Math.max(0, r.peak[0] - wide / 2)), k = wide / w, up = 46 * k;
  const s = el('svg', { viewBox: `${x0} ${r.top - up} ${wide} ${r.low - r.top + up}`, role: 'img' });
  s.setAttribute('aria-label', open ? `${r.place}에서 본 ${r.n} 능선` : '흰 선으로 그린 산 능선. 이름은 답을 고르면 나옵니다');
  for (const [km, p] of r.lines) s.append(el('path', { d: path(p), 'stroke-width': 1, 'stroke-opacity': tone(r, km).toFixed(2) }));
  s.append(el('path', { d: path(r.sky), 'stroke-width': 1.8 }));
  if (open) {
    // 이름표는 중요한 것부터 놓는다. 겹치면 한 줄씩 위로 올리고 이음선으로 봉우리를 가리킨다
    const f = 13 * k, row = 18 * k, busy = [], full = r.pk === '정상' ? r.n : `${r.n} ${r.pk}`; let high = r.top - up;
    const tag = (x0y, y, t, kind) => {
      if (x0y < x0 + 4 * k || x0y > x0 + wide - 4 * k) return;
      const half = [...t].reduce((a, c) => a + (c === ' ' ? .3 : .96), 0) * f / 2 + 3 * k, x = Math.min(x0 + wide - half - 4 * k, Math.max(x0 + half + 4 * k, x0y));
      for (let i = 0; i < 4; i++) {
        const b = y - 11 * k - i * row, box = [x - half, b - 13 * k, x + half, b + 4 * k];
        if (busy.some(o => o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1])) continue;
        const stem = [x0y - k, box[3], x0y + k, y]; if (i && names.some(o => o[0] < stem[2] && o[2] > stem[0] && o[1] < stem[3] && o[3] > stem[1])) continue;
        if (i) stems.append(el('line', { x1: x0y, y1: b + 4 * k, x2: x0y, y2: y - 3 * k, class: kind }));
        busy.push(box, [x0y - 2 * k, box[3], x0y + 2 * k, y]); names.push(box); high = Math.min(high, box[1] - 4 * k);
        s.append(el('circle', { cx: x0y, cy: y, r: (kind === 'me' ? 4.5 : 2.4) * k, class: kind }), el('text', { x, y: b, 'font-size': f, class: kind }, t)); return true;
      }
    };
    const names = [], stems = el('g'); s.append(stems);
    tag(...r.peak, full, 'me'); note(r, r.tags.filter(t => tag(t[0], t[1], t[2], t[4] ? 'other' : 'peak')));
    s.setAttribute('viewBox', `${x0} ${high} ${wide} ${r.low - high}`);
  }
  $('pic').replaceChildren(s); $('pic').classList.toggle('draw', !open);
}

// 지도: 경도는 위도 36도에 맞춰 줄인다
const mx = lo => (lo - 124.4) * 80.9, my = la => (38.75 - la) * 100;
function map(r) {
  const m = $('map'); m.setAttribute('viewBox', '0 0 560 575'); m.replaceChildren(); m.setAttribute('aria-label', `우리나라 지도에 점으로 표시한 바라본 자리, ${r.place}`);
  for (const [south, p] of LAND) { const q = p.map((v, i) => +(i % 2 ? my(v) : mx(v)).toFixed(1)); m.append(el('path', { d: path(q) + 'Z', class: south ? '' : 'n' })); }
  m.append(el('circle', { cx: mx(r.at[1]), cy: my(r.at[0]), r: 13, fill: HIT }));
}

// 산 높이는 정상의 높이다. 겨냥한 봉우리가 정상이 아니면 어느 봉우리의 높이인지 함께 적는다
const tall = r => `${r.h.toLocaleString('ko-KR')}m${r.top_pk === '정상' ? '' : ` (${r.top_pk})`}`;
// 그림에 그려진 다른 산과, 자리가 없어 그림에 적지 못한 이름
function note(r, drawn) {
  const names = a => a.map(t => t[2]).join(', '), other = drawn.filter(t => t[4]), rest = r.tags.filter(t => !drawn.includes(t));
  $('other').textContent = other.length ? `푸른 글씨는 함께 보이는 다른 산입니다: ${names(other)}` : '';
  $('rest').textContent = rest.length ? `그림에 적지 못한 이름: ${names(rest)}` : '';
}
const show = id => { for (const x of ['ask', 'ans', 'end']) $(x).hidden = x !== id; $('pic').hidden = id === 'end'; };
const eul = w => { const c = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return w + (c ? '을' : '를'); };
function ask() {
  const { r, o } = game[at]; done = false; show('ask'); draw(r, false);
  $('count').textContent = `${at + 1} / ${game.length}`;
  $('sub').textContent = `${r.d.toFixed(0)}km 떨어진 곳에서 ${r.dir}을 본 모습입니다.`;
  $('pick').replaceChildren(...o.map(x => { const b = document.createElement('button'); b.textContent = x.n; b.onclick = () => answer(x); return b; }));
}
function answer(x) {
  if (done) return; done = true;
  const g = game[at], { r } = g; g.ok = x === r; g.pick = x;
  $('mine').textContent = g.ok ? '맞혔습니다.' : `${eul(x.n)} 골랐습니다. 정답은`;
  $('name').textContent = r.n;
  $('fact').textContent = `높이 ${tall(r)}`;
  $('where').textContent = `${r.place}에서 ${r.dir}으로 ${r.d.toFixed(1)}km 떨어진 ${eul(r.pk)} 바라본 모습입니다.`;
  $('cut').textContent = r.cut ? `이 산은 지형 자료에서 봉우리가 약 ${r.cut}m 낮게 나와 실제보다 뭉툭합니다.` : '';
  $('next').textContent = at + 1 < game.length ? '다음 문제' : '결과 보기';
  show('ans'); draw(r, true); map(r); $('name').focus({ preventScroll: true });
}
function end() {
  const n = game.filter(g => g.ok).length; show('end'); $('count').textContent = '';
  $('score').textContent = `${game.length}문제 가운데 ${n}개를 맞혔습니다`;
  $('endsay').textContent = '능선을 누르면 포스터로 저장합니다.';
  $('list').replaceChildren(...game.map(({ r, ok, pick }) => {
    const b = document.createElement('button'), l = document.createElement('li'), t = document.createElement('span'), s = document.createElement('small');
    b.append(el('svg', { viewBox: `0 ${r.top - 12} 1000 300`, 'aria-hidden': true }, el('path', { d: path(r.sky) })));
    s.textContent = ok ? '맞힘' : `고른 답 ${pick.n}`; t.append(r.n, s); b.append(t); b.setAttribute('aria-label', `${r.n} 포스터 저장, ${s.textContent}`); b.onclick = () => save(r); l.append(b); return l;
  }));
  $('score').focus({ preventScroll: true }); scrollTo(0, 0);
}
function start() {
  const [kind, n] = $('size').value.split('-'), pool = kind === 'easy' ? RIDGES.filter(r => r.easy) : RIDGES;
  game = Quiz.round(pool, Math.min(+n, pool.length)); at = 0; ask();
}

// 포스터 (3:4)
function poster(r) {
  const cv = document.createElement('canvas'), W = 1800, H = 2400, M = 130, g = cv.getContext('2d'); cv.width = W; cv.height = H;
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = W / 1000, base = 1560; g.save(); g.beginPath(); g.rect(0, 0, W, base); g.clip(); g.translate(0, base - r.low * k); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const line = (p, w, a, c = INK) => { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = w / k; g.stroke(new Path2D(path(p))); };
  for (const [km, p] of r.lines) line(p, 2.4, tone(r, km));
  line(r.sky, 5, 1); g.restore(); g.globalAlpha = 1;
  const text = (s, y, size, color, font) => { g.fillStyle = color; g.font = `400 ${size}px ${font}`; g.fillText(s, M, y); };
  text(r.n, 1890, 190, INK, 'Batang,serif');
  text(tall(r), 1985, 50, INK, 'Body,sans-serif');
  text(`${r.place}에서 ${r.dir}으로 ${r.d.toFixed(1)}km`, 2060, 42, SOFT, 'Body,sans-serif');
  text('produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018', 2262, 25, SOFT, 'Body,sans-serif');
  text('provided under COPERNICUS by the European Union and ESA; all rights reserved. © OpenStreetMap contributors', 2298, 25, SOFT, 'Body,sans-serif');
  return cv;
}
const flash = (b, s) => { const o = b.dataset.t ||= b.textContent; b.textContent = s; setTimeout(() => b.textContent = o, 1600); };
// 아티팩트 안에서는 내려받기가 일반 웹페이지와 다르다. 밖에서는 claude가 없어 평소대로 움직인다
const inArtifact = typeof window.claude?.use === 'function'; let downloads = null;
if (inArtifact) window.claude.use('downloads').then(d => { downloads = d; }).catch(() => { });
function open(...nodes) { const old = $('body').querySelector('img'); if (old) URL.revokeObjectURL(old.src); $('body').replaceChildren(...nodes); $('box').showModal(); $('box').scrollTop = 0; }
$('close').onclick = () => $('box').close();
$('box').onclick = e => { if (e.target === $('box')) $('box').close(); };
function showPoster(r, blob) {
  const p = document.createElement('p'), i = new Image(); p.textContent = '그림을 길게 누르거나 오른쪽 단추로 눌러 저장하세요.';
  i.src = URL.createObjectURL(blob); i.alt = `${r.n} 능선 포스터`; open(p, i);
}
async function save(r) {
  await document.fonts.ready;
  const filename = `능선_${r.n}.png`, blob = await new Promise(f => poster(r).toBlob(f));
  if (inArtifact) {
    if (!downloads) return showPoster(r, blob);
    try { await downloads.save({ filename, data: blob }); flash($('save'), '저장했습니다'); } catch (e) { if (e?.code !== 'declined') showPoster(r, blob); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); flash($('save'), '저장했습니다');
}
$('save').onclick = () => save(game[at].r);
$('next').onclick = () => { if (++at < game.length) { ask(); $('q').focus({ preventScroll: true }); scrollTo(0, 0); } else end(); };
$('size').onchange = () => { start(); scrollTo(0, 0); };
$('again').onclick = () => { start(); scrollTo(0, 0); };
$('lic').onclick = async e => {
  if (location.protocol === 'file:') return;
  e.preventDefault(); const p = document.createElement('pre');
  try { p.textContent = await (await fetch('LICENSES.txt')).text(); } catch { p.textContent = '이용 조건 파일을 불러오지 못했습니다.'; } open(p);
};
addEventListener('keydown', e => { if (!$('ask').hidden && !$('box').open && !e.repeat && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) $('pick').children[e.key - 1].click(); });
let width = 0; new ResizeObserver(() => { const w = $('pic').clientWidth; if (w && w !== width && game && at < game.length) { width = w; draw(game[at].r, done); $('pic').classList.remove('draw'); } }).observe($('pic'));
start(); width = $('pic').clientWidth;
window.__quiz = { get game() { return game; }, poster, go: (n) => { const r = RIDGES.find(x => x.n === n); game = [{ r, o: Quiz.options(RIDGES, r) }, ...game.filter(g => g.r !== r)].slice(0, +$('size').value.split('-')[1]); at = 0; ask(); } };
}
