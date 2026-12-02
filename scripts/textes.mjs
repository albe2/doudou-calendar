// Lit content/textes.md : le seul fichier à modifier pour les textes, les bons et les photos.
import { TEXT_KEYS } from '../docs/js/texts.js';

export { norm };

export const GAME_NAMES = {
  grattage: 'scratch', puzzle: 'puzzle', ballons: 'balloons', taupes: 'moles',
  quiz: 'quiz', memory: 'memory', roue: 'wheel', finale: 'finale',
};
export const EFFECT_NAMES = {
  confettis: 'head-confetti', coeurs: 'heart-rain', 'tete geante': 'giant-head', rebonds: 'dvd-heads',
  cadeau: 'gift-explosion', neige: 'head-snow', bug: 'glitch', emojis: 'emoji-rain', doudous: 'doudou-storm', tous: 'all',
};
const LISTS = { 'case bloquee': 'bloquée', 'mauvaise reponse': 'mauvaise réponse', 'tete attrapee': 'tête attrapée' };
const DAY_KEYS = ['photo', 'photo du puzzle', 'legende', 'petit mot', 'bon', 'detail', 'jeu', 'effet'];

// « Légende », « legende » et « LÉGENDE » désignent la même clé.
const norm = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/\s+/g, ' ').trim();
const TEXTS = new Map(TEXT_KEYS.map((k) => [norm(k), k]));

function parseBon(text) {
  const [first, ...rest] = text.split(' ');
  return /\p{Extended_Pictographic}/u.test(first) ? { emoji: first, title: rest.join(' ').trim() } : { emoji: '', title: text };
}

export function parseTextes(source) {
  const errors = [];
  const data = { code: '', year: 2026, nickname: '', texts: {}, lists: {}, wheelDecoys: [], quizzes: [], days: [], extras: [], doudous: {} };
  let section = null;
  let day = null;
  let quiz = null;

  source.split('\n').forEach((raw, i) => {
    let line = raw.trim();
    const where = `ligne ${i + 1}`;
    // Obsidian ajoute « > » tout seul sous une ligne d'aide : un vrai réglage reste lu malgré tout.
    if (line.startsWith('>') && (section === 'reglages' || section === 'textes')) {
      const key = norm(line.slice(1).split(':')[0]);
      if (line.includes(':') && (section === 'textes' ? TEXTS.has(key) : ['code', 'surnom', 'annee'].includes(key))) line = line.slice(1).trim();
    }
    if (!line || line.startsWith('>') || /^# /.test(line)) return;

    if (line.startsWith('## ')) {
      const title = norm(line.slice(3));
      day = null;
      quiz = null;
      // « ## Jour 8 - note perso » : la note après le numéro est ignorée.
      const n = title.match(/^jour (\d+)\b/)?.[1];
      if (n) {
        day = { day: Number(n), bon: { emoji: '', title: '', details: '' }, line: i + 1 };
        data.days.push(day);
        section = 'jour';
      } else if (title.startsWith('roue')) section = 'roue';
      else if (title.startsWith('photos secretes')) section = 'secretes';
      else if (title.startsWith('doudous')) section = 'doudous';
      else if (title.startsWith('textes des jeux')) section = 'textes';
      else if (title.startsWith('reglages')) section = 'reglages';
      else if (title.startsWith('quiz')) section = 'quiz';
      else if (Object.keys(LISTS).some((k) => title.startsWith(k))) {
        section = LISTS[Object.keys(LISTS).find((k) => title.startsWith(k))];
        data.lists[section] = [];
      } else {
        errors.push(`${where} : section inconnue « ${line.slice(3)} ».`);
        section = null;
      }
      return;
    }

    const bullet = line.match(/^([-*?])\s+(.*)$/);
    if (section === 'quiz') {
      if (!bullet) return errors.push(`${where} : dans le quiz, commence la ligne par « ? », « - » ou « * ».`);
      const [, mark, text] = bullet;
      if (mark === '?') {
        quiz = { question: text, choices: [], answers: [], line: i + 1 };
        data.quizzes.push(quiz);
      } else if (!quiz) errors.push(`${where} : une réponse doit suivre une question « ? ».`);
      else {
        quiz.choices.push(text);
        if (mark === '*') quiz.answers.push(text);
      }
      return;
    }
    if (section === 'roue' || section in data.lists) {
      if (!bullet) return errors.push(`${where} : commence la ligne par « - ».`);
      (section === 'roue' ? data.wheelDecoys : data.lists[section]).push(bullet[2]);
      return;
    }
    if (section === 'doudous') {
      const m = bullet?.[2].match(/^([^:]+?)\s*:\s*(.+)$/);
      if (!m) return errors.push(`${where} : écris « - Nom du doudou : sa phrase ».`);
      (data.doudous[norm(m[1])] ??= []).push(m[2]);
      return;
    }
    if (section === 'secretes') {
      const m = bullet?.[2].match(/^(\S+)\s*:\s*(.*)$/);
      if (!m) return errors.push(`${where} : écris « - FICHIER : légende ».`);
      data.extras.push({ photo: m[1], caption: m[2] });
      return;
    }

    const kv = line.match(/^([^:]+):\s*(.*)$/);
    if (!kv || !section) return errors.push(`${where} : ligne incomprise « ${line} ».`);
    const key = norm(kv[1]);
    const value = kv[2].trim();
    if (section === 'reglages') {
      if (key === 'code') data.code = value;
      else if (key === 'surnom') data.nickname = value;
      else if (key === 'annee') data.year = Number(value);
      else errors.push(`${where} : réglage inconnu « ${kv[1].trim()} » (code, surnom, année).`);
    } else if (section === 'textes') {
      if (TEXTS.has(key)) data.texts[TEXTS.get(key)] = value;
      else errors.push(`${where} : texte inconnu « ${kv[1].trim()} ».`);
    } else if (section === 'jour') {
      if (!DAY_KEYS.includes(key)) return errors.push(`${where} : clé inconnue « ${kv[1].trim()} » (photo, légende, petit mot, bon, détail, jeu, effet, photo du puzzle).`);
      if (!value) return;
      if (key === 'photo') day.photo = value.split(/\s*\+\s*/);
      else if (key === 'photo du puzzle') day.puzzle = value;
      else if (key === 'legende') day.caption = value;
      else if (key === 'petit mot') day.message = value;
      else if (key === 'bon') Object.assign(day.bon, parseBon(value));
      else if (key === 'detail') day.bon.details = value;
      else if (key === 'jeu') {
        day.game = GAME_NAMES[norm(value)];
        if (!day.game) errors.push(`${where} : jeu inconnu « ${value} » (${Object.keys(GAME_NAMES).join(', ')}).`);
      } else if (key === 'effet') {
        day.effect = EFFECT_NAMES[norm(value)];
        if (!day.effect) errors.push(`${where} : effet inconnu « ${value} » (confettis, cœurs, tête géante, rebonds, cadeau, neige, bug, emojis, doudous, tous).`);
      }
    }
  });

  for (const q of data.quizzes) {
    if (q.choices.length < 2) errors.push(`Quiz ligne ${q.line} : il faut au moins 2 réponses.`);
    else if (!q.answers.length) errors.push(`Quiz ligne ${q.line} : marque la bonne réponse avec « * » (plusieurs « * » possibles).`);
  }
  return { data, errors };
}
