import { h, reducedMotion, shuffle, sleep } from '../dom.js';
import { t } from '../texts.js';

const COLORS = ['#ff8fb8', '#ffffff', '#eadcff', '#ffd0e1'];
const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function drawWheel(labels) {
  const svg = svgEl('svg', { viewBox: '-100 -100 200 200', class: 'wheel', 'aria-hidden': 'true' });
  const step = 360 / labels.length;
  const point = (deg) => `${(96 * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(-96 * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
  labels.forEach((label, i) => {
    const color = i === labels.length - 1 && labels.length % 4 === 1 ? COLORS[2] : COLORS[i % 4];
    svg.append(svgEl('path', { d: `M0 0L${point(i * step - step / 2)}A96 96 0 0 1 ${point(i * step + step / 2)}Z`, fill: color, stroke: '#5a2141', 'stroke-width': 2 }));
    const text = svgEl('text', { transform: `rotate(${i * step - 90})`, x: 82, y: 3, 'text-anchor': 'end', class: 'wheel-text', 'font-size': Math.min(9.5, 128 / Math.min(label.length, 30)),
      fill: '#5a2141' });
    text.textContent = label.length > 30 ? `${label.slice(0, 29)}…` : label;
    svg.append(text);
  });
  svg.append(svgEl('circle', { r: 12, fill: '#5a2141' }));
  return svg;
}

// Truquée : elle s'arrête sur une fausse option, puis « glisse » vers le bon.
export async function play(box, { prize, data, signal }) {
  const decoys = shuffle(data.wheel);
  const labels = [prize, ...decoys];
  const step = 360 / labels.length;
  const svg = drawWheel(labels);
  const msg = h('p', { class: 'hint wheel-msg', role: 'status' }, t('roue avant'));
  const btn = h('button', { class: 'btn', type: 'button' }, t('roue bouton'));
  box.append(h('h2', {}, t('roue titre')), h('div', { class: 'wheel-wrap' }, h('div', { class: 'wheel-pin' }), svg), msg, btn);

  await new Promise((resolve) => btn.addEventListener('click', resolve, { once: true, signal }));
  btn.style.visibility = 'hidden';

  const turn = async (deg, ms, ease) => {
    const time = reducedMotion() ? 1 : ms;
    svg.style.transition = `transform ${time}ms ${ease}`;
    svg.style.transform = `rotate(${deg}deg)`;
    await sleep(time + 100, signal);
  };
  void svg.getBoundingClientRect();
  const decoyAngle = 360 * 5 - step;
  await turn(decoyAngle, 4200, 'cubic-bezier(.12,.7,.15,1)');
  msg.textContent = t('roue arrêt', { option: labels[1] });
  await sleep(1300, signal);
  msg.textContent = t('roue bouge');
  await turn(decoyAngle + step * 0.55, 1400, 'steps(6)');
  await turn(decoyAngle + step, 500, 'cubic-bezier(.3,1.8,.6,1)');
  msg.textContent = t('roue fin');
  await sleep(1300, signal);
}
