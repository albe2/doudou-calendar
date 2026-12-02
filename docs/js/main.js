import { $, pick } from './dom.js';
import { availableCount, initCarnet } from './carnet.js';
import { dayStart, now, syncClock, unlockedDays } from './clock.js';
import { initGrid, renderGrid } from './grid.js';
import { initFlybys } from './doudous.js';
import { initPeek } from './peek.js';
import { initStage, openDay } from './reveal.js';
import { isOpened } from './store.js';
import { setTexts, t } from './texts.js';
import { unlockWithCode, unlockWithSavedKey } from './vault.js';

const WRONG = ['Faux ! Qui êtes-vous ?', 'Non. Réfléchis un peu.', 'Raté. J\'appelle la sécurité.', 'Toujours pas.'];
const OFFLINE = 'Pas de réseau. Réessaie dans un instant.';

let config;

function refresh() {
  renderGrid(unlockedDays(config.year));
  $('carnet-count').textContent = availableCount();
  tick();
}

function tick() {
  const unlocked = unlockedDays(config.year);
  const el = $('countdown');
  if (unlocked && !isOpened(unlocked)) el.textContent = 'Une case t\'attend !';
  else if (unlocked >= 24) el.textContent = 'Tout est ouvert. Profite bien !';
  else {
    const s = Math.max(0, Math.ceil((dayStart(config.year, unlocked + 1) - now()) / 1000));
    const d = Math.floor(s / 86400);
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `Prochaine case dans ${d ? `${d} j ` : ''}${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }
  return unlocked;
}

function showInstallHint() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  let seen = false;
  try { seen = localStorage.getItem('doudou:install') === '1'; } catch { /* stockage bloqué */ }
  if (standalone || !ios || seen) return;
  $('install').hidden = false;
  $('install').querySelector('button').addEventListener('click', () => {
    $('install').hidden = true;
    try { localStorage.setItem('doudou:install', '1'); } catch { /* stockage bloqué */ }
  });
}

// Une seule fois par téléphone, juste après le code.
function showWelcome() {
  const text = t('bienvenue');
  let seen = false;
  try { seen = localStorage.getItem('doudou:welcome') === '1'; } catch { /* stockage bloqué */ }
  if (!text || seen) return;
  $('welcome-text').textContent = text;
  $('welcome').showModal();
  $('welcome').addEventListener('close', () => {
    try { localStorage.setItem('doudou:welcome', '1'); } catch { /* stockage bloqué */ }
  }, { once: true });
  $('welcome-close').addEventListener('click', () => $('welcome').close(), { once: true });
}

async function start(cfg) {
  config = cfg;
  setTexts(config);
  await syncClock();
  navigator.storage?.persist?.().catch(() => {});
  $('login').hidden = true;
  $('app').hidden = false;
  $('tabbar').hidden = false;
  if (config.nickname) $('kicker').textContent = `Pour ${config.nickname}, du 1er au 24 décembre`;
  initStage();
  initGrid((day) => openDay(day, config, { onOpened: refresh }));
  initCarnet(config, refresh);
  showInstallHint();
  showWelcome();
  refresh();
  initPeek(config);
  initFlybys();
  let shown = unlockedDays(config.year);
  setInterval(() => {
    const current = tick();
    if (current !== shown) { shown = current; refresh(); }
  }, 1000);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    await syncClock();
    refresh();
  });
}

function showLogin(message = '') {
  $('login').hidden = false;
  $('login-msg').textContent = message;
}

$('show-code').addEventListener('change', (e) => { $('code').type = e.target.checked ? 'text' : 'password'; });
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = form.querySelector('button');
  btn.disabled = true;
  $('login-msg').textContent = 'Vérification…';
  try {
    const cfg = await unlockWithCode($('code').value);
    if (cfg) return await start(cfg);
    $('login-msg').textContent = pick(WRONG);
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  } catch (err) {
    console.error(err);
    $('login-msg').textContent = OFFLINE;
  } finally {
    btn.disabled = false;
  }
});

if (!globalThis.crypto?.subtle) {
  showLogin('Cette page doit être ouverte en https.');
} else {
  try {
    const cfg = await unlockWithSavedKey();
    if (cfg) await start(cfg);
    else showLogin();
  } catch (err) {
    console.error(err);
    showLogin(OFFLINE);
  }
}
