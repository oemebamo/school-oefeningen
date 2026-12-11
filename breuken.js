/* Breuken voor de wolven (uit Naima's werkbladen, dec 2026): gelijkwaardige breuken, gehele getallen als breuk,
   vereenvoudigen, een breuk aflezen van een tekening en "welke breuk is even groot?".
   Zelfde vorm als pimpel.js: q = { key, label, rows: [{ parts, ans, kind: 'num' | 'choice', options?, note? }], pic?, tip?(given) }
   Een breuk in parts is { fr: [teller, noemer] }; teller of noemer mag het invulvakje (BOX) zijn.
   tip(given) geeft tekst, of { txt, pic } met een stukje breukenmuur als tekening.
   BREUK.gen(level, { noSteps }) — level 0 makkelijker, 1 gewoon, 2 moeilijker. noSteps: altijd één invulvakje (Knikkerbaan, Doolhof, …). */
(function () {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = R(0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const BOX = { box: true };
  const F = (n, d) => ({ fr: [n, d] });
  const t = (n, d) => `${n}/${d}`;                       // tekstvorm, wordt als breuk getekend in prompts en knoppen
  const row = (parts, ans, o = {}) => Object.assign({ parts, ans, kind: 'num' }, o);
  const Q = (key, rows, label, extra = {}) => Object.assign({ key, rows, label, nums: [] }, extra);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Een vereenvoudigde breuk n/d (eventueel onecht)
  function basis(maxD, onecht) {
    for (;;) {
      const d = R(2, maxD), n = onecht && Math.random() < .3 ? R(d + 1, 2 * d - 1) : R(1, d - 1);
      if (gcd(n, d) === 1) return [n, d];
    }
  }

  /* ---------- Tekeningen ---------- */
  const GEEL = '#f6d64a', LIJN = '#8a7a3a';
  // Breukenmuur: een strook in b stukken met a gekleurd, daaronder een strook in d stukken met c gekleurd: even breed
  function muur(a, b, c, d) {
    const W = 600, H = 46, strook = (y, n, k, col) => Array.from({ length: n }, (_, i) =>
      `<rect x="${i * W / n}" y="${y}" width="${W / n}" height="${H}" fill="${i < k ? col : '#fff'}" stroke="${LIJN}" stroke-width="2"/>`).join('') +
      `<text x="${W + 14}" y="${y + H / 2 + 8}" font-size="26" font-weight="800" fill="#2a2150">${k}/${n}</text>`;
    return `<svg viewBox="-2 -2 ${W + 90} ${2 * H + 18}" class="muur">${strook(0, b, a, GEEL)}${strook(H + 14, d, c, '#9fd3ff')}</svg>`;
  }
  // Wat gekleurd is aflezen: strook, cirkel of raster
  function tekening(vorm, n, k, rij) {
    if (vorm === 'cirkel') {
      const r = 120, c = 130, pad = i => { const a0 = 2 * Math.PI * i / n - Math.PI / 2, a1 = 2 * Math.PI * (i + 1) / n - Math.PI / 2;
        return `<path d="M${c} ${c}L${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)}A${r} ${r} 0 0 1 ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)}Z" fill="${i < k ? GEEL : '#fff'}" stroke="#333" stroke-width="3"/>`; };
      return `<svg viewBox="0 0 260 260" class="vorm">${Array.from({ length: n }, (_, i) => pad(i)).join('')}</svg>`;
    }
    const cols = vorm === 'raster' ? n / rij : n, rows = vorm === 'raster' ? rij : 1, s = vorm === 'raster' ? Math.min(60, 360 / cols) : Math.min(70, 560 / n);
    // in een raster liggen de gekleurde vakjes niet altijd netjes vooraan
    const kleur = new Set(vorm === 'raster' && Math.random() < .5 ? shuffle([...Array(n).keys()]).slice(0, k) : [...Array(k).keys()]);
    let out = '';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      out += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${kleur.has(i) ? GEEL : '#fff'}" stroke="${LIJN}" stroke-width="2"/>`;
    }
    return `<svg viewBox="-2 -2 ${cols * s + 4} ${rows * s + 4}" class="vorm">${out}</svg>`;
  }

  /* ---------- 1. Gelijkwaardige breuken aanvullen ---------- */
  function gelijk(L) {
    let n, d, k, c, e;
    if (L === 2 && Math.random() < .3) {                     // honderdsten en duizendsten: 3/4 = ?/100, 5/1000 = 1/?
      const D = pick([100, 1000]);
      [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [1, 20], [1, 25], [1, 50], [1, 200], [1, 250]].filter(([, x]) => D % x === 0));
      k = D / d;
    } else {
      [n, d] = basis([5, 6, 8][L], L === 2);
      k = R(2, [3, 5, 8][L]);
    }
    const N = n * k, Dn = d * k;
    const groot = Math.random() < .5;                        // uitbreiden (1/4 = ?/8) of vereenvoudigen (2/8 = 1/?)
    const [a, b, x, y] = groot ? [n, d, N, Dn] : [N, Dn, n, d];
    const vraagTeller = Math.random() < .55;
    const parts = [F(a, b), '=', vraagTeller ? F(BOX, y) : F(x, BOX)], ans = vraagTeller ? x : y;
    const op = groot ? '×' : ':', f = k;
    const tip = given => ({
      txt: vraagTeller
        ? `De noemer gaat van ${b} naar ${y}: dat is ${op} ${f}. Dan doe je de teller ook ${op} ${f}: ${a} ${op} ${f} = ${x}.`
        : `De teller gaat van ${a} naar ${x}: dat is ${op} ${f}. Dan doe je de noemer ook ${op} ${f}: ${b} ${op} ${f} = ${y}.`,
      pic: Math.max(b, y) <= 16 ? muur(a, b, x, y) : null
    });
    return Q('g' + a + b + x + y, [row(parts, ans)], `${t(a, b)} = ${t(x, y)}`, { tip });
  }

  /* ---------- 2. Gehele getallen als breuk ---------- */
  function geheel(L) {
    const d = R(2, [6, 8, 10][L]), w = R(1, [2, 3, 5][L]);
    if (L > 0 && Math.random() < .5) {                       // 16/2 = ?
      return Q('w' + w + d, [row([F(w * d, d), '=', BOX], w)], `${t(w * d, d)} = ${w}`,
        { tip: () => `Hoeveel keer past ${d} in ${w * d}? ${w * d} : ${d} = ${w}.` });
    }
    return Q('W' + w + d, [row([w, '=', F(BOX, d)], w * d)], `${w} = ${t(w * d, d)}`,   // 3 = ?/8
      { tip: () => w === 1 ? `1 geheel is ${d} van de ${d} stukjes: ${d}/${d}.` : `1 geheel is ${d}/${d}. Dus ${w} gehelen zijn ${w} × ${d} = ${w * d} stukjes: ${w * d}/${d}.` });
  }

  /* ---------- 3. Vereenvoudigen ---------- */
  function vereenvoudig(L, noSteps) {
    const [n, d] = basis([5, 6, 9][L], L === 2), k = R(2, [3, 6, 9][L]), N = n * k, D = d * k;
    const tip = () => `Zoek het grootste getal waardoor ${N} én ${D} allebei deelbaar zijn: ${k}. ${N} : ${k} = ${n} en ${D} : ${k} = ${d}.`;
    if (noSteps) {                                           // kiezen uit 4
      const half = k % 2 === 0 && k > 2 ? [N / 2, D / 2] : null;
      const opts = new Set([t(n, d)]);
      [half, [d, n], [n + 1, d], [n, d + 1], [N - 1 > 0 ? N - 1 : N + 1, D - 1]].forEach(o => { if (o && opts.size < 4 && o[0] > 0 && o[1] > 0 && o[0] * d !== o[1] * n || (o && half && o === half && opts.size < 4)) opts.add(t(o[0], o[1])); });
      while (opts.size < 4) { const m = R(2, 5); opts.add(t(n * m + 1, d * m)); }
      return Q('v' + N + D, [{ kind: 'choice', parts: [`Vereenvoudig ${t(N, D)} zo ver mogelijk.`], ans: t(n, d), options: shuffle([...opts]) }],
        `${t(N, D)} = ${t(n, d)}`, { tip });
    }
    return Q('v' + N + D, [
      row([F(N, D), '=', F(BOX, '…')], n, { note: 'zo eenvoudig mogelijk' }),
      row([F(N, D), '=', F(n, BOX)], d)
    ], `${t(N, D)} = ${t(n, d)}`, { tip });
  }

  /* ---------- 4. Breuk aflezen van een tekening ---------- */
  function aflezen(L, noSteps) {
    const vorm = pick(['strook', 'cirkel', 'raster']);
    let n, rij = 1;
    if (vorm === 'raster') { [rij, n] = pick([[[2, 4], [2, 6], [2, 8], [3, 6], [3, 9]], [[2, 6], [3, 9], [3, 12], [4, 8], [4, 12], [4, 16]], [[3, 12], [4, 16], [4, 20], [5, 20], [4, 24]]][L]); }
    else n = vorm === 'cirkel' ? R(3, [8, 10, 12][L]) : R(3, [8, 12, 16][L]);
    const k = R(1, n - 1), g = gcd(k, n), pic = tekening(vorm, n, k, rij);
    const tip = () => `Tel alle stukjes: dat zijn er ${n}, de noemer. ${k} stukjes zijn gekleurd: de teller.` + (g > 1 && L > 0 ? ` En ${t(k, n)} = ${t(k / g, n / g)}.` : '');
    if (noSteps) return Q('a' + vorm + k + n, [row(['Gekleurd:', F(BOX, n)], k)], `${t(k, n)} gekleurd`, { pic, tip });
    const rows = [row(['Gekleurd:', F(BOX, '…')], k, { note: 'gekleurde stukjes' }), row(['Gekleurd:', F(k, BOX)], n, { note: 'stukjes in totaal' })];
    if (L > 0 && g > 1) rows.push(row([F(k, n), '=', F(BOX, n / g)], k / g, { note: 'vereenvoudig' }));
    return Q('a' + vorm + k + n, rows, `${t(k, n)} gekleurd` + (rows.length > 2 ? ` = ${t(k / g, n / g)}` : ''), { pic, tip });
  }

  /* ---------- 5. Welke breuk is even groot? ---------- */
  function evenGroot(L) {
    const [n, d] = basis([5, 6, 8][L], L === 2), k = R(2, [3, 4, 6][L]);
    const juist = t(n * k, d * k), opts = new Set([juist]);
    const kand = shuffle([
      [n + k, d + k],                 // optellen in plaats van vermenigvuldigen (1/4 → 3/6)
      [n + k - 1, d + k - 1],
      [n * k, d * (k + 1)],           // teller en noemer met een ander getal
      [n * (k + 1), d * k],
      [d * k, n * k],                 // omgedraaid
      [n * k + 1, d * k]
    ]);
    kand.forEach(([a, b]) => { if (opts.size < 4 && a > 0 && b > 0 && a * d !== b * n) opts.add(t(a, b)); });
    const tip = given => {
      const m = /^(\d+)\/(\d+)$/.exec(given || '');
      const plus = m && +m[1] - n === +m[2] - d && +m[1] !== n;
      return { txt: (plus ? `Optellen mag niet: ${n} + ${+m[1] - n} en ${d} + ${+m[1] - n} geeft geen even grote breuk. ` : '') +
        `Teller én noemer met hetzelfde getal vermenigvuldigen: ${n} × ${k} = ${n * k} en ${d} × ${k} = ${d * k}.`, pic: d * k <= 16 ? muur(n, d, n * k, d * k) : null };
    };
    return Q('e' + n + d + k, [{ kind: 'choice', parts: [`Welke breuk is even groot als ${t(n, d)}?`], ans: juist, options: shuffle([...opts]) }],
      `${t(n, d)} = ${juist}`, { tip });
  }

  const SOORTEN = [[gelijk, 4], [geheel, 1], [vereenvoudig, 2], [aflezen, 2], [evenGroot, 2]];
  function gen(level, o = {}) {
    const L = Math.max(0, Math.min(2, level | 0));
    const tot = SOORTEN.reduce((s, [, w]) => s + w, 0);
    let x = Math.random() * tot;
    for (const [f, w] of SOORTEN) { if ((x -= w) < 0) return f(L, !!o.noSteps); }
    return gelijk(L);
  }

  // Tekenen: een breuk-onderdeel (box = html voor het invulvakje) en tekst met "3/4" erin
  function fracHTML(fr, box) {
    const p = v => v && v.box ? box : `<span>${esc(v)}</span>`;
    return `<span class="frac">${p(fr[0])}${p(fr[1])}</span>`;
  }
  const html = s => esc(s).replace(/(\d+)\/(\d+)/g, (_, a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`);
  const tipHTML = tp => typeof tp === 'string' ? esc(tp) : esc(tp.txt) + (tp.pic ? `<div class="tippic">${tp.pic}</div>` : '');

  window.BREUK = { gen, fracHTML, html, tipHTML, BOX };
})();
