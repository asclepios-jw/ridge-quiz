// 문제 고르기. 화면과 떨어져 있어 node로 검사한다
var Quiz = (() => {
  const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 화면에서 산이 차지하는 모양: 하늘선을 40칸으로 나눈 높이
  const seen = new Map(), shape = r => {
    if (seen.has(r)) return seen.get(r);
    const h = []; let k = 0; const s = r.sky;
    for (let i = 0; i < 40; i++) {
      const x = (i + .5) * 25; while (k + 3 < s.length && s[k + 2] < x) k += 2;
      const t = (x - s[k]) / ((s[k + 2] - s[k]) || 1); h.push(-(s[k + 1] + t * (s[k + 3] - s[k + 1])));
    }
    seen.set(r, h); return h;
  };
  const far = (a, b) => Math.sqrt(shape(a).reduce((s, v, i, _) => s + (v - shape(b)[i]) ** 2, 0) / 40);
  // 보기 네 개: 높이가 비슷한 산과 능선 모양이 비슷한 산에서 하나씩, 나머지 하나는 아무 산이나
  function options(all, r, rnd = Math.random) {
    const rest = all.filter(x => x !== r), out = [r];
    const near = key => { const p = rest.filter(x => !out.includes(x)).sort((a, b) => key(a) - key(b)).slice(0, 5); out.push(shuffle(p, rnd)[0]); };
    near(x => Math.abs(Math.log(x.h / r.h))); near(x => far(x, r)); near(() => rnd() - .5);
    return shuffle(out, rnd);
  }
  const round = (all, n, rnd = Math.random) => shuffle(all, rnd).slice(0, n).map(r => ({ r, o: options(all, r, rnd) }));
  return { shuffle, shape, options, round };
})();
if (typeof module !== 'undefined') module.exports = Quiz;
