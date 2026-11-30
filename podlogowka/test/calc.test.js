// Testy funkcji liczących. Kod jest wycinany z index.html (blok CALC-START/CALC-END),
// więc testujemy dokładnie to, co działa w przeglądarce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = html.split('/* CALC-START */')[1].split('/* CALC-END */')[0];
const ctx = {};
vm.runInNewContext(src + '\nthis.Calc = Calc;', ctx);
const Calc = ctx.Calc;

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('przykład kontrolny: 5 × 4 m, 15 cm, dojazd 3 m → ok. 145 mb w 2 pętlach', () => {
  const p = Calc.planRoom(5, 4, 15, 3);
  assert.equal(p.error, undefined);
  assert.equal(p.n, 2);
  assert.equal(p.dir, 'h'); // cięcie poziome: obie pętle przy R, dojazd 3 m
  near(p.total, 2 * (10 / 0.15 + 6));
  assert.equal(Math.round(p.total), 145);
  near(p.withReserve, p.total * 1.05);
  for (const l of p.loops) {
    near(l.area, 10);
    near(l.approach, 3);
    assert.ok(l.ok && l.length <= 90);
  }
});

test('wzory podstawowe', () => {
  near(Calc.loopLength(20, 0.15, 3), 20 / 0.15 + 6);
  near(Calc.maxLoopArea(0.15, 3), 84 * 0.15);
  // jedna pętla, gdy mieści się w limicie
  const p = Calc.planRoom(3, 3, 15, 2);
  assert.equal(p.n, 1);
  near(p.total, 9 / 0.15 + 4);
});

test('dojazd liczony metryką Manhattan do najbliższego punktu pętli', () => {
  const R = { x: -3, y: 2 };
  near(Calc.manhattanToRect(R, { x: 0, y: 0, w: 2.5, h: 4 }), 3);
  near(Calc.manhattanToRect(R, { x: 2.5, y: 0, w: 2.5, h: 4 }), 5.5);
  near(Calc.manhattanToRect(R, { x: 0, y: 3, w: 5, h: 1 }), 4);
  near(Calc.manhattanToRect({ x: 1, y: 1 }, { x: 0, y: 0, w: 2, h: 2 }), 0);
});

test('wybór wariantu: najpierw najmniejsze n, potem najmniej rury', () => {
  // pokój wąski i głęboki – cięcia pionowe dają krótsze dojazdy?
  // sprawdzamy, że wynik nie jest gorszy od żadnego z wariantów o tym samym n
  for (const [W, H] of [[5, 4], [8, 3], [3, 9], [12, 7]]) {
    const p = Calc.planRoom(W, H, 15, 3);
    for (const dir of ['v', 'h']) {
      const rects = Calc.splitRect(p.room, p.n, dir);
      const total = rects.reduce((a, r) => a + Calc.loopLength(r.w * r.h, 0.15, Calc.manhattanToRect(p.R, r)), 0);
      const ok = rects.every(r => Calc.loopLength(r.w * r.h, 0.15, Calc.manhattanToRect(p.R, r)) <= 90 + 1e-9);
      if (ok) assert.ok(p.total <= total + 1e-9, `${W}x${H} ${dir}`);
    }
    // n-1 pętli nie mieści się w żadnym wariancie
    if (p.n > 1) {
      for (const dir of ['v', 'h']) {
        const rects = Calc.splitRect(p.room, p.n - 1, dir);
        assert.ok(rects.some(r => Calc.loopLength(r.w * r.h, 0.15, Calc.manhattanToRect(p.R, r)) > 90));
      }
    }
  }
});

test('pokój w kształcie L (dwa prostokąty, wspólny rozdzielacz)', () => {
  // L: dolne ramię 6 × 3 m, górne ramię 3 × 4 m nad lewą częścią.
  //  y: 0..3 cały pas 6 m, y: 3..7 tylko x 0..3. Rozdzielacz 2 m od lewej ściany, na y = 3.5
  const arms = [{ x: 0, y: 0, w: 6, h: 3 }, { x: 0, y: 3, w: 3, h: 4 }];
  const R = { x: -2, y: 3.5 };
  const p = Calc.planRegions(arms, R, 15);
  assert.ok(p);
  const area = p.loops.reduce((a, l) => a + l.area, 0);
  near(area, 18 + 12); // cała powierzchnia L pokryta
  for (const l of p.loops) {
    assert.ok(l.length <= 90, `pętla ${l.length}`);
    near(l.length, l.area / 0.15 + 2 * l.approach);
    assert.ok(l.approach >= 2); // co najmniej odległość od ściany
  }
  near(p.total, p.loops.reduce((a, l) => a + l.length, 0));
  // górne ramię 12 m²: 80 m + 2·2 m = 84 m → 1 pętla
  // dolne ramię 18 m²: 120 m + dojazd > 90 → 2 pętle
  assert.equal(p.n, 3);
  near(p.loops[2].area, 12);
  near(p.loops[2].length, 84);
  // łączna rura ≥ sama powierzchnia / rozstaw
  assert.ok(p.total > 30 / 0.15);
});

test('parsowanie liczb: przecinek jak kropka', () => {
  assert.equal(Calc.parseNum('3,5'), 3.5);
  assert.equal(Calc.parseNum(' 4.25 '), 4.25);
  assert.equal(Calc.parseNum('5'), 5);
  assert.equal(Calc.parseNum(',5'), 0.5);
  assert.ok(Number.isNaN(Calc.parseNum('')));
  assert.ok(Number.isNaN(Calc.parseNum('abc')));
  assert.ok(Number.isNaN(Calc.parseNum('1,2,3')));
  assert.ok(Number.isNaN(Calc.parseNum('-2')));
});

test('skrajne: rozdzielacz za daleko (90 − 2d < 10)', () => {
  assert.ok(Calc.planRoom(4, 4, 15, 40.01).error);
  assert.ok(Calc.planRoom(4, 4, 15, 45).error);
  assert.equal(Calc.planRoom(2, 2, 15, 40).error, undefined); // dokładnie 10 m – dozwolone
});

test('skrajne: wymiar > 40 m i ponad 12 pętli', () => {
  assert.match(Calc.planRoom(40.5, 3, 15, 3).error, /40 m/);
  assert.match(Calc.planRoom(3, 41, 15, 3).error, /40 m/);
  assert.match(Calc.planRoom(40, 40, 10, 3).error, /12 pętli/);
  const p = Calc.planRoom(40, 3, 25, 0);
  assert.equal(p.error, undefined);
  assert.ok(p.n <= 12);
});

test('skrajne: zera, puste i niepoprawne dane', () => {
  assert.ok(Calc.planRoom(0, 4, 15, 3).error);
  assert.ok(Calc.planRoom(5, NaN, 15, 3).error);
  assert.ok(Calc.planRoom(5, 4, 15, NaN).error);
  const p = Calc.planRoom(5, 4, 15, 0); // rozdzielacz przy ścianie
  assert.equal(p.error, undefined);
  near(p.loops[0].approach, 0);
});

test('skrajne: bardzo mały pokój i każdy rozstaw', () => {
  for (const s of [10, 15, 20, 25]) {
    const p = Calc.planRoom(0.5, 0.5, s, 1);
    assert.equal(p.n, 1);
    near(p.total, 0.25 / (s / 100) + 2);
  }
});

test('każdy wynik spełnia limit 90 m w siatce przypadków', () => {
  for (let W = 1; W <= 20; W += 1.5)
    for (let H = 1; H <= 20; H += 1.5)
      for (const s of [10, 15, 20, 25])
        for (const d of [0, 2, 5, 10]) {
          const p = Calc.planRoom(W, H, s, d);
          if (p.error) { assert.match(p.error, /12 pętli/); continue; }
          assert.ok(p.n >= 1 && p.n <= 12);
          assert.ok(p.loops.every(l => l.length <= 90 + 1e-9));
          near(p.loops.reduce((a, l) => a + l.area, 0), W * H);
        }
});
