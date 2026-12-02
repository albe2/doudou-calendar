import { load } from './vault.js';

// Têtes provisoires, tant que content/heads est vide.
const svg = (body) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120" stroke="#14110f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`)}`;

const PLACEHOLDERS = [
  svg('<path d="M60 8c30 0 46 24 44 54-2 34-22 50-46 50S14 92 14 60C14 30 32 8 60 8z" fill="#e8b27a"/><path d="M22 34c6-22 24-30 40-30 18 0 34 12 38 28-12-6-20-14-26-8s-16-6-22 0-18 2-30 10z" fill="#4a2c17"/><circle cx="42" cy="56" r="13" fill="#fff"/><circle cx="80" cy="54" r="16" fill="#fff"/><circle cx="46" cy="59" r="4" fill="#14110f"/><circle cx="74" cy="49" r="4" fill="#14110f"/><path d="M38 84c10 12 34 12 44-2z" fill="#7a1020"/><path d="M54 91c0 18 20 18 20-1z" fill="#ff7d93"/>'),
  svg('<path d="M60 6c36 0 48 34 46 60-2 30-20 48-46 48S12 94 14 64C14 36 26 6 60 6z" fill="#f3c9a0"/><path d="M12 74C4 26 34 4 62 4s56 24 46 72c-8-14-8-34-18-44-14 8-40 10-56 2-8 10-14 24-22 40z" fill="#b5472a"/><path d="M34 58c4-8 14-8 18 0M70 58c4-8 14-8 18 0" fill="none"/><path d="M32 66c-8 10-6 18 0 18s6-10 0-18zM90 66c8 10 6 18 0 18s-6-10 0-18z" fill="#4fb4ff"/><path d="M36 74h50c0 34-50 34-50 0z" fill="#7a1020"/><path d="M38 75h46v8H38z" fill="#fff"/>'),
];

let job;

async function toImages(sources) {
  const images = await Promise.all(sources.map(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {});
    return img;
  }));
  return images.filter((img) => img.naturalWidth > 0);
}

export function getHeads() {
  job ??= load('heads')
    .then(toImages)
    .catch(() => { job = undefined; return []; })
    .then((list) => (list.length ? list : toImages(PLACEHOLDERS)));
  return job;
}

// Dessine une tête centrée sur (x, y) sans la déformer.
export function drawHead(ctx, img, x, y, size, angle = 0) {
  const k = size / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}
