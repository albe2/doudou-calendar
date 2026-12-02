import { fromBase64 } from './crypto.js';
import { h, pick, reducedMotion } from './dom.js';

let urls = [];
export function releaseMedia() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}

// iOS ne lit pas les vidéos en data: ; on passe par un Blob.
function blobUrl(dataUrl) {
  const [head, body] = dataUrl.split(',');
  const url = URL.createObjectURL(new Blob([fromBase64(body)], { type: head.slice(5, head.indexOf(';')) }));
  urls.push(url);
  return url;
}

function video({ video: src, images, width, height }) {
  const player = h('video', { class: 'polaroid-img', poster: images[0], width, height, playsinline: true, loop: true, autoplay: !reducedMotion() });
  player.muted = true;
  player.src = blobUrl(src);
  const sound = h('button', { class: 'sound', type: 'button', onclick: () => {
    player.muted = !player.muted;
    player.play().catch(() => {});
    sound.textContent = player.muted ? 'Mettre le son' : 'Couper le son';
  } }, 'Mettre le son');
  return [player, sound];
}

function visual(media, caption, heads) {
  if (!media) return h('div', { class: 'polaroid-img placeholder' }, h('img', { src: pick(heads).src, alt: '' }), h('span', {}, 'Photo à venir'));
  if (media.video) return video(media);
  const { images, width, height } = media;
  const main = h('img', { class: 'polaroid-img', src: images[0], width, height, alt: caption || 'Photo de nous' });
  return images.length > 1 ? [main, h('img', { class: 'polaroid-burst', src: images[1], alt: '' })] : main;
}

export function polaroid({ media, caption, message }, heads, extra = null) {
  const wide = media && media.width > media.height;
  return h('figure', { class: `polaroid${wide ? ' wide' : ''}` },
    h('div', { class: 'polaroid-frame' }, visual(media, caption, heads), caption ? h('figcaption', { class: 'meme' }, caption) : null),
    message ? h('p', { class: 'note' }, message) : null, extra);
}
