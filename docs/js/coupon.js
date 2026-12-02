import { h } from './dom.js';

const barcode = (day) => h('div', { class: 'barcode', 'aria-hidden': 'true' },
  Array.from({ length: 26 }, (_, i) => h('i', { style: { width: `${1 + ((i * 7 + day * 5) % 4)}px` } })));

export function coupon(day, bon, { used = false, big = false } = {}, ...actions) {
  return h('article', { class: `coupon${used ? ' used' : ''}${big ? ' big' : ''}` },
    h('div', { class: 'coupon-emoji', 'aria-hidden': 'true' }, bon.emoji || '🎟️'),
    h('div', { class: 'coupon-text' },
      h('p', { class: 'coupon-kicker' }, `Bon n° ${day}`),
      h('h3', {}, bon.title),
      bon.details ? h('p', {}, bon.details) : null,
      barcode(day)),
    used ? h('span', { class: 'stamp' }, 'Utilisé') : null,
    actions.length ? h('div', { class: 'coupon-actions' }, actions) : null);
}
