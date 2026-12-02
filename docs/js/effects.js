import { pick, rand, reducedMotion } from './dom.js';
import { getDoudous } from './doudous.js';
import { drawHead } from './heads.js';

const COLORS = ['#ff8fb8', '#c92f67', '#eadcff', '#ffffff', '#ffd0e1'];
const EMOJIS = ['💅', '🌸', '🎀', '🦄', '🍓', '🧸', '💌', '🍰', '✨', '🦆'];

const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));

// Chaque effet reçoit { w, h, heads } et rend { duration, draw(ctx, t, dt) } (secondes).
const EFFECTS = {
  'head-confetti'({ w, h, heads, doudous }) {
    const bits = many(130, (i) => ({
      x: i % 2 ? -10 : w + 10, y: h * 0.75, vx: (i % 2 ? 1 : -1) * rand(120, 620), vy: rand(-1050, -420),
      a: rand(0, 6), va: rand(-9, 9), head: i % 9 === 0 ? pick(i % 18 === 0 && doudous.length ? doudous : heads) : null, color: pick(COLORS), size: rand(7, 14),
    }));
    return { duration: 4, draw(ctx, t, dt) {
      for (const b of bits) {
        b.vy += 720 * dt; b.vx *= 0.99; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        if (b.head) { drawHead(ctx, b.head, b.x, b.y, 58, b.a); continue; }
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2); ctx.restore();
      }
    } };
  },

  'heart-rain': ({ w, h }) => fall(w, h, 60, () => ({ text: pick(['❤️', '💘', '💖', '💕']), size: rand(20, 52) })),
  'emoji-rain': ({ w, h }) => fall(w, h, 60, () => ({ text: pick(EMOJIS), size: rand(24, 56) })),
  'head-snow': ({ w, h, heads }) => fall(w, h, 38, () => ({ head: pick(heads), size: rand(24, 64) })),

  // Les doudous tournent autour de l'écran puis s'envolent.
  'doudou-storm'({ w, h, heads, doudous }) {
    const pool = doudous.length ? doudous : heads;
    const list = many(14, (i) => ({ img: pool[i % pool.length], a: (i / 14) * Math.PI * 2, r: rand(0.25, 0.42), s: rand(70, 120), spin: rand(-6, 6) }));
    return { duration: 4.5, draw(ctx, t) {
      const out = t > 3.2 ? (t - 3.2) * 1.4 : 0;
      for (const o of list) {
        const a = o.a + t * 2.4;
        const r = Math.min(w, h) * (o.r + out);
        drawHead(ctx, o.img, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 1.3, o.s, t * o.spin);
      }
    } };
  },

  'giant-head'({ w, h, heads }) {
    const head = pick(heads);
    const size = Math.min(w, h) * 1.1;
    return { duration: 3.6, draw(ctx, t) {
      const p = t / 3.6;
      const x = -size / 2 + p * (w + size);
      drawHead(ctx, head, x, h / 2 + Math.abs(Math.sin(p * Math.PI * 4)) * -h * 0.22 + h * 0.1, size, p * Math.PI * 4);
    } };
  },

  'dvd-heads'({ w, h, heads }) {
    const list = many(6, (i) => ({ head: heads[i % heads.length], x: rand(60, w - 60), y: rand(60, h - 60),
      vx: pick([-1, 1]) * rand(170, 320), vy: pick([-1, 1]) * rand(170, 320), size: rand(80, 120) }));
    return { duration: 5, draw(ctx, t, dt) {
      const out = t > 4.4 ? 1 - (t - 4.4) / 0.6 : 1;
      for (const o of list) {
        o.x += o.vx * dt; o.y += o.vy * dt;
        const r = o.size / 2;
        if (o.x < r || o.x > w - r) { o.vx = Math.abs(o.vx) * (o.x < r ? 1 : -1); }
        if (o.y < r || o.y > h - r) { o.vy = Math.abs(o.vy) * (o.y < r ? 1 : -1); }
        drawHead(ctx, o.head, o.x, o.y, Math.max(1, o.size * out), 0);
      }
    } };
  },

  'gift-explosion'({ w, h, heads }) {
    const bits = many(90, (i) => {
      const a = rand(0, Math.PI * 2);
      const v = rand(160, 760);
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, x: w / 2, y: h / 2, a: 0, va: rand(-8, 8),
        head: i % 8 === 0 ? pick(heads) : null, text: pick(['🎁', '🎀', '💖', '✨']), size: rand(22, 44) };
    });
    return { duration: 4.2, draw(ctx, t, dt) {
      if (t < 0.9) {
        emoji(ctx, '🎁', w / 2 + Math.sin(t * 50) * 10 * t, h / 2, 110 + t * 60, 0);
        return;
      }
      for (const b of bits) {
        b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        if (b.head) drawHead(ctx, b.head, b.x, b.y, 64, b.a);
        else emoji(ctx, b.text, b.x, b.y, b.size, b.a);
      }
    } };
  },

  // Bandes lentes (3 par seconde) : pas d'effet stroboscopique.
  glitch({ w, h, heads }) {
    let step = -1;
    let bars = [];
    return { duration: 3, className: 'glitching', draw(ctx, t) {
      const s = Math.floor(t * 3);
      if (s !== step) {
        step = s;
        bars = many(9, () => ({ x: rand(-40, w * 0.6), y: rand(0, h), bw: rand(60, w), bh: rand(4, 34), color: pick(COLORS) }));
      }
      for (const b of bars) { ctx.fillStyle = b.color; ctx.globalAlpha = 0.85; ctx.fillRect(b.x, b.y, b.bw, b.bh); }
      ctx.globalAlpha = 1;
      drawHead(ctx, heads[step % heads.length], w / 2 + (step % 2 ? 26 : -26), h * 0.45, 190, step % 2 ? 0.12 : -0.12);
      ctx.font = '30px Anton, Impact, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5a2141'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
      const text = ['TROP D\'AMOUR', 'ERREUR : CŒUR SATURÉ', 'DOUDOU.EXE A FONDU'][step % 3];
      ctx.strokeText(text, w / 2, h * 0.68); ctx.fillText(text, w / 2, h * 0.68);
    } };
  },
};

function emoji(ctx, text, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function fall(w, h, n, make) {
  const bits = many(n, () => ({ ...make(), x: rand(0, w), y: rand(-h * 1.1, -40), v: rand(h * 0.4, h * 0.75), s: rand(1, 3), p: rand(0, 6) }));
  return { duration: 5, draw(ctx, t, dt) {
    for (const b of bits) {
      b.y += b.v * dt;
      const x = b.x + Math.sin(t * b.s + b.p) * 24;
      const a = Math.sin(t * b.s + b.p) * 0.4;
      if (b.head) drawHead(ctx, b.head, x, b.y, b.size, a);
      else emoji(ctx, b.text, x, b.y, b.size, a);
    }
  } };
}

export const EFFECT_NAMES = Object.keys(EFFECTS);

function runOne(name, canvas, heads, doudous, signal) {
  return new Promise((resolve) => {
    const ctx = canvas.getContext('2d');
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const fx = EFFECTS[name]({ w, h, heads, doudous });
    const stage = canvas.parentElement;
    if (fx.className) stage.classList.add(fx.className);
    let start;
    let last;
    let raf;
    const end = () => {
      cancelAnimationFrame(raf);
      if (fx.className) stage.classList.remove(fx.className);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      signal.removeEventListener('abort', end);
      resolve();
    };
    const frame = (ts) => {
      start ??= ts;
      const t = (ts - start) / 1000;
      const dt = Math.min(0.05, last === undefined ? 0 : (ts - last) / 1000);
      last = ts;
      if (t >= fx.duration) return end();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      fx.draw(ctx, t, dt);
      raf = requestAnimationFrame(frame);
    };
    signal.addEventListener('abort', end);
    raf = requestAnimationFrame(frame);
  });
}

export async function runEffect(name, canvas, heads, signal) {
  if (reducedMotion() || signal.aborted) return;
  const doudous = (await getDoudous()).map((d) => d.img);
  const names = name === 'all' ? EFFECT_NAMES : [name in EFFECTS ? name : 'head-confetti'];
  for (const n of names) {
    if (signal.aborted) return;
    await runOne(n, canvas, heads, doudous, signal);
  }
}
