import { h, pick, shuffle, sleep } from '../dom.js';
import { list, t } from '../texts.js';

export function play(box, { heads, data, signal }) {
  return new Promise((resolve) => {
    const { question, choices } = data.quiz;
    const answers = data.quiz.answers ?? [data.quiz.answer];
    const msg = h('p', { class: 'hint', role: 'status' });
    const head = h('img', { class: 'quiz-head', src: pick(heads).src, alt: '' });
    let done = false;
    const buttons = shuffle(choices).map((choice) => h('button', { class: 'btn btn-choice', type: 'button', onclick: async (e) => {
      if (done) return;
      const btn = e.currentTarget;
      if (answers.includes(choice)) {
        done = true;
        btn.classList.add('right');
        msg.textContent = t('quiz gagné');
        await sleep(1100, signal).then(resolve, () => {});
        return;
      }
      btn.disabled = true;
      btn.classList.add('wrong');
      msg.textContent = pick(list('mauvaise réponse'));
      head.src = pick(heads).src;
      head.classList.remove('boo');
      void head.offsetWidth;
      head.classList.add('boo');
    } }, choice));
    box.append(h('h2', {}, t('quiz titre')), h('p', { class: 'quiz-q' }, question), h('div', { class: 'choices' }, buttons), msg, head);
  });
}
