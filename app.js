// Pas d'emoji xylophone : petit dessin maison.
const XYLOPHONE = `<svg viewBox="0 0 100 80" width="1em" height="0.8em" aria-hidden="true">
  <path d="M6 22 94 34M6 60 94 48" stroke="var(--neutral-500)" stroke-width="5" stroke-linecap="round"/>
  <g stroke-width="11" stroke-linecap="round">
    <path d="M12 10v60" stroke="var(--red-600)"/>
    <path d="M31 15v50" stroke="var(--amber-600)"/>
    <path d="M50 19v42" stroke="var(--green-600)"/>
    <path d="M69 23v34" stroke="var(--blue-500)"/>
    <path d="M88 27v26" stroke="var(--blue-800)"/>
  </g>
</svg>`;

// Pas d'emoji igloo non plus.
const IGLOO = `<svg viewBox="0 0 100 80" width="1.3em" height="1.04em" aria-hidden="true">
  <path d="M6 72a44 56 0 0 1 88 0z" fill="var(--blue-100)" stroke="var(--blue-600)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M10 54h80M19 36h62M35 22h30M30 54v18M70 54v18M50 36v18M32 38v16M68 38v16M50 17v19" fill="none" stroke="var(--blue-400)" stroke-width="2.5"/>
  <path d="M36 72V62a14 14 0 0 1 28 0v10z" fill="var(--blue-800)" stroke="var(--blue-600)" stroke-width="3" stroke-linejoin="round"/>
</svg>`;

const LETTERS = [
  ['A', '✈️', 'Avion'], ['B', '🎈', 'Ballon'], ['C', '🐱', 'Chat'], ['D', '🐬', 'Dauphin'],
  ['E', '🐘', 'Éléphant'], ['F', '🍓', 'Fraise'], ['G', '🍰', 'Gâteau'], ['H', '🦉', 'Hibou'],
  ['I', IGLOO, 'Igloo'], ['J', '🧃', 'Jus'], ['K', '🐨', 'Koala'], ['L', '🦁', 'Lion'],
  ['M', '🏠', 'Maison'], ['N', '☁️', 'Nuage'], ['O', '🍊', 'Orange'], ['P', '🍎', 'Pomme'],
  ['Q', '🎳', 'Quille'], ['R', '🤖', 'Robot'], ['S', '☀️', 'Soleil'], ['T', '🐢', 'Tortue'],
  ['U', '🏭', 'Usine'], ['V', '🚲', 'Vélo'], ['W', '🚃', 'Wagon'], ['X', XYLOPHONE, 'Xylophone'],
  ['Y', '🪀', 'Yo-yo'], ['Z', '🦓', 'Zèbre'],
].map(([symbol, picture, word]) => ({ symbol, picture, word }));

// [image, singulier, pluriel, article pour 1]
const NUMBERS = [
  ['🧺', 'rien', 'rien', ''], ['☀️', 'soleil', 'soleils', 'un'], ['🐥', 'poussin', 'poussins', 'un'],
  ['🍎', 'pomme', 'pommes', 'une'], ['🚗', 'voiture', 'voitures', 'une'], ['⭐', 'étoile', 'étoiles', 'une'],
  ['🐞', 'coccinelle', 'coccinelles', 'une'], ['🎈', 'ballon', 'ballons', 'un'], ['🐟', 'poisson', 'poissons', 'un'],
  ['🌸', 'fleur', 'fleurs', 'une'], ['🍓', 'fraise', 'fraises', 'une'],
].map(([emoji, one, many, article], n) => ({
  symbol: String(n),
  picture: n === 0 ? emoji : `<span>${emoji}</span>`.repeat(n),
  word: n === 0 ? 'Zéro : rien du tout' : n === 1 ? `${article} ${one}` : `${n} ${many}`,
  count: n,
  emoji,
}));

const SETS = { letters: LETTERS, numbers: NUMBERS };
const $ = (selector) => document.querySelector(selector);

// Voix féminines françaises, de la plus douce à la moins bonne. Ce qui est installé dépend de l'appareil.
const FEMALE_VOICES = ['aurélie', 'audrey', 'marie', 'denise', 'google français', 'amélie', 'hortense', 'julie'];

function softVoice() {
  const french = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('fr'));
  for (const name of FEMALE_VOICES) {
    const matches = french.filter((v) => v.name.toLowerCase().includes(name));
    // Une version « premium » ou « améliorée » sonne nettement mieux que la compacte.
    const best = matches.find((v) => /premium|enhanced|améliorée|natural/i.test(`${v.name} ${v.voiceURI}`)) ?? matches[0];
    if (best) return best;
  }
  return null;
}

// Les voix se chargent en différé : on lance la demande dès l'ouverture.
window.speechSynthesis?.getVoices();

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  const voice = softVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  utterance.rate = 0.75;
  utterance.pitch = 1.1;
  utterance.volume = 0.9;
  speechSynthesis.speak(utterance);
}

// Lecture automatique : désactivée par défaut, le choix est mémorisé sur l'appareil.
let autoSound = localStorage.getItem('autoSound') === 'on';
const autoSpeak = (text) => { if (autoSound) speak(text); };

document.querySelectorAll('[name=auto]').forEach((radio) => {
  radio.checked = (radio.value === 'on') === autoSound;
  radio.addEventListener('change', () => {
    autoSound = radio.value === 'on';
    localStorage.setItem('autoSound', radio.value);
    if (!autoSound) window.speechSynthesis?.cancel();
  });
});

// Majuscule, minuscule ou les deux : mémorisé sur l'appareil.
let letterCase = localStorage.getItem('letterCase') ?? 'both';
const letterLabel = (letter) =>
  ({ upper: letter, lower: letter.toLowerCase() })[letterCase] ?? `${letter} ${letter.toLowerCase()}`;
const label = (set, item) => (set === 'letters' ? letterLabel(item.symbol) : item.symbol);

const phrase = (set, item) =>
  set === 'letters' ? `${item.symbol.toLowerCase()}, comme ${item.word}` : `${item.symbol}. ${item.word}`;

// ── Enregistrement ──
// Avec server.py : SQLite. Sans serveur (GitHub Pages, double-clic) : mémoire du navigateur.
const STORAGE_KEY = 'progress';
const hasServer = fetch('api/progress').then((response) => response.ok).catch(() => false);

const localData = () => JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? { days: [], items: [] };

async function record(set, symbol, kind) {
  if (await hasServer) {
    await fetch('api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ set, symbol, kind }),
    }).catch(() => {});
    return;
  }
  const data = localData();
  const today = new Date().toLocaleDateString('fr-CA'); // AAAA-MM-JJ, heure locale
  if (!data.days.includes(today)) data.days.push(today);
  let row = data.items.find((item) => item.set === set && item.symbol === symbol);
  if (!row) data.items.push((row = { set, symbol, seen: 0, correct: 0, wrong: 0 }));
  row[kind] += 1;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

async function fetchProgress() {
  if (!(await hasServer)) {
    const data = localData();
    return { days: data.days.length, items: data.items };
  }
  const response = await fetch('api/progress');
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

async function resetProgress() {
  if (await hasServer) await fetch('api/progress', { method: 'DELETE' });
  else localStorage.removeItem(STORAGE_KEY);
}

// ── Découvrir ──
let current = { set: 'letters', index: 0 };

function showCard(set, index) {
  const items = SETS[set];
  current = { set, index: (index + items.length) % items.length };
  const item = items[current.index];
  $('#card-symbol').textContent = label(set, item);
  $('#card-picture').innerHTML = item.picture;
  $('#card-picture').classList.toggle('many', item.count > 1);
  $('#card-word').textContent = item.word;
  if (!$('#card').open) $('#card').showModal();
  record(set, item.symbol, 'seen');
  window.speechSynthesis?.cancel();
  autoSpeak(phrase(set, item));
}

for (const [set, items] of Object.entries(SETS)) {
  items.forEach((item, index) => {
    const tile = document.createElement('button');
    tile.className = 'card card-hover tile';
    tile.setAttribute('aria-label', `${item.symbol}, ${item.word}`);
    // Sur la tuile d'un chiffre : un seul objet, le compte est dans la carte.
    const picture = item.emoji ?? item.picture;
    tile.innerHTML = `<span class="tile-symbol">${label(set, item)}</span><span class="tile-picture" aria-hidden="true">${picture}</span>`;
    tile.addEventListener('click', () => showCard(set, index));
    $(`#${set}`).append(tile);
  });
}

$('#prev').addEventListener('click', () => showCard(current.set, current.index - 1));
$('#next').addEventListener('click', () => showCard(current.set, current.index + 1));
$('#shuffle').addEventListener('click', () => {
  // Décalage de 1 à n-1 : on ne retombe jamais sur la carte affichée.
  const step = 1 + Math.floor(Math.random() * (SETS[current.set].length - 1));
  showCard(current.set, current.index + step);
});
$('#again').addEventListener('click', () => speak(phrase(current.set, SETS[current.set][current.index])));
$('#close').addEventListener('click', () => $('#card').close());
$('#card').addEventListener('close', () => window.speechSynthesis?.cancel());

// ── Jouer ──
let mode = 'letters';
let answer = null;
let stars = 0;
let timer = null;

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const questionText = () =>
  mode === 'letters' ? `Trouve l'image qui commence par ${answer.symbol.toLowerCase()}` : `Où y en a-t-il ${answer.symbol} ?`;

function newRound() {
  clearTimeout(timer);
  const pool = mode === 'letters' ? LETTERS : NUMBERS.slice(1);
  const previous = answer;
  const choices = shuffle(pool.filter((item) => item !== previous)).slice(0, 3);
  answer = choices[Math.floor(Math.random() * choices.length)];

  $('#question').textContent = `${label(mode, answer)} 🔊`;
  $('#question').setAttribute('aria-label', questionText());
  $('#feedback').textContent = '';
  $('#choices').replaceChildren(...choices.map((item) => {
    const button = document.createElement('button');
    button.className = 'card choice';
    button.classList.toggle('many', item.count > 3);
    // Le jeu des chiffres montre le même objet partout : on compte, on ne reconnaît pas.
    button.innerHTML = mode === 'letters' ? item.picture : `<span>${answer.emoji}</span>`.repeat(item.count);
    button.setAttribute('aria-label', mode === 'letters' ? item.word : `${item.count} objets`);
    button.addEventListener('click', () => choose(button, item));
    return button;
  }));
  autoSpeak(questionText());
}

function choose(button, item) {
  if ($('#choices .right')) return;
  record(mode, answer.symbol, item === answer ? 'correct' : 'wrong');
  if (item === answer) {
    button.classList.add('right');
    $('#stars').textContent = ++stars;
    const praise = stars % 5 === 0 ? `Super ! ${stars} étoiles !` : 'Bravo !';
    $('#feedback').textContent = `🎉 ${praise}`;
    autoSpeak(mode === 'letters' ? `${praise} ${phrase(mode, item)}` : `${praise} ${item.word}`);
    // Avec le son, on laisse le temps de finir avant la question suivante.
    timer = setTimeout(newRound, autoSound ? 4000 : 2500);
  } else {
    button.classList.add('wrong');
    button.disabled = true;
    $('#feedback').textContent = 'Essaie encore 🙂';
    autoSpeak('Essaie encore');
  }
}

function setMode(next) {
  mode = next;
  answer = null;
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  newRound();
}

$('#question').addEventListener('click', () => speak(questionText()));
document.querySelectorAll('[data-mode]').forEach((b) =>
  b.addEventListener('click', () => setMode(b.dataset.mode)));

// ── Écriture des lettres ──
document.querySelectorAll('[name=case]').forEach((radio) => {
  radio.checked = radio.value === letterCase;
  radio.addEventListener('change', () => {
    letterCase = radio.value;
    localStorage.setItem('letterCase', letterCase);
    document.querySelectorAll('#letters .tile-symbol').forEach((el, i) => { el.textContent = letterLabel(LETTERS[i].symbol); });
    // En cours de jeu : on réécrit la question sans relancer la manche.
    if (answer) $('#question').textContent = `${label(mode, answer)} 🔊`;
  });
});

// ── Progression ──
const STATUS = {
  none: ['badge-default', 'pas encore vu'],
  seen: ['badge-primary', 'découvert'],
  ok: ['badge-success', 'réussi'],
  retry: ['badge-warning', 'à revoir'],
};

function statusOf(row) {
  if (!row) return 'none';
  if (row.wrong > row.correct) return 'retry';
  return row.correct ? 'ok' : 'seen';
}

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

async function showProgress() {
  const content = $('#progress-content');
  content.replaceChildren();
  $('#reset').hidden = true;
  $('#progress-message').textContent = 'Chargement…';
  let data;
  try {
    data = await fetchProgress();
  } catch {
    $('#progress-message').textContent = 'Impossible de lire la progression.';
    return;
  }
  const total = (key) => data.items.reduce((sum, row) => sum + row[key], 0);
  const answers = total('correct') + total('wrong');
  $('#progress-message').textContent = data.items.length
    ? `Jours joués : ${data.days} · ⭐ ${total('correct')}${answers ? ` · ${Math.round((100 * total('correct')) / answers)} % de bonnes réponses` : ''}`
    : 'Rien pour le moment : découvre une lettre ou joue une partie.';
  $('#reset').hidden = !data.items.length;

  for (const [set, title] of [['letters', 'Lettres'], ['numbers', 'Chiffres']]) {
    const rows = new Map(data.items.filter((row) => row.set === set).map((row) => [row.symbol, row]));
    const chips = element('div', 'cluster chips', '');
    for (const item of SETS[set]) {
      const [badge, meaning] = STATUS[statusOf(rows.get(item.symbol))];
      const chip = element('span', `badge ${badge}`, label(set, item));
      chip.title = meaning;
      chip.setAttribute('aria-label', `${item.symbol} : ${meaning}`);
      chips.append(chip);
    }
    const block = document.createElement('div');
    block.append(element('h3', '', `${title} : ${rows.size} sur ${SETS[set].length}`), chips);
    content.append(block);
  }
  const legend = element('div', 'cluster chips', '');
  for (const [badge, meaning] of Object.values(STATUS)) legend.append(element('span', `badge ${badge}`, meaning));
  content.append(legend);
}

$('#burger').addEventListener('click', () => $('#drawer').showModal());
$('#drawer-close').addEventListener('click', () => $('#drawer').close());
// Un clic sur le fond (hors du panneau) ferme le menu.
$('#drawer').addEventListener('click', (event) => {
  if (event.target === $('#drawer') && event.clientX < $('#drawer').getBoundingClientRect().left) $('#drawer').close();
});
$('#open-progress').addEventListener('click', () => {
  $('#drawer').close();
  showView('progress');
  showProgress();
});
$('#reset').addEventListener('click', async () => {
  if (!confirm('Effacer toute la progression ? Cette action est définitive.')) return;
  await resetProgress();
  $('#stars').textContent = stars = 0;
  showProgress();
});

// ── Menu ──
function showView(view) {
  clearTimeout(timer);
  window.speechSynthesis?.cancel();
  for (const id of ['letters', 'numbers', 'game', 'progress']) $(`#${id}`).hidden = id !== view;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  if (view === 'game') setMode(mode);
}

document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
showView('letters');

// Les étoiles reprennent là où l'enfant s'était arrêté.
fetchProgress()
  .then((data) => {
    stars += data.items.reduce((sum, row) => sum + row.correct, 0);
    $('#stars').textContent = stars;
  })
  .catch(() => {});
