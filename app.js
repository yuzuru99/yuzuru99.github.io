(async () => {
if (!window.Sky) throw new Error('sky.js did not load');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, inout = (a, b, x) => { x = clamp((x - a) / (b - a)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const root = $('#sky'), view = $('.view'), hero = $('.hero'), say = $('.say'), rows = $$('.say span'), strips = $('.strips'), links = $$('.strips a'), over = $('.over'), works = $$('.work'), end = $('.end'), bar = $('.bar'), hint = $('.hint');
const OWN = ['moon', 'red', 'storm', 'sea', 'aurora', 'mist', 'gold', 'rose'], N = 8;
let W = 1, H = 1, U = 1, sw = 5, tall = false; // U is one screen of scroll: 100svh, so a phone's address bar cannot move the timeline

/* ---------- the timeline, in screens of scroll ---------- */
const S0 = 3.8, STEP = 1.05, E = S0 + N * STEP, LEN = E + 1;
const REST = [0, 1.12, 1.82, 2.28, 3.45, ...OWN.map((_, i) => S0 + i * STEP + .78), LEN];
root.style.height = `${(LEN + 1) * 100}svh`;
const NUMS = ['me', 'dusk', 'day', 'night', 'hy', 'ny', 'name', 'hero', 'say', 'r0', 'r1', 'r2', 'over', 'end', 'fe', 'off'];
const LIST = ['s', 'o', 'f'];
function at(p) {
  const d = smooth(.32, .92, p), n = smooth(1.25, 1.8, p), v = { dusk: 1 - d, day: d * (1 - n), night: n };
  v.hy = mix(tall ? .735 : .665, .80, smooth(.25, 1.1, p)); v.ny = mix(tall ? -.075 : -.095, tall ? .62 : .42, smooth(.22, 1.05, p)); v.name = 1 - smooth(.92, 1.05, p);
  v.hero = 1 - smooth(.1, .4, p); v.me = smooth(.42, .62, p); v.say = smooth(.8, .98, p) * (1 - smooth(2.32, 2.5, p)); v.r0 = smooth(.86, 1.02, p); v.r1 = smooth(1.42, 1.68, p); v.r2 = smooth(1.95, 2.16, p);
  v.over = smooth(2.85, 3.1, p) * (1 - smooth(3.74, 3.92, p)); v.fe = smooth(E, E + .55, p); v.end = smooth(E + .42, E + .72, p); v.off = smooth(E, E + .25, p);
  v.s = OWN.map((_, i) => smooth(2.52 + i * .055, 2.88 + i * .055, p));
  v.o = OWN.map((_, i) => inout(S0 + i * STEP, S0 + i * STEP + .5, p) * (i < N - 1 ? 1 - inout(S0 + (i + 1) * STEP, S0 + (i + 1) * STEP + .5, p) : 1));
  v.f = OWN.map((_, i) => smooth(E + (N - 1 - i) * .03, E + .42 + (N - 1 - i) * .03, p));
  return v;
}
const blend = (a, b, k) => { const v = {}; for (const n of NUMS) v[n] = mix(a[n], b[n], k); for (const n of LIST) v[n] = a[n].map((x, i) => mix(x, b[n][i], k)); return v; };

/* ---------- where the camera sits in each sky ---------- */
const GEO = () => tall ? [
  { hy: .90, yaw: .0, lift: .10, dx: .164, dy: .106, dr: .5 }, { hy: .90, yaw: -.03, lift: .10, dx: .05, dy: .70, dr: .8 }, { hy: .92, yaw: .03, lift: .08 }, { hy: .60, yaw: 0, drop: 1, lift: 0 },
  { hy: .90, yaw: -.02, lift: .12 }, { hy: .92, yaw: .03, lift: .1 }, { hy: .92, yaw: -.03, lift: .1 }, { hy: .92, yaw: .02, lift: .1 }] : [
  { hy: .90, yaw: .03, lift: .14, dx: .50, dy: .17 }, { hy: .975, yaw: -.05, lift: .165, dx: .46, dy: .33 }, { hy: .92, yaw: .06, lift: .11 }, { hy: .665, yaw: .02, drop: 1, lift: 0 },
  { hy: .89, yaw: -.02, lift: .15 }, { hy: .90, yaw: .05, lift: .14 }, { hy: .90, yaw: -.06, lift: .14 }, { hy: .92, yaw: .03, lift: .12 }];
let geo = GEO(), quiet = [];

/* ---------- drawing one frame ---------- */
const canHover = matchMedia('(hover: hover)').matches, hov = new Array(N).fill(0), hovT = new Array(N).fill(0), tip = document.createElement('i'); strips.append(tip);
let sky = null, active = -1, lastV = null, X = [];
const setInert = (el, v) => { if (el.inert !== v) el.inert = v; };
function render(v) {
  const O = v.o.reduce((a, b) => a + b, 0), split = Math.max(...v.s), sumH = hov.reduce((a, b) => a + b, 0); let x = 0, side = 0;
  v.o.forEach((o, i) => { side += O * 30 * hov[i] * (1 - o); });
  const zs = v.o.map((o, i) => { let w = (1 - O) * W / N + O * sw + o * (W - N * sw); w += (1 - O) * W * .075 * (hov[i] - sumH / N) * split + O * 30 * hov[i] * (1 - o) - (O > 0 ? side * o / O : 0); const z = { x0: x, x1: i === N - 1 ? W : x + w }; x += w; return z; }); X = zs;
  if (sky) {
    sky.st.whole = split < .5 || v.fe > .8; sky.st.name = v.name; sky.st.ny = v.ny;
    sky.st.strips = zs.map((z, i) => { const g = geo[i], o = v.o[i] * (1 - v.fe), s = v.s[i] * (1 - v.f[i]), n = 1 - v.s[i];
      return { ...z, pal: Sky.mix([['dusk', v.dusk * n], ['day', v.day * n], ['night', v.night * n], [OWN[i], s], ['dawn', v.f[i]]]), hy: mix(mix(v.hy, g.hy, o), .74, v.fe), yaw: g.yaw * o, drop: (g.drop || 0) * o, lift: mix(0, g.lift, o), dx: (g.dx || 0) * o, dy: mix(tall ? .42 : .22, g.dy || .3, o), dr: mix(tall ? .42 : .72, g.dr || 1, o), quiet: v.o[i] > .3 && quiet[i] ? [quiet[i][0] + ((z.x0 + z.x1) / 2 - W / 2) * .62, quiet[i][1], quiet[i][2], quiet[i][3]] : v.say > .3 ? quiet.say : null }; });
  }
  hero.classList.toggle('show', v.hero > .01); hero.style.opacity = v.hero; hint.style.opacity = v.hero; hint.style.visibility = v.hero > .01 ? 'visible' : 'hidden'; setInert(hero, v.hero < .5);
  say.classList.toggle('show', v.say > .01); say.style.opacity = v.say; rows.forEach((r, i) => r.style.setProperty('--o', (.14 + .86 * v['r' + i]).toFixed(3)));
  strips.classList.toggle('show', split > .01 && v.fe < .99); setInert(strips, split < .5 || v.fe > .5); over.style.setProperty('--o', v.over.toFixed(3));
  const names = clamp((split - .3) / .6) * (1 - clamp(O * 2.4));
  links.forEach((a, i) => { a.style.transform = `translateX(${zs[i].x0}px)`; a.style.width = zs[i].x1 - zs[i].x0 + 'px'; a.style.setProperty('--n', (names * smooth(.35, 1, v.s[i])).toFixed(3)); if (!sky) a.style.opacity = v.s[i] * (1 - v.f[i]); });
  works.forEach((el, i) => { const o = v.o[i], z = zs[i], shown = o > .002 && v.off < .99; el.classList.toggle('show', shown); setInert(el, o < .6 || v.off > .5); if (!shown) { el.classList.remove('in-now'); return; }
    el.style.clipPath = `inset(0 ${(W - z.x1).toFixed(1)}px 0 ${z.x0.toFixed(1)}px)`; const c = (z.x0 + z.x1) / 2 - W / 2; el.style.setProperty('--shift', c.toFixed(1) + 'px'); const inn = el.lastElementChild; inn.style.transform = `translate3d(${(c * .62).toFixed(1)}px,0,0)`; el.style.opacity = smooth(.30, .86, o) * (1 - v.off); if (o > .74) el.classList.add('in-now'); else if (o < .12) el.classList.remove('in-now'); });
  end.classList.toggle('show', v.end > .01); end.style.opacity = v.end; setInert(end, v.end < .5); end.style.transform = `translateY(${((1 - v.end) * 34).toFixed(1)}px)`;
  bar.classList.toggle('on', v.me > .02); bar.style.setProperty('--me', v.me.toFixed(2)); bar.style.setProperty('--inset', clamp(O * (1 - v.fe)).toFixed(3)); if (!v.o.some((o) => o > .97)) tip.style.opacity = 0;
  const now = v.o.findIndex((o) => o > .6); if (now !== active) { active = now; links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (settled) { try { history.replaceState(null, '', now >= 0 ? '#' + works[now].id : location.pathname + location.search); } catch (e) {} } }
  lastV = v;
}

/* ---------- moving through it ---------- */
let wantFocus = null, pS = 0, goal = 0, jumpFrom = null, jumpT = 0, settled = false, intro = calm ? 1 : 0;
const target = () => clamp((scrollY - root.offsetTop) / U, 0, LEN);
const goTo = (p) => { jumpFrom = lastV; jumpT = 0; scrollTo({ top: root.offsetTop + p * U, behavior: 'instant' }); pS = target(); if (calm) paint(); };
const rest = (id) => id === 'top' ? 0 : id === 'work' ? 3.45 : id === 'contact' ? LEN : (() => { const i = works.findIndex((w) => w.id === id); return i < 0 ? null : S0 + i * STEP + .78; })();
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const p = rest(a.getAttribute('href').slice(1)); if (p === null) return; e.preventDefault(); wantFocus = e.detail === 0 ? document.getElementById(a.getAttribute('href').slice(1)) : null; goTo(p); });
const settleFocus = () => { if (wantFocus && !wantFocus.inert && !jumpFrom) { wantFocus.focus({ preventScroll: true }); wantFocus = null; } };
addEventListener('hashchange', () => { const p = rest(location.hash.slice(1)); if (p !== null) goTo(p); });
strips.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = links.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); links[clamp(i + d, 0, N - 1)].focus(); });
links.forEach((a, i) => { const set = (v) => { hovT[i] = v; const open = lastV && lastV.o.some((o) => o > .97); if (v && open && i !== active) { tip.textContent = a.textContent; const c = (X[i].x0 + X[i].x1) / 2; tip.style.left = clamp(c, 74, W - 74) + 'px'; tip.style.opacity = 1; } else tip.style.opacity = 0; }; a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && canHover && set(1)); a.addEventListener('pointerleave', () => set(0)); a.addEventListener('focus', () => a.matches(':focus-visible') && set(1)); a.addEventListener('blur', () => set(0)); a.addEventListener('click', () => set(0)); });

/* ---------- lightning, wherever you click ---------- */
const boltCv = document.createElement('canvas'); boltCv.setAttribute('aria-hidden', 'true'); boltCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;display:none'; view.append(boltCv); let boltAt = 0, boltPaths = [];
function strike(x, y, x0 = x + (Math.random() - .5) * W * .22, y0 = -10, power = 1) {
  if (calm) return; if (sky) sky.flash(x, y, 1.15 * power);
  const grow = (ax, ay, bx, by, r, depth, w) => { let P = [[ax, ay], [bx, by]]; for (let k = 0; k < 6; k++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); const o = (Math.random() - .5) * l * r; Q.push([(a[0] + b[0]) / 2 + o * (b[1] - a[1]) / l, (a[1] + b[1]) / 2 - o * (b[0] - a[0]) / l], b); } P = Q; } boltPaths.push({ P, w }); if (depth < 2) for (let i = 0; i < 4 - depth; i++) { const j = Math.floor(P.length * (.15 + Math.random() * .6)), [px, py] = P[j], a = Math.atan2(by - ay, bx - ax) + (Math.random() < .5 ? 1 : -1) * (.35 + Math.random() * .5), l = Math.hypot(bx - ax, by - ay) * (.12 + Math.random() * .24); grow(px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, r, depth + 1, w * .45); } };
  boltPaths = []; grow(x0, y0, x, y, .42, 0, 3.4 * power); boltAt = performance.now(); boltCv.style.display = 'block';
}
function drawBolt(now) {
  if (!boltAt) return; const t = now - boltAt, D = Math.min(1.5, devicePixelRatio || 1), g = boltCv.getContext('2d'); if (boltCv.width !== Math.round(W * D)) { boltCv.width = Math.round(W * D); boltCv.height = Math.round(view.clientHeight * D); }
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); if (t > 420) { boltAt = 0; boltCv.style.display = 'none'; return; }
  const a = t < 50 ? 1 : t < 85 ? .15 : Math.max(0, 1 - (t - 85) / 335); g.lineJoin = 'round'; g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
  for (const [w, c] of [[11, `rgba(110,150,255,${.10 * a})`], [4.6, `rgba(170,200,255,${.26 * a})`], [1, `rgba(255,255,255,${a})`]]) for (const b of boltPaths) { g.lineWidth = Math.max(.6, b.w * w); g.strokeStyle = c; g.beginPath(); b.P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
}
view.addEventListener('click', (e) => { if (e.target.closest('a,.talk,.leaf') || String(getSelection())) return; const r = view.getBoundingClientRect(); strike(e.clientX - r.left, e.clientY - r.top); });

/* ---------- canvases ---------- */
const fit = (cv, max = 1.5) => { const D = Math.min(max, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); } const g = cv.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };
const run = new Array(N).fill(null);

/* ---------- Flinch: the price is the lightning, one round after another ---------- */
{
  const cv = $('.tape'); let V = [], from = 0, upto = 0, fold = 1, acc = 0, mode = 'idle', left = 5, win = true, tb = 0, broke = -1, hold = 0, v = 0, res = '', seen = 0; const lit = { flinch: .6, freeze: .6 };
  const HZ = 26, wander = (lim) => { v += -v * .05 + (Math.random() - .5) * .31; if (Math.abs(v) > lim) v = Math.sign(v) * (2 * lim - Math.abs(v)); }; for (let i = 0; i < 420; i++) { wander(.74); V.push(v); }
  const calmed = (x) => x > .5 ? .5 + (x - .5) * .12 : x, bake = () => { for (let i = from; i < upto; i++) V[i] = calmed(V[i]); upto = 0; };
  const round = (w, t) => { if (upto) bake(); if (res === 'flinch') { upto = V.length; from = Math.max(0, upto - 40); fold = 0; } mode = 'run'; left = 5; win = w; tb = t; broke = -1; res = ''; v = clamp(v, -.7, .7); };
  const band = (h) => tall ? [h * .665, h * .066] : [h * .685, h * .088], headX = () => tall ? .56 : .69;
  function step() {
    if (broke > 0) { if (v > (tall ? 2.3 : 4)) { broke = 10; return; } v += .40 + Math.random() * .62 - (Math.random() < .25 ? .4 : 0); }
    else if (mode === 'run' && win && left < tb) v += .30 + Math.random() * .34 - (Math.random() < .3 ? .34 : 0);
    else wander(.8);
    V.push(v); if (V.length > 460) { V.shift(); if (upto) { upto--; from = Math.max(0, from - 1); } } if (broke >= 0) broke++;
    if (mode === 'run' && v > 1.05) { broke = 1; mode = 'done'; hold = 2.8; res = 'flinch'; const [c, b] = band(cv.clientHeight), x = cv.clientWidth * headX(); strike(x, c - v * b, x + (Math.random() - .3) * 160, -10, 1); }
  }
  run[2] = (now, dt) => {
    const open = works[2].classList.contains('in-now'); if (now - seen > 500) mode = 'idle'; seen = now;
    if (mode === 'idle' && open && !calm) round(true, 3.7);
    if (mode === 'run' && (left -= dt) <= 0) { mode = 'done'; hold = 2.4; res = 'freeze'; } else if (mode === 'done' && (hold -= dt) <= 0) round(Math.random() < .5, .6 + Math.random() * 3);
    if (!calm && broke < 10) { acc += dt * HZ; while (acc >= 1) { acc--; step(); } }
    if (upto && (fold += dt * 2) >= 1) bake(); const fz = 1 - (1 - clamp(fold)) ** 4, at = (i) => i >= from && i < upto ? mix(V[i], calmed(V[i]), fz) : V[i];
    const [g, w, h] = fit(cv), [c, b] = band(h), dx = w / (tall ? 78 : 190), hx = w * headX(), n = V.length, k = broke >= 10 ? 1 : Math.min(1, acc);
    g.fillStyle = 'rgba(210,235,232,.055)'; g.fillRect(0, c - b, w, b * 2); g.strokeStyle = 'rgba(235,250,248,.62)'; g.lineWidth = 1.6; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(0, c - b); g.lineTo(w, c - b); g.moveTo(0, c + b); g.lineTo(w, c + b); g.stroke(); g.setLineDash([]);
    const fs = tall ? 23 : clamp(h * .05, 26, 50), lx = w * (tall ? .715 : .80); g.font = `600 ${fs}px "Funnel Display"`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const [name, col, y] of [['flinch', '255,140,110', c - b - fs * .42], ['freeze', '133,226,233', c + fs * .34]]) { lit[name] += ((res ? (res === name ? 1 : .22) : .62) - lit[name]) * (calm ? 1 : Math.min(1, dt * 9)); g.fillStyle = `rgba(${col},${lit[name].toFixed(3)})`; g.fillText(name === 'flinch' ? 'Flinch' : 'Freeze', lx, y); }
    const Q = []; for (let i = 0; i < n; i++) { const x = hx - (n - 1 - i - (1 - k)) * dx; if (x < -20) continue; if (i === n - 1) Q.push([hx, c - mix(at(n - 2), at(n - 1), k) * b]); else Q.push([hx - (n - 2 - i + k) * dx, c - at(i) * b]); }
    const cut = broke > 0 ? Math.max(1, Q.length - broke - 7) : Q.length; g.lineJoin = 'round'; g.lineCap = 'round';
    const line = (a, z, w2, col, glow) => { g.beginPath(); for (let i = a; i < z; i++) i === a ? g.moveTo(...Q[i]) : g.lineTo(...Q[i]); for (const [m, al] of [[6.5, .07], [3.2, .15]]) { g.globalAlpha = al; g.strokeStyle = glow; g.lineWidth = w2 * m; g.stroke(); } g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = w2; g.stroke(); };
    line(0, cut, tall ? 2.6 : 3.4, '#f2fbf9', '#bfe9ff'); if (cut < Q.length) line(cut - 1, Q.length, tall ? 4.5 : 7, '#ff6a45', '#ff4a20');
    const e = Q[Q.length - 1]; g.fillStyle = broke > 0 ? '#ffb199' : '#fff'; g.beginPath(); g.arc(e[0], e[1], tall ? 5 : 7, 0, 7); g.fill();
    if (mode === 'run') { g.font = `600 ${tall ? 20 : fs * .8}px "Funnel Display"`; const [tx, ty] = tall ? [sw * 2 + 14, c - b - 10] : [e[0] + 20, c + fs * .28]; g.fillText('0:0' + Math.ceil(Math.max(0, left)), tx, ty); }
  };
}
/* ---------- DiveMarket ---------- */
const video = $('.p4 video');
/* ---------- TapCheck ---------- */
{ const el = $('.phones'); let r = 0, mx = .5; addEventListener('pointermove', (e) => { mx = e.clientX / W; }, { passive: true }); run[4] = () => { r += ((mx - .5) * 16 - r) * .07; el.style.setProperty('--rx', r.toFixed(2) + 'deg'); }; }
/* ---------- ClauseWake: 856 pages in the fog ---------- */
{
  const cv = $('.flock'), M = 856, G = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) * .9; }, U = Array.from({ length: M }, () => [Math.random() * 6.283, G(), G(), G(), Math.random() * 6.283, .7 + Math.random() * .6, 2.2 + Math.random() * 2.2]); let out = 0; const B = Array.from({ length: 40 }, () => []);
  run[5] = (now, dt, first) => {
    const t = calm ? 9 : now / 1000, open = works[5].classList.contains('in-now'); out += ((open ? 1 : 0) - out) * Math.min(1, dt * .9); const [g, w, h] = fit(cv, 1.25), cx = w * (tall ? .5 : .73), cy = h * (tall ? .70 : .49), sx = w * (tall ? .62 : .34), sy = h * (tall ? .34 : .50), base = Math.min(w, h * 1.5) * (tall ? .032 : .0185), sp = .17 + out * .15; for (const b of B) b.length = 0;
    for (const [u, gx, gy, gz, ph, z0, fr] of U) {
      const s = u + t * .20, x = Math.sin(s) * .74 + Math.sin(s * 2.3 + 1 + t * .07) * .16 + gx * sp, y = Math.sin(s * 1.6 + t * .12) * .30 + Math.cos(s * .9) * .10 + gy * sp * .8, z = Math.cos(s) * .72 + gz * sp, q = 1.75 / (1.75 + z), a = Math.atan2(Math.cos(s * 1.6 + t * .12) * .48 * sy, Math.cos(s) * .74 * sx) + Math.sin(t * fr * .5 + ph) * .5, f = Math.sin(t * fr + ph), k = base * z0 * q, ww = k * (.28 + .72 * Math.abs(f)), hh = k * 1.3, c = Math.cos(a), n = Math.sin(a), X0 = cx + x * sx * q, Y0 = cy + y * sy * q, sk = f * .13 * hh; if (Y0 < h * (tall ? .47 : .1)) continue;
      const b = B[Math.min(4, Math.max(0, Math.floor((1 - (z + 1.1) / 2.2) * 5))) * 8 + Math.min(7, Math.max(0, Math.floor((f * .5 + .5) * 8)))];
      const px = [-ww, ww, ww, -ww], py = [-hh - sk, -hh + sk, hh + sk, hh - sk]; for (let i = 0; i < 4; i++) b.push(X0 + (px[i] * c - py[i] * n) * .5, Y0 + (px[i] * n + py[i] * c) * .5);
    }
    const dim = 1 - out * .42; B.forEach((b, i) => { if (!b.length) return; const d = Math.floor(i / 8) / 4, s = (i % 8) / 7, m = .30 + .70 * d, L = .52 + .48 * s; g.fillStyle = `rgba(${Math.round(mix(120, 250, L * m))},${Math.round(mix(168, 252, L * m))},${Math.round(mix(172, 246, L * m))},${((.34 + .62 * d) * dim).toFixed(3)})`; g.beginPath(); for (let j = 0; j < b.length; j += 8) { g.moveTo(b[j], b[j + 1]); g.lineTo(b[j + 2], b[j + 3]); g.lineTo(b[j + 4], b[j + 5]); g.lineTo(b[j + 6], b[j + 7]); g.closePath(); } g.fill(); });
  };
}
/* ---------- Montra Loom: threads ---------- */
{
  const BASK = { BEDROCK: { WHYPE: 55, KNTQ: 28, MONTRA: 17 }, MEGACAP: { wSPYx: 40, wQQQx: 31, wNVDAx: 29 }, COMPUTE: { wNVDAx: 31, EQSPCX: 27, EQANT: 22, EQMU: 20 }, ELON: { EQSPCX: 55, EQTSLA: 45 } }, NAMES = Object.keys(BASK), STOCK = ['WHYPE', 'KNTQ', 'MONTRA', 'wSPYx', 'wQQQx', 'wNVDAx', 'EQANT', 'EQMU', 'EQSPCX', 'EQTSLA'], SPLIT = [[25, 25, 25, 25], [35, 40, 0, 25]];
  const cv = $('.weave canvas'), says = $('.mode'), SAY = [says.textContent, "Loom's split: no overlap"]; let m = 0, to = 0, wait = 3, seen = 0;
  const turn = (n) => { if (n === to) return; to = n; says.textContent = SAY[n]; if (!calm) says.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  run[6] = (now, dt) => {
    if (now - seen > 500) { turn(0); m = 0; wait = 3; } seen = now; if (!calm && works[6].classList.contains('in-now') && (wait -= dt) < 0) { turn(1 - to); wait = to ? 5 : 4; }
    m += (to - m) * Math.min(1, dt * 4.2); const t = calm ? 3 : now / 1000, [g, w, h] = fit(cv), fs = tall ? 13 : Math.max(15, Math.min(19, w * .024)), xl = fs * 6.1, xr = w - fs * 6.4, wt = SPLIT[0].map((a, i) => mix(a, SPLIT[1][i], m)), tot = {}, hit = {}, gl = h * .045, gr = h * .024;
    NAMES.forEach((b, i) => { for (const s in BASK[b]) { const f = wt[i] * BASK[b][s] / 100; tot[s] = (tot[s] || 0) + f; if (f > .4) hit[s] = (hit[s] || 0) + 1; } });
    const kl = (h - gl * 3) / 100, liveR = STOCK.reduce((a, s) => a + clamp(tot[s] / 2), 0), kr = (h - gr * (liveR - 1)) / 100; let y = 0; const L = NAMES.map((b, i) => { const o = { y, h: wt[i] * kl, u: 0 }; y += o.h + gl * clamp(wt[i] / 5); return o; }), R = {}; y = 0; STOCK.forEach((s) => { const hh = tot[s] * kr; R[s] = { y, h: hh, u: 0 }; y += hh + gr * clamp(tot[s] / 2); });
    g.font = `600 ${fs}px "Funnel Sans"`; g.textBaseline = 'middle'; const twist = [];
    NAMES.forEach((b, i) => { const o = L[i], al = clamp(wt[i] / 6); if (al > .02) { g.globalAlpha = al; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(b, 0, o.y + o.h / 2); g.fillStyle = '#ffe3a8'; g.fillRect(xl - 5, o.y, 3, o.h); g.globalAlpha = 1; }
      for (const s in BASK[b]) { const f = wt[i] * BASK[b][s] / 100, h1 = o.h * BASK[b][s] / 100, r = R[s], h2 = f * kr; twist.push([o.y + o.u, h1, r.y + r.u, h2, hit[s] > 1, clamp(f / 1.2), i]); o.u += h1; r.u += h2; } });
    g.globalCompositeOperation = 'lighter'; const T = tall ? 9 : 15;
    for (const [a, h1, b, h2, hot, al] of twist) { if (al < .02) continue; const c1 = mix(xl, xr, .42), c2 = mix(xl, xr, .56), gd = g.createLinearGradient(xl, 0, xr, 0), k = hot ? '255,58,34' : '255,176,84'; gd.addColorStop(0, `rgba(${k},${(hot ? .42 : .26) * al})`); gd.addColorStop(.5, `rgba(${k},${(hot ? .20 : .07) * al})`); gd.addColorStop(1, `rgba(${k},${(hot ? .42 : .26) * al})`); g.fillStyle = gd; g.beginPath(); g.moveTo(xl, a); g.bezierCurveTo(c1, a, c2, b, xr, b); g.lineTo(xr, b + h2); g.bezierCurveTo(c2, b + h2, c1, a + h1, xl, a + h1); g.fill(); }
    for (const two of [false, true]) for (const [a, h1, b, h2, hot, al, i] of twist) { if (hot !== two || al < .02) continue; for (let j = 0; j < T; j++) { const q = (j + .5) / T, y1 = a + h1 * q, y2 = b + h2 * q, sway = Math.sin(t * .75 + j * .55 + i * 1.7 + a * .01) * h * .018, pu = .62 + .38 * Math.sin(t * 1.3 + j * 1.9 + b * .03); g.strokeStyle = hot ? `rgba(255,${74 + j * 4},52,${(.78 * al * pu).toFixed(3)})` : `rgba(255,${200 + j * 2},126,${(.52 * al * pu).toFixed(3)})`; g.lineWidth = Math.max(1.1, h1 / T * (hot ? .72 : .56)); g.beginPath(); g.moveTo(xl, y1); g.bezierCurveTo(mix(xl, xr, .42), y1 + sway, mix(xl, xr, .56), y2 - sway, xr, y2); g.stroke(); } }
    g.globalCompositeOperation = 'source-over'; const at = {}; let up = -99; for (const s of STOCK) { if (tot[s] < .3) continue; up = at[s] = Math.max(R[s].y + R[s].h / 2, up + fs * 1.12); } { let dn = h - fs * .4; for (const s of [...STOCK].reverse()) if (s in at) dn = (at[s] = Math.min(at[s], dn)) - fs * 1.12; }
    STOCK.forEach((s) => { const r = R[s], al = clamp(tot[s] / 2.4); if (al < .03 || !(s in at)) return; g.globalAlpha = al; const two = hit[s] > 1; g.fillStyle = two ? '#ff6a4a' : '#ffe3a8'; g.fillRect(xr + 2, r.y, 3, r.h); g.fillStyle = two ? '#ffb3a0' : '#fff'; g.textAlign = 'left'; g.fillText(s + (two ? ' ×2' : ''), xr + 13, at[s]); g.globalAlpha = 1; });
  };
}
/* ---------- palworld-doctor: a pulse ---------- */
{
  let d = 'M0 150', u = 'M900 222L900 150'; const P = (x, list) => list.map(([a, b]) => `L${x + a} ${b}`).join('');
  for (let i = 0; i < 18; i++) d += P(i * 50, [[0, 150], [11, 150], [15, 136], [19, 150], [24, 150], [27, 158], [31, 92 + (i * 37 % 26)], [36, 222], [50, 222]]);
  for (let i = 0; i < 6; i++) u += P(900 + i * 50, [[9, 150], [13, 137], [17, 150], [21, 150], [24, 162], [28, 14], [32, 186], [35, 150], [40, 128], [45, 150], [50, 150]]);
  $('.ecg').innerHTML = `<path class="d" pathLength="1" d="${d}"/><path class="u" pathLength="1" d="${u}"/>`;
}

/* ---------- a second hint, for people who wait ---------- */
if (!calm) { const h = hint, tx = document.createElement('span'); tx.textContent = h.textContent; h.replaceChildren(tx); const T = [tx.textContent, (matchMedia('(hover: none)').matches ? 'Tap' : 'Click') + ' the sky for lightning']; let i = 0; setInterval(() => { if (!hero.classList.contains('show') || document.hidden) return; tx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => { tx.textContent = T[i = 1 - i]; tx.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: 'forwards' }); }; }, 5200); }

/* ---------- start ---------- */
works.forEach((el, i) => el.style.setProperty('--sun', Sky.css(Sky.P[OWN[i]].sun.map((x) => x * (i === 2 ? 1.4 : .5)))));
function measure() { W = view.clientWidth; H = $('.back').clientHeight; U = view.clientHeight; tall = W < 900 && W / H < .95; sw = clamp(W * .011, 5, 17); document.documentElement.style.setProperty('--sw', sw + 'px'); geo = GEO();
  const top = view.getBoundingClientRect().top, box = (els) => { const r = els.map((e) => e.getBoundingClientRect()), a = Math.min(...r.map((q) => q.left)), b = Math.max(...r.map((q) => q.right)), c = Math.min(...r.map((q) => q.top)), d = Math.max(...r.map((q) => q.bottom)); return [(a + b) / 2, (c + d) / 2 - top, (b - a) / 2 + 4, (d - c) / 2 + 4]; };
  works.forEach((el, i) => { const n = el.lastElementChild; n.style.transform = 'none'; quiet[i] = box($$('.cap p, .cap h2', el)); }); const st = say.style.transform; quiet.say = box([$('.say p')]); say.style.transform = st; }
measure();
function paint() { const now = performance.now(); let v = at(pS); if (calm) jumpFrom = null; render(v); settleFocus(); if (sky) sky.draw(now); v.o.forEach((o, i) => { if (o > .1 && run[i]) run[i](now, .016, true); }); }
// a resized window or a turned phone keeps its place: checked before every frame, so no size is ever read too early
const stale = () => view.clientWidth !== W || view.clientHeight !== U || $('.back').clientHeight !== H;
function refit() { if (!stale()) return false; const u = U; measure(); if (sky) sky.size(); if (U !== u) scrollTo({ top: root.offsetTop + goal * U, behavior: 'instant' }); return true; }
await Promise.race([Promise.all(['600 80px "Funnel Display"', '700 80px "Funnel Display"', '600 16px "Funnel Sans"'].map((f) => document.fonts.load(f))).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
try { sky = await Sky($('.back'), $('.front'), { wide: ['YUZURU'], tall: ['YU', 'ZU', 'RU'], font: 'Funnel Display', weight: 700 }); } catch (e) { console.warn(e); }
function plain() { document.documentElement.classList.add('nogl'); links.forEach((a, i) => { const p = Sky.P[OWN[i]], c = (k) => Sky.css(p[k]); a.style.background = `linear-gradient(${c('top')},${c('mid')} 60%,${c('hor')} 88%,${c('key')})`; }); view.style.background = `linear-gradient(${['top', 'mid', 'hor'].map((k) => Sky.css(Sky.P.dusk[k])).join()})`; }
if (!sky) { plain(); intro = 1; } else { $('.back').addEventListener('webglcontextlost', () => { sky = null; plain(); }); if (!calm) $$('.back,.front').forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1500, easing: 'ease-out' })); }
{ const p = rest(location.hash.slice(1)); if (p) { scrollTo({ top: root.offsetTop + p * U, behavior: 'instant' }); intro = 1; } } pS = target(); if (pS > .1) intro = 1;
const snap = (p) => REST.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a, 0);
if (calm) { new ResizeObserver(() => { if (refit()) paint(); }).observe(view); addEventListener('resize', () => { if (refit()) paint(); }); const go = () => { if (refit()) return paint(); const s = snap(target()); goal = s; if (s !== pS || !lastV) { pS = s; paint(); } }; addEventListener('scroll', go, { passive: true }); pS = -1; go(); settled = true; return; }
let last = performance.now(), slow = 0; const hq = /[?&]hq/.test(location.search); window.__sky = { get p() { return pS; }, goTo, strike };
requestAnimationFrame(function loop(now) {
  const real = now - last, dt = Math.min(.05, real / 1000); last = now; if (!hq && sky && real < 400) { slow = real > 38 ? slow + 1 : Math.max(0, slow - .5); if (slow > 40) { slow = 0; if (!sky.slower()) slow = -1e9; } }
  refit(); goal = target(); pS += (goal - pS) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(target() - pS) < .0004) pS = target(); intro = Math.min(1, intro + dt / 2.6); hov.forEach((h, i) => { hov[i] += (hovT[i] - h) * (1 - Math.exp(-dt * 11)); });
  let v = at(pS); if (jumpFrom) { jumpT += dt / .95; if (jumpT >= 1) jumpFrom = null; else v = blend(jumpFrom, v, inout(0, 1, jumpT)); }
  if (intro < 1) { const e = 1 - Math.pow(1 - intro, 4); v.ny += (1 - e) * (tall ? .7 : .46); v.hero *= smooth(.62, 1, intro); }
  render(v); settleFocus(); if (sky) sky.draw(now); drawBolt(now); v.o.forEach((o, i) => { if (o > .02 && v.off < .99 && run[i]) run[i](now, dt); });
  if (v.o[3] > .06 && video.paused) { video.preload = 'auto'; video.play().catch(() => {}); } else if (v.o[3] <= .06 && !video.paused) video.pause(); settled = true; requestAnimationFrame(loop);
});
})().catch((e) => { console.error(e); document.documentElement.classList.remove('js'); document.querySelector('#sky').removeAttribute('style'); }); // anything breaks: show the plain page
