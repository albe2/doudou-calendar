// Textes des jeux. Ceux de content/textes.md remplacent ces valeurs par défaut.
const DEFAULTS = {
  'grattage titre': 'Gratte-moi la tête',
  'grattage aide': 'Avec le doigt. Doucement, c\'est sensible.',
  'puzzle titre': 'Recolle les morceaux',
  'puzzle aide': 'Touche deux morceaux pour les échanger.',
  'puzzle gagné': 'Comme neuf !',
  'ballons titre': 'Éclate-nous la tête',
  'taupes titre': 'Tape la tête qui sort',
  'quiz titre': 'Question pour une championne',
  'quiz gagné': 'Bonne réponse ! Couple sauvé.',
  'memory titre': 'Jumeaux maléfiques',
  'memory aide': 'Retrouve les têtes identiques.',
  'memory gagné': 'Quelle mémoire ! (pour une fois)',
  'roue titre': 'Roue de la fortune',
  'roue avant': 'Roue 100 % honnête, contrôlée par moi.',
  'roue bouton': 'Tourner',
  'roue arrêt': '« {option} » !',
  'roue bouge': 'Attends… elle bouge encore ?',
  'roue fin': 'Voilà. Aucune triche constatée.',
  'finale titre': 'Grande finale',
  'finale dernière': 'La toute dernière',
  flemme: 'J\'ai la flemme, donne',
  victoire: 'Bravo, tu as gagné !',
  'victoire noël': 'Joyeux Noël !',
  // Vide : pas de message d'accueil.
  bienvenue: '',
};

const LISTS = {
  bloquée: ['Pas touche !', 'Bien essayé.', 'La patience, tu connais ?'],
  'mauvaise réponse': ['Aïe.', 'Sérieusement ?!', 'On en reparle ce soir.'],
  'tête attrapée': ['Aïe !', 'Hé !', 'Touché.', 'Coucou toi.'],
};

let texts = { ...DEFAULTS };
let lists = { ...LISTS };

export const TEXT_KEYS = Object.keys(DEFAULTS);

export function setTexts(config) {
  texts = { ...DEFAULTS, ...config.texts };
  for (const [name, list] of Object.entries(config.lists ?? {})) if (list.length) lists[name] = list;
}

export const t = (key, vars = {}) => texts[key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const list = (name) => lists[name];
