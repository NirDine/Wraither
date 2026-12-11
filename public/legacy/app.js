// text zoom, per viewer (remembered on this screen only, never saved into the file)
var TZ = { steps: [.8, .9, 1, 1.1, 1.25, 1.5, 1.75, 2], z: 1 };
// What the desktop app read from the projects folder before this script ran (persist.js / desktop.js).
// Null in a plain browser or on the very first run: then the sample data below is used, and saved from then on.
var BOOT = window.BOOT || null, BW = BOOT && BOOT.ws || null;
function bootOr(k, d) { return BW && BW[k] !== undefined && BW[k] !== null ? BW[k] : d; }
const bootCount = (k, d) => (BW && BW.counters && BW.counters[k]) || d;
// File settings: what one file does differently from Settings (empty = follow Settings). Keyed by tab id.
var FILESET = bootOr('fileset', {});
function fileKey() { return (typeof TABS !== 'undefined' && TABS.active) || 'main'; }
function citeStyle() {
  return FILESET[fileKey()]?.style || (typeof SET !== 'undefined' && SET && SET.style) || 'Chicago author-date';
}
try { const z = +localStorage.getItem('we-zoom'); if (TZ.steps.includes(z)) TZ.z = z; } catch {}
const ICONS = {
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  upload:'<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  swap:'<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  columns:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>',
  chevup:'<path d="m18 15-6-6-6 6"/>', chevdown:'<path d="m6 9 6 6 6-6"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  house:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  essays:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  outline:'<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  bookmark:'<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  research:'<rect width="8" height="18" x="3" y="3" rx="1"/><path d="M7 3v18"/><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"/>',
  lightbulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  stats:'<path d="M6 20v-4"/><path d="M12 20V10"/><path d="M18 20V4"/>',
  more:'<circle cx="12" cy="12" r="10"/><path d="M17 12h.01"/><path d="M12 12h.01"/><path d="M7 12h.01"/>',
  settings:'<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  panel:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  clearfmt:'<path d="M4 7V4h16v3"/><path d="M5 20h6"/><path d="M13 4 8 20"/><path d="m15 15 5 5"/><path d="m20 15-5 5"/>',
  footnote:'<path d="M4 18h9"/><path d="M4 12h9"/><path d="M4 6h5"/><path d="M17 4h2v6"/><path d="M17 10h4"/>',
  asterisk:'<path d="M12 6v12"/><path d="M17.196 9 6.804 15"/><path d="m6.804 9 10.392 6"/>',
  feather:'<path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>',
  bold:'<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
  italic:'<path d="M19 4h-9"/><path d="M14 20H5"/><path d="M15 4 9 20"/>',
  underline:'<path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M4 20h16"/>',
  strike:'<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><path d="M4 12h16"/>',
  heading:'<path d="M6 12h12"/><path d="M6 20V4"/><path d="M18 20V4"/>',
  quote:'<path d="M17 6H3"/><path d="M21 12H8"/><path d="M21 18H8"/><path d="M3 12v6"/>',
  bullets:'<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  numbered:'<path d="M10 12h11"/><path d="M10 18h11"/><path d="M10 6h11"/><path d="M4 10h2"/><path d="M4 6h1v4"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  highlight:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  chevright:'<path d="m9 18 6-6-6-6"/>',
  saved:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  personaway:'<circle cx="10" cy="8" r="4"/><path d="M3 20a7 7 0 0 1 11-5.7"/><circle cx="18" cy="17" r="4"/><path d="M18 15.5V17l1 1"/>',
  send:'<path d="M14.5 21.5 22 2 2.5 9.5l8 3.5Z"/><path d="m22 2-11.5 11"/>',
  accept:'<path d="M20 6 9 17l-5-5"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  syncing:'<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  cloudoff:'<path d="m2 2 20 20"/><path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.2"/><path d="M21.53 16.05A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10.3 5.1"/>',
  spellcheck:'<path d="m6 16 6-12 6 12"/><path d="M8 12h8"/><path d="m16 20 2 2 4-4"/>',
  message:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  dots:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  quotemark:'<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
  reopen:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  sticky:'<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  arrowur:'<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  arrowright:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  arrowleft:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  person:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  eye:'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  join:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  userplus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
  userminus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-6"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  folderopen:'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  pencil:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  printer:'<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  scroll:'<path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  book:'<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"/>',
  find:'<path d="M21 6H3"/><path d="M10 12H3"/><path d="M10 18H3"/><circle cx="17" cy="15" r="3"/><path d="m21 19-1.9-1.9"/>',
  focus:'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
  chevup:'<path d="m18 15-6-6-6 6"/>',
  flag:'<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.33 2q2 0 3.67-.8a1 1 0 0 1 1.4.9v9.8a1 1 0 0 1-.4.8A6 6 0 0 1 16 15c-3 0-5-2-8-2a6 6 0 0 0-4 1.53"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  palette:'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  keyboard:'<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
};
const icon = (n, s = 20) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, +(el.dataset.size || 22))));

const $ = s => document.querySelector(s);
const doc = $('#doc'), page = $('#page'), editor = $('#editor'), list = $('#list');
// (the saved text of the first file is already in the page: desktop.js mounts the editor with it)
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const narrow = window.matchMedia('(max-width:1099px)');   // the small-screen layout (app.css); the desktop window never gets there

/* ---------- people and comments (sample data) ---------- */
// Comment authors. Authors of comments imported from Word or OpenDocument join as "imp:<name>"; each file keeps
// their names (persist.js fileData → people), and an author nobody knows any more still gets a name and a colour
// instead of breaking whatever shows the comment.
const PERSON_COLS = ['#F0A27E', '#7DD3A8', '#E6D27C', '#7EB2F0', '#F08FB8', '#9FD0D8'];
// You, as a comment author: an ID made once on this computer and kept in the settings (SET.me). Your comments carry it,
// and each file saves its authors' names with it (persist.js fileData → people), so a file you send to someone and get
// back keeps whose comment is whose: theirs show their name, yours show as You. Files written before said 'you'.
const ME = (BW && BW.settings && BW.settings.me) || 'u:' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
const isMe = k => k === ME || k === 'you';
const YOU = { name: 'You', ini: 'Y', color: 'var(--you)' };
// Someone without a name (they never set one, or an old comment from a file that came from someone else) gets a
// creature's name, picked from their ID, so the same person is the same creature in every file and two people in one
// file are never the same creature. Names you give people (Rename…) are kept in your settings (SET.names) and win.
const CREATURES = ['Ghost', 'Ghoul', 'Zombie', 'Wraith', 'Banshee', 'Vampire', 'Werewolf', 'Specter', 'Phantom', 'Poltergeist', 'Revenant',
  'Lich', 'Mummy', 'Wendigo', 'Gargoyle', 'Golem', 'Skeleton', 'Shade', 'Wight', 'Siren', 'Harpy', 'Imp', 'Goblin', 'Troll', 'Basilisk',
  'Chimera', 'Kraken', 'Changeling', 'Doppelgänger', 'Boogeyman', 'Djinn', 'Yeti', 'Selkie', 'Kelpie', 'Gorgon', 'Cyclops', 'Minotaur',
  'Hydra', 'Manticore', 'Nosferatu', 'Strigoi', 'Dullahan', 'Kappa', 'Oni', 'Jiangshi', 'Chupacabra', 'Mothman', 'Skinwalker', 'Leshy', 'Bogle'];
const NAMED = (BW && BW.settings && BW.settings.names) || {};
const unnamed = n => !n || !String(n).trim() || n === 'Someone';
function creatureFor(k, taken) {
  let h = 0; for (const ch of String(k)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  for (let i = 0; i < CREATURES.length; i++) { const c = CREATURES[(h + i) % CREATURES.length]; if (!taken.has(c)) return c; }
  return CREATURES[h % CREATURES.length] + ' ' + (2 + (h % 97));
}
const PEOPLE = new Proxy({ you: YOU, [ME]: YOU }, {
  get(t, k) {
    if (typeof k !== 'string' || k in t) return t[k];
    const imp = k.startsWith('imp:') ? k.slice(4).replace(/(^|\s)\S/g, c => c.toUpperCase()) : '';
    const name = NAMED[k] || imp || creatureFor(k, new Set(Object.values(t).map(p => p.name)));
    return (t[k] = { name, ini: name[0].toUpperCase(), color: PERSON_COLS[Object.keys(t).length % PERSON_COLS.length] });
  }
});
// a person someone named: a comment author added by hand, or someone whose file comments came in with no name
const newPerson = (key, name, color) => (PEOPLE[key] = { name, ini: (name.trim()[0] || '?').toUpperCase(), color: color || PERSON_COLS[Object.keys(PEOPLE).length % PERSON_COLS.length] });
// a file's comment authors, as it saved them. FILEPEOPLE: each file's list of authors (by file id), so someone added
// by hand stays a choice in "Belongs to" before they have a comment. The names of people who wrote in a file are the
// ones that file brought (or the name you gave them); someone who never set their name gets a creature's.
const FILEPEOPLE = {};
const addPeople = (ps, id) => {
  for (const [k, v] of Object.entries(ps || {})) {
    if (!v || isMe(k)) continue;
    if (NAMED[k]) { if (PEOPLE[k].name !== NAMED[k]) newPerson(k, NAMED[k], v.color); }
    else if (!(k in PEOPLE) || unnamed(PEOPLE[k].name)) { if (unnamed(v.name)) { delete PEOPLE[k]; PEOPLE[k]; } else newPerson(k, v.name.trim(), v.color); }
    if (id !== undefined && k !== 'u:unknown') (FILEPEOPLE[id] ||= []).includes(k) || FILEPEOPLE[id].push(k);
  }
};
// comments written before authors had IDs said 'you'. In your own files that's you (ME). In a file that reaches this
// computer from someone else it's whoever wrote it there, so it becomes an unknown author (a creature), never you.
const ownAuthors = (list, to = ME) => { for (const c of list || []) { if (c.author === 'you') c.author = to; for (const r of c.replies || []) if (r.author === 'you') r.author = to; } return list; };
if (typeof BOOT !== 'undefined' && BOOT && BOOT.data) Object.entries(BOOT.data).forEach(([id, d]) => { addPeople(d && d.people, id); ownAuthors(d && d.comments); });
let comments = bootOr('comments', [
  { id: 'c1', author: 'you', time: 'Yesterday', body: 'Too abstract? Maybe "a drawer of loose parts", something you can picture.', original: 'a pile of loose parts', replies: [] },
  { id: 'c4', author: 'you', time: 'Just now', body: 'Use as the pull quote, or move it up into the intro?', original: 'A draft is a question you ask yourself out loud.', replies: [] }
]);
let selected = null, openMenu = null, composer = null, nextId = bootCount('nextId', 6);
let editing = null;   // { id, ri } — the comment (ri = -1) or reply (ri = index) being edited in place
/* ---------- your access to the open file: owner / edit / comment ----------
   comment: read, comment and reply (edit or delete only your own) · edit: change the text too · owner: everything.
   Until live sync every file is yours (owner); the rest is ready for people you share with. */
var ACCESS = 'owner';
// people are invited for feedback, so everyone on a file can at least comment (there is no view-only access)
const ACC_RANK = { comment: 1, edit: 2, owner: 3 };
function canDo(need) { return ACC_RANK[ACCESS] >= ACC_RANK[need]; }
const mine = x => x && isMe(x.author);
function applyAccess() {
  app.dataset.access = ACCESS;
  page.contentEditable = canDo('edit') ? 'true' : 'false';
  if (!canDo('comment')) { composer = null; editing = null; }
  if (editing && !canDo('edit')) { const c = comments.find(x => x.id === editing.id), x = editing.ri < 0 ? c : c?.replies[editing.ri]; if (!mine(x)) editing = null; }
  selmenu.hidden = true;   // the toolbar and replace controls hide through [data-access] CSS
  render();
}
// what someone who can't edit gets on right-click in the text
function readOnlyCtx(t) {
  const find = mi('find', 'find', 'Find', keyOf('Find and replace'));
  if (t.kind === 'sel') return `${mi('copy', 'copy', 'Copy', 'Ctrl C')}${canDo('comment') ? mi('comment', 'message', 'Comment', keyOf('Comment on selection')) : ''}${SEP}${find}`;
  if (t.kind === 'comment') return `<div class="ctxh">Comment</div>${mi('cmopen', 'message', 'Open comment')}${mi('copy', 'copy', 'Copy text', 'Ctrl C')}`;
  if (t.kind === 'idea') { const L = links.find(l => l.id === t.el.dataset.id), n = L && noteOf(L.note); return `<div class="ctxh">${esc(n ? n.title || 'Untitled note' : 'Linked idea')}</div>${mi('ideaopen', 'sticky', 'Open note')}${mi('copy', 'copy', 'Copy text', 'Ctrl C')}`; }
  if (t.kind === 'cite') return `${mi('srcopen', 'research', 'Open in Bibliography')}${mi('srccopy', 'copy', 'Copy citation')}`;
  return `${mi('para', '', 'Select paragraph')}${find}`;
}
const expanded = new Set();

/* ---------- notes (post-its) and idea links (sample data) ---------- */
// A note lives on its own; a link ties a range of essay text to one note.
// The comment panel never shows a note's content, only "Relates to: <title>" and an arrow to open it.
const NOTE_COLORS = { lemon: '#E6D27C', peach: '#F0A27E', mint: '#7DD3A8', sky: '#7EB2F0', lilac: '#BFA3FF' };
let notes = bootOr('notes', [
  { id: 'n1', title: 'Revision is where the thinking happens', body: 'The first draft records what I already believed. The rewrite is where I find out what I actually think. Collect examples of essays where the argument changed mid-revision.', color: 'lemon', when: 'Mon' },
  { id: 'n2', title: 'The cuts file', body: 'Lines I love that don\'t belong go to a separate file. Moving is easier than deleting, and I almost never go back.', color: 'peach', when: 'Tue' },
  { id: 'n3', title: 'Fast draft, slow revision?', body: 'Fast drafts commit early and defend. Slow drafts wander. Maybe the answer is both: draft fast, revise slowly.', color: 'mint', when: 'Today' },
  { id: 'n4', title: 'Read it aloud', body: 'Rhythm problems you can hear but can\'t see.', color: 'sky', when: 'Last week' },
  { id: 'n5', title: 'Idea: on rereading', body: 'What changes when you return to a book after ten years? Mostly you.', color: 'lilac', when: 'Oct 12' },
  { id: 'n6', title: 'Every paragraph pulls one way', body: 'Clarity as the reader\'s experience of all the cuts they never see.', color: 'lemon', when: 'Oct 3' },
  { id: 'n7', title: 'Pull quotes', body: 'A line that works out of context is usually one the paragraph doesn\'t need.', color: 'mint', when: 'Sep 28' }
]);
let links = bootOr('links', [ { id: 'l1', note: 'n3' }, { id: 'l2', note: 'n2' }, { id: 'l3', note: 'n4' } ]);
let picker = null, nextLink = bootCount('nextLink', 4), nextNote = bootCount('nextNote', 8);
const noteOf = id => notes.find(n => n.id === id);
const noteColor = n => NOTE_COLORS[n.color] || NOTE_COLORS.lemon;

const anchorOf = id => page.querySelector(`.cm[data-id="${id}"],.il[data-id="${id}"]`);
// a comment that shares words with another comes out of the editor in pieces (nested or split spans): all of them
const anchorsOf = id => [...page.querySelectorAll(`.cm[data-id="${id}"]`)];
// a comment's words, from all its pieces (they follow each other in the text)
const cmText = id => anchorsOf(id).map(a => a.textContent).join('').replace(/\s+/g, ' ').trim();
const anchorText = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
function ensureMarkers(span) {
  if (!span.firstChild || !(span.firstChild.classList && span.firstChild.classList.contains('s'))) span.insertAdjacentHTML('afterbegin', '<i class="mk s" contenteditable="false"></i>');
  if (!span.lastChild || !(span.lastChild.classList && span.lastChild.classList.contains('e'))) span.insertAdjacentHTML('beforeend', '<i class="mk e" contenteditable="false"></i>');
}
function unwrap(span) { span.querySelectorAll('.mk').forEach(m => m.remove()); span.replaceWith(...span.childNodes); }
// Deleting a note unwraps its idea links in the text; this keeps what's needed to wrap them back on Undo
function unwrapKeep(span) {
  if (!span) return null;
  if (window.ED) { const k = ED.keepSpan(span); unwrap(span); return k; }   // desktop: the editor redraws the text, so keep where it was instead
  const all = [...span.childNodes]; unwrap(span); return { span, all };
}
function rewrap(r) {
  if (r && r.ed) return ED.rewrapSpan(r);
  const kids = r && r.all.filter(x => !(x.nodeType === 1 && x.classList.contains('mk')));
  if (!kids || !kids.length || !kids.every(x => x.isConnected && x.parentNode === kids[0].parentNode)) return false;   // the text was edited since
  kids[0].before(r.span); r.span.append(...r.all); return true;
}
function deleteNote(n) {
  const at = notes.indexOf(n), ls = linksOf(n.id), wraps = ls.map(l => unwrapKeep(anchorOf(l.id)));
  links = links.filter(l => l.note !== n.id); notes = notes.filter(x => x !== n);
  toast(`Deleted “${n.title || 'Untitled note'}”`, () => {
    notes.splice(Math.min(at, notes.length), 0, n);
    let lost = 0; ls.forEach((l, i) => rewrap(wraps[i]) ? links.push(l) : lost++);
    renderGrid(); if (openNoteId === n.id) renderOpen(); render(); updateDocNav();
    if (lost) setTimeout(() => toast(`Note restored · ${lost === 1 ? '1 link' : lost + ' links'} couldn’t go back because the text changed`), 50);
  });
}

/* ---------- render the panel ---------- */
function origBlock(c) {
  const changed = cmText(c.id) !== c.original;
  if (expanded.has(c.id)) {
    return `<div class="orig open" role="button" tabindex="0" data-act="orig" aria-expanded="true">
      <div class="orow">${icon('quotemark', 11)}<span>Original text</span>${changed ? '<span class="chg">Changed since</span>' : ''}${icon('chevron', 12)}</div>
      <div class="otext">${esc(c.original)}</div></div>`;
  }
  return `<div class="orig" role="button" tabindex="0" data-act="orig" aria-expanded="false" title="${changed ? 'The text has changed since this comment' : 'Original text'}">${icon('quotemark', 11)}<span class="otext">${esc(c.original)}</span>${changed ? '<span class="cdot"></span>' : ''}${icon('chevright', 12)}</div>`;
}
// who may do what to a comment: edit your own (the owner can edit any); resolve or delete your own, or anyone's if you can edit the file
const mayEdit = x => canDo('comment') && (mine(x) || canDo('owner'));
const mayRemove = x => canDo('comment') && (mine(x) || canDo('edit'));
function menuBlock(c) {
  const items = [
    canDo('comment') ? `<button class="mi" role="menuitem" data-act="reply">${icon('message', 14)}<span class="l">Reply</span></button>` : '',
    mayEdit(c) ? `<button class="mi" role="menuitem" data-act="edit">${icon('pencil', 14)}<span class="l">Edit</span></button>` : '',
    mayRemove(c) ? `<button class="mi" role="menuitem" data-act="resolve">${icon('check', 14)}<span class="l">Resolve</span><kbd>Ctrl Alt R</kbd></button>` : '',
    `<button class="mi" role="menuitem" data-act="copy">${icon('copy', 14)}<span class="l">Copy text</span></button>`,
    mayRemove(c) ? `<div class="msep"></div><button class="mi danger" role="menuitem" data-act="delete">${icon('trash', 14)}<span class="l">Delete</span></button>` : ''].join('');
  // "Belongs to": who wrote it. You, the people with comments in this file and anyone added to it; owner only
  const who = canDo('owner') ? `<div class="msep"></div><div class="mlabel">Belongs to</div>
    ${fileAuthors().map(k => { const p = PEOPLE[k]; return `<button class="mi" role="menuitem" data-act="assign" data-who="${escA(k)}"><span class="mdot" style="background:${p.color}"></span><span class="l">${esc(p.name)}</span>${(isMe(c.author) ? isMe(k) : c.author === k) ? icon('check', 14) : ''}</button>`; }).join('')}
    <button class="mi" role="menuitem" data-act="addperson">${icon('userplus', 14)}<span class="l">Add a person…</span></button>
    ${isMe(c.author) ? '' : `<button class="mi" role="menuitem" data-act="nameperson">${icon('pencil', 14)}<span class="l">Rename ${esc(PEOPLE[c.author].name)}…</span></button>`}` : '';
  return `<div class="menu" role="menu">${items}${who}</div>`;
}
// the people a comment in this file can belong to: you first, then whoever wrote or was added here, in order
function fileAuthors() {
  const ks = [ME], add = k => { k = isMe(k) ? ME : k; if (k && !ks.includes(k)) ks.push(k); };
  comments.forEach(c => { add(c.author); (c.replies || []).forEach(r => add(r.author)); });
  (FILEPEOPLE[DATAKEY] || []).forEach(add);
  return ks;
}
const escA = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Add a person…: a name for comments that came back from someone (or to file a comment under someone else)
function openAddPerson(cid, ri = -1) {
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Add a person">
    <h3>Add a person</h3>
    <p class="dsub">They join this file’s comment authors, and this ${ri < 0 ? 'comment' : 'reply'} becomes theirs.</p>
    <label class="fld">Name<input id="apName" autocomplete="off" spellcheck="false"></label>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-addp="${escA(cid)}" data-ri="${ri}">Add</button></div></div></div>`;
  $('#apName').focus();
}
// Rename…: who a comment author really is. The name is yours (kept in SET.names), shown in every file they're in,
// and saved into those files with their comments.
function openNamePerson(k) {
  if (isMe(k)) return;
  const p = PEOPLE[k];
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Rename ${escA(p.name)}">
    <h3>Who is ${esc(p.name)}?</h3>
    <p class="dsub">The name shows on their comments and replies in every file they're in.</p>
    <label class="fld">Name<input id="npName" autocomplete="off" spellcheck="false" value="${escA(p.name)}"></label>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-namep="${escA(k)}">Save</button></div></div></div>`;
  const n = $('#npName'); n.focus(); n.select();
}
function namePerson(k) {
  const name = $('#npName').value.trim().replace(/\s+/g, ' ').slice(0, 60); if (!name) { $('#npName').focus(); return; }
  closeModal();
  if (name === PEOPLE[k].name) return;
  NAMED[k] = name; SET.names = NAMED; newPerson(k, name, PEOPLE[k].color);
  render(); onEdit?.();
}
function addPerson(cid, ri = -1) {
  const name = $('#apName').value.trim().replace(/\s+/g, ' ').slice(0, 60); if (!name) { $('#apName').focus(); return; }
  closeModal();
  let k = fileAuthors().find(x => !isMe(x) && PEOPLE[x].name.toLowerCase() === name.toLowerCase());
  if (!k) { k = 'p:' + crypto.randomUUID().replace(/-/g, '').slice(0, 16); newPerson(k, name); }
  (FILEPEOPLE[DATAKEY] ||= []).includes(k) || FILEPEOPLE[DATAKEY].push(k);
  const c = comments.find(x => x.id === cid), x = c && (ri < 0 ? c : c.replies[ri]); if (x) x.author = k;
  openMenu = null; render();
}
function threadBlock(c) {
  const p = PEOPLE[c.author];
  if (c.resolved) {
    return `<div class="thread resolved" data-id="${c.id}" style="--c:${p.color}">
      <div class="rrow">${icon('check', 14)}<span class="name">${p.name}</span><span class="rtext">${esc(c.body)}</span><span class="time">Resolved</span>
      <button class="reopen" data-act="reopen" aria-label="Reopen comment">${icon('reopen', 14)}</button></div></div>`;
  }
  const isEd = ri => editing && editing.id === c.id && editing.ri === ri;
  const body = (x, ri) => isEd(ri)
    ? `<textarea class="cedit" aria-label="Edit ${ri < 0 ? 'comment' : 'reply'}">${esc(x.body)}</textarea>
       <div class="cact"><span class="hint">${SET?.sendKey === 'Enter' ? 'Enter to save' : 'Ctrl Enter to save'} · Esc to cancel</span><span class="btns"><button class="cancel" data-act="edcancel">Cancel</button><button class="post" data-act="edsave">Save</button></span></div>`
    : `<p class="cbody" data-ri="${ri}">${esc(x.body)}</p>`;
  const when = x => [stampHTML(x), x.edited && 'edited', x.offline && 'while you were away'].filter(Boolean).join(' · ');
  const reps = c.replies.map((r, i) => `<div class="c reply${i === c.replies.length - 1 ? ' last' : ''}" data-ri="${i}" style="--rc:${PEOPLE[r.author].color}">
      <div class="head"><span class="dot"></span><span class="name">${PEOPLE[r.author].name}</span><span class="time">${when(r)}</span></div>
      <div class="content">${body(r, i)}</div></div>`).join('');
  return `<div class="thread${c.replies.length ? ' has-replies' : ''}${selected === c.id ? ' sel' : ''}${editing?.id === c.id ? ' editing' : ''}" data-id="${c.id}" style="--c:${p.color}">
    <div class="c root" data-ri="-1">
      <div class="head"><span class="dot"></span><span class="name">${p.name}</span><span class="time">${when(c)}</span></div>
      <button class="more" data-act="more" aria-label="Comment options" aria-expanded="${openMenu === c.id}">${icon('dots', 16)}</button>
      <div class="content">${origBlock(c)}${body(c, -1)}</div>
    </div>${reps}${replyBlock(c)}${openMenu === c.id ? menuBlock(c) : ''}</div>`;
}
// replying: the selected comment shows a Reply box under its thread; drafts are kept per comment
const RDRAFT = {}; let replyFocus = null;
function replyBlock(c) {
  if (selected !== c.id || editing?.id === c.id || !canDo('comment')) return '';
  const d = RDRAFT[c.id] || '', open = !!d;   // also opens while focused (:focus-within)
  return `<div class="rbox${open ? ' open' : ''}"><span class="rav" style="background:${PEOPLE.you.color}">${PEOPLE.you.ini}</span>
    <div class="rin"><textarea class="rtext" rows="1" aria-label="Reply" placeholder="Reply…">${esc(d)}</textarea>
    <div class="cact"><span class="hint">${sendHint('send')}</span><span class="btns"><button class="cancel" data-act="rcancel">Cancel</button><button class="post" data-act="rsend">Reply</button></span></div></div></div>`;
}
function startReply(id) { const c = comments.find(x => x.id === id); if (!c || c.resolved) return; openMenu = null; editing = null; selected = id; replyFocus = id; render(); }
function sendReply(id) {
  const c = comments.find(x => x.id === id), t = list.querySelector('.rtext'); if (!c || !t) return;
  const body = t.value.trim(); if (!body) { t.focus(); return; }
  c.replies.push({ author: ME, at: Date.now(), body }); delete RDRAFT[id];
  render();
}
function composerBlock() {
  const p = PEOPLE[composer.author];
  return `<div class="thread composer" data-id="${composer.id}" style="--c:${p.color}">
    <div class="c root" style="padding-right:14px">
      <button class="who" data-act="who" title="Change author">${'<span class="dot"></span>'}${p.name}${icon('chevron', 12)}</button>
      <div class="content" style="padding-left:0;margin-top:10px;gap:10px">
        <div class="orig" style="cursor:default">${icon('quotemark', 11)}<span class="otext">${esc(composer.text)}</span></div>
        <textarea id="ctext" aria-label="Comment" placeholder="Add a comment…">${esc(composer.draft || '')}</textarea>
        ${composer.error ? '<p class="err">Write a comment first.</p>' : ''}
        <div class="cact"><span class="hint">${sendHint('post')}</span><span class="btns"><button class="cancel" data-act="cancel">Cancel</button><button class="post" data-act="post">Comment</button></span></div>
      </div></div></div>`;
}
function linkBlock(l) {
  const n = noteOf(l.note); if (!n) return '';
  return `<div class="thread link${selected === l.id ? ' sel' : ''}" data-id="${l.id}" style="--n:${noteColor(n)}">
    <div class="lrow">${icon('sticky', 14)}<span class="lk">Relates to:</span><span class="lt" title="${esc(n.title)}">${esc(n.title)}</span>
      <button class="lbtn unlink" data-act="unlink" aria-label="Remove link" title="Remove link">${icon('x', 14)}</button>
      <button class="lbtn go" data-act="open" aria-label="Open note" title="Open note">${icon('arrowur', 15)}</button></div></div>`;
}
function pickerOptions() {
  const q = picker.q.trim().toLowerCase();
  let ns;
  if (q) ns = notes.filter(n => (n.title + ' ' + n.body).toLowerCase().includes(q));
  else {   // suggest notes that share words with the selected text
    const words = new Set(picker.text.toLowerCase().match(/[a-z]{4,}/g) || []);
    const score = n => ((n.title + ' ' + n.body).toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => words.has(w)).length;
    ns = [...notes].sort((a, b) => score(b) - score(a));
  }
  const opts = ns.slice(0, 5).map(n => ({ type: 'note', n }));
  if (q) opts.push({ type: 'new' });
  return opts;
}
function pickerBlock() {
  const opts = pickerOptions(), q = picker.q.trim();
  picker.idx = Math.max(0, Math.min(picker.idx, opts.length - 1));
  return `<div class="thread picker" data-id="${picker.id}">
    <div class="pk">
      <div class="pkh">${icon('sticky', 14)}Link to an idea</div>
      <input id="pq" autocomplete="off" placeholder="Search notes or name a new one…" value="${esc(picker.q)}" aria-label="Search notes">
      <div class="pkl" role="listbox">
        <div class="msub">${q ? 'Notes' : 'Suggested'}</div>
        ${opts.map((o, i) => o.type === 'note'
          ? `<button class="mi${i === picker.idx ? ' on' : ''}" role="option" data-act="pick" data-i="${i}"><span class="sq" style="background:${noteColor(o.n)}"></span><span class="l">${esc(o.n.title)}</span></button>`
          : `<button class="mi${i === picker.idx ? ' on' : ''}" role="option" data-act="pick" data-i="${i}">${icon('plus', 14)}<span class="l">New note “${esc(q)}”</span></button>`).join('')}
        ${!opts.length ? '<div class="msub" style="text-transform:none;letter-spacing:0">No notes match.</div>' : ''}
      </div>
      <div class="cact"><span class="hint">↑ ↓ to choose · Enter to link</span><span class="btns"><button class="cancel" data-act="cancel">Cancel</button></span></div>
    </div></div>`;
}
// The look of comment and idea-link spans in the text (corner marks, colour, selected, pending). Desktop: the editor
// calls this after it redraws part of the page (window.ED_redraw), since a redrawn span comes back plain.
function decorateAnchors() {
  comments.forEach(c => {
    const as = anchorsOf(c.id); if (!as.length) return;
    // corners: the start on the first piece, the end on the last, as the piece's own children (never a piece's
    // inner comment's corners, which belong to that comment)
    as.forEach((a, i) => {
      a.querySelectorAll(':scope > .mk').forEach(m => { if (m.classList.contains('s') ? i > 0 : i < as.length - 1) m.remove(); });
      if (i === 0 && !a.querySelector(':scope > .mk.s')) a.insertAdjacentHTML('afterbegin', '<i class="mk s" contenteditable="false"></i>');
      if (i === as.length - 1 && !a.querySelector(':scope > .mk.e')) a.insertAdjacentHTML('beforeend', '<i class="mk e" contenteditable="false"></i>');
      a.style.setProperty('--c', PEOPLE[c.author].color);
      a.classList.toggle('resolved', !!c.resolved);
      a.classList.toggle('sel', selected === c.id && !c.resolved);
    });
  });
  links.forEach(l => {
    const a = anchorOf(l.id), n = noteOf(l.note); if (!a || !n) return;
    a.style.setProperty('--n', noteColor(n));
    a.classList.toggle('sel', selected === l.id);
  });
  [composer, picker].forEach(p => { const a = p && anchorOf(p.id); if (a) a.classList.add('pending'); });
}
window.ED_redraw = () => { decorateAnchors(); if (typeof drawFootnotes === 'function') drawFootnotes(); if (typeof schedulePages === 'function' && SET?.pages) schedulePages(); };
function render() {
  decorateAnchors(); paintStatus();
  const order = [...comments, ...links].filter(c => anchorOf(c.id)).sort((x, y) => anchorOf(x.id).compareDocumentPosition(anchorOf(y.id)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  let html = order.map(x => x.note ? linkBlock(x) : threadBlock(x)).join('');
  if (composer) html += composerBlock();
  if (picker) html += pickerBlock();
  list.innerHTML = html || '';
  $('#ccount').textContent = comments.filter(c => !c.resolved && anchorOf(c.id)).length;
  list.querySelectorAll('.cedit,.rtext').forEach(fitEdit);   // full height first, so the threads below make room for it
  layout();
  if (typeof drawSbarMarks === 'function' && sbMarks) drawSbarMarks();
  if (composer && composer.focus) { const t = $('#ctext'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } composer.focus = false; }
  if (picker && picker.focus) { const t = $('#pq'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } picker.focus = false; }
  if (editing && editing.focus) { const t = list.querySelector('.cedit'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } editing.focus = false; }
  const rt = list.querySelector('.rtext');
  if (replyFocus) { if (rt) { rt.focus(); rt.setSelectionRange(rt.value.length, rt.value.length); } replyFocus = null; }   // one-time, never steals focus later
}
/* ---------- comment actions, shared by the ⋯ menu, the right-click menu and the edit box ---------- */
const fitEdit = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 240) + 'px'; };
function startEdit(id, ri = -1) { const c = comments.find(x => x.id === id); if (!c || c.resolved || !mayEdit(ri < 0 ? c : c.replies[ri])) return; openMenu = null; selected = id; editing = { id, ri, focus: true }; render(); }
function saveEdit() {
  const t = list.querySelector('.cedit'), st = editing; if (!t || !st) return;
  const c = comments.find(x => x.id === st.id), x = st.ri < 0 ? c : c?.replies[st.ri]; if (!x) { editing = null; render(); return; }
  const v = t.value.trim(); if (!v) { t.classList.add('bad'); t.focus(); return; }
  const old = x.body, wasEdited = x.edited; editing = null;
  if (v !== old) { x.body = v; x.edited = true; toast(st.ri < 0 ? 'Comment edited' : 'Reply edited', () => { x.body = old; x.edited = wasEdited; render(); }); }
  render();
}
function cancelEdit() { editing = null; render(); }
function deleteComment(id) {
  const c = comments.find(x => x.id === id); if (!c) return;
  const at = comments.indexOf(c), w = unwrapKeep(anchorOf(id));
  comments = comments.filter(x => x !== c); openMenu = null; if (selected === id) selected = null; if (editing?.id === id) editing = null;
  render(); updateDocNav();
  toast('Comment deleted', () => { if (!rewrap(w)) { toast('Couldn’t bring it back: the text changed'); return; } comments.splice(Math.min(at, comments.length), 0, c); render(); updateDocNav(); });
}
function deleteReply(id, ri) {
  const c = comments.find(x => x.id === id), r = c?.replies[ri]; if (!r) return;
  c.replies.splice(ri, 1); if (editing?.id === id) editing = null; render();
  toast('Reply deleted', () => { c.replies.splice(ri, 0, r); render(); });
}
// right-click a comment or a reply
list.addEventListener('contextmenu', e => {
  const th = e.target.closest('.thread'), c = th && comments.find(x => x.id === th.dataset.id);
  if (!c || e.target.closest('textarea')) return;
  e.preventDefault();
  const ri = +(e.target.closest('[data-ri]')?.dataset.ri ?? -1);
  selected = c.id; render();
  openCtx(e, { kind: 'cmt', id: c.id, ri });
});
function cmtMenu(t) {
  const c = comments.find(x => x.id === t.id); if (!c) return '';
  const x = t.ri < 0 ? c : c.replies[t.ri], who = PEOPLE[x.author].name, copy = mi('ccopy', 'copy', 'Copy text');
  if (c.resolved) return `<div class="ctxh">${esc(who)} · resolved</div>${mayRemove(c) ? mi('creopen', 'reopen', 'Reopen') : ''}${copy}${mayRemove(c) ? SEP + mi('cdel', 'trash', 'Delete comment', '', 'danger') : ''}`;
  // Belongs to: who wrote it (owner only), as in the comment's ⋯ menu
  const own = canDo('owner') ? SEP + '<div class="mlabel">Belongs to</div>' + fileAuthors().map(k => { const p = PEOPLE[k], on = isMe(x.author) ? isMe(k) : x.author === k;
    return `<button class="mi" role="menuitem" data-c="who:${escA(k)}"><span class="mdot" style="background:${p.color}"></span><span class="l">${esc(p.name)}</span>${on ? icon('check', 14) : ''}</button>`; }).join('') + mi('cwhoadd', 'userplus', 'Add a person…') + (isMe(x.author) ? '' : mi('cwhoname', 'pencil', `Rename ${esc(PEOPLE[x.author].name)}…`)) : '';
  if (t.ri >= 0) return `<div class="ctxh">Reply from ${esc(who)}</div>${mayEdit(x) ? mi('cedit', 'pencil', 'Edit reply') : ''}${copy}${own}${mayRemove(x) ? SEP + mi('rdel', 'trash', 'Delete reply', '', 'danger') : ''}`;
  return `<div class="ctxh">Comment from ${esc(who)}</div>${canDo('comment') ? mi('crep', 'message', 'Reply') : ''}${mayEdit(c) ? mi('cedit', 'pencil', 'Edit comment') : ''}${copy}${mi('cgo', 'arrowur', 'Go to the passage')}${own}${mayRemove(c) ? SEP + mi('cres', 'check', 'Resolve', keyOf('Resolve comment')) + SEP + mi('cdel', 'trash', 'Delete comment', '', 'danger') : ''}`;
}
function cmtAction(k, t) {
  const c = comments.find(x => x.id === t.id); if (!c) return;
  const x = t.ri < 0 ? c : c.replies[t.ri];
  if (k.startsWith('who:')) { x.author = k.slice(4); render(); }
  else if (k === 'cwhoadd') openAddPerson(c.id, t.ri);
  else if (k === 'cwhoname') openNamePerson(x.author);
  else if (k === 'crep') startReply(c.id);
  else if (k === 'cedit') startEdit(c.id, t.ri);
  else if (k === 'ccopy') { navigator.clipboard?.writeText(x.body).then(() => toast('Copied'), () => toast('Couldn’t copy')); }
  else if (k === 'cgo') { const a = anchorOf(c.id); if (a) { a.scrollIntoView({ block: 'center', behavior: 'smooth' }); selected = c.id; render(); } }
  else if (k === 'cres') { c.resolved = true; if (selected === c.id) selected = null; render(); toast('Resolved', () => { c.resolved = false; render(); }); }
  else if (k === 'creopen') { c.resolved = false; selected = c.id; render(); }
  else if (k === 'cdel') deleteComment(c.id);
  else if (k === 'rdel') deleteReply(c.id, t.ri);
}

/* ---------- align comments with their passages ---------- */
// comments sit beside their passages and move with the text, so scrolling over them scrolls the document
// (a comment box that can scroll on its own, like a long draft, keeps its own scrolling; the narrow stacked layout scrolls normally)
$('#comments').addEventListener('wheel', e => {
  if (narrow.matches || e.ctrlKey || e.target.closest('.cfoot')) return;
  const ta = e.target.closest('textarea');
  if (ta && ta.scrollHeight > ta.clientHeight && !(e.deltaY < 0 ? ta.scrollTop <= 0 : ta.scrollTop + ta.clientHeight >= ta.scrollHeight - 1)) return;
  e.preventDefault();
  const dy = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaMode === 2 ? e.deltaY * doc.clientHeight : e.deltaY;
  // a mouse wheel's notches glide like the editor's own scrolling; a touchpad's small, exact steps go straight through
  const notch = e.deltaMode !== 0 || Math.abs(dy) >= 50;
  if (!notch || SET.motion === false || matchMedia('(prefers-reduced-motion:reduce)').matches) { glide.stop(); doc.scrollTop += dy; return; }
  glide.by(dy);
}, { passive: false });
// Wheel scrolling over the comments: eases the document toward where the notches add up to (each new notch adds to
// the destination, so a fast spin keeps going instead of restarting). Anything else that scrolls the document
// (the scrollbar, the keyboard, a jump to a comment) takes over at once.
const glide = {
  to: 0, at: 0, last: 0, raf: 0,
  by(dy) {
    const max = doc.scrollHeight - doc.clientHeight;
    this.to = Math.max(0, Math.min(max, (this.raf ? this.to : doc.scrollTop) + dy));
    if (!this.raf) { this.at = doc.scrollTop; this.last = null; this.raf = requestAnimationFrame(t => this.step(t)); }
  },
  step(t) {
    if (Math.abs(doc.scrollTop - Math.round(this.at)) > 2) { this.raf = 0; return; }   // someone else scrolled
    // about 95% of the way in 165 ms, like Chromium's wheel scrolling (a frame's time can be from just before the glide began)
    const k = 1 - Math.exp(-(this.last == null ? 16 : Math.max(0, t - this.last)) / 55); this.last = t;
    this.at += (this.to - this.at) * k;
    if (Math.abs(this.to - this.at) < 0.5) this.at = this.to;
    doc.scrollTop = this.at;
    this.raf = this.at === this.to ? 0 : requestAnimationFrame(t2 => this.step(t2));
  },
  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
};
function layout() {
  const blocks = [...list.children];
  if (narrow.matches) { blocks.forEach(b => b.style.top = ''); list.style.transform = ''; return; }
  const dr = doc.getBoundingClientRect();
  const ys = blocks.map(b => {
    const a = anchorOf(b.dataset.id);
    const y = a ? a.getBoundingClientRect().top - dr.top + doc.scrollTop : 0;
    return { b, y };
  }).sort((p, q) => p.y - q.y);
  let prev = 64;
  ys.forEach(({ b, y }) => { const top = Math.max(y - 6, prev + 12); b.style.top = top + 'px'; prev = top + b.offsetHeight; });
  list.style.transform = `translateY(${-doc.scrollTop}px)`;
}

/* ---------- panel interactions ---------- */
list.addEventListener('click', e => {
  const th = e.target.closest('.thread'); if (!th) return;
  const id = th.dataset.id, c = comments.find(x => x.id === id);
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (picker && id === picker.id) {
    if (act === 'cancel') cancelPicker();
    else if (act === 'pick') choosePick(pickerOptions()[+e.target.closest('[data-i]').dataset.i]);
    return;
  }
  const L = links.find(x => x.id === id);
  if (L) {
    if (act === 'open') { openNote(L.note, true); return; }
    if (act === 'unlink') { const a = anchorOf(id); if (a) unwrap(a); links = links.filter(x => x !== L); if (selected === id) selected = null; }
    else selected = id;
    render(); return;
  }
  if (composer && id === composer.id) {
    if (act === 'cancel') cancelComposer();
    else if (act === 'post') postComposer();
    else if (act === 'who') { const ks = fileAuthors(); composer.author = ks[(ks.indexOf(composer.author) + 1) % ks.length]; composer.draft = $('#ctext').value; composer.focus = true; anchorOf(id).style.setProperty('--c', PEOPLE[composer.author].color); render(); }
    return;
  }
  if (!c) return;
  if (act === 'reply') { startReply(id); return; }
  if (act === 'copy') { openMenu = null; render(); navigator.clipboard?.writeText(c.body).then(() => toast('Copied'), () => toast('Couldn’t copy')); return; }
  if (act === 'rsend') { sendReply(id); return; }
  if (act === 'rcancel') { delete RDRAFT[id]; render(); return; }
  if (!act && e.target.closest('.rbox')) return;   // typing a reply: don't re-render under the cursor
  if (act === 'edsave') { saveEdit(); return; }
  if (act === 'edcancel') { cancelEdit(); return; }
  if (act === 'edit') { startEdit(id); return; }
  if (act === 'delete') { deleteComment(id); return; }
  if (!act && editing?.id === id) return;   // clicks inside the edit box stay there
  if (act === 'orig') { expanded.has(id) ? expanded.delete(id) : expanded.add(id); }
  else if (act === 'more') { openMenu = openMenu === id ? null : id; selected = id; }
  else if (act === 'assign') { c.author = e.target.closest('[data-who]').dataset.who; openMenu = null; }
  else if (act === 'addperson') { openMenu = null; render(); openAddPerson(id); return; }
  else if (act === 'nameperson') { openMenu = null; render(); openNamePerson(c.author); return; }
  else if (act === 'resolve') { c.resolved = true; openMenu = null; if (selected === id) selected = null; }
  else if (act === 'reopen') { c.resolved = false; selected = id; }
  else if (!c.resolved) { selected = id; }
  render();
});
// double-click a comment's text to edit it
list.addEventListener('dblclick', e => {
  const b = e.target.closest('.cbody[data-ri]'), th = e.target.closest('.thread'); if (!b || !th) return;
  e.preventDefault(); getSelection().removeAllRanges(); startEdit(th.dataset.id, +b.dataset.ri);
});
list.addEventListener('input', e => {
  if (e.target.classList.contains('cedit')) { e.target.classList.remove('bad'); fitEdit(e.target); layout(); }
  if (e.target.classList.contains('rtext')) { const id = e.target.closest('.thread').dataset.id; RDRAFT[id] = e.target.value; e.target.closest('.rbox').classList.toggle('open', !!e.target.value); fitEdit(e.target); layout(); }
});
list.addEventListener('focusin', e => { if (e.target.classList?.contains('rtext')) requestAnimationFrame(layout); });
list.addEventListener('focusout', e => { if (e.target.classList?.contains('rtext')) setTimeout(layout, 0); });
// Settings › Comments: Ctrl Enter posts (Enter is a new line), or Enter posts (Shift Enter is a new line)
function sendKeyHit(e) { return e.key === 'Enter' && ((e.ctrlKey || e.metaKey) || (SET?.sendKey === 'Enter' && !e.shiftKey && !e.isComposing)); }
function sendHint(verb) { return SET?.sendKey === 'Enter' ? `Enter to ${verb} · Shift Enter for a new line` : `Ctrl Enter to ${verb}`; }
list.addEventListener('keydown', e => {
  if (e.target.classList.contains('rtext')) {
    const id = e.target.closest('.thread').dataset.id;
    if (sendKeyHit(e)) { e.preventDefault(); sendReply(id); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.target.value) { delete RDRAFT[id]; render(); } else e.target.blur(); }
    return;
  }
  if (e.target.classList.contains('cedit')) {
    if (sendKeyHit(e)) { e.preventDefault(); saveEdit(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelEdit(); }
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); e.target.click(); }
  if (e.target.id === 'ctext') {
    if (sendKeyHit(e)) { e.preventDefault(); postComposer(); }
    if (e.key === 'Escape') cancelComposer();
  }
  if (e.target.id === 'pq' && picker) {
    const n = pickerOptions().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); picker.idx = (picker.idx + (e.key === 'ArrowDown' ? 1 : -1) + n) % Math.max(n, 1); picker.focus = true; render(); }
    else if (e.key === 'Enter') { e.preventDefault(); const o = pickerOptions()[picker.idx]; if (o) choosePick(o); }
    else if (e.key === 'Escape') cancelPicker();
  }
});
list.addEventListener('input', e => { if (e.target.id === 'pq' && picker) { picker.q = e.target.value; picker.idx = 0; picker.focus = true; render(); } });
// hovering an idea card lights up its passage
list.addEventListener('mouseover', e => { const t = e.target.closest('.thread.link'); page.querySelectorAll('.il.hl').forEach(a => a.classList.remove('hl')); if (t) anchorOf(t.dataset.id)?.classList.add('hl'); });
list.addEventListener('mouseleave', () => page.querySelectorAll('.il.hl').forEach(a => a.classList.remove('hl')));
list.addEventListener('input', e => { if (e.target.id === 'ctext' && composer) { composer.draft = e.target.value; if (composer.error && composer.draft.trim()) { composer.error = false; const er = list.querySelector('.err'); if (er) er.remove(); layout(); } } });
document.addEventListener('mousedown', e => {
  if (openMenu && !e.target.closest('.menu') && !e.target.closest('.more')) { openMenu = null; render(); }
  if (!e.target.closest('.lang')) closeLang();
});
page.addEventListener('click', e => {
  const il = e.target.closest('.il');
  if (il && !il.classList.contains('pending') && selected !== il.dataset.id) { selected = il.dataset.id; render(); return; }
  // text under more than one comment: the innermost first, and each click on it picks the next one out
  const ids = []; for (let el = e.target.closest('.cm'); el; el = el.parentElement.closest('.cm')) {
    const c = !el.classList.contains('pending') && comments.find(x => x.id === el.dataset.id); if (c && !c.resolved && !ids.includes(c.id)) ids.push(c.id); }
  if (ids.length) { const i = ids.indexOf(selected), next = ids[(i + 1) % ids.length]; if (next !== selected) { selected = next; render(); } }
});

/* ---------- drag a selected comment's corners to adjust its range ---------- */
// Snaps to word edges; hold Shift for letter-by-letter. Stays inside one paragraph; on desktop it can run into
// other comments (they then share those words).
let mkDrag = null;
const BLOCK = 'p,h1,h2,h3,h4,blockquote,li';
const textNodes = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), a = []; while (w.nextNode()) a.push(w.currentNode); return a; };
const cmpPt = (a, b) => a[0] === b[0] ? a[1] - b[1] : (a[0].compareDocumentPosition(b[0]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
function caretAt(x, y) {
  if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p && [p.offsetNode, p.offset]; }
  const r = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y); return r && [r.startContainer, r.startOffset];
}
function snapPt([n, o], isStart, exact) {
  const t = n.data, W = /[\p{L}\p{N}'’\-]/u;
  if (!exact) {
    let a = o, b = o;
    while (a > 0 && W.test(t[a - 1])) a--;
    while (b < t.length && W.test(t[b])) b++;
    o = (o - a <= b - o) ? a : b;
  }
  if (isStart) while (o < t.length && /\s/.test(t[o])) o++;   // never start on a space
  else while (o > 0 && /\s/.test(t[o - 1])) o--;              // never end on a space
  return [n, o];
}
page.addEventListener('pointerdown', e => {
  const mk = e.target.closest('.mk'), span = mk && mk.parentElement;
  if (!span || !span.matches('.cm.sel') || document.body.classList.contains('marks-underline')) return;
  e.preventDefault(); e.stopPropagation();
  window.getSelection().removeAllRanges(); selmenu.hidden = true;
  mkDrag = { span, isStart: mk.classList.contains('s'), id: span.dataset.id, block: span.closest(BLOCK) };
  if (window.ED) {   // desktop: where the comment is, in the editor
    const r = ED.commentRange(mkDrag.id); if (!r) { mkDrag = null; return; }
    mkDrag.r0 = r;
  }
  mk.classList.add('drag'); document.body.classList.add('mk-dragging');
});
// Desktop: the dragged corner moves the comment's range in the editor. It stays in its paragraph, keeps at least one
// letter, and can cover words another comment covers too: comments overlap freely.
function mkDragTo(e) {
  const { isStart, id, r0 } = mkDrag;
  let pt = caretAt(e.clientX, e.clientY);
  if (!pt || pt[0].nodeType !== 3 || pt[0].parentElement.closest('.mk,[contenteditable="false"]') || !page.contains(pt[0])) return;
  pt = snapPt(pt, isStart, e.shiftKey);
  const pos = ED.posAt(pt[0], pt[1]); if (pos < r0.start || pos > r0.end) return;
  const cur = ED.commentRange(id); if (!cur) return;
  const from = isStart ? pos : cur.from, to = isStart ? cur.to : pos;
  if (from >= to || !ED.textBetween(from, to).trim() || (from === cur.from && to === cur.to)) return;
  ED.setCommentRange(id, from, to);
  const as = anchorsOf(id), ns = isStart ? as[0] : as.at(-1); if (!ns) return;
  mkDrag.span = ns; ns.querySelector(`:scope > .mk.${isStart ? 's' : 'e'}`)?.classList.add('drag');
  layout();
}
document.addEventListener('pointermove', e => {
  if (!mkDrag) return;
  if (window.ED) { mkDragTo(e); return; }
  const { span, isStart, id, block } = mkDrag;
  let pt = caretAt(e.clientX, e.clientY);
  if (!pt || pt[0].nodeType !== 3 || pt[0].parentElement.closest('.mk') || pt[0].parentElement.closest(BLOCK) !== block) return;
  const other = pt[0].parentElement.closest('.cm'); if (other && other !== span) return;
  pt = snapPt(pt, isStart, e.shiftKey);
  const tn = textNodes(span); if (!tn.length) return;
  const first = [tn[0], 0], last = [tn[tn.length - 1], tn[tn.length - 1].length];
  const a = isStart ? pt : first, b = isStart ? last : pt;
  if (cmpPt(a, b) >= 0) return;                                    // keep at least one character
  if (!cmpPt(a, first) && !cmpPt(b, last)) return;                 // nothing changed
  const r = document.createRange(); r.setStart(...a); r.setEnd(...b);
  if (!r.toString().trim() || r.cloneContents().querySelector(`.cm:not([data-id="${id}"])`)) return;
  // rewrap: keep the marker elements, rebuild the span around the new range
  const s = span.querySelector(':scope > .mk.s'), en = span.querySelector(':scope > .mk.e');
  s.remove(); en.remove();
  const shell = span.cloneNode(false);
  span.replaceWith(...span.childNodes);
  const nr = document.createRange(); nr.setStart(...a); nr.setEnd(...b);
  try { nr.surroundContents(shell); } catch (err) { shell.appendChild(nr.extractContents()); nr.insertNode(shell); }
  shell.prepend(s); shell.append(en);
  mkDrag.span = shell;
  layout();
});
function endMkDrag() {
  if (!mkDrag) return;
  const { span, id, block } = mkDrag; mkDrag = null;
  document.body.classList.remove('mk-dragging');
  page.querySelectorAll('.mk.drag').forEach(m => m.classList.remove('drag'));
  if (block && !window.ED) block.normalize();
  const c = comments.find(x => x.id === id);
  if (c) c.original = cmText(id) || c.original;                    // the adjusted range becomes the snapshot
  render();
}
document.addEventListener('pointerup', endMkDrag);
document.addEventListener('pointercancel', endMkDrag);

/* ---------- selection menu and composer ---------- */
const selmenu = $('#selmenu');
let savedRange = null;
function updateSelMenu() {
  const sel = window.getSelection();
  if (!canDo('comment') || !sel.rangeCount || sel.isCollapsed || !page.contains(sel.anchorNode) || !page.contains(sel.focusNode) || !sel.toString().trim()) { selmenu.hidden = true; return; }
  const r = sel.getRangeAt(0), rect = r.getBoundingClientRect(), er = editor.getBoundingClientRect();
  savedRange = r.cloneRange();
  if (!$('#ctx').hidden) { selmenu.hidden = true; return; }   // the right-click menu already offers these
  selmenu.hidden = false;
  const w = selmenu.offsetWidth;
  let x = rect.left + rect.width / 2 - er.left - w / 2;
  x = Math.max(8, Math.min(x, er.width - w - 8));
  selmenu.style.left = x + 'px';
  selmenu.style.top = Math.max(8, rect.top - er.top - selmenu.offsetHeight - 10) + 'px';
}
page.addEventListener('mouseup', () => setTimeout(updateSelMenu, 0));
page.addEventListener('keyup', e => { if (e.shiftKey || e.key.startsWith('Arrow')) updateSelMenu(); });
document.addEventListener('selectionchange', () => { const s = window.getSelection(); if (!s.rangeCount || s.isCollapsed) selmenu.hidden = true; updateToolbarState(); });
selmenu.addEventListener('mousedown', e => e.preventDefault());
selmenu.addEventListener('click', e => {
  const k = e.target.closest('[data-sel]')?.dataset.sel; if (!k) return;
  if (k === 'comment') openComposer();
  else if (k === 'idea') openPicker();
  else if (k === 'tonote') { sendToNote(); return; }
  else if (k === 'cite') { openCite(); return; }
  else if (k === 'bold' || k === 'italic') document.execCommand(k);
  else if (k === 'link') { openLinkBox(); return; }
  else if (k === 'highlight') document.execCommand('hiliteColor', false, 'rgba(242,182,97,.28)');
  updateSelMenu();
});
/* ---------- link a selection to an idea ---------- */
function openPicker() {
  if (composer) cancelComposer();
  if (picker) cancelPicker();
  const sel = window.getSelection();
  const r = sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : savedRange;
  if (!r || !page.contains(r.commonAncestorContainer)) return;
  showCommentsPanel();
  const id = 'l' + nextLink++ + MARK;
  const span = document.createElement('span');
  span.className = 'il pending'; span.dataset.id = id;
  try { r.surroundContents(span); } catch (err) { span.appendChild(r.extractContents()); r.insertNode(span); }
  sel.removeAllRanges(); selmenu.hidden = true;
  picker = { id, text: anchorText(span), q: '', idx: 0, focus: true };
  selected = null;
  render();
}
// a new note's colour: the one Settings › Notes picks, or the next in turn
function newNoteColor() { const keys = Object.keys(NOTE_COLORS), pick = (SET.noteColor || '').toLowerCase(); return NOTE_COLORS[pick] ? pick : keys[notes.length % keys.length]; }
// Send to a new note: the selected words become a new note's text (blank lines between paragraphs). The text on the
// page stays as it is; the note waits on the Notes wall, and the toast's Open shows it.
function sendToNote() {
  const sel = window.getSelection(), r = sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : savedRange;
  if (!r || !page.contains(r.commonAncestorContainer)) return;
  const box = document.createElement('div'); box.append(r.cloneContents());
  box.querySelectorAll('.mk,sup.fn,.cite,del.rv,[contenteditable="false"]').forEach(e => e.remove());   // markers, footnote numbers, citation chips
  const blocks = box.querySelectorAll('p,h1,h2,h3,h4,li,blockquote');
  const text = (blocks.length ? [...blocks].filter(b => !b.querySelector('p,li')).map(b => b.textContent) : [box.textContent])
    .map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');
  if (!text) { toast('Select some words first'); return; }
  const id = 'n' + nextNote++ + MARK;
  notes.unshift({ id, title: '', body: text, color: newNoteColor(), at: Date.now() });
  selmenu.hidden = true; sel.removeAllRanges();
  if (!board.hidden) renderGrid();
  updateDocNav();
  toast('Sent to a new note', () => openNote(id, true), 'Open');
}
function cancelPicker() { const a = picker && anchorOf(picker.id); if (a) unwrap(a); picker = null; render(); }
function choosePick(o) {
  if (!o || !picker) return;
  let noteId;
  if (o.type === 'note') noteId = o.n.id;
  else {
    const keys = Object.keys(NOTE_COLORS);
    noteId = 'n' + nextNote++ + MARK;
    notes.unshift({ id: noteId, title: picker.q.trim(), body: '', color: keys[notes.length % keys.length], at: Date.now() });
  }
  anchorOf(picker.id).classList.remove('pending');
  links.push({ id: picker.id, note: noteId });
  selected = picker.id; picker = null;
  render();
}

// The comment box and the idea picker live in the comments panel: starting one brings the panel back if it was
// closed (and leaves focus mode, which hides it), so you can see what you're typing.
function showCommentsPanel() {
  if (app.classList.contains('focus')) { pinComments(true); return; }   // focus mode stays on, the panel stays open beside the text
  if (!app.classList.contains('no-comments')) return;
  app.classList.remove('no-comments');
  $('.rail [data-doc="comments"]')?.setAttribute('aria-pressed', 'true');
  rememberComments(true);
  layout(); drawSbarMarks();
}
// With the comments panel hidden, resting on commented text or on a linked idea shows a quick look at it in a small
// card under the line (above it near the bottom of the window): the comment and how many replies it has, or the note's
// title and the start of its text. Long text fades out. Clicking still does what it always did. Settings › Comments.
const cpeek = $('#cpeek'); let peekEl = null, peekT = 0;
function peekCard(el) {
  if (el.classList.contains('cm')) {
    const c = comments.find(x => x.id === el.dataset.id); if (!c || c.resolved) return '';
    const p = PEOPLE[c.author], n = c.replies.length;
    return `<div class="thread" style="--c:${p.color}"><div class="c root">
      <div class="head"><span class="dot"></span><span class="name">${p.name}</span><span class="time">${[stampHTML(c), c.edited && 'edited'].filter(Boolean).join(' · ')}</span></div>
      <div class="content"><p class="cbody">${esc(c.body)}</p></div>
      ${n ? `<div class="pmore">${icon('message', 12)}${n} ${n === 1 ? 'reply' : 'replies'}</div>` : ''}</div></div>`;
  }
  const L = links.find(l => l.id === el.dataset.id), nt = L && noteOf(L.note); if (!nt) return '';
  return `<div class="thread pnote" style="--c:${noteColor(nt)}"><div class="c root">
    <div class="head">${icon('sticky', 13)}<span class="name">${esc(nt.title || 'Untitled note')}</span></div>
    ${nt.body ? `<div class="content"><p class="cbody">${esc(nt.body)}</p></div>` : ''}</div></div>`;
}
function hidePeek() { clearTimeout(peekT); peekEl = null; cpeek.hidden = true; }
function showPeek(el, mx, my) {
  const html = peekCard(el); if (!html) return;
  cpeek.innerHTML = html; cpeek.hidden = false;
  const body = cpeek.querySelector('.cbody'); body?.classList.toggle('long', body.scrollHeight > body.clientHeight + 1);
  // the line under the pointer, for text that wraps over several lines
  const rs = [...el.getClientRects()], r = rs.find(q => my >= q.top - 2 && my <= q.bottom + 2) || rs[0] || el.getBoundingClientRect();
  const ar = app.getBoundingClientRect(), w = cpeek.offsetWidth, h = cpeek.offsetHeight;
  cpeek.style.left = Math.max(8, Math.min(mx - ar.left - 24, ar.width - w - 8)) + 'px';
  cpeek.style.top = (r.bottom + 6 + h > ar.bottom - 8 ? Math.max(8, r.top - ar.top - 6 - h) : r.bottom - ar.top + 6) + 'px';
}
// in focus mode the panel is out of sight unless it's pinned (its rail button) or brought out at the edge
const peeking = () => SET.peek !== false && !app.classList.contains('at-gallery') && (app.classList.contains('focus')
  ? !app.classList.contains('pin-r') && !app.classList.contains('edge-r') : app.classList.contains('no-comments'));
page.addEventListener('mouseover', e => {
  const el = e.target.closest('span.cm,span.il');
  if (el === peekEl) return;
  hidePeek();
  if (!el || !peeking() || el.classList.contains('resolved') || el.classList.contains('pending')) return;
  peekEl = el; const { clientX: x, clientY: y } = e;
  peekT = setTimeout(() => { if (peekEl === el && el.isConnected && peeking()) showPeek(el, x, y); }, 300);
});
page.addEventListener('mouseleave', hidePeek);
for (const ev of ['mousedown', 'keydown', 'contextmenu']) document.addEventListener(ev, hidePeek, true);
document.addEventListener('scroll', hidePeek, true);
function openComposer() {
  if (!canDo('comment')) return;
  showCommentsPanel();
  if (composer) cancelComposer();
  if (picker) cancelPicker();
  const sel = window.getSelection();
  const r = sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : savedRange;
  if (!r || !page.contains(r.commonAncestorContainer)) return;
  const id = 'c' + nextId++ + MARK;   // with this computer's mark: a copy that comes back, or the same folder open on another computer, can't reuse it
  const span = document.createElement('span');
  span.className = 'cm pending'; span.dataset.id = id;
  try { r.surroundContents(span); } catch (err) { span.appendChild(r.extractContents()); r.insertNode(span); }
  span.querySelectorAll('.cm').forEach(inner => { if (inner !== span) { inner.querySelectorAll('.mk').forEach(m => m.remove()); } });
  sel.removeAllRanges(); selmenu.hidden = true;
  composer = { id, author: ME, text: anchorText(span), draft: '', focus: true };
  selected = null;
  render();
}
function cancelComposer() { const a = composer && anchorOf(composer.id); if (a) unwrap(a); composer = null; render(); }
function postComposer() {
  const body = ($('#ctext')?.value || '').trim();
  if (!body) { composer.error = true; composer.focus = true; render(); return; }
  const a = anchorOf(composer.id); a.classList.remove('pending');
  comments.push({ id: composer.id, author: composer.author, at: Date.now(), body, original: composer.text, replies: [] });
  selected = composer.id; composer = null; render();
}

/* ---------- links: a small box under the text to add, change or remove where it goes ---------- */
const linkBox = $('#linkBox'), lbUrl = $('#lbUrl'), lbRemove = $('#lbRemove');
let linkEdit = null;
// what people type: "example.com" is a web address, "ana@mail.com" an email; anything with a scheme stays as it is
function normUrl(v) {
  v = v.trim(); if (!v) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('#')) return v;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return 'mailto:' + v;
  return 'https://' + v.replace(/^\/+/, '');
}
function openLinkBox() {
  if (!canDo('edit')) return;
  const s = getSelection();
  if (!s.rangeCount || !page.contains(s.anchorNode)) { toast('Put the caret in the text, or select the words to link'); return; }
  const info = ED.linkInfo(); if (!info) return;
  linkEdit = info;
  lbUrl.value = info.href || ''; lbRemove.hidden = !info.href;
  // keep the linked words visibly marked while the field has the focus
  const r = document.createRange(), a = ED.view.domAtPos(info.from), b = ED.view.domAtPos(info.to);
  r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset);
  if (window.CSS?.highlights && info.from < info.to) CSS.highlights.set('linksel', new Highlight(r));
  selmenu.hidden = true; linkBox.hidden = false;
  const rc = (info.from < info.to ? r : s.getRangeAt(0)).getClientRects()[0] || r.getBoundingClientRect();
  const pr = linkBox.offsetParent.getBoundingClientRect(), w = linkBox.offsetWidth, h = linkBox.offsetHeight;
  const x = Math.max(8, Math.min(rc.left + rc.width / 2 - pr.left - w / 2, pr.width - w - 8));
  // under the line, unless that would cover the formatting bar or run off the bottom: then above it
  const floor = Math.min(pr.height, toolbar.offsetParent ? toolbar.getBoundingClientRect().top - pr.top : pr.height);
  let y = rc.bottom - pr.top + 8; if (y + h > floor - 8) y = rc.top - pr.top - h - 8;
  linkBox.style.left = x + 'px'; linkBox.style.top = Math.max(8, y) + 'px';
  lbUrl.focus(); lbUrl.select();
}
function closeLinkBox(back) {
  if (linkBox.hidden) return;
  linkBox.hidden = true; window.CSS?.highlights?.delete('linksel');
  const r = linkEdit; linkEdit = null;
  if (back && r) { ED.focus(); const v = ED.view; v.dispatch(v.state.tr.setSelection(ED.TextSelection.create(v.state.doc, Math.min(r.to, v.state.doc.content.size)))); }
}
function applyLink(href) {
  if (!linkEdit) return;
  const r = linkEdit, had = !!r.href;
  if (!href && !had) { closeLinkBox(true); return; }
  linkEdit = ED.setLink(r, href) || r;   // the caret goes after the link (with only a caret, the address went in as the text)
  closeLinkBox(true); updateToolbarState(); onEdit();
  if (!href) toast('Link removed');
}
lbUrl.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); applyLink(normUrl(lbUrl.value)); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLinkBox(true); }
});
$('#lbApply').addEventListener('click', () => applyLink(normUrl(lbUrl.value)));
lbRemove.addEventListener('click', () => applyLink(''));
document.addEventListener('mousedown', e => { if (!linkBox.hidden && !e.target.closest('#linkBox')) closeLinkBox(false); });
// Ctrl+click a link to open it in the browser (a plain click just puts the caret there, for editing)
function openLink(href) {
  if (!href || href.startsWith('#')) { toast('This link doesn’t go anywhere yet · select it and add an address'); return; }
  if (window.__TAURI__) __TAURI__.core.invoke('open_url', { url: href }).catch(() => toast('Only web and email links open from here'));
  else window.open(href, '_blank', 'noopener');
}
page.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) openLink(a.getAttribute('href'));
});

/* ---------- formatting toolbar ---------- */
const toolbar = $('#toolbar');
toolbar.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
toolbar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'blockLabel') { blockMenu(); return; }
  page.focus();
  if (b.dataset.ins === 'footnote') { addFootnote(); return; }
  if (b.dataset.ins === 'break') insertBreak();
  else if (b.dataset.ins === 'clear') clearFormatting();
  else if (b.dataset.cmd === 'createLink') { openLinkBox(); return; }
  else if (b.dataset.cmd === 'hiliteColor') document.execCommand('hiliteColor', false, 'rgba(242,182,97,.28)');
  else document.execCommand(b.dataset.cmd);
  updateToolbarState(); onEdit();
});
/* text style: Title / Subtitle / Paragraph / Heading / Subheading / Minor heading / Quote, picked from a menu above the bar */
// the block the caret is in, as the menu names it: 'sub' for the subtitle (a paragraph with that class)
const blockKind = blk => !blk ? 'p' : blk.matches('p.sub') ? 'sub' : blk.tagName.toLowerCase();
const blockMenuEl = $('#blockMenu');
function curBlockTag() {
  const s = getSelection(); if (!s.rangeCount || !page.contains(s.anchorNode)) return 'p';
  const n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
  return blockKind(n.closest('h1,h2,h3,h4,blockquote,p,li'));
}
function blockMenu(open) {
  const b = $('#blockLabel'); open = open ?? blockMenuEl.hidden;
  blockMenuEl.hidden = !open; b.setAttribute('aria-expanded', String(open));
  if (!open) return;
  const tag = curBlockTag();
  blockMenuEl.querySelectorAll('[data-bk]').forEach(m => m.setAttribute('aria-checked', String(m.dataset.bk === tag)));
  const tr = toolbar.getBoundingClientRect(), pr = toolbar.offsetParent.getBoundingClientRect(), br = b.getBoundingClientRect();
  blockMenuEl.style.left = (br.left - pr.left) + 'px';
  blockMenuEl.style.bottom = (pr.bottom - tr.top + 6) + 'px';
}
blockMenuEl.addEventListener('mousedown', e => e.preventDefault());   // keep the caret in the text
blockMenuEl.addEventListener('click', e => {
  const m = e.target.closest('[data-bk]'); if (!m) return;
  blockMenu(false); page.focus();
  const cur = curBlockTag();
  document.execCommand('formatBlock', false, m.dataset.bk === cur ? 'p' : m.dataset.bk);
  updateToolbarState(); onEdit(); render();
});
document.addEventListener('mousedown', e => { if (!blockMenuEl.hidden && !e.target.closest('#blockMenu,#blockLabel')) blockMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !blockMenuEl.hidden) { e.stopImmediatePropagation(); blockMenu(false); page.focus(); } }, true);

/* ---------- the status tag: the label above the title ("Draft"), clicked to say how far along the file is ---------- */
// It's the text's own first line (div.meta), so it's saved with the text, kept in versions and undone with Ctrl Z.
// Older labels such as "Draft · Essay" keep what follows the dot.
function docStatuses() { return [['Idea', 'var(--muted)'], ['Draft', 'var(--draft)'], ['Revising', 'var(--leo)'], ['Editing', 'var(--amber)'], ['Done', 'var(--green)']]; }
const statusOf = t => { const w = String(t || '').split('·')[0].trim().toLowerCase(); return docStatuses().find(s => s[0].toLowerCase() === w); };
function paintStatus() {
  const m = page.querySelector(':scope > .meta'); if (!m) return;
  const s = statusOf(m.textContent);
  m.style.setProperty('--st', s ? s[1] : 'var(--muted)'); m.title = 'Change the status';
}
let stMenuEl = null;
function closeStatusMenu() { if (stMenuEl) { stMenuEl.remove(); stMenuEl = null; } }
function openStatusMenu(m) {
  closeStatusMenu();
  const cur = statusOf(m.textContent);
  stMenuEl = Object.assign(document.createElement('div'), { className: 'menu stmenu', role: 'menu' });
  stMenuEl.innerHTML = docStatuses().map(([l, c]) => `<button class="mi" role="menuitemradio" aria-checked="${cur && cur[0] === l}" data-st="${l}" style="--st:${c}"><i class="stdot"></i><span class="l">${l}</span></button>`).join('');
  document.body.append(stMenuEl);
  const r = m.getBoundingClientRect();
  stMenuEl.style.left = r.left + 'px'; stMenuEl.style.top = (r.bottom + 6) + 'px';
}
function setStatus(label) {
  const v = window.ED && ED.view; if (!v) return;
  let pos = null, node = null;
  v.state.doc.forEach((b, off) => { if (pos == null && b.type.name === 'meta') { pos = off; node = b; } });
  if (pos == null) return;
  const rest = String(node.attrs.text || '').split('·').slice(1).map(s => s.trim()).filter(Boolean);
  const text = [label, ...rest].join(' · ');
  if (text !== node.attrs.text) { v.dispatch(v.state.tr.setNodeMarkup(pos, null, { ...node.attrs, text })); onEdit(); }
  paintStatus(); renderTabs();
}
page.addEventListener('mousedown', e => {
  const m = e.target.closest('.meta'); if (!m || m.parentElement !== page || page.contentEditable === 'false') return;
  e.preventDefault(); stMenuEl ? closeStatusMenu() : openStatusMenu(m);
});
document.addEventListener('mousedown', e => {
  if (!stMenuEl || e.target.closest('.stmenu') || e.target.closest('.page > .meta')) return;
  closeStatusMenu();
});
document.addEventListener('click', e => { const b = e.target.closest('.stmenu [data-st]'); if (!b) return; setStatus(b.dataset.st); closeStatusMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stMenuEl) { e.stopImmediatePropagation(); closeStatusMenu(); } }, true);
document.addEventListener('scroll', closeStatusMenu, true);

/* clear formatting: bold, italic, underline, strikethrough, links and highlight go; comments, idea links, citations and footnotes stay */
function clearFormatting() {
  const s = getSelection();
  if (!s.rangeCount || s.isCollapsed || !page.contains(s.anchorNode)) { toast('Select the text to clear first'); return; }
  ['bold', 'italic', 'underline', 'strikeThrough'].forEach(c => {
    document.execCommand(c); if (document.queryCommandState(c)) document.execCommand(c);   // a mixed selection turns all-on first, so toggle twice
  });
  document.execCommand('unlink');
  const r = s.getRangeAt(0);
  page.querySelectorAll('span[style*="background"]').forEach(sp => { if (r.intersectsNode(sp)) sp.style.removeProperty('background-color'); if (!sp.getAttribute('style')?.trim()) sp.replaceWith(...sp.childNodes); });
}

/* section break: a * * * after the paragraph you're in, with a fresh paragraph after it for the caret */
function insertBreak() {
  const s = getSelection(); if (!s.rangeCount || !page.contains(s.anchorNode)) return;
  const n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
  const blk = n.closest('p,h2,h3,h4,blockquote,ul,ol,hr') || page.lastElementChild;
  if (blk.matches('h1') || blk.closest('h1')) { toast('A section break goes after the title, in the text'); return; }
  const hr = document.createElement('hr'); hr.className = 'sbreak'; hr.contentEditable = 'false';
  const p = document.createElement('p'); p.innerHTML = '<br>';
  blk.after(hr, p);
  const r = document.createRange(); r.setStart(p, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r);
  render();
}

/* footnotes: the note text lives on the marker (data-note), so it moves with the text and its tab;
   the list under the essay is drawn from the markers, numbered in reading order */
const fnEl = $('#fnotes');
let fnSig = '', nextFn = 1;
function addFootnote() {
  const s = getSelection(); if (!s.rangeCount || !page.contains(s.anchorNode)) { toast('Put the caret where the note goes'); return; }
  if ((s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('h1')) { toast('Footnotes go in the text, not the title'); return; }
  const r = s.getRangeAt(0); r.collapse(false);
  const sup = document.createElement('sup'); sup.className = 'fn'; sup.contentEditable = 'false';
  sup.dataset.fid = 'f' + Date.now().toString(36) + nextFn++; sup.dataset.note = '';
  r.insertNode(sup); r.setStartAfter(sup); r.collapse(true); s.removeAllRanges(); s.addRange(r);
  drawFootnotes(true); onEdit();
  editFootnote(sup.dataset.fid);
}
function drawFootnotes(force) {
  const marks = [...page.querySelectorAll('sup.fn')];
  marks.forEach((m, i) => { const n = String(i + 1); if (m.textContent !== n) m.textContent = n; m.title = m.dataset.note || 'Empty footnote'; });
  const sig = marks.map(m => m.dataset.fid).join();
  if (!force && sig === fnSig) return;   // same notes in the same order: leave the list alone (someone may be typing in it)
  fnSig = sig; fnEl.hidden = !marks.length;
  const pc = getComputedStyle(page); fnEl.style.maxWidth = SET?.pages ? page.style.width : pc.maxWidth; fnEl.style.fontSize = pc.fontSize;
  fnEl.innerHTML = marks.length ? `<h4>Notes</h4><ol>${marks.map((m, i) => `<li data-fid="${m.dataset.fid}"><span class="fnn" title="Back to the text">${i + 1}</span><span class="fnt" contenteditable="plaintext-only" spellcheck="true">${esc(m.dataset.note || '')}</span><button class="lbtn" data-fndel aria-label="Delete footnote ${i + 1}" title="Delete footnote">${icon('trash', 13)}</button></li>`).join('')}</ol>` : '';
}
const markOf = fid => page.querySelector(`sup.fn[data-fid="${fid}"]`);
function editFootnote(fid) {
  const t = fnEl.querySelector(`li[data-fid="${fid}"] .fnt`); if (!t) return;
  t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.focus({ preventScroll: true });
  const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function backToMark(fid) {   // caret right after the number in the text
  const m = markOf(fid); if (!m) return;
  page.focus(); const r = document.createRange(); r.setStartAfter(m); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  doc.scrollTo({ top: docY(m) - doc.clientHeight / 3, behavior: 'smooth' });
  m.classList.add('flash'); setTimeout(() => m.classList.remove('flash'), 1200);
}
fnEl.addEventListener('input', e => { const li = e.target.closest('li'); const m = li && markOf(li.dataset.fid); if (m) { m.dataset.note = e.target.textContent; m.title = m.dataset.note || 'Empty footnote'; onEdit(); } });
fnEl.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === 'Escape') && e.target.closest('.fnt')) { e.preventDefault(); e.stopPropagation(); backToMark(e.target.closest('li').dataset.fid); } });
fnEl.addEventListener('click', e => {
  const li = e.target.closest('li'); if (!li) return;
  if (e.target.closest('.fnn')) backToMark(li.dataset.fid);
  else if (e.target.closest('[data-fndel]')) {
    const m = markOf(li.dataset.fid); if (!m) return;
    const par = m.parentNode, nx = m.nextSibling; m.remove(); drawFootnotes(); onEdit();
    toast('Footnote deleted', () => { if (par.isConnected) { par.insertBefore(m, nx && nx.parentNode === par ? nx : null); drawFootnotes(); onEdit(); } });
  }
});
page.addEventListener('click', e => { const m = e.target.closest('sup.fn'); if (m) { e.preventDefault(); editFootnote(m.dataset.fid); } });
new MutationObserver(() => drawFootnotes()).observe(page, { childList: true, subtree: true });
document.addEventListener('keydown', e => {
  if (hitKey(e, 'Insert footnote') && document.activeElement === page) { e.preventDefault(); addFootnote(); }
});

/* ---------- writing helpers: focus dimming, typewriter scrolling, smart typing, paste, selection count ---------- */
const caretRange = () => { const s = getSelection(); return s.rangeCount && page.contains(s.anchorNode) ? s.getRangeAt(0) : null; };
const topBlock = n => { if (!n) return null; let el = n.nodeType === 1 ? n : n.parentElement; while (el && el.parentElement !== page) el = el.parentElement; return el; };
// Focus mode keeps the paragraph (or the sentence) you're in bright and fades the rest; Settings › Writing picks which
const focusHL = typeof Highlight === 'function' && CSS.highlights ? new Highlight() : null;
if (focusHL) CSS.highlights.set('focus-sent', focusHL);
function updateFocusDim() {
  const on = app.classList.contains('focus') && SET.dim !== 'Everything';
  app.classList.toggle('dimp', on && SET.dim === 'Paragraph'); app.classList.toggle('dims', on && SET.dim === 'Sentence');
  page.querySelectorAll(':scope > .cur').forEach(b => b.classList.remove('cur')); focusHL?.clear();
  if (!on) return;
  const r = caretRange(), blk = r && topBlock(r.startContainer); if (!blk) return;
  blk.classList.add('cur');
  if (SET.dim !== 'Sentence' || !focusHL) return;
  // the sentence around the caret: from the last . ! ? before it to the next one after it
  const pre = document.createRange(); pre.setStart(blk, 0); pre.setEnd(r.startContainer, r.startOffset);
  const text = blk.textContent, at = pre.toString().length;
  let a = 0; for (const m of text.slice(0, at).matchAll(/[.!?…]["”’)]*\s+/g)) a = m.index + m[0].length;
  const m2 = /[.!?…]["”’)]*(\s|$)/.exec(text.slice(at)); const b = m2 ? at + m2.index + m2[0].trimEnd().length : text.length;
  const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); let pos = 0, n, sr = document.createRange(), set = 0;
  while ((n = w.nextNode())) { const L = n.length;
    if (!set && a <= pos + L) { sr.setStart(n, Math.max(0, a - pos)); set = 1; }
    if (set && b <= pos + L) { sr.setEnd(n, Math.max(0, b - pos)); set = 2; break; }
    pos += L; }
  if (set === 2) focusHL.add(sr);
}
document.addEventListener('selectionchange', () => { if (app.classList.contains('focus')) updateFocusDim(); showSelWords(); });
// Typewriter scrolling: the line you're typing stays at the middle of the screen
function typewriterScroll() {
  if (!SET.typewriter) return;
  const r = caretRange(); if (!r) return;
  let rect = r.getClientRects()[0];
  if (!rect) { const el = topBlock(r.startContainer); if (!el) return; rect = el.getBoundingClientRect(); }
  const dr = doc.getBoundingClientRect(); doc.scrollTop += rect.top - (dr.top + doc.clientHeight * .5);
}
page.addEventListener('input', () => requestAnimationFrame(typewriterScroll));
page.addEventListener('keyup', e => { if (/^Arrow|^Page|Home|End|Enter/.test(e.key)) typewriterScroll(); });
// Words in the selection: the footer reads "120 of 376 words" while text is selected
function showSelWords() {
  const s = getSelection(), el = $('#words');
  if (!s.rangeCount || s.isCollapsed || !page.contains(s.anchorNode)) { if (el.dataset.sel) { delete el.dataset.sel; updateWords(); } return; }
  const n = (s.toString().match(/\S+/g) || []).length; if (!n) return;
  el.dataset.sel = '1'; el.textContent = `${fmt(n)} of ${fmt(countWords())} words`;
}
// Smart typing: curly quotes, -- to an em dash, and Markdown-style shortcuts (each can be turned off in Settings)
const replaceBefore = (r, len, text) => {   // swap the len characters before the caret for text, as one undoable edit
  const x = r.cloneRange(); x.setStart(r.startContainer, r.startOffset - len); const s = getSelection(); s.removeAllRanges(); s.addRange(x);
  document.execCommand('insertText', false, text);
};
page.addEventListener('beforeinput', e => {
  if (window.ED) return;   // desktop: the editor's own input rules do all of this (src/editor/index.js, "smart typing")
  const r = caretRange(); if (!r) return;
  const tn = r.startContainer.nodeType === 3 ? r.startContainer : null, before = tn ? tn.data.slice(0, r.startOffset) : '';
  const blk = topBlock(r.startContainer);
  if (e.inputType === 'insertText' && r.collapsed) {
    const d = e.data, prev = before.slice(-1);
    if (SET.quotes && (d === '"' || d === "'")) {
      e.preventDefault(); const open = !prev || /[\s(\[{—–\-“‘]/.test(prev);
      document.execCommand('insertText', false, d === '"' ? (open ? '“' : '”') : (open ? '‘' : '’')); return;
    }
    if (SET.dashes && d === '-' && prev === '-') { e.preventDefault(); replaceBefore(r, 1, '—'); return; }
    if (!SET.mdkeys || !blk) return;
    // **bold** closes on the last star; *italic* closes when you type the space after it
    if (d === '*' && tn) { const m = /\*\*([^*\n]+)\*$/.exec(before); if (m) { e.preventDefault(); inlineMark(tn, r.startOffset - m[0].length, m[1], 'bold'); return; } }
    if (d === ' ' && tn) { const m = /(?:^|[\s(])\*([^*\s][^*\n]*?)\*$/.exec(before); if (m) { const inner = m[1], start = r.startOffset - inner.length - 2; e.preventDefault(); inlineMark(tn, start, inner, 'italic', ' '); return; } }
    // block shortcuts: typed at the very start of a plain paragraph, then a space
    if (d === ' ' && blk.tagName === 'P' && !blk.classList.contains('sub')) {
      const pre = document.createRange(); pre.setStart(blk, 0); pre.setEnd(r.startContainer, r.startOffset);
      const t = pre.toString(), map = { '#': ['formatBlock', 'h2'], '##': ['formatBlock', 'h3'], '###': ['formatBlock', 'h4'], '>': ['formatBlock', 'blockquote'], '-': ['insertUnorderedList'], '*': ['insertUnorderedList'], '1.': ['insertOrderedList'] };
      if (map[t]) { e.preventDefault(); const s = getSelection(); s.removeAllRanges(); s.addRange(pre); document.execCommand('delete'); document.execCommand(...(map[t].length > 1 ? [map[t][0], false, map[t][1]] : [map[t][0]])); updateToolbarState(); render(); }
    }
  }
  // --- or *** on a line of its own, then Enter: a section break
  if (e.inputType === 'insertParagraph' && SET.mdkeys && blk && blk.tagName === 'P' && /^(-{3}|\*{3}|—-)$/.test(blk.textContent.trim())) {
    e.preventDefault(); const hr = document.createElement('hr'); hr.className = 'sbreak'; hr.contentEditable = 'false';
    blk.before(hr); blk.innerHTML = '<br>'; const x = document.createRange(); x.setStart(blk, 0); x.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(x); onEdit();
  }
});
function inlineMark(tn, start, inner, cmd, after) {
  const s = getSelection(), x = document.createRange();
  x.setStart(tn, start); x.setEnd(tn, tn.length < start ? start : Math.min(tn.length, start + inner.length + (cmd === 'bold' ? 3 : 2)));
  s.removeAllRanges(); s.addRange(x); document.execCommand('insertText', false, inner);   // drop the stars
  const y = s.getRangeAt(0), z = document.createRange(); z.setStart(y.endContainer, y.endOffset - inner.length); z.setEnd(y.endContainer, y.endOffset);
  s.removeAllRanges(); s.addRange(z); document.execCommand(cmd);
  s.collapseToEnd(); if (document.queryCommandState(cmd)) document.execCommand(cmd);   // keep typing in plain text
  if (after) document.execCommand('insertText', false, after);
}
// Paste: keep the structure (paragraphs, headings, quotes, lists, bold/italic, links), drop everyone else's fonts, sizes, colours and images
const PASTE_TAGS = { P: 'p', DIV: 'p', H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4', BLOCKQUOTE: 'blockquote', UL: 'ul', OL: 'ol', LI: 'li', B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', A: 'a', BR: 'br', TR: 'p' };
function cleanPaste(html) {
  const src = new DOMParser().parseFromString(html, 'text/html').body;
  let dropped = 0;
  const walk = (from, to) => from.childNodes.forEach(n => {
    if (n.nodeType === 3) { to.append(n.data.replace(/\s+/g, ' ')); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName;
    if (/^(IMG|PICTURE|SVG|VIDEO|AUDIO|CANVAS|IFRAME|OBJECT|EMBED)$/.test(tag)) { dropped++; return; }
    if (/^(SCRIPT|STYLE|META|LINK|TITLE|NOSCRIPT|TEMPLATE|BUTTON|INPUT|SELECT)$/.test(tag)) return;
    if (tag === 'HR') { to.append(Object.assign(document.createElement('hr'), { className: 'sbreak' })); return; }
    let k = PASTE_TAGS[tag];
    if (tag === 'SPAN' || (!k && n.style)) {   // Google Docs and Word mark bold/italic with styles on spans
      const st = n.getAttribute('style') || '';
      if (/font-weight:\s*(bold|[6-9]00)/.test(st)) k = 'b'; else if (/font-style:\s*italic/.test(st)) k = 'i';
    }
    if (tag === 'DIV' && [...n.children].some(c => /^(P|DIV|H\d|UL|OL|BLOCKQUOTE|TABLE)$/.test(c.tagName))) k = null;   // a wrapper, not a paragraph
    if (!k) { walk(n, to); if (/^(TD|TH)$/.test(tag)) to.append(' '); return; }
    const el = document.createElement(k);
    if (k === 'a') { const h = n.getAttribute('href') || ''; if (/^(https?:|mailto:)/i.test(h)) el.href = h; else { walk(n, to); return; } }
    walk(n, el); if (k === 'br' || el.textContent.trim() || el.querySelector('br')) to.append(el);
  });
  const out = document.createElement('div'); walk(src, out);
  out.querySelectorAll('p,h2,h3,h4,li,blockquote').forEach(b => { b.innerHTML = b.innerHTML.trim(); if (!b.textContent.trim()) b.remove(); });
  return { html: out.innerHTML, dropped };
}
page.addEventListener('paste', e => {
  const cd = e.clipboardData; if (!cd) return;
  e.preventDefault();
  pasteData(cd.getData('text/html'), cd.getData('text/plain'), [...(cd.items || [])].some(i => i.kind === 'file'));
});
// The right-click menu's Paste: the same as Ctrl V, reading the clipboard directly
async function pasteFromMenu() {
  let html = '', text = '', hadFiles = false;
  try {
    for (const it of await navigator.clipboard.read()) {
      if (it.types.includes('text/html')) html = html || await (await it.getType('text/html')).text();
      if (it.types.includes('text/plain')) text = text || await (await it.getType('text/plain')).text();
      if (it.types.some(t => t.startsWith('image/'))) hadFiles = true;
    }
  } catch { try { text = await navigator.clipboard.readText(); } catch { toast('Couldn’t read the clipboard · paste with Ctrl V'); return; } }
  if (!html && !text && !hadFiles) { toast('The clipboard is empty'); return; }
  pasteData(html, text, hadFiles);
}
function pasteData(html, text, hadFiles) {
  if (page.contentEditable === 'false') return;
  if (html) {
    const c = cleanPaste(html);
    if (c.html.trim()) document.execCommand('insertHTML', false, c.html);
    if (c.dropped || hadFiles) toast(`Pasted the text. ${c.dropped > 1 ? c.dropped + ' images were' : 'The image was'} left out, since files don’t hold images.`);
  } else if (text) {
    const paras = text.replace(/\r/g, '').split(/\n{2,}/);
    if (paras.length < 2) document.execCommand('insertText', false, text.replace(/\n/g, ' '));
    else document.execCommand('insertHTML', false, paras.map(p => `<p>${esc(p.replace(/\n/g, ' ').trim())}</p>`).join(''));
  } else if (hadFiles) toast('Images can’t go in a file. Only text can be pasted.');
  onEdit(); render();
}
const BLOCKS = { h1: 'Title', sub: 'Subtitle', h2: 'Heading', h3: 'Subheading', h4: 'Minor heading', blockquote: 'Quote', p: 'Paragraph', div: 'Paragraph' };
function updateToolbarState() {
  const s = window.getSelection();
  if (!s.rangeCount || !page.contains(s.anchorNode)) return;
  toolbar.querySelectorAll('[data-cmd]').forEach(b => { let on = false; try { on = document.queryCommandState(b.dataset.cmd); } catch (e) {} b.classList.toggle('on', on); });
  let n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
  const blk = n.closest('h1,h2,h3,h4,blockquote,p,li');
  const tag = blockKind(blk);
  $('#blockLabel').firstChild.textContent = tag === 'li' ? 'List' : (BLOCKS[tag] || 'Paragraph');
}

/* ---------- footer: words, session, save state ---------- */
const countWords = () => window.ED ? (ED.text().match(/\S+/g) || []).length : (page.innerText.replace(/^\s*Draft( · Essay)?/i, '').match(/\S+/g) || []).length;
let GOAL = 1500;            // default word goal; Settings → Goals changes it
// The session: the words the file had when it was opened in this run of the app (per file: switchTab keeps each
// tab's own). The footer's +N and the goal bar's lighter part are what's been written since.
let baseline = countWords();
const SEEN = {};   // file → its word count when last looked at (logWriting counts only what typing changed)
function updateWords() {
  const n = countWords(), s = n - baseline;
  SEEN[fileKey()] = n;
  const we = $('#words'); if (!we.dataset.sel) we.textContent = n.toLocaleString('en-US') + ' words';
  // goal bar: the words the file came with in the accent colour, this session's in a lighter one
  const had = Math.min(100, Math.max(0, Math.min(baseline, n)) / GOAL * 100), added = Math.min(100 - had, Math.max(0, s) / GOAL * 100);
  const g = $('#gfill'); if (g) g.style.width = had + '%';
  const gn = $('#gnew'); if (gn) gn.style.width = added + '%';
  $('#session').textContent = (s >= 0 ? '+' : '−') + Math.abs(s).toLocaleString('en-US');
}
/* ---------- writing history for Stats: words a day, writing sessions ---------- */
// Only edits count (typing, pasting, deleting), never opening a file or restoring a version. A writing session
// starts with the first edit and ends after half an hour without one; its active time stops after SET.idle
// without typing.
const dayKey = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const SESSION_GAP = 30 * 60000;
function logWriting() {
  if (typeof STATS === 'undefined') return;
  const f = fileKey(), n = countWords(), d = n - (SEEN[f] ?? n), now = Date.now();
  SEEN[f] = n;
  const runs = STATS.runs ||= [], log = STATS.log ||= {};
  let r = runs[0];
  if (!r || now - r.end > SESSION_GAP) { r = { at: now, end: now, words: 0, active: 0 }; runs.unshift(r); runs.length = Math.min(runs.length, 30); }
  const idle = (parseInt(SET.idle) || 2) * 60000;
  if (now - r.end < idle) r.active += now - r.end;
  r.end = now;
  if (d) { r.words += d; const k = dayKey(); log[k] = (log[k] || 0) + d; }
}
// saving: persist.js writes each change to the projects folder and says when it's on disk (ED_saveState below)
const DESK = !!window.__TAURI__;   // the desktop app; false only when the page is opened outside it
const SYNC = { at: Date.now(), state: 'saved', err: '' };
function drawSave() {
  const st = SYNC.state, sv = $('#save'), ico = st === 'saving' ? 'syncing' : st === 'error' ? 'cloudoff' : 'saved';
  sv.className = 'save ' + (st === 'error' ? 'offline' : st);
  const ic = $('#saveIco'); if (ic.dataset.cur !== ico) { ic.dataset.cur = ico; ic.innerHTML = icon(ico, 16); }
  let c = null; try { c = CLOUD.list.length ? cloudHere() : null; } catch {}   // in a cloud folder: where it goes from here (CLOUD is set up further down)
  $('#saveLabel').textContent = { saving: 'Saving…', error: 'Not saved' }[st] || (c ? `Saved to ${c.label}` : 'Saved');
  $('#saveAgo').textContent = st === 'error' ? '· changes are kept, retrying' : st === 'saved' ? '· ' + agoText(SYNC.at) : '';
  if (!$('#syncPop').hidden) drawSyncPop();
}
// When a note, comment or reply was written: its time (at) as "Just now", "5 min ago", "Today, 14:05", "Dec 9", kept
// current by the timer below. Older ones only kept the words they were shown with; a frozen "Just now" says nothing true,
// so it shows nothing. Imported comments keep their own date.
function stampHTML(x) {
  if (x.at) return `<span data-at="${x.at}">${editedLabel(x.at)}</span>`;
  const w = x.time ?? x.when ?? '';
  return w === 'Just now' ? '' : esc(w);
}
setInterval(() => document.querySelectorAll('[data-at]').forEach(e => { const l = editedLabel(+e.dataset.at); if (e.textContent !== l) e.textContent = l; }), 30000);
function agoText(ms) { const s = (Date.now() - ms) / 1000; return s < 45 ? 'just now' : s < 90 ? 'a minute ago' : s < 3600 ? `${Math.round(s / 60)} minutes ago` : whenLabel(ms); }
function drawSyncPop() {
  const pop = $('#syncPop'); pop.classList.toggle('off', SYNC.state === 'error');
  pop.innerHTML = SYNC.state === 'error'
    ? `<div class="sh">${icon('cloudoff', 16)}Couldn’t save</div>
       <p>Your changes are kept in the app and it keeps trying. ${esc(SYNC.err ? 'The folder said: ' + SYNC.err.slice(0, 120) : '')}</p>
       <div class="sr"><span>Last saved</span><b>${agoText(SYNC.at)}</b></div>
       <div class="sbtns"><button data-sync="retry">Try again</button><button data-sync="reveal">Show folder</button></div>`
    : `<div class="sh">${icon('saved', 16)}${SYNC.state === 'saving' ? 'Saving…' : 'All changes saved'}</div>
       <p>${(() => { const c = CLOUD.list.length ? cloudHere() : null; return c ? `Saved as you write to your ${esc(c.label)} folder on this computer; ${esc(c.label)} uploads it from there.` : 'Saved in the projects folder on this computer as you write.'; })()}${SET?.backup ? ' A copy goes to your backup folder once a day.' : ''}</p>
       <div class="sr"><span>Last saved</span><b>${SYNC.state === 'saving' ? 'now' : agoText(SYNC.at)}</b></div>
       <div class="sbtns"><button data-sync="history">Version history</button><button data-sync="reveal">Show folder</button></div>`;
}
function onEdit() {
  logWriting();
  updateWords();
  if (SYNC.state !== 'error') { SYNC.state = 'saving'; drawSave(); }
}
$('#save').addEventListener('click', e => {
  e.stopPropagation(); const pop = $('#syncPop'), open = pop.hidden;
  if (open) drawSyncPop(); pop.hidden = !open; $('#save').setAttribute('aria-expanded', String(open));
});
$('#syncPop').addEventListener('click', e => {
  e.stopPropagation(); const b = e.target.closest('[data-sync]'); if (!b) return;
  const close = () => { $('#syncPop').hidden = true; $('#save').setAttribute('aria-expanded', 'false'); };
  if (b.dataset.sync === 'history') { close(); closeFly(); openFly('history', histBtn); }
  else if (b.dataset.sync === 'reveal') { close(); __TAURI__.core.invoke('store_reveal').catch(() => toast('Couldn’t open the projects folder')); }
  else window.PERSIST?.save();
});
document.addEventListener('mousedown', e => { if (!e.target.closest('.savew')) { $('#syncPop').hidden = true; $('#save').setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('#syncPop').hidden) return;
  e.preventDefault(); e.stopPropagation(); $('#syncPop').hidden = true; $('#save').setAttribute('aria-expanded', 'false'); $('#save').focus();
}, true);
// persist.js reports each real write to the projects folder: 'saving', 'saved', or 'error' with the reason
window.ED_saveState = (st, why) => {
  if (st === 'saved') { if (SYNC.state === 'error') toast('Saving works again'); SYNC.at = Date.now(); SYNC.err = ''; }
  if (st === 'error') SYNC.err = why || '';
  if (st === 'saving' && SYNC.state === 'error') return;   // keep showing the problem until a write succeeds
  SYNC.state = st; drawSave();
};
drawSave(); setInterval(drawSave, 30000);   // "· just now", "· 3 minutes ago"… stays current
const langBtn = $('#langBtn'), langMenu = $('#langMenu');
function closeLang() { langMenu.hidden = true; langBtn.setAttribute('aria-expanded', 'false'); }
// the languages installed (SPELL_LANGS), the same list as Settings and File settings
function fillLang() {
  langMenu.querySelectorAll('[data-lang]').forEach(x => x.remove());
  langMenu.insertAdjacentHTML('beforeend', SPELL_LANGS.map(n => `<button class="mi" role="menuitem" data-lang="${LANG_TAGS[n] || ''}"><span class="l">${esc(n)}</span></button>`).join(''));
}
langBtn.addEventListener('click', () => { const open = langMenu.hidden; if (open) fillLang(); langMenu.hidden = !open; langBtn.setAttribute('aria-expanded', String(open)); });
langMenu.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b) return; (FILESET[fileKey()] ||= {}).lang = b.textContent.trim(); closeLang(); applySettings(); });   // applySettings sets the page's language and the spelling dictionary

/* ---------- heading trail ---------- */
const trailWrap = $('#trailWrap'), trail = $('#trail');
let trailState = 'hidden', hideTimer, pauseTimer, typing = false;
const CONNECTOR = '<svg class="i" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M1 0v6a5 5 0 0 0 5 5h6" stroke="#2E333B" stroke-width="1.25" stroke-linecap="round"/></svg>';
function headingChain() {
  const st = doc.scrollTop, dr = doc.getBoundingClientRect();
  const chain = [];
  page.querySelectorAll('h1,h2,h3,h4').forEach(h => {
    const top = h.getBoundingClientRect().top - dr.top + st;
    if (top + h.offsetHeight < st + 40) { const lv = +h.tagName[1] - 1; chain[lv] = h; chain.length = lv + 1; }
  });
  return chain.filter(Boolean);
}
// The trail comes up when you get to another section (a heading scrolls past, or you scroll back above one), not on
// every scroll: reading on inside one section leaves the top of the page alone.
let trailSig = '';
function drawTrail() {
  const chain = headingChain();
  const sig = chain.map(h => h.tagName + h.textContent).join('|'), moved = sig !== trailSig;
  trailSig = sig;
  if (!chain.length) { setTrail('hidden'); return false; }
  if (!moved && trailState === 'hidden') return false;
  trail.innerHTML = chain.map((h, i) => {
    const cur = i === chain.length - 1;
    const pad = i === 0 ? 0 : (i - 1) * 18 + 4;
    return `<button class="trow d${i}${cur ? ' cur' : ''}" data-i="${i}" style="padding-left:${pad}px;transition-delay:${i * 60}ms" tabindex="-1">${i ? CONNECTOR : ''}${cur ? '<span class="mark"></span>' : ''}<span>${esc(h.textContent.trim())}</span></button>`;
  }).join('');
  trail._chain = chain;
  return true;
}
function setTrail(s) { trailState = s; trailWrap.classList.toggle('on', s !== 'hidden'); trailWrap.classList.toggle('typing', s === 'typing'); }
function showTrail() {
  const was = trailSig;
  if (!drawTrail()) return;
  requestAnimationFrame(() => setTrail('visible'));
  // shown for 3 seconds from when the section changed; scrolling on in the same section doesn't keep it up
  if (trailSig !== was || trailState === 'hidden' || trailState === 'typing') { clearTimeout(hideTimer); hideTimer = setTimeout(() => setTrail('hidden'), 3000); }
}
trail.addEventListener('click', e => {
  const b = e.target.closest('.trow'); if (!b) return;
  const h = trail._chain[+b.dataset.i];
  const top = h.getBoundingClientRect().top - doc.getBoundingClientRect().top + doc.scrollTop - 24;
  doc.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});

/* ---------- notes board ---------- */
// Post-its in a masonry wall. Clicking one opens it; the arrow on an idea card opens its note
// straight from the essay, and closing it goes back to the essay.
const app = $('#app'), board = $('#board'), bgrid = $('#bgrid'), nopen = $('#nopen');
const TILT = [-.8, .5, -.3, .7, -.5, .3, .9, -.6];
let openNoteId = null, openedFromEssay = false, boardQ = '';
const linksOf = id => links.filter(l => l.note === id && anchorOf(l.id));
// Focus mode belongs to the text. Going to another page (Notes, Bibliography, Stats, Export, a comparison) pauses it
// properly, full screen included, and coming back to the document resumes it. The gallery ends it.
var focusAway = false;
function pauseFocus() { if (app.classList.contains('focus')) { focusAway = true; toggleFocus(false); } }
function setNav(which) {
  if (which === 'home' && focusAway) { focusAway = false; requestAnimationFrame(() => { if (!app.classList.contains('focus') && gallery.hidden) toggleFocus(true); }); }
  document.querySelectorAll('.nav .nb').forEach(b => b.removeAttribute('aria-current'));
  // the editor itself is "Home" in v1 and "Document" from v2 on
  document.querySelector(['notes', 'bib', 'stats', 'export'].includes(which) ? `[data-nav="${which}"]` : '[data-nav="doc"]').setAttribute('aria-current', 'page');
}
function showBoard() { pauseFocus(); hideBib(); hideStats(); hideExport(); app.classList.add('notes'); board.hidden = false; selmenu.hidden = true; setNav('notes'); renderGrid(); renderOpen(); }
function closeBoard() { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; setNav('home'); render(); }
function openNote(id, fromEssay) { openNoteId = id; openedFromEssay = !!fromEssay; showBoard(); }
function closeNote() {
  const id = openNoteId; openNoteId = null;
  if (openedFromEssay) { openedFromEssay = false; closeBoard(); return; }
  renderGrid(); renderOpen();
  const card = bgrid.querySelector(`.pi[data-note="${id}"]`);
  if (card) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
}
// The wall is a row of columns as wide as the board allows (at least 232px each). "Your arrangement" puts each note
// where you dragged it: note.col (its column) and note.pos (its place in the column), saved with the file's notes.
// A note never placed (a new one) goes on top of the first column; a column that no longer fits (a narrower window)
// stacks under the last one. Newest or oldest first deal the notes out left to right instead.
const WALL_COL = 232, WALL_GAP = 22;
function wallCols() {
  const cs = getComputedStyle(bgrid), w = bgrid.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  return Math.max(1, Math.floor((w + WALL_GAP) / (WALL_COL + WALL_GAP)));
}
function renderGrid() {
  const q = boardQ.trim().toLowerCase();
  const shown = notes.filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q));
  const N = wallCols(), cols = Array.from({ length: N }, () => []);
  if (SET?.noteSort === 'Your arrangement') {
    const placed = shown.filter(n => n.col != null).sort((x, y) => (x.col - y.col) || ((x.pos ?? 0) - (y.pos ?? 0)));
    cols[0].push(...shown.filter(n => n.col == null));
    placed.forEach(n => cols[Math.min(n.col, N - 1)].push(n));
  } else {
    if (SET?.noteSort === 'Oldest first') shown.reverse();   // notes are kept newest first
    shown.forEach((n, i) => cols[i % N].push(n));
  }
  $('#ncount').textContent = notes.length;
  bgrid._cols = N;
  let i = 0;
  const card = n => {
    const k = linksOf(n.id).length;
    return `<div class="pi" role="button" tabindex="0" data-note="${n.id}" style="--n:${noteColor(n)};--r:${TILT[i++ % TILT.length]}deg">
      <h3>${esc(n.title || 'Untitled')}</h3>${n.body ? `<p>${esc(n.body)}</p>` : ''}
      <div class="pfoot">${k ? icon('link', 12) + `<span>${k} ${k === 1 ? 'link' : 'links'}</span>` : '<span>Not linked</span>'}<span class="when">${stampHTML(n)}</span></div></div>`;
  };
  bgrid.innerHTML = shown.length ? cols.map((c, ci) => `<div class="bcol" data-col="${ci}">${c.map(card).join('')}</div>`).join('') : '<p class="bempty">No notes match.</p>';
}
// a narrower or wider board changes how many columns fit
new ResizeObserver(() => { if (!board.hidden && bgrid._cols && wallCols() !== bgrid._cols) renderGrid(); }).observe(bgrid);

// Dragging a note: it lifts and follows the pointer, a gap shows where it will land (any column, any place in it), and
// letting go puts it there. The whole wall's arrangement is then kept as it looks, and the order setting becomes
// "Your arrangement". Not while searching (only some notes are showing).
let wallDrag = null, wallDragged = false;
bgrid.addEventListener('pointerdown', e => {
  const p = e.target.closest('.pi');
  if (!p || e.button !== 0 || boardQ.trim()) return;
  wallDrag = { p, x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId };
});
function wallLift(e) {
  const d = wallDrag, r = d.p.getBoundingClientRect();
  d.on = true; d.dx = e.clientX - r.left; d.dy = e.clientY - r.top;
  d.gap = document.createElement('div'); d.gap.className = 'pgap'; d.gap.style.height = r.height + 'px';
  d.p.before(d.gap);
  d.p.classList.add('lifted'); d.p.style.width = r.width + 'px';
  document.body.append(d.p);
  document.documentElement.classList.add('wall-dragging');
}
function wallMove(e) {
  const d = wallDrag;
  d.p.style.left = (e.clientX - d.dx) + 'px'; d.p.style.top = (e.clientY - d.dy) + 'px';
  // the column under the pointer (or the nearest one), then the first note whose middle is below the pointer
  const cols = [...bgrid.querySelectorAll('.bcol')]; if (!cols.length) return;
  const col = cols.reduce((best, c) => { const r = c.getBoundingClientRect(), dist = e.clientX < r.left ? r.left - e.clientX : e.clientX > r.right ? e.clientX - r.right : 0; return dist < best.d ? { c, d: dist } : best; }, { c: cols[0], d: Infinity }).c;
  const next = [...col.querySelectorAll('.pi')].find(c => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
  if (next ? d.gap.nextElementSibling !== next || d.gap.parentNode !== col : d.gap.parentNode !== col || d.gap.nextElementSibling) col.insertBefore(d.gap, next || null);
  // near the top or bottom of the wall: scroll it
  const br = bgrid.getBoundingClientRect(), edge = 48;
  d.scroll = e.clientY < br.top + edge ? -1 : e.clientY > br.bottom - edge ? 1 : 0;
  if (d.scroll && !d.raf) { const step = () => { if (!wallDrag || !wallDrag.scroll) { if (wallDrag) wallDrag.raf = 0; return; } bgrid.scrollTop += wallDrag.scroll * 10; wallDrag.raf = requestAnimationFrame(step); }; d.raf = requestAnimationFrame(step); }
}
function wallDrop() {
  const d = wallDrag; wallDrag = null;
  document.documentElement.classList.remove('wall-dragging');
  if (d.raf) cancelAnimationFrame(d.raf);
  d.p.classList.remove('lifted'); d.p.style.width = d.p.style.left = d.p.style.top = '';
  d.gap.replaceWith(d.p);
  bgrid.querySelectorAll('.bcol').forEach((c, ci) => c.querySelectorAll('.pi').forEach((el, pi) => { const n = noteOf(el.dataset.note); if (n) { n.col = ci; n.pos = pi; } }));
  SET.noteSort = 'Your arrangement';
  wallDragged = true; setTimeout(() => { wallDragged = false; }, 0);   // the click that ends a drag doesn't open the note
  renderGrid();
}
document.addEventListener('pointermove', e => {
  const d = wallDrag; if (!d || e.pointerId !== d.id) return;
  if (!d.on) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return; wallLift(e); }
  e.preventDefault(); wallMove(e);
});
document.addEventListener('pointerup', e => { if (wallDrag && e.pointerId === wallDrag.id) { if (wallDrag.on) wallDrop(); else wallDrag = null; } });
document.addEventListener('pointercancel', () => { if (wallDrag?.on) wallDrop(); else wallDrag = null; });
document.addEventListener('keydown', e => {   // Esc puts it back where it was
  if (e.key !== 'Escape' || !wallDrag?.on) return;
  e.stopPropagation(); const d = wallDrag; wallDrag = null;
  document.documentElement.classList.remove('wall-dragging'); if (d.raf) cancelAnimationFrame(d.raf);
  d.p.remove(); d.gap.remove(); renderGrid();
}, true);
function renderOpen() {
  const n = openNoteId && noteOf(openNoteId);
  if (!n) { nopen.innerHTML = ''; return; }
  const here = linksOf(n.id).map(l => `<button class="nlink" data-act="goto" data-link="${l.id}">${icon('quotemark', 11)}<span class="nq">${esc(anchorText(anchorOf(l.id)))}</span><span class="ness">This file</span>${icon('arrowright', 13)}</button>`);
  nopen.innerHTML = `<div class="nscrim" data-act="scrim">
    <div class="ncard" role="dialog" aria-modal="true" aria-label="Note" style="--n:${noteColor(n)}">
      <div class="ntop">${icon('sticky', 13)}<span>Note${(s => s ? ' · ' + s : '')(stampHTML(n))}</span><button class="lbtn nx" data-act="close" aria-label="Close note">${icon('x', 16)}</button></div>
      <h3 class="ntitle" contenteditable="true" spellcheck="false" data-f="title">${esc(n.title)}</h3>
      <div class="nbody" contenteditable="true" data-f="body">${esc(n.body)}</div>
      <div class="nlinks"><div class="mlabel">Linked in</div>${here.join('') || '<div class="bempty">Not linked to any text yet. Select text in a file → Link idea.</div>'}</div>
      <div class="nfoot">${Object.entries(NOTE_COLORS).map(([k, v]) => `<button class="sw" data-act="color" data-color="${k}" style="--c:${v}" aria-label="${k}" aria-pressed="${n.color === k}"></button>`).join('')}
        <button class="ndel" data-act="delnote">${icon('trash', 13)}Delete</button></div>
    </div></div>`;
}
bgrid.addEventListener('click', e => { const p = e.target.closest('.pi'); if (p && !wallDragged) { openNoteId = p.dataset.note; openedFromEssay = false; renderOpen(); } });
bgrid.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pi')) { e.preventDefault(); e.target.click(); } });
nopen.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'), act = el && el.dataset.act, n = noteOf(openNoteId);
  if (!n) return;
  if (act === 'close' || (act === 'scrim' && e.target === el)) closeNote();
  else if (act === 'color') { n.color = el.dataset.color; renderOpen(); renderGrid(); render(); }
  else if (act === 'goto') {
    const id = el.dataset.link; openNoteId = null; openedFromEssay = false; closeBoard();
    selected = id; render();
    const a = anchorOf(id); if (a) doc.scrollTo({ top: docY(a) - doc.clientHeight / 3, behavior: 'smooth' });
  }
  else if (act === 'delnote') {
    deleteNote(n);
    openedFromEssay ? closeNote() : (openNoteId = null, renderOpen(), renderGrid());
    render(); updateDocNav();
  }
});
nopen.addEventListener('input', e => { const f = e.target.dataset.f, n = noteOf(openNoteId); if (f && n) { n[f] = f === 'body' ? e.target.innerText.trim() : e.target.textContent.trim(); renderGrid(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && openNoteId && !e.target.closest?.('input')) { e.preventDefault(); e.stopImmediatePropagation(); closeNote(); } });   // one step: close the note, not the wall too
$('#boardBack').addEventListener('click', closeBoard);
$('#nsearch').addEventListener('input', e => { boardQ = e.target.value; renderGrid(); });
$('#newNote').addEventListener('click', () => {
  const id = 'n' + nextNote++ + MARK;
  notes.unshift({ id, title: '', body: '', color: newNoteColor(), at: Date.now() });
  openNoteId = id; openedFromEssay = false; renderGrid(); renderOpen();
  nopen.querySelector('.ntitle')?.focus();
});
document.querySelector('.rail').addEventListener('click', e => {
  const b = e.target.closest('.nav .nb'); if (!b) return;
  if (b.dataset.nav === 'doc') { if (!board.hidden) closeBoard(); else { hideBib(); hideStats(); hideExport(); setNav('home'); render(); } }
  else if (b.dataset.nav === 'export') app.classList.contains('at-exp') ? closeExport() : showExport();
  else if (b.dataset.nav === 'stats') app.classList.contains('at-stats') ? closeStats() : showStats();
  else if (b.dataset.nav === 'notes') { openedFromEssay = false; showBoard(); }
  else if (b.dataset.nav === 'bib') app.classList.contains('at-bib') ? closeBib() : showBib();
  else if (b.getAttribute('aria-label') === 'Home' && !board.hidden) closeBoard();
});

/* ---------- extended sidebar ---------- */
// The toggle at the foot of the rail (or Ctrl \) swaps hover tips for labels. Remembered per viewer.
// one sidebar, two screens: the editor rail and the gallery's side share a single extended/collapsed state
function setRail(wide, init) {
  app.classList.toggle('wide', wide);
  document.querySelector('.gallery').classList.toggle('gcol', !wide);
  const l = wide ? 'Collapse sidebar' : 'Expand sidebar';
  for (const b of [$('#railTog'), $('#gTog')]) {
    b.setAttribute('aria-expanded', String(wide)); b.setAttribute('aria-label', l); b.querySelector('.tip span').textContent = l;
    const gl = b.querySelector('.gl'); if (gl) gl.textContent = l;
  }
  if (init) return;
  SET.rail = wide ? 'Extended' : 'Collapsed';
  try { localStorage.setItem('we-rail', wide ? 'wide' : ''); } catch (er) {}
  closeFly();
}
const toggleRail = () => setRail(!app.classList.contains('wide'));
$('#railTog').addEventListener('click', toggleRail);
$('#gTog').addEventListener('click', toggleRail);
document.addEventListener('keydown', e => {
  if (!hitKey(e, 'Expand or collapse the sidebar')) return;
  e.preventDefault(); toggleRail();
});
let railWide = false;
try { railWide = localStorage.getItem('we-rail') === 'wide'; } catch (er) {}
setRail(railWide, true);

/* ---------- document section of the rail ---------- */
// Outline, Bookmarks and Linked ideas open a flyout list beside the rail; Comments toggles the panel.
const flyout = $('#flyout');
let flyKind = null;
const FLY = { outline: ['outline', 'Outline'], bookmarks: ['bookmark', 'Bookmarks'], ideas: ['lightbulb', 'Linked ideas'],
  sources: ['book', 'Sources'], history: ['history', 'Version history'] };
// Every project in the gallery is a real file. A first run starts with the sample essay only.
const PROJECTS = bootOr('projects', [
  { name: 'Slow Craft', edited: 'Just now', docs: [{ t: 'The Case for Writing Slowly', cur: true, when: 'Now', status: 'draft' }] }
]);
PROJECTS.forEach(p => delete p.color);   // projects had colours of their own once; the status's colour shows instead
// Workspaces saved before format 2 still list the prototype's made-up projects, which never had a file.
// They're dropped once (a file that was opened and saved stays, whatever its name).
const DROPPED_SAMPLES = [];
if (BW && !(BW.format >= 2)) {
  const real = new Set(Object.keys((BOOT && BOOT.files) || {}));
  PROJECTS.forEach(p => { p.docs = p.docs.filter(d => { const keep = d.cur || real.has(d.t); if (!keep) DROPPED_SAMPLES.push(d.t); return keep; }); });
  const left = PROJECTS.filter(p => p.docs.length);
  PROJECTS.forEach(p => { if (!p.docs.length) DROPPED_SAMPLES.push(p.name); });
  PROJECTS.splice(0, PROJECTS.length, ...left);
}
// When each file last changed (ms), keyed by file id; the gallery's "Edited …" comes from here
const FILEAT = bootOr('fileAt', {});
if (!BW) FILEAT.main = Date.now();   // first run: the sample essay is new
const touchFile = id => { FILEAT[id] = Date.now(); };
function editedLabel(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 90) return 'Just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  const d = new Date(ts), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Today, ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== t.getFullYear() ? { year: 'numeric' } : {}) });
}
// a name no other project, open file or deleted-but-hidden project has: "Untitled project (2)"…
function uniqueName(base) {
  let name = base, n = 2;
  while (PROJECTS.some(p => p.name === name || p.docs.some(d => d.t === name)) || (typeof TABS !== 'undefined' && (TABS.cache[name] || tabOf(name))) || name === docTitle()) name = `${base} (${n++})`;
  return name;
}
// The bibliography. `au` (the short creator used in chips) is derived from `authors` ("Last, First" each).
let SOURCES = bootOr('sources', [
  { id: 's1', type: 'book', authors: ['Lamott, Anne'], year: 1994, title: 'Bird by Bird: Some Instructions on Writing and Life', short: 'Bird by Bird', publisher: 'Pantheon Books', place: 'New York', lang: 'eng', added: 'Nov 20, 2026' },
  { id: 's2', type: 'book', authors: ['Zinsser, William'], year: 1976, title: 'On Writing Well', publisher: 'Harper & Row', place: 'New York', lang: 'eng', added: 'Nov 20, 2026' },
  { id: 's3', type: 'book', authors: ['McPhee, John'], year: 2017, title: 'Draft No. 4: On the Writing Process', short: 'Draft No. 4', publisher: 'Farrar, Straus and Giroux', place: 'New York', lang: 'eng', added: 'Nov 22, 2026' },
  { id: 's4', type: 'book', authors: ['Leffler, Yvonne'], year: 2000, title: 'Horror as pleasure: the aesthetics of horror fiction', short: 'Horror as pleasure', publisher: 'Almqvist & Wiksell International', place: 'Stockholm', pages: '302', isbn: '978-91-22-01899-5', lang: 'eng', catalog: 'LIBRIS ISBN', call: '809.9164', added: 'Aug 31, 2026' },
  { id: 's5', type: 'article', authors: ['Jets'], title: 'How is Fear Constructed? A Narrative Approach to Social Dread in Literature', pdf: true, added: 'Aug 31, 2026' },
  { id: 's6', type: 'article', authors: ['Ochilov', 'et al.'], title: 'Psychological terror and narrative evolution: A scoping review of horror and suspense mechanisms in literary fiction', pdf: true, added: 'Aug 31, 2026' },
  { id: 's7', type: 'book', authors: ['King, Stephen'], year: 1981, title: 'Stephen King’s Danse macabre', short: 'Danse macabre', added: 'Aug 31, 2026' },
  { id: 's8', type: 'thesis', authors: ['Pinheiro'], title: 'The Unheard and Unseen: The Sound and Silence in Horror Cinema', added: 'Aug 31, 2026' }
]);
// Each file carries its own comments, notes, idea links and sources (they're saved inside its .wrth file).
// The file on the page has them in the variables above (comments, notes, links, SOURCES); every other file's
// wait in FILEDATA. Switching files swaps them. DATAKEY: the file whose data is in the variables now.
const FILEDATA = (BOOT && BOOT.data) || {};
var DATAKEY = 'main';
function fileDataOf(id) {
  if (id === DATAKEY) return { comments, notes, links, sources: SOURCES };
  return FILEDATA[id] ||= { comments: [], notes: [], links: [], sources: [] };
}
function swapFileData(id) {
  if (id === DATAKEY) return;
  FILEDATA[DATAKEY] = { ...(FILEDATA[DATAKEY] || {}), comments, notes, links, sources: SOURCES };
  const d = fileDataOf(id);
  comments = d.comments || []; notes = d.notes || []; links = d.links || []; SOURCES = d.sources || [];
  DATAKEY = id;
  if (typeof expanded !== 'undefined') expanded.clear();
  if (typeof bibSel !== 'undefined') bibSel = null;
}
const lastName = a => a.split(',')[0].trim();
function shortAu(s) {
  const n = (s.authors || []).filter(a => a.trim() && a.trim() !== 'et al.');
  if (!n.length) return 'Anon.';
  if (n.length === 1) return lastName(n[0]) + ((s.authors || []).includes('et al.') ? ' et al.' : '');
  return n.length === 2 ? `${lastName(n[0])} and ${lastName(n[1])}` : `${lastName(n[0])} et al.`;
}
SOURCES.forEach(s => { s.au = shortAu(s); });
// the chip in the text follows Settings › Citations › Citation style
const citeLabel = s => {
  const st = citeStyle(), y = s.year || 'n.d.';
  if (st === 'APA') return `${s.au}, ${y}`;
  if (st === 'MLA') return s.au;
  if (st === 'Chicago notes') return `${s.au}, ${(s.short || s.title || '').split(/[:.]/)[0].trim() || 'Untitled'}`;
  return s.year ? `${s.au} ${s.year}` : s.au;
};
const VERSIONS = [
  { t: 'Current version', s: 'Edited 2 minutes ago', on: true }, { t: 'Autosave', s: 'Today, 10:42' },
  { t: 'Before cutting the intro', s: 'Yesterday, 18:05', named: true }, { t: 'Autosave', s: 'Nov 28, 21:13' },
  { t: 'First draft', s: 'Nov 27, 09:30', named: true }
];
let citeMode = false, citeRange = null, replaceChip = null;
const blockText = (a, n = 70) => { const b = a.closest(BLOCK) || a.parentElement, r = document.createRange(); r.setStartAfter(a); r.setEnd(b, b.childNodes.length); return r.toString().replace(/\s+/g, ' ').trim().slice(0, n); };
function updateDocNav() {
  const set = (id, n) => { const el = $(id); if (el) el.textContent = n || ''; };
  set('#bdgComments', comments.filter(c => !c.resolved && anchorOf(c.id)).length);
  set('#bdgBookmarks', page.querySelectorAll('.bm-a').length);
  set('#bdgIdeas', links.filter(l => anchorOf(l.id) && !anchorOf(l.id).classList.contains('pending')).length);
  set('#bdgSources', page.querySelectorAll('.cite').length);
  if (flyKind && flyKind !== 'outline' && flyKind !== 'projects') fillFlyout();
}
function fillFlyout() {
  let rows = [], empty = '';
  if (flyKind === 'outline') {
    const hs = [...page.querySelectorAll('h1,h2,h3,h4')];
    const cur = hs.filter(h => docY(h) <= doc.scrollTop + 140).pop() || hs[0];
    rows = hs.map((h, i) => `<button class="frow ${h.tagName.toLowerCase()}${h === cur ? ' on' : ''}" data-i="${i}"${h.tagName !== 'H1' ? ' draggable="true" title="Drag to move this section"' : ''}><span class="ft">${esc(h.textContent.trim())}</span>${h.tagName !== 'H1' ? `<span class="grip" aria-hidden="true">${icon('dots', 13)}</span>` : ''}</button>`);  } else if (flyKind === 'bookmarks') {
    rows = [...page.querySelectorAll('.bm-a')].map((a, i) => `<button class="frow" data-i="${i}">${icon('bookmark', 14)}<span class="ft">${esc(blockText(a))}</span></button>`);
    empty = 'No bookmarks yet. Click left of a line, or press <kbd>Ctrl Alt B</kbd>.';
  } else if (flyKind === 'ideas') {
    rows = links.filter(l => anchorOf(l.id) && noteOf(l.note)).map(l => { const n = noteOf(l.note);
      return `<button class="frow" data-link="${l.id}"><span class="sq" style="background:${noteColor(n)}"></span><span class="ft">${esc(n.title || 'Untitled')}<span class="fs">${esc(anchorText(anchorOf(l.id)))}</span></span></button>`; });
    empty = 'No ideas linked yet. Select text, then Link idea.';
  }
  let foot = '';
  if (flyKind === 'sources') {
    // Citing picks from the whole bibliography; otherwise this lists what this file cites.
    const nCited = s => page.querySelectorAll(`.cite[data-src="${s.id}"]`).length;
    rows = (citeMode ? SOURCES : SOURCES.filter(nCited)).map(s => { const n = nCited(s);
      return `<button class="frow" data-src="${s.id}"><span class="ft">${esc(citeLabel(s))}<span class="fs">${esc(s.short || s.title || 'Untitled')}</span></span><span class="h">${citeMode ? 'Insert' : n > 1 ? n + '×' : ''}</span></button>`; });
    empty = 'Nothing cited yet. Select text, then Cite.';
    foot = citeMode ? `<button class="frow" data-new="source">${icon('plus', 14)}<span class="ft">Add source</span></button><span class="fsel">from Bibliography</span>`
      : `<button class="frow" data-new="bib">${icon('research', 14)}<span class="ft">Open bibliography</span></button>`;
  } else if (flyKind === 'history') {
    // newest first, grouped by day; each row opens Compare (that version → the current text)
    // two lines per row: name, then time · words; a dot says what kind (current, named, automatic)
    const list = versionsOf(curFileId()), txt = (t, m) => `<span class="ft"><span class="vt">${t}</span><span class="vm">${m}</span></span>`;
    rows = [`<button class="frow vcur" data-ver="cur" title="Compare with the last saved version"><span class="vdot"></span>${txt('Current text', `Now · ${fmt(htmlWords(page.innerHTML))} words`)}</button>`];
    let day = '';
    [...list].reverse().forEach((v, k, arr) => {
      const d = dayLabel(v.at); if (d !== day) { rows.push(`<div class="fday">${d}</div>`); day = d; }
      const w = htmlWords(v.html), prev = arr[k + 1], dw = prev ? w - htmlWords(prev.html) : 0;
      rows.push(`<button class="frow ver${v.name ? ' named' : ''}" data-ver="${v.id}" title="Compare with the current text"><span class="vdot"></span>${txt(v.name ? esc(v.name) : 'Autosave', `${clock(v.at)} · ${fmt(w)} words`)}${dw ? `<span class="vd ${dw > 0 ? 'up' : 'dn'}">${dw > 0 ? '+' : '−'}${fmt(Math.abs(dw))}</span>` : ''}</button>`);
    });
    if (!list.length) rows.push('<div class="fempty">No saved versions yet. They’re taken as you work, or save one now.</div>');
    foot = `<button class="frow" data-new="version">${icon('plus', 14)}<span class="ft">Save version</span></button><button class="frow" data-new="compare">${icon('columns', 14)}<span class="ft">Compare…</span></button>`;
  }
  const [ic, label] = FLY[flyKind];
  const counted = ['bookmarks', 'ideas', 'sources'].includes(flyKind);
  flyout.classList.toggle('hist', flyKind === 'history');
  flyout.innerHTML = `<div class="fhead">${icon(ic, 15)}<span>${flyKind === 'sources' && citeMode ? 'Insert citation' : label}</span>${counted ? `<span class="count">${rows.length}</span>` : ''}</div>
    <div class="flist">${rows.join('') || `<div class="fempty">${empty}</div>`}</div>${foot ? `<div class="ffoot">${foot}</div>` : ''}`;
}
function openFly(kind, btn, below) {
  if (!board.hidden) closeBoard();
  if (!bib.hidden) closeBib();
  if (!stats.hidden) closeStats();
  flyKind = kind; fillFlyout();
  document.querySelectorAll('.rail [data-doc][aria-expanded]').forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
  $('#crumbBtn').classList.toggle('open', !!below);
  const ar = app.getBoundingClientRect(), br = (below || btn).getBoundingClientRect();
  flyout.hidden = false;
  if (below) { flyout.style.left = (br.left - ar.left) + 'px'; flyout.style.setProperty('--y', (br.bottom - ar.top + 6) + 'px'); return; }
  flyout.style.left = '';
  flyout.style.setProperty('--y', Math.max(12, Math.min(br.top - ar.top - 8, ar.height - flyout.offsetHeight - 12)) + 'px');
}
function closeFly() { flyKind = null; citeMode = false; replaceChip = null; flyout.hidden = true; $('#crumbBtn').classList.remove('open'); document.querySelectorAll('.rail [data-doc][aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
const goTo = (el, off = 24) => doc.scrollTo({ top: docY(el) - off, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
document.querySelector('.rail').addEventListener('click', e => {
  const b = e.target.closest('[data-doc]'); if (!b) return;
  const k = b.dataset.doc;
  if (FLY[k]) { flyKind === k && !citeMode ? closeFly() : (closeFly(), openFly(k, b)); return; }
  closeFly();
  if (k === 'comments') {
    if (!board.hidden) closeBoard();
    // focus mode: the button pins the comments beside the text (and unpins them); outside it, it shows or hides them
    if (app.classList.contains('focus')) { pinComments(!app.classList.contains('pin-r')); return; }
    const show = app.classList.toggle('no-comments') === false;
    b.setAttribute('aria-pressed', String(show));
    rememberComments(show);
    layout(); drawSbarMarks();
  }
});
// The comments panel stays shown or hidden from one start to the next (kept like the sidebar's width)
function rememberComments(show) { try { localStorage.setItem('we-comments', show ? '' : 'hidden'); } catch (er) {} }
try {
  if (localStorage.getItem('we-comments') === 'hidden') {
    app.classList.add('no-comments');
    $('.rail [data-doc="comments"]').setAttribute('aria-pressed', 'false');
  }
} catch (er) {}
flyout.addEventListener('click', e => {
  const r = e.target.closest('.frow'); if (!r) return;
  if (handleFlyRow(r)) return;
  if (flyKind === 'outline') goTo(page.querySelectorAll('h1,h2,h3,h4')[+r.dataset.i]);
  else if (flyKind === 'bookmarks') doc.scrollTo({ top: anchorY(page.querySelectorAll('.bm-a')[+r.dataset.i]) - doc.clientHeight / 3, behavior: 'smooth' });
  else if (flyKind === 'ideas') { const id = r.dataset.link; selected = id; render(); goTo(anchorOf(id), doc.clientHeight / 3); }
  closeFly();
});
document.addEventListener('mousedown', e => { if (flyKind && !e.target.closest('#flyout') && !e.target.closest('[data-doc][aria-expanded],[data-fly]') && !(ctxT?.kind === 'ver' && e.target.closest('#ctx'))) closeFly(); });
/* Outline: drag a heading to move its whole section (the heading and everything up to the next heading of the same or higher level).
   Alt Shift ↑ / ↓ in the text moves the section you're in. */
const lvl = h => +h.tagName[1];
function sectionOf(h) {
  const nodes = [h]; let n = h.nextElementSibling;
  while (n && !(/^H[1-4]$/.test(n.tagName) && lvl(n) <= lvl(h))) { nodes.push(n); n = n.nextElementSibling; }
  return nodes;
}
function moveSection(h, beforeEl) {   // beforeEl null = to the end
  if (!h || h.parentNode !== page) return false;
  let nodes = sectionOf(h); if (beforeEl && nodes.includes(beforeEl)) return false;
  const back = nodes[nodes.length - 1].nextElementSibling;
  // desktop: the editor moves the blocks (as one edit) and hands back their new elements
  const place = (ref) => { if (window.ED) nodes = ED.moveBlocks(nodes, ref) || nodes; else nodes.forEach(n => ref ? page.insertBefore(n, ref) : page.append(n)); };
  place(beforeEl);
  render(); updateDocNav(); onEdit(); if (flyKind === 'outline') fillFlyout();
  toast(`Moved “${h.textContent.trim().slice(0, 40)}”`, () => { place(back && back.isConnected ? back : null); render(); updateDocNav(); onEdit(); if (flyKind === 'outline') fillFlyout(); });
  return true;
}
let dragHead = null;
flyout.addEventListener('dragstart', e => {
  const r = e.target.closest('.frow[draggable]'); if (!r || flyKind !== 'outline') return;
  dragHead = page.querySelectorAll('h1,h2,h3,h4')[+r.dataset.i]; r.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragHead.textContent);
});
flyout.addEventListener('dragover', e => {
  if (!dragHead) return; const r = e.target.closest('.frow[data-i]'); if (!r) return;
  e.preventDefault(); const after = e.clientY > r.getBoundingClientRect().top + r.offsetHeight / 2;
  flyout.querySelectorAll('.dropb,.dropa').forEach(x => x.classList.remove('dropb', 'dropa')); r.classList.add(after ? 'dropa' : 'dropb');
});
flyout.addEventListener('dragleave', e => { if (!flyout.contains(e.relatedTarget)) flyout.querySelectorAll('.dropb,.dropa').forEach(x => x.classList.remove('dropb', 'dropa')); });
flyout.addEventListener('drop', e => {
  if (!dragHead) return; e.preventDefault();
  const r = flyout.querySelector('.dropb,.dropa'); flyout.querySelectorAll('.dropb,.dropa').forEach(x => x.classList.remove('dropb', 'dropa'));
  if (!r) return;
  const hs = [...page.querySelectorAll('h1,h2,h3,h4')], t = hs[+r.dataset.i];
  // dropping "after" a heading means after that heading's whole section
  let before = r.classList.contains('dropa') ? (sectionOf(t).at(-1).nextElementSibling) : t;
  if (t.tagName === 'H1' && !r.classList.contains('dropa')) return;   // nothing goes above the title
  if (t.tagName === 'H1') before = hs[1] && hs[1] !== dragHead ? hs[1] : (sectionOf(dragHead).at(-1).nextElementSibling || null);
  moveSection(dragHead, before);
});
flyout.addEventListener('dragend', () => { dragHead = null; flyout.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
document.addEventListener('keydown', e => {
  if (!(e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) || document.activeElement !== page) return;
  const r = caretRange(); let b = r && topBlock(r.startContainer); if (!b) return;
  while (b && !/^H[234]$/.test(b.tagName)) b = b.previousElementSibling;   // the heading of the section you're in
  if (!b) return; e.preventDefault();
  const L = lvl(b), sibs = [...page.querySelectorAll('h1,h2,h3,h4')].filter(h => lvl(h) <= L && h !== b);
  if (e.key === 'ArrowUp') { const prev = sibs.filter(h => h.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).pop(); if (prev && prev.tagName !== 'H1' && lvl(prev) === L) moveSection(b, prev); }
  else { const next = sibs.find(h => b.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING); if (next && lvl(next) === L) moveSection(b, sectionOf(next).at(-1).nextElementSibling); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && flyKind) { e.stopImmediatePropagation(); closeFly(); } });

/* ---------- line bookmarks ---------- */
// A bookmark is a zero-width anchor (<i class="bm-a">) at the start of a line, so it travels with
// the text. The gutter icon is drawn from the anchor's position: 30px left of the text column.
const bmMarks = $('#bmMarks'), bmGhost = $('#bmGhost');
bmGhost.insertAdjacentHTML('afterbegin', icon('bookmark', 16));
const BM_GAP = 30;
const toDocY = cy => cy - doc.getBoundingClientRect().top + doc.scrollTop;
const textLeftClient = () => page.getBoundingClientRect().left + parseFloat(getComputedStyle(page).paddingLeft);
// The line is the one holding the first character after the anchor. The anchor's own box is
// unreliable: a zero-width box at a wrap point can sit at the end of the previous line.
function anchorY(a) {
  const w = document.createTreeWalker(a.parentElement.closest(BLOCK) || page, NodeFilter.SHOW_TEXT);
  w.currentNode = a;
  let n; while ((n = w.nextNode()) && !n.data.trim());
  if (n) {
    let i = 0; while (/\s/.test(n.data[i])) i++;
    const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
    const rc = r.getClientRects()[0];
    if (rc) return toDocY((rc.top + rc.bottom) / 2);
  }
  return toDocY(a.getBoundingClientRect().top) - .4167 * parseFloat(getComputedStyle(a.parentElement).fontSize);
}
function lineAt(cy) {
  let pt = caretAt(textLeftClient() + 1, cy);
  if (pt && pt[0].nodeType === 1) {                 // e.g. the start of a comment span: use its first real character
    const el = pt[0], start = el.childNodes[pt[1]] || el;
    const w = document.createTreeWalker(el.closest(BLOCK) || el, NodeFilter.SHOW_TEXT);
    w.currentNode = start; let n = start.nodeType === 3 ? start : w.nextNode();
    while (n && !n.data.trim()) n = w.nextNode();
    pt = n ? [n, n.data.search(/\S/)] : null;
  }
  if (!pt || pt[0].nodeType !== 3) return null;
  const el = pt[0].parentElement;
  if (!page.contains(el) || !el.closest(BLOCK) || el.closest('.meta')) return null;
  const [n, o] = pt, r = document.createRange();
  if (o < n.length) { r.setStart(n, o); r.setEnd(n, o + 1); } else if (o > 0) { r.setStart(n, o - 1); r.setEnd(n, o); } else return null;
  const rs = r.getClientRects(), rect = rs[rs.length - 1];
  if (!rect || cy < rect.top - 8 || cy > rect.bottom + 8) return null;
  return { pt, y: toDocY((rect.top + rect.bottom) / 2) };
}
const bmOnLine = y => [...page.querySelectorAll('.bm-a')].find(a => Math.abs(anchorY(a) - y) < 6);
function drawBookmarks() {
  const x = textLeftClient() - doc.getBoundingClientRect().left - BM_GAP;
  bmMarks.innerHTML = [...page.querySelectorAll('.bm-a')].map((a, i) => {
    a.dataset.bm = 'b' + i;
    return `<button class="bm set" tabindex="-1" data-bm="b${i}" style="left:${x}px;top:${anchorY(a)}px">${icon('bookmark', 16)}<span class="tip">Remove bookmark</span></button>`;
  }).join('');
  bmGhost.style.left = x + 'px';
}
function addBookmark([n, o]) {
  if (!n.isConnected) return;
  const a = document.createElement('i'); a.className = 'bm-a'; a.contentEditable = 'false';
  const r = document.createRange(); r.setStart(n, o); r.collapse(true); r.insertNode(a);
  drawSbarMarks();
}
function removeBookmark(a) { const p = a.parentNode; a.remove(); p.normalize(); drawSbarMarks(); }
const hideGhost = () => { bmGhost.classList.remove('on', 'near'); bmGhost._pt = null; };
doc.addEventListener('mousemove', e => {
  if (e.buttons || mkDrag) return hideGhost();
  const tl = textLeftClient(), pr = page.getBoundingClientRect();
  if (e.clientX < tl - 50 || e.clientX > pr.right) return hideGhost();
  const L = lineAt(e.clientY);
  if (!L || bmOnLine(L.y)) return hideGhost();
  bmGhost._pt = L.pt; bmGhost.style.top = L.y + 'px';
  bmGhost.classList.add('on'); bmGhost.classList.toggle('near', e.clientX < tl);
});
doc.addEventListener('mouseleave', hideGhost);
page.addEventListener('keydown', hideGhost);
document.getElementById('bmLayer').addEventListener('mousedown', e => e.preventDefault());   // keep the caret where it was
document.getElementById('bmLayer').addEventListener('click', e => {
  const b = e.target.closest('.bm'); if (!b) return;
  if (b === bmGhost) { if (bmGhost._pt) addBookmark(bmGhost._pt); hideGhost(); }
  else { const a = page.querySelector(`.bm-a[data-bm="${b.dataset.bm}"]`); if (a) removeBookmark(a); }
});
// Ctrl Alt B (Settings › Shortcuts) toggles a bookmark on the caret's line
document.addEventListener('keydown', e => {
  if (!hitKey(e, 'Bookmark this line')) return;
  const s = window.getSelection(); if (!s.rangeCount || !page.contains(s.focusNode)) return;
  e.preventDefault();
  const rc = s.getRangeAt(0).getClientRects()[0]; if (!rc) return;
  const L = lineAt((rc.top + rc.bottom) / 2); if (!L) return;
  const ex = bmOnLine(L.y); ex ? removeBookmark(ex) : addBookmark(L.pt);
});

/* ---------- essay rail (custom scrollbar) ---------- */
const sbar = $('#sbar'), sbThumb = $('#sbThumb'), sbMarks = $('#sbMarks');
let sbTimer, drag = null;
const docY = el => el.getBoundingClientRect().top - doc.getBoundingClientRect().top + doc.scrollTop;
function updateSbar() {
  const H = sbar.clientHeight, sh = doc.scrollHeight, ch = doc.clientHeight;
  sbar.hidden = sh <= ch + 1;
  if (sbar.hidden) return;
  const th = Math.max(24, ch / sh * H);
  sbThumb.style.height = th + 'px';
  sbThumb.style.top = (doc.scrollTop / (sh - ch)) * (H - th) + 'px';
}
function drawSbarMarks() {
  const H = sbar.clientHeight, sh = doc.scrollHeight;
  const ticks = [...page.querySelectorAll('h2,h3,h4')].map(h =>
    `<button class="sb-tick ${h.tagName.toLowerCase()}" tabindex="-1" data-y="${docY(h)}" title="${esc(h.textContent.trim())}" style="top:${docY(h) / sh * H}px"></button>`);
  const dots = comments.filter(c => !c.resolved && anchorOf(c.id)).map(c =>
    `<button class="sb-dot" tabindex="-1" data-id="${c.id}" title="${PEOPLE[c.author].name}: ${esc(c.body.slice(0, 60))}" style="--c:${PEOPLE[c.author].color};top:${docY(anchorOf(c.id)) / sh * H}px"></button>`);
  const bms = [...page.querySelectorAll('.bm-a')].map(a =>
    `<button class="sb-bm" tabindex="-1" data-y="${anchorY(a)}" title="Bookmark" style="top:${anchorY(a) / sh * H}px">${icon('bookmark', 10)}</button>`);
  sbMarks.innerHTML = ticks.join('') + dots.join('') + bms.join('');
  drawBookmarks();
  updateDocNav();
  updateSbar();
}
// The marks are placed from the rail's height and the text's height, which are 0 while the editor is hidden (the app
// opens on the gallery). Redraw whenever either really changes size, e.g. the first time a file is shown.
{
  let sbRaf = 0, sbLast = '';
  new ResizeObserver(() => {
    const k = sbar.clientHeight + 'x' + page.offsetHeight;
    if (k === sbLast || !sbar.clientHeight) return;
    sbLast = k; cancelAnimationFrame(sbRaf); sbRaf = requestAnimationFrame(drawSbarMarks);
  }).observe(sbar);
}
function pokeSbar() { sbar.classList.add('active'); clearTimeout(sbTimer); sbTimer = setTimeout(() => { if (!drag) sbar.classList.remove('active'); }, 900); }
sbThumb.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  drag = { y: e.clientY, top: doc.scrollTop };
  sbThumb.classList.add('drag'); sbThumb.setPointerCapture(e.pointerId);
});
sbThumb.addEventListener('pointermove', e => {
  if (!drag) return;
  const H = sbar.clientHeight, th = sbThumb.offsetHeight, range = doc.scrollHeight - doc.clientHeight;
  doc.scrollTop = drag.top + (e.clientY - drag.y) * range / (H - th);
});
const endDrag = () => { if (!drag) return; drag = null; sbThumb.classList.remove('drag'); pokeSbar(); };
sbThumb.addEventListener('pointerup', endDrag);
sbThumb.addEventListener('pointercancel', endDrag);
sbar.addEventListener('pointerdown', e => {
  if (e.target === sbThumb) return;
  const smooth = window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
  const t = e.target.closest('.sb-tick,.sb-dot,.sb-bm');
  if (t && t.classList.contains('sb-dot')) {
    const c = comments.find(x => x.id === t.dataset.id);
    doc.scrollTo({ top: docY(anchorOf(t.dataset.id)) - doc.clientHeight / 3, behavior: smooth });
    if (c) { selected = c.id; render(); }
    return;
  }
  const top = t ? +t.dataset.y - (t.classList.contains('sb-bm') ? doc.clientHeight / 3 : 24) : (e.clientY - sbar.getBoundingClientRect().top) / sbar.clientHeight * doc.scrollHeight - doc.clientHeight / 2;
  doc.scrollTo({ top, behavior: smooth });
});

doc.addEventListener('scroll', () => { layout(); updateSbar(); pokeSbar(); selmenu.hidden = true; if (!typing) showTrail(); }, { passive: true });
page.addEventListener('input', () => {
  onEdit();
  typing = true;
  if (trailState !== 'hidden') setTrail('typing');
  clearTimeout(hideTimer); clearTimeout(pauseTimer);
  pauseTimer = setTimeout(() => { typing = false; showTrail(); }, 1500);
  layout();
  list.querySelectorAll('.thread[data-id]').forEach(th => {
    const c = comments.find(x => x.id === th.dataset.id); if (!c || c.resolved) return;
    const ob = th.querySelector('.orig[data-act]'); if (!ob) return;
    const changed = cmText(c.id) !== c.original;
    if (changed !== !!ob.querySelector('.cdot,.chg')) { ob.outerHTML = origBlock(c); layout(); }
  });
});

/* =====================================================================
   Header with the file menu, find & replace, command palette, projects, sources, version history,
   save as / export, focus mode, word goal.
   ===================================================================== */
const toastEl = $('#toast'), modal = $('#modal');
let toastT;
// toast(msg) informs; toast(msg, fn) also offers Undo: it stays 6s, and Ctrl Z while it shows does the same as the button
// toast(msg, fn, label): a different action than Undo (Show in folder…); Ctrl Z doesn't run it
let toastUndo = null, toastIsUndo = false;
function toast(msg, undo, label) {
  toastEl.textContent = msg; toastUndo = undo || null; toastIsUndo = !!undo && !label;
  if (undo) { const b = document.createElement('button'); b.className = 'tundo'; b.textContent = label || 'Undo'; toastEl.append(b); }
  toastEl.classList.toggle('act', !!undo); toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(hideToast, undo ? 6000 : 2400);
}
function hideToast() { toastEl.classList.remove('on'); toastUndo = null; }
function runUndo() { const f = toastUndo; if (!f) return false; hideToast(); f(); return true; }
toastEl.addEventListener('mousedown', e => e.preventDefault());   // keep the caret where it was
toastEl.addEventListener('click', e => { if (e.target.closest('.tundo')) runUndo(); });
document.addEventListener('keydown', e => {
  if (!toastUndo || !toastIsUndo || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
  if (document.activeElement === page) return;   // typing in the page: Ctrl Z stays the text's own undo
  e.preventDefault(); runUndo();
}, true);
$('.gmain').addEventListener('scroll', e => e.target.classList.toggle('scrolled', e.target.scrollTop > 2), { passive: true });
$('#bgrid').addEventListener('scroll', e => $('#board .bhead').classList.toggle('scrolled', e.target.scrollTop > 2), { passive: true });

// Window controls drive the real window (desktop.js)
const D = window.DESKTOP?.native ? window.DESKTOP : null;
// In focus mode the window is full screen, so its restore button leaves focus mode instead
const toggleMax = () => D && (app.classList.contains('focus') ? toggleFocus(false) : D.toggleMaximize());
$('#winctl').addEventListener('click', e => {
  const b = e.target.closest('[data-win]'); if (!b || !D) return;
  if (b.dataset.win === 'max') toggleMax();
  else b.dataset.win === 'min' ? D.minimize() : D.close();
});
// Empty header space acts as the title bar: drag moves the window, double-click maximizes
const TITLE_AREAS = '.chead,.bhead,.ghead,.ehead,.tabs,.eacts,.rail,.rbrand,.gside,.nhead';
$('#app').addEventListener('dblclick', e => { if (e.target.matches(TITLE_AREAS)) toggleMax(); });
if (D) $('#app').addEventListener('mousedown', e => {
  if (e.button === 0 && e.detail === 1 && e.target.matches(TITLE_AREAS)) D.startDrag();
});
const srcBtn = $('[data-doc="sources"]'), histBtn = $('[data-doc="history"]');
const docTitle = () => $('#docTitle').textContent;

/* --- rows in the flyouts --- */
function handleFlyRow(r) {
  if (r.dataset.new) {
    const k = r.dataset.new; closeFly();
    if (k === 'file') fileAction('new');
    else if (k === 'open') pickImport();
    else if (k === 'source') { showBib(); openAddSource(); }
    else if (k === 'bib') showBib();
    else if (k === 'version') openSaveVersion();
    else if (k === 'compare') showCompare();
    return true;
  }
  if (r.dataset.src) {
    if (citeMode) insertCite(r.dataset.src);
    else { closeFly(); showBib(r.dataset.src); return true; }
    closeFly(); return true;
  }
  if (r.dataset.ver) { const id = curFileId(), v = r.dataset.ver; closeFly(); showCompare(v === 'cur' ? {} : { a: `v|${id}|${v}`, b: 'c|' + id }); return true; }
  return false;
}

/* --- citations --- */
function openCite() {
  const s = window.getSelection();
  const r = s.rangeCount && page.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : (savedRange && savedRange.cloneRange());
  if (!r) { toast('Put the cursor where the citation goes'); return; }
  r.collapse(false); citeRange = r; selmenu.hidden = true;
  closeFly(); openFly('sources', srcBtn); citeMode = true; fillFlyout();
}
function insertCite(id) {
  const src = SOURCES.find(s => s.id === id); if (!src || !citeRange) return;
  const c = document.createElement('span');
  c.className = 'cite'; c.contentEditable = 'false'; c.dataset.src = id; c.dataset.label = citeLabel(src);
  citeRange.insertNode(c); citeRange = null;
  if (replaceChip) { replaceChip.remove(); replaceChip = null; }   // "Change source…" from the right-click menu
  window.getSelection().removeAllRanges();
  updateDocNav(); onEdit(); toast(`Cited ${citeLabel(src)}`);
}
// A citation chip opens its source in the bibliography.
page.addEventListener('click', e => { const c = e.target.closest('.cite'); if (c) { closeFly(); showBib(c.dataset.src); } });

/* --- file menu --- */
// Two header menus: the project name (New file, Open, All projects) and the file name (this file only).
const fileBtn = $('#fileBtn'), fileMenu = $('#fileMenu'), crumbBtn = $('#crumbBtn'), projMenu = $('#projMenu');
function setMenu(menu, btn, open) {
  menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
  if (open) { closeFly(); menu.style.left = btn.offsetLeft + 'px'; }
}
function toggleFileMenu(open) {   // with no argument, toggles the file menu; false closes both
  if (open === false) { setMenu(fileMenu, fileBtn, false); setMenu(projMenu, crumbBtn, false); return; }
  setMenu(projMenu, crumbBtn, false); setMenu(fileMenu, fileBtn, open ?? fileMenu.hidden);
}
fileBtn.addEventListener('click', () => toggleFileMenu());
crumbBtn.addEventListener('click', () => { const open = projMenu.hidden; setMenu(fileMenu, fileBtn, false); setMenu(projMenu, crumbBtn, open); });
[fileMenu, projMenu].forEach(m => m.addEventListener('click', e => { const b = e.target.closest('[data-file]'); if (!b) return; toggleFileMenu(false); fileAction(b.dataset.file); }));
document.addEventListener('mousedown', e => { if ((!fileMenu.hidden || !projMenu.hidden) && !e.target.closest('#fileMenu,#fileBtn,#projMenu,#crumbBtn,.tab.on')) toggleFileMenu(false); });
function fileAction(k) {
  if (k === 'new') openNewProject();
  else if (k === 'open') openPalette('open');
  else if (k === 'sprint') openSprint();
  else if (k === 'rename') startRename();
  else if (k === 'duplicate') duplicateFile(curFileId());
  else if (k === 'saveas') saveAsFile(curFileId());
  else if (k === 'moveto') moveToFile(curFileId());
  else if (k === 'export') showExport();
  else if (k === 'gallery') showGallery();
  else if (k === 'print') printDoc();
  else if (k === 'history') { closeFly(); openFly('history', histBtn); }
  else if (k === 'savever') openSaveVersion();
  else if (k === 'compare') showCompare();
  else if (k === 'settings') openFileSettings();
  else if (k === 'trash') galTrash([TABS.active === 'main' ? mainName() : TABS.active], true);
}
/* --- projects gallery (start screen) --- */
const gallery = $('#gallery');
let galleryQ = '';
const LINES = [[92, 100, 84, 96, 70], [100, 88, 95, 60], [96, 100, 78, 90, 55], [88, 100, 92]];
// Sections: "Pinned" (always first) and "Projects" (anything not filed) are built in; the user adds their own
// folder-like sections, and every section but Pinned, Projects too, can be put in any order. A project lives in one section at a time.
const GAL = {
  sections: [{ id: 'pinned', name: 'Pinned', fixed: true }],
  of: { 'The Case for Writing Slowly': 'pinned' },
  names: {}, trash: new Set(), gone: new Set(), collapsed: new Set(), sel: new Set(), selMode: false, nextSec: 1, sort: { k: 'edited', dir: -1 },
  trashAt: {},   // when each project went to Trash (ms): it's deleted for good 30 days later
  order: [],     // the order projects were dragged into (keys); a project not in it (a new one) comes first
  view: 'home'   // 'home' = sections + projects; 'trash' = the Trash view (restore or delete for good)
};
if (BW && BW.gallery) {   // saved sections, which section each project is in, names, trash
  const g = BW.gallery;
  Object.assign(GAL, { sections: g.sections || GAL.sections, of: g.of || {}, names: g.names || {}, nextSec: g.nextSec || GAL.nextSec, sort: g.sort || GAL.sort, trashAt: g.trashAt || {}, order: g.order || [] });
  ['trash', 'gone', 'collapsed'].forEach(k => { GAL[k] = new Set(g[k] || []); });
}
DROPPED_SAMPLES.forEach(k => { delete GAL.of[k]; delete GAL.names[k]; GAL.trash.delete(k); GAL.gone.delete(k); });
// the prototype's sample section goes too, if nothing real was filed in it
if (DROPPED_SAMPLES.length) GAL.sections = GAL.sections.filter(s => !(s.id === 'g1' && s.name === 'Craft essays' && !Object.values(GAL.of).includes('g1')));
// Projects keeps its place in the order like any section (id ''); saves from before it could move had it last
GAL.sections = [GAL.sections.find(s => s.id === 'pinned') || { id: 'pinned', name: 'Pinned', fixed: true }, ...GAL.sections.filter(s => s.id !== 'pinned')];
if (!GAL.sections.some(s => s.id === '')) GAL.sections.push({ id: '', name: 'Projects', fixed: true });
const TRASH_DAYS = 30;
const galName = it => GAL.names[it.key] || it.key;
const galleryItems = () => {
  const ix = new Map(GAL.order.map((k, i) => [k, i])), items = allGalleryItems().filter(it => !GAL.trash.has(it.key));
  return items.map((it, n) => [it, n]).sort(([a, n], [b, m]) => (ix.has(a.key) ? ix.get(a.key) : -1) - (ix.has(b.key) ? ix.get(b.key) : -1) || n - m).map(([it]) => it);
};
function allGalleryItems() {
  const items = singleProjects().map(p => ({ key: p.name, cover: GAL.names[p.name] || p.name, color: statusColor(p.status), st: p.status ? p.status[1] : '', stName: p.status ? p.status[0] : '', meta: [p.words ? fmt(p.words) + ' words' : '', p.edited].filter(Boolean).join(' · ') }))
  return items.filter(it => !GAL.gone.has(it.key));
}
function renderGallery() {
  const q = galleryQ.trim().toLowerCase(), m = s => !q || s.toLowerCase().includes(q);
  const inTrash = GAL.view === 'trash';
  gallery.classList.toggle('at-trash', inTrash);
  gallery.classList.toggle('at-flat', GAL.view === 'all');
  // the title and how many projects it holds, as Notes shows its count
  const gn = inTrash ? GAL.trash.size : allGalleryItems().filter(it => !GAL.trash.has(it.key)).length;
  $('.ghead h1').innerHTML = `${{ trash: 'Trash', all: 'All projects' }[GAL.view] || 'Projects'} <span class="count">${gn}</span>`;
  if (inTrash) { renderTrash(m); return; }
  $('#gEmpty').hidden = true;
  if (GAL.view === 'all') { renderAllProjects(m); return; }
  $('#gEmpty').hidden = true;
  // the New project card always stays first, whatever the search
  const newCard = `<button class="card" data-gnew><span class="cover newc">${icon('plus', 20)}New project</span></button>`;
  const shown = galleryItems().filter(it => m(`${galName(it)} ${it.cover} ${it.extra || ''}`));
  let n = 0;
  const card = it => `<button class="card${GAL.sel.has(it.key) ? ' picked' : ''}" data-proj="${esc(it.key)}" style="--p:${it.color}${it.st ? `;--st:${it.st}` : ''}"${it.stName ? ` data-status="${it.stName}"` : ''}>
      ${GAL.selMode ? `<span class="gchk">${GAL.sel.has(it.key) ? icon('check', 12) : ''}</span>` : ''}
      <span class="cover"><span class="sheet"><span class="st">${esc(it.cover)}</span>${LINES[n++ % LINES.length].map(w => `<span class="ln" style="width:${w}%"></span>`).join('')}</span></span>
      <span class="cmeta"><span class="n"><i${it.stName ? ` title="${it.stName}"` : ''}></i><span class="nt">${esc(galName(it))}</span></span><span class="s">${esc(it.meta)}</span></span></button>`;
  const secs = GAL.sections;
  let first = true;   // the New project card goes in whichever section comes first
  $('#ggrid').innerHTML = secs.map(sec => {
    const mine = shown.filter(it => (GAL.sections.some(s => s.id === GAL.of[it.key]) ? GAL.of[it.key] : '') === sec.id);
    const pinned = sec.id === 'pinned';
    if (!mine.length && !pinned && (q || sec.id === '')) return '';      // hide empty sections while searching, and an empty "Projects"
    const col = GAL.collapsed.has(sec.id), lead = first; first = false;
    const hint = !mine.length ? `<div class="gempty">${pinned ? 'Right-click a project and choose Pin to keep it here.' : 'Empty. Right-click a project and choose Move to.'}</div>` : '';
    return `<section class="gsect${col ? ' col' : ''}" data-sec="${sec.id}">
      <div class="gsech" data-sec="${sec.id}"><span class="tg">${icon('chevron', 14)}</span><span class="gi">${icon(pinned ? 'pin' : 'folder', 15)}</span>
        <span class="gsn">${esc(sec.name)}</span><span class="gsc">${mine.length}</span>
        ${sec.fixed ? '' : `<button class="lbtn" data-secmenu aria-label="Section options" aria-expanded="false">${icon('dots', 14)}</button>`}</div>
      ${col ? '' : `<div class="ggrid">${lead ? newCard : ''}${mine.map(card).join('')}${hint}</div>`}</section>`;
  }).join('');
  if (q.length >= 2) $('#ggrid').insertAdjacentHTML('beforeend', fileHitsHTML(galleryQ.trim()));
  drawSelBar();
}
// Search inside files: the gallery search also looks through every project's text and lists the matching
// lines under the cards ("In your files"). A line opens that file with Find already on that match.
function fileHTMLOf(key) {
  const id = key === mainName() ? 'main' : key;
  if (TABS.active === id || (id === 'main' && !TABS.active)) return page.innerHTML;
  const t = tabOf(id) || TABS.cache[id];
  return t?.html ?? (id === 'main' ? page.innerHTML : docHTML(key));
}
function fileHits(key, q) {
  const box = document.createElement('div'); box.innerHTML = fileHTMLOf(key);
  box.querySelectorAll('.meta,.fnotes').forEach(n => n.remove());
  const ql = q.toLowerCase(), hits = []; let n = 0;
  [...box.children].forEach(b => {
    const t = b.textContent.replace(/\s+/g, ' '), tl = t.toLowerCase(); let i = tl.indexOf(ql);
    while (i > -1) { hits.push({ t, i, n: n++ }); i = tl.indexOf(ql, i + ql.length); }
  });
  return hits;
}
function hitSnippet({ t, i }, len) {
  let a = Math.max(0, i - 42), b = Math.min(t.length, i + len + 90);
  if (a > 0) a = t.indexOf(' ', a) + 1 || a;
  if (b < t.length) b = t.lastIndexOf(' ', b) > i + len ? t.lastIndexOf(' ', b) : b;
  return `${a > 0 ? '…' : ''}${esc(t.slice(a, i))}<mark>${esc(t.slice(i, i + len))}</mark>${esc(t.slice(i + len, b))}${b < t.length ? '…' : ''}`;
}
function fileHitsHTML(q) {
  const files = galleryItems().map(it => ({ it, hits: fileHits(it.key, q) })).filter(f => f.hits.length);
  const total = files.reduce((s, f) => s + f.hits.length, 0);
  const body = files.map(({ it, hits }) => `<div class="fhfile" style="--p:${it.color}">
      <button class="fhname" data-fhit="${esc(it.key)}" data-i="0"><i></i><span class="nt">${esc(galName(it))}</span><span class="gsc">${hits.length} ${hits.length === 1 ? 'match' : 'matches'}</span></button>
      ${hits.slice(0, 3).map(h => `<button class="fhline" data-fhit="${esc(it.key)}" data-i="${h.n}">${hitSnippet(h, q.length)}</button>`).join('')}
      ${hits.length > 3 ? `<button class="fhmore" data-fhit="${esc(it.key)}" data-i="3">${hits.length - 3} more in this file</button>` : ''}</div>`).join('');
  return `<section class="gsect fhits"><div class="gsech nocol"><span class="gi">${icon('search', 15)}</span><span class="gsn">In your files</span><span class="gsc">${total ? `${total} ${total === 1 ? 'match' : 'matches'}` : ''}</span></div>
    ${body || `<p class="fhnone">No file contains “${esc(q)}”.</p>`}</section>`;
}
gallery.addEventListener('click', e => {
  const b = e.target.closest('[data-fhit]'); if (!b) return;
  e.stopPropagation();
  const q = galleryQ.trim(), i = +b.dataset.i;
  openProject(b.dataset.fhit);
  closeFly(); findbar.hidden = false; fq.value = q; fi = i; runFind(true);
}, true);
// Trash: newest first; each card restores or deletes for good. Nothing opens from here.
function renderTrash(m) {
  const all = allGalleryItems(), items = [...GAL.trash].reverse().map(k => all.find(it => it.key === k)).filter(it => it && m(`${galName(it)} ${it.cover}`));
  let n = 0;
  $('#ggrid').innerHTML = `<p class="gtnote">${GAL.trash.size ? 'Projects here are deleted for good after 30 days.' : ''}</p>
    <div class="ggrid">${items.map(it => `<div class="card tcard" data-tproj="${esc(it.key)}" style="--p:${it.color}">
      <span class="cover"><span class="sheet"><span class="st">${esc(it.cover)}</span>${LINES[n++ % LINES.length].map(w => `<span class="ln" style="width:${w}%"></span>`).join('')}</span></span>
      <span class="cmeta"><span class="n"><i></i><span class="nt">${esc(galName(it))}</span></span><span class="s">${GAL.trashAt[it.key] ? `Deleted ${editedLabel(GAL.trashAt[it.key]).replace(/^Just now$/, 'just now').replace(/^Today, /, 'today, ')}` : 'In Trash'}</span></span>
      <span class="tact"><button class="sbtn" data-trestore>${icon('reopen', 13)}Restore</button><button class="lbtn danger" data-tgone aria-label="Delete forever" title="Delete forever">${icon('trash', 14)}</button></span></div>`).join('')
    || `<div class="gempty">${GAL.trash.size ? 'Nothing in Trash matches.' : 'Trash is empty.'}</div>`}</div>`;
  $('#gEmpty').hidden = !GAL.trash.size;
  gselbar.hidden = true;
}
// All projects: one flat list you can sort (name, section, words, last edited); a row opens the project
const parseWhen = s => {
  const t = new Date(); t.setHours(12, 0, 0, 0);
  if (/now|min ago|today/i.test(s)) return Date.now();
  if (/yesterday/i.test(s)) return +t - 864e5;
  const d = new Date(`${s.replace(/^Edited\s+/i, '')}, ${t.getFullYear()} 12:00`); if (isNaN(d)) return 0;
  if (d > t) d.setFullYear(d.getFullYear() - 1); return +d;
};
function renderAllProjects(m) {
  const secName = k => (GAL.sections.find(s => s.id === GAL.of[k]) || { name: 'Projects' }).name;
  const items = singleProjects().filter(p => !GAL.trash.has(p.name) && !GAL.gone.has(p.name)).map(p => ({ k: p.name, name: GAL.names[p.name] || p.name, color: statusColor(p.status), sec: secName(p.name), words: p.words || 0, edited: p.edited, at: p.at || parseWhen(p.edited) }))
    .filter(it => m(`${it.name} ${it.sec}`));
  const { k, dir } = GAL.sort, val = it => k === 'edited' ? it.at : k === 'words' ? it.words : it[k].toLowerCase();
  items.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);
  const th = (key, l) => `<button class="gath${k === key ? ' on' : ''}" data-gsort="${key}">${l}${k === key ? icon(dir > 0 ? 'chevup' : 'chevdown', 12) : ''}</button>`;
  $('#ggrid').innerHTML = `<div class="galist"><div class="garow gahead">${th('name', 'Name')}${th('sec', 'Section')}${th('words', 'Words')}${th('edited', 'Edited')}</div>
    ${items.map(it => `<button class="garow" data-proj="${esc(it.k)}" style="--p:${it.color}"><span class="gan"><i></i>${esc(it.name)}</span><span class="gas">${esc(it.sec)}</span><span class="gaw">${it.words ? fmt(it.words) : '–'}</span><span class="gae">${esc(it.edited.replace(/^Edited\s+/i, ''))}</span></button>`).join('')
    || '<div class="gempty flat">No projects match.</div>'}</div>`;
  gselbar.hidden = true;
}
gallery.addEventListener('click', e => {
  const s = e.target.closest('[data-gsort]');
  if (s) { const k = s.dataset.gsort; GAL.sort = { k, dir: GAL.sort.k === k ? -GAL.sort.dir : (k === 'name' || k === 'sec' ? 1 : -1) }; renderGallery(); return; }
}, true);
const GAL_VIEWS = { home: 'Recent', all: 'All projects', trash: 'Trash' };   // notes live in each file now, on its own wall
// the logo at the top of the gallery's sidebar: back to Recent, from All projects or Trash
gallery.querySelector('.gbrand')?.addEventListener('click', () => setGalView('home'));
function setGalView(v) {
  GAL.view = v; GAL.selMode = false; GAL.sel.clear(); closeGctx();
  gallery.querySelectorAll('.gnav button').forEach(b => b.toggleAttribute('aria-current', b.getAttribute('aria-label') === GAL_VIEWS[v]));
  renderGallery(); gallery.querySelector('.gmain').scrollTop = 0;
}
// A project in Trash doesn't open as it is (from the gallery's Trash, File Explorer, a link): restoring it comes first.
// With nothing else open, the gallery stays behind the question, so Cancel leaves you where you were.
function trashedAsk(name) {
  const shown = GAL.names[name] || name;
  if (gallery.hidden && !TABS.list.length) showGallery();
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc" role="dialog" aria-modal="true" aria-label="${esc(shown)} is in Trash">
    <h3>“${esc(shown)}” is in Trash</h3>
    <p class="gdhint">Restore it to open and edit it. It goes back to where it was in the gallery.</p>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-trashopen>Restore and open</button></div></div></div>`;
  const go = modal.querySelector('[data-trashopen]');
  go.onclick = () => { GAL.trash.delete(name); delete GAL.trashAt[name]; closeModal(); toast(`Restored “${shown}”`); openProject(name); };
  go.focus();
}
function galRestore(keys) {
  keys.forEach(k => { GAL.trash.delete(k); delete GAL.trashAt[k]; });
  toast(keys.length > 1 ? `Restored ${keys.length} projects` : `Restored “${GAL.names[keys[0]] || keys[0]}”`);
  renderGallery();
}
// Deleting for good always asks first, and says it can't be undone
function confirmGone(keys) {
  const one = keys.length === 1, name = one ? (GAL.names[keys[0]] || keys[0]) : '';
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Delete forever">
    <h3>${one ? `Delete “${esc(name)}” forever?` : `Delete ${keys.length} projects forever?`}</h3>
    <p class="dsub">${one ? 'The project, its notes and its version history' : 'These projects, their notes and their version history'} will be deleted. This can’t be undone.</p>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post danger" data-gone>Delete forever</button></div></div></div>`;
  modal.querySelector('[data-gone]').addEventListener('click', () => {
    goneForGood(keys);
    closeModal(); renderGallery(); toast(one ? `Deleted “${name}”` : `Deleted ${keys.length} projects`);
  });
  modal.querySelector('[data-close]').focus();
}
// Deleting for good: the file, its version history and everything kept about it go, in the app and on disk.
// (The projects folder's daily backup still holds a copy for a while, as a last resort.)
// The main file is the one the page always holds; it's emptied and stays hidden instead of being removed.
function goneForGood(keys) {
  keys.forEach(k => {
    const id = fidOf(k);
    GAL.trash.delete(k); delete GAL.trashAt[k]; delete GAL.of[k]; delete GAL.names[k];
    if (id === 'main') {
      GAL.gone.add(k);
      const blank = docHTML(k, true);
      if (!TABS.active) { page.innerHTML = blank; TABS.onPage = 'main'; } else if (TABS.cache.main) TABS.cache.main.html = blank;
      VERS.main = []; window.PERSIST?.forget('main', { keepText: true });
    } else {
      const i = TABS.list.findIndex(t => t.id === id); if (i > -1) TABS.list.splice(i, 1);
      delete TABS.cache[id]; delete FILESET[id]; delete FILEDATA[id]; delete FILEPEOPLE[id];
      window.PERSIST?.forget(id);
    }
    delete VERS[id]; delete VLAST[id]; delete VOPEN[id]; delete FILEAT[id];
    PROJECTS.forEach(p => { p.docs = p.docs.filter(d => d.cur ? id !== 'main' : d.t !== id); });
    PROJECTS.splice(0, PROJECTS.length, ...PROJECTS.filter(p => p.docs.length));
  });
}
// Trash keeps a project for 30 days, then deletes it for good (checked at start)
function purgeTrash() {
  const old = [...GAL.trash].filter(k => GAL.trashAt[k] && Date.now() - GAL.trashAt[k] > TRASH_DAYS * 864e5);
  if (old.length) goneForGood(old);
  [...GAL.trash].forEach(k => { if (!GAL.trashAt[k]) GAL.trashAt[k] = Date.now(); });   // trashed before dates were kept: the 30 days start now
}
function showGallery() {
  closeFly(); closeFind(); closeModal(); toggleFileMenu(false); hideBib(); hideStats(); hideExport();
  GAL.view = 'home'; gallery.querySelectorAll('.gnav button').forEach(b => b.toggleAttribute('aria-current', b.getAttribute('aria-label') === 'Recent'));
  if (!board.hidden) { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; }
  pauseFocus(); focusAway = false;   // leaving the file: its focus session is over
  app.classList.add('at-gallery'); gallery.hidden = false; renderGallery();
}
// A project card opens the project's overview; a recent-file row goes straight to that file.
// v3 sample data: every file from the v2 projects becomes a project of its own
const singleProjects = () => PROJECTS.flatMap(p => p.docs.map(d => {
  const id = d.cur ? 'main' : d.t, at = FILEAT[id] || 0;
  return { name: d.cur ? mainName() : d.t, cur: d.cur, at,
    edited: at ? 'Edited ' + editedLabel(at).replace(/^Just now$/, 'just now') : BW ? '' : d.when || '', words: d.cur ? mainWords() : fileWords(id, d),
    status: fileStatus(id) };
}));
// a project's colour wherever one shows (gallery, All projects, search, tabs): its status's, grey without one
const statusColor = st => (st && st[1]) || 'var(--muted)';
// a file's status (the tag above its title: Idea, Draft, Revising…): read from the page for the file on it, else from
// its saved text (remembered per text, so the gallery doesn't parse every file on every redraw)
const statusText = new WeakMap();
function fileStatus(id) {
  if (id === TABS.onPage) return statusOf(page.querySelector(':scope > .meta')?.textContent);
  const t = tabOf(id) || TABS.cache[id]; if (!t || t.html == null) return null;
  let s = statusText.get(t);
  if (!s || s.html !== t.html) { const m = /<div[^>]*class="[^"]*\bmeta\b[^"]*"[^>]*>([^<]*)</.exec(t.html); s = { html: t.html, text: m ? m[1] : '' }; statusText.set(t, s); }
  return statusOf(s.text);
}
// a file's word count: the open tab's own count, else counted from its saved text
function fileWords(id, d) {
  const t = tabOf(id) || TABS.cache[id];
  if (id === TABS.active) return countWords();
  if (t && t.words != null) return t.words;
  if (t && t.html != null) return (t.words = htmlWords(t.html));
  return d.words || 0;
}

/* --- v4: tabs. Each open project (one file) is a tab; the page swaps its contents when you switch. --- */
const TABS = { list: [], active: null, cache: {} };   // list: {id, title}; cache keeps a closed tab's text
if (BOOT && BOOT.files) Object.entries(BOOT.files).forEach(([id, html]) => {   // every other saved file waits in the cache until opened
  if (id === 'main') return;
  const m = (BW.fileMeta || {})[id] || {};
  TABS.cache[id] = { id, title: m.title || id, html };
});
const tabOf = id => TABS.list.find(t => t.id === id);
const awayMain = () => TABS.active !== 'main' && (tabOf('main') || TABS.cache.main);   // the page holds another file
const mainName = () => awayMain() ? awayMain().title : docTitle();
const mainWords = () => awayMain() ? awayMain().words : countWords();
// A new file: its title and an empty first paragraph. (A file with no saved text opens like this too.)
function docHTML(title) {
  return `<div class="meta" contenteditable="false">Draft</div><h1>${esc(title)}</h1><p class="tnew"></p>`;
}
// Which file the page (and the title above it) holds right now. Saving and stashing trust the page only for this
// file, so a tab switch that went wrong halfway can never write one file's text or title into another.
TABS.onPage = 'main';
function stashTab() {   // remember the active tab's text before the page changes
  const t = tabOf(TABS.active); if (!t || TABS.onPage !== t.id) return;
  Object.assign(t, { html: page.innerHTML, title: docTitle(), base: baseline, scroll: doc.scrollTop, words: countWords() });
  saveVersion(t.id, null, t.html);   // leaving a file takes an automatic version, if its text changed
}
function switchTab(id) {
  const t = tabOf(id); if (!t) return;
  if (id !== TABS.active && typeof RV !== 'undefined' && RV) { toast('Finish the review first'); return; }
  if (id !== TABS.active) {
    if (typeof histFlush === 'function') histFlush();   // last keystrokes belong to the file being left
    stashTab(); TABS.active = id;
    // The text, its title and the tab change together. Everything else redraws around them, each part on its own,
    // so one that fails (and says so in the console) can't leave the page on one file and the title on another.
    const step = (what, f) => { try { f(); } catch (e) { console.error(`Opening “${t.title}”: ${what} failed`, e); } };
    step('its comments, notes and sources', () => swapFileData(id));
    step('closing panels', () => { closeFly(); closeFind(); toggleFileMenu(false); selmenu.hidden = true; selected = null; composer = null; editing = null; });
    page.innerHTML = t.html ?? docHTML(t.title, t.blank); TABS.onPage = id;
    $('#docTitle').textContent = t.title;
    baseline = t.base ?? countWords();
    step('version bookkeeping', () => { if (!(id in VLAST)) VLAST[id] = sig(page.innerHTML); noteOpening(id, page.innerHTML); });
    step('its settings', applySettings);   // this file's own goal, language and citation style
    step('redrawing', () => { render(); updateWords(); updateDocNav(); });
    doc.scrollTop = t.scroll || 0;
    step('undo history', () => { if (typeof histReset === 'function') histReset(); });   // the history now follows this file
    step('word completion', feedCompletion);
  }
  renderTabs();
}
// Word completion also offers the long words of your other files
function feedCompletion() {
  const cur = TABS.active || 'main', texts = [];
  for (const t of [...TABS.list, ...Object.values(TABS.cache)]) if (t && t.id !== cur && t.html) texts.push(cleanBox(t.html).textContent);
  if (cur !== 'main' && !tabOf('main') && !TABS.cache.main) texts.push(page.textContent);
  ED.complete.setOthers(texts);
}
setTimeout(() => { try { feedCompletion(); } catch (e) { console.warn(e); } }, 1500);
function openTab(name, blank) {
  const id = name === mainName() ? 'main' : name;
  // a file that couldn't be found or read at start stays closed (and untouched) until it's back
  if (GAL.trash.has(name) && !tabOf(id)) { trashedAsk(name); return; }
  if (BOOT && BOOT.missing && BOOT.missing[id]) { toast(`“${name}” isn’t available: ${/^missing/.test(BOOT.missing[id]) ? 'it wasn’t found where it was saved' : BOOT.missing[id]}`); return; }
  if (!tabOf(id)) {
    const t = TABS.cache[id] || { id, title: GAL.names[name] || name, blank };
    const at = TABS.list.indexOf(tabOf(TABS.active));
    TABS.list.splice(at < 0 ? TABS.list.length : at + 1, 0, t);
  }
  switchTab(id);
}
function closeTab(id) {
  const i = TABS.list.findIndex(t => t.id === id); if (i < 0) return;
  if (id === TABS.active) stashTab();
  TABS.cache[id] = TABS.list[i]; TABS.list.splice(i, 1);
  if (id === TABS.active) {
    const next = TABS.list[i] || TABS.list[i - 1];
    if (next) { TABS.active = null; switchTab(next.id); }
    else { TABS.active = null; showGallery(); }   // last tab closed: back to the projects
    // keep the page holding the main file whenever it is closed, so v3 / v2 still find it
  }
  renderTabs();
}
// a tab's dot: the file's status colour (its tag), as on its gallery card; grey without one
const tabDot = t => statusColor(fileStatus(t.id));
function renderTabs() {
  const el = $('#tabs'); if (!el) return;
  el.innerHTML = TABS.list.map(t => {
    const on = t.id === TABS.active, title = on ? docTitle() : t.title;
    return `<div class="tab${on ? ' on' : ''}" role="tab" aria-selected="${on}" draggable="true" data-tab="${esc(t.id)}" style="--p:${tabDot(t)}" title="${esc(title)}">
      <i></i><span class="tt">${esc(title)}</span><span class="tch">${icon('chevron', 13)}</span>
      <button class="tx" data-tclose aria-label="Close ${esc(title)}">${icon('x', 12)}</button></div>`;
  }).join('');
  requestAnimationFrame(() => { tabsOverflow(); const on = el.querySelector('.tab.on'); if (on) revealTab(on); });
}
// overflow: keep the active tab in view, fade whichever edge hides tabs, and show the list button only when something is hidden
function revealTab(t) {
  const el = $('#tabs'), l = t.offsetLeft - el.offsetLeft, pad = 28;
  if (l < el.scrollLeft + pad) el.scrollLeft = l - pad;
  else if (l + t.offsetWidth > el.scrollLeft + el.clientWidth - pad) el.scrollLeft = l + t.offsetWidth - el.clientWidth + pad;
}
function tabsOverflow() {
  const el = $('#tabs'), b = $('#tabList'); if (!el || !b) return;
  const over = el.scrollWidth > el.clientWidth + 1;
  el.classList.toggle('fl', over && el.scrollLeft > 2);
  el.classList.toggle('fr', over && el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  b.hidden = !over; if (!over) $('#tlistm').hidden = true;
  b.innerHTML = `${TABS.list.length}${icon('chevron', 12)}`;
}
function tabListMenu(open) {
  const m = $('#tlistm'), b = $('#tabList');
  open = open ?? m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', String(open));
  if (!open) return;
  toggleFileMenu(false); $('#tctx').hidden = true;
  m.innerHTML = `<div class="ctxh">Open files · ${TABS.list.length}</div>` + TABS.list.map(t => {
    const on = t.id === TABS.active, title = on ? docTitle() : t.title;
    return `<button class="mi${on ? ' on' : ''}" role="menuitem" data-tl="${esc(t.id)}" style="--p:${tabDot(t)}"><i></i><span class="l">${esc(title)}</span>${on ? icon('check', 13) : ''}</button>`;
  }).join('');
  m.style.left = Math.max(0, b.offsetLeft + b.offsetWidth - m.offsetWidth) + 'px';
}
$('#tabList').addEventListener('click', () => tabListMenu());
$('#tlistm').addEventListener('click', e => { const r = e.target.closest('[data-tl]'); if (!r) return; tabListMenu(false); switchTab(r.dataset.tl); });
document.addEventListener('mousedown', e => { if (!$('#tlistm').hidden && !e.target.closest('#tlistm,#tabList')) tabListMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#tlistm').hidden) { e.stopImmediatePropagation(); tabListMenu(false); $('#tabList').focus(); } }, true);
$('#tabs').addEventListener('scroll', tabsOverflow);
// a plain mouse wheel scrolls the strip sideways
$('#tabs').addEventListener('wheel', e => { const el = e.currentTarget; if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); el.scrollLeft += e.deltaY; }, { passive: false });
window.addEventListener('resize', tabsOverflow);
function tabFileMenu(tab) {   // the active tab stands in for the file name: it opens the file menu
  const open = fileMenu.hidden;
  setMenu(projMenu, crumbBtn, false); fileMenu.hidden = !open;
  if (open) { closeFly(); $('#tctx').hidden = true; fileMenu.style.left = (tab.offsetLeft - $('#tabs').scrollLeft) + 'px'; }
}
function renameTab(id) {
  switchTab(id);
  const el = $(`.tab[data-tab="${CSS.escape(id)}"] .tt`); if (!el) return;
  el.contentEditable = 'plaintext-only'; el.focus();
  const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const done = () => { el.removeEventListener('blur', done); const v = el.textContent.trim(); if (v && v !== docTitle()) renameFileTo(id, v); else renderTabs(); };
  el.addEventListener('blur', done);
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); if (e.key === 'Escape') el.textContent = docTitle(); el.blur(); } });
}
function tabMenu(tab) {
  const id = tab.dataset.tab, i = TABS.list.findIndex(t => t.id === id), m = $('#tctx');
  m.innerHTML = `${mi('close', 'x', 'Close')}${mi('others', '', 'Close others')}${mi('right', '', 'Close tabs to the right')}${SEP}
    ${mi('rename', 'pencil', 'Rename')}${mi('reveal', 'folder', 'Show in folder')}${mi('gallery', 'folderopen', 'Show in projects')}`;
  m.querySelector('[data-c="others"]').disabled = TABS.list.length < 2;
  m.querySelector('[data-c="right"]').disabled = i === TABS.list.length - 1;
  m.querySelectorAll('.mi:disabled').forEach(b => b.style.opacity = '.4');
  m.dataset.tab = id; toggleFileMenu(false); m.hidden = false;
  m.style.left = (tab.offsetLeft - $('#tabs').scrollLeft) + 'px';
}
const tabsEl = $('#tabs');
tabsEl.addEventListener('click', e => {
  const tab = e.target.closest('.tab'); if (!tab || e.target.closest('.tt[contenteditable]')) return;
  if (e.target.closest('[data-tclose]')) { closeTab(tab.dataset.tab); return; }
  if (tab.classList.contains('on')) tabFileMenu(tab); else switchTab(tab.dataset.tab);
});
tabsEl.addEventListener('dblclick', e => { const tab = e.target.closest('.tab'); if (tab && !e.target.closest('[data-tclose]')) { fileMenu.hidden = true; renameTab(tab.dataset.tab); } });
tabsEl.addEventListener('auxclick', e => { const tab = e.target.closest('.tab'); if (tab && e.button === 1) { e.preventDefault(); closeTab(tab.dataset.tab); } });
tabsEl.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no autoscroll on middle-click
tabsEl.addEventListener('contextmenu', e => { const tab = e.target.closest('.tab'); if (!tab) return; e.preventDefault(); tabMenu(tab); });
$('#tctx').addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b || b.disabled) return;
  const m = $('#tctx'), id = m.dataset.tab, k = b.dataset.c; m.hidden = true;
  const i = TABS.list.findIndex(t => t.id === id);
  if (k === 'close') closeTab(id);
  else if (k === 'others') TABS.list.filter(t => t.id !== id).map(t => t.id).forEach(closeTab);
  else if (k === 'right') TABS.list.slice(i + 1).map(t => t.id).forEach(closeTab);
  else if (k === 'rename') renameTab(id);
  else if (k === 'reveal') revealFile(id);
  else if (k === 'gallery') showGallery();
});
document.addEventListener('mousedown', e => { const m = $('#tctx'); if (!m.hidden && !e.target.closest('#tctx')) m.hidden = true; });
$('#tabAdd').addEventListener('click', () => openPalette('open'));
// drag a tab to reorder; a thin accent line shows where it will land
let dragTab = null;
tabsEl.addEventListener('dragstart', e => { const tab = e.target.closest('.tab'); if (!tab) return; dragTab = tab.dataset.tab; tab.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragTab); });
tabsEl.addEventListener('dragover', e => {
  const tab = e.target.closest('.tab'); if (!dragTab || !tab) return; e.preventDefault();
  const r = tab.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2;
  tabsEl.querySelectorAll('.dropl,.dropr').forEach(t => t.classList.remove('dropl', 'dropr'));
  if (tab.dataset.tab !== dragTab) tab.classList.add(left ? 'dropl' : 'dropr');
});
tabsEl.addEventListener('drop', e => {
  e.preventDefault(); const tab = e.target.closest('.tab'); if (!dragTab || !tab || tab.dataset.tab === dragTab) return;
  const left = tab.classList.contains('dropl'), moved = tabOf(dragTab);
  TABS.list.splice(TABS.list.indexOf(moved), 1);
  TABS.list.splice(TABS.list.indexOf(tabOf(tab.dataset.tab)) + (left ? 0 : 1), 0, moved);
  renderTabs();
});
tabsEl.addEventListener('dragend', () => { dragTab = null; renderTabs(); });
function initTabs() {   // at start the main file is open
  if (TABS.list.length) return;
  TABS.list = [{ id: 'main', title: docTitle() }];
  TABS.active = 'main';
}

function openProject(name) {
  if (GAL.trash.has(name)) { trashedAsk(name); return; }
  app.classList.remove('at-gallery'); gallery.hidden = true;
  openTab(name); render(); setNav('home');
}

/* --- file status and numbers --- */
const fmt = n => n.toLocaleString('en-US');
modal.addEventListener('click', e => { const b = e.target.closest('[data-addp]'); if (b) addPerson(b.dataset.addp, +b.dataset.ri); const n = e.target.closest('[data-namep]'); if (n) namePerson(n.dataset.namep); });
function openNewProject() {
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="New project">
    <h3>New project</h3>
    <label class="fld">Name<input id="saName" value="Untitled project"></label>
    <div class="npfrom"><span>Or start from</span><button data-npfrom="file">${icon('folderopen', 14)}A file on this computer…</button>${DESK ? `<button data-npfrom="gdoc">${icon('link', 14)}A Google Docs link…</button>` : ''}</div>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-create>Create</button></div></div></div>`;
  const n = $('#saName'); n.focus(); n.select();
  // a Google Docs link pasted as the name: Create becomes Import, and imports it
  if (DESK) n.addEventListener('input', () => { modal.querySelector('[data-create]').textContent = gdocId(n.value) ? 'Import' : 'Create'; });
}
// New project › Or start from: the same imports as Open… (a file) and Import from Google Docs
modal.addEventListener('click', e => {
  const b = e.target.closest('[data-npfrom]'); if (!b) return;
  closeModal(); if (b.dataset.npfrom === 'gdoc') openGdoc(); else pickImport();
});
modal.addEventListener('click', e => {
  if (!e.target.closest('[data-create]')) return;
  if (DESK && gdocId($('#saName').value)) { const u = $('#saName').value.trim(); closeModal(); openGdoc(u, true); return; }
  const name = uniqueName($('#saName').value.trim() || 'Untitled project');
  closeModal();
  PROJECTS.unshift({ name, edited: 'Just now', docs: [{ t: name, when: 'Just now' }] });
  touchFile(name);
  app.classList.remove('at-gallery'); gallery.hidden = true; openTab(name, true); setNav('home');
    const p = page.querySelector('.tnew'); if (p) { const r = document.createRange(); r.setStart(p, 0); r.collapse(true); page.focus(); getSelection().removeAllRanges(); getSelection().addRange(r); }
  toast(`Created “${name}”`);
});
gallery.addEventListener('click', e => {
  if (e.target.closest('[data-gnew]') || e.target.closest('#gNew')) { openNewProject(); return; }
  if (e.target.closest('#gOpen')) { pickImport(); return; }
  const tc = e.target.closest('.tcard');
  if (tc) { const k = tc.dataset.tproj; if (e.target.closest('[data-trestore]')) galRestore([k]); else if (e.target.closest('[data-tgone]')) confirmGone([k]); else openProject(k); return; }
  if (e.target.closest('#gEmpty')) { confirmGone([...GAL.trash]); return; }
  const p = e.target.closest('[data-proj]');
  if (p) {
    if (p.classList.contains('card') && galCardClick(e, p)) return;   // selecting, not opening
    openProject(p.dataset.proj, p.hasAttribute('data-tofile')); return;
  }
  const sm = e.target.closest('[data-secmenu]'); if (sm) { openSecMenu(sm, sm.closest('.gsech').dataset.sec); return; }
  const sh = e.target.closest('.gsech');
  if (sh && gDragEnded) { gDragEnded = false; return; }
  if (sh && !sh.classList.contains('nocol') && !e.target.closest('.gsn[contenteditable]')) { const id = sh.dataset.sec; GAL.collapsed.has(id) ? GAL.collapsed.delete(id) : GAL.collapsed.add(id); renderGallery(); return; }
  const nv = e.target.closest('.gnav button');
  if (nv) { const nl = nv.getAttribute('aria-label');
    const v = Object.keys(GAL_VIEWS).find(k => GAL_VIEWS[k] === nl); if (v) setGalView(v); }
});
$('#gq').addEventListener('input', e => { galleryQ = e.target.value; renderGallery(); });

/* --- gallery: multiselect, menus, sections --- */
const gctx = $('#gctx'), gselbar = $('#gselbar');
let holdT = null, holdCard = null, skipClick = false, gctxT = null;
function drawSelBar() {
  gselbar.hidden = !GAL.selMode;
  if (!GAL.selMode) return;
  const keys = [...GAL.sel];
  $('#gselN').textContent = `${keys.length} selected`;
  gselbar.querySelector('.pl').textContent = keys.length && keys.every(k => GAL.of[k] === 'pinned') ? 'Unpin' : 'Pin';
  gselbar.querySelectorAll('[data-gb="pin"],[data-gb="move"],[data-gb="trash"]').forEach(b => { b.disabled = !keys.length; b.style.opacity = keys.length ? '' : '.4'; });
}
function setSelMode(on) { GAL.selMode = on; if (!on) GAL.sel.clear(); renderGallery(); }
function toggleSel(key) { GAL.sel.has(key) ? GAL.sel.delete(key) : GAL.sel.add(key); renderGallery(); }
// Returns true when the click was a selection gesture rather than "open this project".
function galCardClick(e, card) {
  if (skipClick) { skipClick = false; return true; }
  if (e.ctrlKey || e.metaKey) { GAL.selMode = true; toggleSel(card.dataset.proj); return true; }
  if (GAL.selMode) { toggleSel(card.dataset.proj); return true; }
  return false;
}
// Hold a card (~half a second) to start selecting; the cover sinks a little while you hold.
gallery.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card[data-proj]'); if (!c || e.button !== 0) return;
  skipClick = false; holdCard = c; c.classList.add('holding');
  const x0 = e.clientX, y0 = e.clientY;
  const cancel = ev => { if (ev && ev.type === 'pointermove' && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; clearTimeout(holdT); holdCard?.classList.remove('holding'); holdCard = null; off(); };
  const off = () => { gallery.removeEventListener('pointermove', cancel); gallery.removeEventListener('pointerup', cancel); gallery.removeEventListener('pointercancel', cancel); };
  gallery.addEventListener('pointermove', cancel); gallery.addEventListener('pointerup', cancel); gallery.addEventListener('pointercancel', cancel);
  holdT = setTimeout(() => {
    const k = c.dataset.proj; off(); holdCard = null; skipClick = true;
    GAL.selMode = true; GAL.sel.add(k); renderGallery();
  }, 450);
});
/* Dragging in the gallery: a project onto a section (or between two cards, to put it there), or a section of your own
   above or below another. A small pill follows the pointer and a line shows where it lands. Pinned stays first and
   Projects last; the order projects are dragged into is kept (GAL.order). With several selected, they all move. */
let gDrag = null, gDragEnded = false;
const gScroller = () => gallery.querySelector('.gmain');
function gDragLine(r, vertical) {
  let l = $('#gdropline'); if (!l) { l = document.createElement('div'); l.id = 'gdropline'; document.body.append(l); }
  if (!r) { l.hidden = true; return; }
  l.hidden = false; l.className = vertical ? 'v' : 'h';
  Object.assign(l.style, vertical ? { left: r.x - 1.5 + 'px', top: r.y + 'px', width: '3px', height: r.h + 'px' } : { left: r.x + 'px', top: r.y - 1.5 + 'px', width: r.w + 'px', height: '3px' });
}
gallery.addEventListener('pointerdown', e => {
  if (e.button !== 0 || GAL.view !== 'home' || e.target.closest('[contenteditable],[data-secmenu],.gchk')) return;
  const card = e.target.closest('.card[data-proj]'), head = !card && e.target.closest('.gsech[data-sec]');
  const sec = head && GAL.sections.find(s => s.id === head.dataset.sec && s.id !== 'pinned');
  if (!card && !sec) return;
  gDrag = { x0: e.clientX, y0: e.clientY, card, sec: sec && sec.id, on: false };
});
document.addEventListener('pointermove', e => {
  if (!gDrag) return;
  if (!gDrag.on) {
    if (Math.hypot(e.clientX - gDrag.x0, e.clientY - gDrag.y0) < 6) return;
    gDrag.on = true; clearTimeout(holdT); holdCard?.classList.remove('holding');
    const k = gDrag.card?.dataset.proj;
    gDrag.keys = k ? (GAL.selMode && GAL.sel.has(k) ? galleryItems().map(it => it.key).filter(x => GAL.sel.has(x)) : [k]) : null;
    const g = document.createElement('div'); g.className = 'gghost';
    if (gDrag.keys) { const it = galleryItems().find(x => x.key === k); g.innerHTML = `<i style="background:${it?.color || 'var(--brand)'}"></i><span>${esc(GAL.names[k] || k)}</span>${gDrag.keys.length > 1 ? `<b>${gDrag.keys.length}</b>` : ''}`; }
    else g.innerHTML = `${icon('folder', 14)}<span>${esc(GAL.sections.find(s => s.id === gDrag.sec).name)}</span>`;
    document.body.append(g); gDrag.ghost = g;
    document.body.classList.add('gdragging');
    // an empty Projects section is hidden; while a project is dragged it's there to drop into
    if (gDrag.keys && !$('#ggrid').querySelector('.gsect[data-sec=""]')) gSecSlot('').insertAdjacentHTML('beforebegin',
      `<section class="gsect gtemp" data-sec=""><div class="gsech nocol" data-sec=""><span class="tg"></span><span class="gi">${icon('folder', 15)}</span><span class="gsn">Projects</span></div><div class="ggrid"><div class="gempty">Drop here to take it out of its section.</div></div></section>`);
    // and below the sections, a place to drop it that makes a new section around it (the gallery's New section)
    if (gDrag.keys) $('#ggrid').insertAdjacentHTML('beforeend', `<section class="gsect gtemp gnewsec" data-sec="__new"><div class="gnewdrop">${icon('plus', 15)}Drop here for a new section</div></section>`);
    (gDrag.card || gallery.querySelector(`.gsect[data-sec="${gDrag.sec}"]`))?.classList.add('gdragsrc');
  }
  gDrag.ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 10}px)`;
  // near the top or bottom of the gallery: scroll
  const sc = gScroller(), sr = sc.getBoundingClientRect();
  clearInterval(gDrag.scroll);
  const edge = e.clientY < sr.top + 48 ? -1 : e.clientY > sr.bottom - 48 ? 1 : 0;
  if (edge) gDrag.scroll = setInterval(() => { sc.scrollTop += edge * 14; }, 16);
  gallery.querySelectorAll('.gsect.gdropin').forEach(x => x.classList.remove('gdropin'));
  gDrag.to = null; gDragLine(null);
  const el = document.elementFromPoint(e.clientX, e.clientY), box = el && el.closest('.gsect[data-sec]');
  if (!box) return;
  const sid = box.dataset.sec;
  if (gDrag.keys) {   // a project: into this section, before or after the card under the pointer
    const c = el.closest('.card[data-proj]');
    if (c && !gDrag.keys.includes(c.dataset.proj)) {
      const r = c.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
      gDrag.to = { sec: sid, key: c.dataset.proj, after }; gDragLine({ x: after ? r.right + 11 : r.left - 11, y: r.top, h: r.height }, true);
    } else if (!c) gDrag.to = { sec: sid };
    box.classList.add('gdropin');
  } else {             // a section: above or below another of yours
    const s = GAL.sections.find(x => x.id === sid);
    if (!s || sid === gDrag.sec) return;
    const r = box.getBoundingClientRect(), after = sid === 'pinned' || e.clientY > r.top + Math.min(r.height, 120) / 2;   // nothing goes above Pinned
    gDrag.to = { sec: sid, after }; gDragLine({ x: r.left, y: after ? r.bottom + 17 : r.top - 17, w: r.width }, false);
  }
});
// where a section that isn't drawn (an empty Projects) would go: before the next drawn section in the order
function gSecSlot(id) {
  const i = GAL.sections.findIndex(s => s.id === id);
  for (const s of GAL.sections.slice(i + 1)) { const el = $('#ggrid').querySelector(`.gsect[data-sec="${s.id}"]`); if (el) return el; }
  const end = document.createElement('i'); $('#ggrid').append(end); setTimeout(() => end.remove()); return end;
}
function endGDrag(e) {
  if (!gDrag) return;
  const d = gDrag; gDrag = null;
  if (!d.on) return;
  clearInterval(d.scroll); d.ghost?.remove(); gDragLine(null);
  document.body.classList.remove('gdragging');
  gallery.querySelectorAll('.gdropin,.gdragsrc').forEach(x => x.classList.remove('gdropin', 'gdragsrc'));
  gallery.querySelectorAll('.gtemp').forEach(x => x.remove());
  skipClick = true; gDragEnded = true; setTimeout(() => { skipClick = false; gDragEnded = false; }, 0);
  if (!d.to || e.type === 'pointercancel') return;
  if (d.keys && d.to.sec === '__new') { newSection(d.keys, true); return; }   // a new section with them in it, its name ready to type
  if (d.keys) {
    const sec = d.to.sec, all = galleryItems().map(it => it.key), moved = d.keys, rest = all.filter(k => !moved.includes(k));
    const inSec = k => (GAL.sections.some(s => s.id === GAL.of[k]) ? GAL.of[k] : '') === sec;
    let at;
    if (d.to.key) at = rest.indexOf(d.to.key) + (d.to.after ? 1 : 0);
    else { const last = rest.filter(inSec).at(-1); at = last == null ? rest.length : rest.indexOf(last) + 1; }   // the end of that section
    const changed = moved.some(k => !inSec(k));
    moved.forEach(k => { if (sec) GAL.of[k] = sec; else delete GAL.of[k]; });
    GAL.order = [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    if (changed) { const name = sec ? GAL.sections.find(s => s.id === sec).name : 'Projects'; toast(moved.length > 1 ? `Moved ${moved.length} projects to ${name}` : `Moved “${GAL.names[moved[0]] || moved[0]}” to ${name}`); }
  } else {
    const s = GAL.sections.find(x => x.id === d.sec); GAL.sections = GAL.sections.filter(x => x !== s);
    const i = GAL.sections.findIndex(x => x.id === d.to.sec); GAL.sections.splice(i + (d.to.after ? 1 : 0), 0, s);
    const pi = GAL.sections.findIndex(x => x.id === 'pinned'); if (pi > 0) GAL.sections.unshift(...GAL.sections.splice(pi, 1));   // Pinned stays first
  }
  renderGallery();
}
document.addEventListener('pointerup', endGDrag);
document.addEventListener('pointercancel', endGDrag);
// Actions on one or many projects
function galPin(keys) {
  const unpin = keys.every(k => GAL.of[k] === 'pinned');
  keys.forEach(k => { if (unpin) delete GAL.of[k]; else GAL.of[k] = 'pinned'; });
  toast(`${unpin ? 'Unpinned' : 'Pinned'} ${keys.length > 1 ? keys.length + ' projects' : '“' + (GAL.names[keys[0]] || keys[0]) + '”'}`);
}
function galMove(keys, sec, quiet) {
  keys.forEach(k => { if (sec) GAL.of[k] = sec; else delete GAL.of[k]; });
  if (quiet) return;
  const name = sec ? GAL.sections.find(s => s.id === sec).name : 'Projects';
  toast(`Moved ${keys.length > 1 ? keys.length + ' projects' : 'to'} ${keys.length > 1 ? 'to ' : ''}${name}`);
}
// Trashing closes the project's tab if it's open; Undo puts it back (and reopens the tab when you trashed it from the editor)
function galTrash(keys, fromEditor) {
  const ids = keys.map(k => k === mainName() ? 'main' : k), open = keys.filter((k, i) => tabOf(ids[i]));
  keys.forEach(k => { GAL.trash.add(k); GAL.trashAt[k] = Date.now(); });
  ids.forEach(id => { if (tabOf(id)) closeTab(id); });
  if (!gallery.hidden) renderGallery();
  toast(keys.length > 1 ? `Moved ${keys.length} projects to Trash` : `Moved “${GAL.names[keys[0]] || keys[0]}” to Trash`, () => {
    keys.forEach(k => { GAL.trash.delete(k); delete GAL.trashAt[k]; });
    if (fromEditor && open.length) open.forEach(k => openProject(k)); else if (!gallery.hidden) renderGallery();
  });
}
function newSection(thenMove, quiet) {
  const id = 'g' + GAL.nextSec++, sec = { id, name: 'New section' };
  if (GAL.sections.at(-1)?.id === '') GAL.sections.splice(-1, 0, sec); else GAL.sections.push(sec);   // above Projects when it's last
  if (thenMove) galMove(thenMove, id, quiet);
  GAL.collapsed.delete(id); renderGallery(); renameSection(id);
}
function renameSection(id) {
  const el = $(`.gsech[data-sec="${id}"] .gsn`); if (!el) return;
  el.contentEditable = 'plaintext-only'; el.focus();
  const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const done = () => { const sec = GAL.sections.find(x => x.id === id); if (sec) sec.name = el.textContent.trim() || 'Untitled section'; el.removeEventListener('blur', done); renderGallery(); };
  el.addEventListener('blur', done);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); el.blur(); } });
}
function renameProject(key) {
  const btn = $(`.card[data-proj="${CSS.escape(key)}"]`); if (!btn || !btn.querySelector('.nt')) return;
  // While its name is edited the card is a plain box, not a button: inside a button a click can't place the caret
  // and Space presses the button (opening the project). Finishing redraws the gallery, which brings the button back.
  const card = document.createElement('div');
  for (const a of btn.attributes) card.setAttribute(a.name, a.value);
  card.classList.add('renaming'); card.innerHTML = btn.innerHTML; btn.replaceWith(card);
  const el = card.querySelector('.nt');
  el.parentElement.contentEditable = 'false'; el.contentEditable = 'plaintext-only'; el.focus();
  // clicks, drags and keys in the name stay in the name: no opening, selecting or dragging the card
  for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'keyup']) el.addEventListener(t, e => e.stopPropagation());
  const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const done = () => {
    const v = el.textContent.trim(); el.removeEventListener('blur', done);
    if (v && v !== (GAL.names[key] || key)) {
      const id = fidOf(key);
      GAL.names[key] = v;
      if (DESK) {
        renameFileTo(id, v);   // the file on disk follows
        // the main file is listed under its title: its section and the rest move to the new name
        if (id === 'main' && mainName() === v) { if (key in GAL.of) { GAL.of[v] = GAL.of[key]; delete GAL.of[key]; } delete GAL.names[key]; GAL.order = GAL.order.map(x => x === key ? v : x); }
      }
    }
    renderGallery();
  };
  el.addEventListener('blur', done);
  const was = el.textContent;
  el.addEventListener('keydown', e => {
    e.stopPropagation();   // Space, arrows, Delete… are for the name, not the gallery's shortcuts
    if (e.key === 'Escape') el.textContent = was;   // Escape: keep the old name
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); el.blur(); }
  });
}
// The menu: one project, several (when the right-clicked card is part of the selection), or a section
function moveItems(keys) {
  const cur = keys.length === 1 ? (GAL.of[keys[0]] || '') : null;
  return `<div class="ctxh">Move to</div>${GAL.sections.filter(s => !s.fixed && s.id !== cur).map(s => mi('mv:' + s.id, 'folder', esc(s.name))).join('')}
    ${cur !== '' ? mi('mv:', 'folder', 'Projects (no section)') : ''}${mi('mvnew', 'plus', 'New section…')}`;
}
function openGctx(x, y, t, html) {
  gctxT = t; gctx.innerHTML = html; gctx.hidden = false;
  const gr = gallery.getBoundingClientRect(), w = gctx.offsetWidth, h = gctx.offsetHeight;
  gctx.style.left = Math.min(x - gr.left + 2, gr.width - w - 8) + 'px';
  const gy = y - gr.top; gctx.style.top = Math.max(8, gy + 2 + h > gr.height - 8 ? gy - h - 2 : gy + 2) + 'px';   // above the pointer near the bottom
}
function closeGctx() { gctx.hidden = true; gctxT = null; gallery.querySelectorAll('[data-secmenu][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
function projectMenu(keys) {
  const one = keys.length === 1, pinned = keys.every(k => GAL.of[k] === 'pinned');
  return `${one ? '' : `<div class="ctxh">${keys.length} projects</div>`}
    ${one ? mi('open', 'folderopen', 'Open') + mi('gcmp', 'columns', versionsOf(fidOf(keys[0])).length ? 'Compare versions' : 'Compare with…') : keys.length === 2 ? mi('gcmp2', 'columns', 'Compare these two') : ''}${mi('pin', 'pin', pinned ? 'Unpin' : 'Pin')}${SEP}${moveItems(keys)}${SEP}
    ${one ? mi('rename', 'pencil', 'Rename') + mi('dup', 'copy', 'Duplicate') + mi('reveal', 'folder', 'Show in folder') + SEP : ''}
    ${one ? mi('select', 'check', 'Select') : mi('clear', 'x', 'Clear selection')}${mi('trash', 'trash', 'Move to trash', '', 'danger')}`;
}
// A section's menu (its ⋯ button, or a right-click anywhere in it): your own sections can be renamed, moved and
// deleted; Projects folds and moves; Pinned only folds (it stays first). New section is here too (and dropping a project below the last section).
function secMenu(id) {
  const own = GAL.sections.find(s => s.id === id && !s.fixed), vis = shownSecs(), i = vis.indexOf(id);
  return `${own ? mi('srename', 'pencil', 'Rename section') : ''}${mi('scol', GAL.collapsed.has(id) ? 'chevron' : 'chevup', GAL.collapsed.has(id) ? 'Expand' : 'Collapse')}`
    + (i >= 0 && vis.length > 1 ? `${i > 0 ? mi('sup', 'chevup', 'Move up') : ''}${i < vis.length - 1 ? mi('sdown', 'chevron', 'Move down') : ''}` : '')
    + `${SEP}${mi('snew', 'plus', 'New section')}${own ? SEP + mi('sdel', 'trash', 'Delete section', '', 'danger') : ''}`;
}
const shownSecs = () => [...$('#ggrid').querySelectorAll('.gsect[data-sec]:not(.gtemp)')].map(x => x.dataset.sec).filter(id => id !== 'pinned');
function openSecMenu(btn, id) {
  btn.setAttribute('aria-expanded', 'true'); const r = btn.getBoundingClientRect();
  openGctx(r.left, r.bottom + 4, { sec: id }, secMenu(id));
}
gallery.addEventListener('contextmenu', e => {
  const c = e.target.closest('.card[data-proj]'), h = e.target.closest('.gsect[data-sec]'), tc = e.target.closest('.tcard');
  if (tc) { e.preventDefault(); openGctx(e.clientX, e.clientY, { keys: [tc.dataset.tproj] }, `${mi('trestore', 'reopen', 'Restore')}${SEP}${mi('tgone', 'trash', 'Delete forever…', '', 'danger')}`); return; }
  if (c) {
    e.preventDefault(); clearTimeout(holdT); c.classList.remove('holding');
    const k = c.dataset.proj;
    const keys = GAL.selMode && GAL.sel.has(k) && GAL.sel.size > 1 ? [...GAL.sel] : [k];
    openGctx(e.clientX, e.clientY, { keys }, projectMenu(keys));
  } else if (h && GAL.view === 'home') {   // anywhere in a section that isn't a project: the section's menu
    e.preventDefault(); openGctx(e.clientX, e.clientY, { sec: h.dataset.sec }, secMenu(h.dataset.sec));
  } else if (GAL.view === 'home' && e.target.closest('.gmain') && !e.target.closest('input,[contenteditable]')) {
    e.preventDefault(); openGctx(e.clientX, e.clientY, {}, mi('snew', 'plus', 'New section'));
  }
});
gctx.addEventListener('mousedown', e => e.preventDefault());
gctx.addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b || !gctxT) return;
  const k = b.dataset.c, t = gctxT; closeGctx();
  const keys = t.keys || [];
  if (k === 'trestore') { galRestore(keys); return; }
  if (k === 'tgone') { confirmGone(keys); return; }
  if (k === 'open') openProject(keys[0]);
  else if (k === 'gcmp') { openProject(keys[0]); showCompare(); }
  else if (k === 'gcmp2') { GAL.selMode = false; GAL.sel.clear(); openProject(keys[1]); showCompare({ a: 'c|' + fidOf(keys[0]), b: 'c|' + fidOf(keys[1]) }); }
  else if (k === 'pin') galPin(keys);
  else if (k.startsWith('mv:')) galMove(keys, k.slice(3));
  else if (k === 'mvnew') { newSection(keys); }
  else if (k === 'rename') { renameProject(keys[0]); return; }
  else if (k === 'dup') { duplicateFile(fidOf(keys[0]), keys[0]); return; }
  else if (k === 'reveal') revealFile(fidOf(keys[0]));
  else if (k === 'select') { GAL.selMode = true; GAL.sel.add(keys[0]); }
  else if (k === 'clear') { GAL.selMode = false; GAL.sel.clear(); }
  else if (k === 'trash') { galTrash(keys); keys.forEach(x => GAL.sel.delete(x)); if (!GAL.sel.size) GAL.selMode = false; }
  else if (k === 'srename') { renameSection(t.sec); return; }
  else if (k === 'snew') { newSection(); return; }
  else if (k === 'scol') { GAL.collapsed.has(t.sec) ? GAL.collapsed.delete(t.sec) : GAL.collapsed.add(t.sec); }
  else if (k === 'sup' || k === 'sdown') {   // past the next section shown that way
    const vis = shownSecs(), j = vis.indexOf(t.sec) + (k === 'sup' ? -1 : 1), s = GAL.sections.find(x => x.id === t.sec);
    if (s && vis[j] != null) { GAL.sections = GAL.sections.filter(x => x !== s); const at = GAL.sections.findIndex(x => x.id === vis[j]); GAL.sections.splice(at + (k === 'sup' ? 0 : 1), 0, s); }
  }
  else if (k === 'sdel') { const s = GAL.sections.find(x => x.id === t.sec); GAL.sections = GAL.sections.filter(x => x.id !== t.sec);
    Object.keys(GAL.of).forEach(x => { if (GAL.of[x] === t.sec) delete GAL.of[x]; }); toast(`Deleted “${s.name}”. Its projects moved to Projects.`); }
  if (k !== 'mvnew') renderGallery();
});
gselbar.addEventListener('click', e => {
  const b = e.target.closest('[data-gb]'); if (!b) return;
  const keys = [...GAL.sel], k = b.dataset.gb;
  if (k === 'done') { setSelMode(false); return; }
  if (!keys.length) return;
  if (k === 'pin') { galPin(keys); renderGallery(); }
  else if (k === 'move') { const r = b.getBoundingClientRect(); openGctx(r.left, r.top, { keys }, moveItems(keys));
    const gr = gallery.getBoundingClientRect(); gctx.style.top = (r.top - gr.top - gctx.offsetHeight - 6) + 'px'; }
  else if (k === 'trash') { galTrash(keys); GAL.sel.clear(); setSelMode(false); }
});
document.addEventListener('mousedown', e => { if (!gctx.hidden && !gctx.contains(e.target)) closeGctx(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || gallery.hidden) return;
  if (!gctx.hidden) closeGctx(); else if (GAL.selMode) setSelMode(false);
});
$('#logo').addEventListener('click', () => showGallery());

/* --- stats --- */
// Figures about the text are measured live from the page; the writing history comes from logWriting (footer section).
const stats = $('#stats');
const STATS = {
  goal: 1500, daily: 300, deadline: '',   // same word goal as the footer; daily goal + deadline are edited in Stats
  log: {},      // 'YYYY-MM-DD' → words written that day, every file together (deletions count against it)
  runs: [],     // writing sessions, newest first: { at, end, words, active (ms) }
  sprints: []   // writing sprints, newest first (added when a sprint ends)
};
if (BW && BW.stats) {
  const s = BW.stats;
  // a workspace from before the history was real still holds the prototype's made-up days, sessions and sprints
  if (!s.log) { delete s.days; delete s.sessions; delete s.streak; delete s.longest;
    s.sprints = (s.sprints || []).filter(r => !(r.planned === r.min && [412, 198, 361].includes(r.words) && ['The Case for Writing Slowly', 'On Rereading'].includes(r.file))); }
  Object.assign(STATS, s);
}
// a session's day: Today, Yesterday, a weekday within the week, else the date
function sessionDay(at) {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); const days = Math.round((t0 - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? new Date(at).toLocaleDateString('en-US', { weekday: 'long' }) : new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
// the last n days of the log, oldest first (a day with more deleted than written shows as 0)
const lastDays = n => Array.from({ length: n }, (_, i) => { const t = new Date(); t.setDate(t.getDate() - (n - 1 - i)); return Math.max(0, STATS.log[dayKey(t)] || 0); });
// days in a row with at least SET.streak words, back from today (or from yesterday while today isn't there yet)
function streakNow() {
  const t = new Date(), at = k => (STATS.log[dayKey(k)] || 0) >= (SET.streak || 1);
  if (!at(t)) t.setDate(t.getDate() - 1);
  let n = 0; while (at(t)) { n++; t.setDate(t.getDate() - 1); }
  return n;
}
const STOP = new Set('that this with from have they them their there then than what when where which while were will would could should about into your just like more most some such only also been being over very does done each make made much many other these those because before after again it\'s i\'m don\'t'.split(' '));
function syllables(w) {
  // rough English syllable count, good enough for a readability score
  w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1;
}
const READ_BANDS = [[90, 'Very easy', 'An 11-year-old could follow it.'], [80, 'Easy', 'Reads like conversation. Most readers from about age 12 will follow it.'],
  [70, 'Fairly easy', 'Most readers aged 13 and up will follow it without effort.'], [60, 'Plain', 'Clear for readers aged 14–15 and up. Where most good essays land.'],
  [50, 'Fairly difficult', 'Suits readers with some high-school education. Long sentences are doing the heavy lifting.'],
  [30, 'Difficult', 'College level. Worth checking whether every long sentence earns its length.'], [-999, 'Very difficult', 'Academic density. Readers will have to slow down.']];
function renderStats() {
  const words = countWords(); STATS.goal = GOAL;
  const blocks = [...page.querySelectorAll('p,h1,h2,h3,h4,blockquote,li')].filter(b => !b.closest('.meta'));
  const ps = [...page.querySelectorAll('p')].filter(p => !p.classList.contains('sub')).map(p => p.innerText.trim()).filter(Boolean);
  const text = ps.join(' ');
  const sentences = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => /\w/.test(s));
  const sw = sentences.map(s => s.split(/\s+/).length);
  const avgS = sw.length ? sw.reduce((a, b) => a + b, 0) / sw.length : 0;
  const toks = (text.toLowerCase().match(/[a-z’']+/g) || []);
  const avgL = toks.length ? toks.reduce((a, t) => a + t.replace(/[’']/g, '').length, 0) / toks.length : 0;
  const syl = toks.reduce((a, t) => a + syllables(t), 0);
  const flesch = toks.length && sw.length ? Math.round(Math.max(0, Math.min(100, 206.835 - 1.015 * avgS - 84.6 * (syl / toks.length)))) : 0;
  const band = READ_BANDS.find(([min]) => flesch >= min);
  const uniqPct = toks.length ? Math.round(new Set(toks).size / toks.length * 100) : 0;
  const longPct = toks.length ? Math.round(toks.filter(t => t.length >= 7).length / toks.length * 100) : 0;
  const chars = blocks.reduce((a, b) => a + b.innerText.length, 0);
  const freq = {};
  (text.toLowerCase().match(/[a-z’']{4,}/g) || []).map(w => w.replace(/’/g, "'")).filter(w => !STOP.has(w)).forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 10), topMax = top.length ? top[0][1] : 1;
  const d = lastDays(14), today = d[d.length - 1], week = d.slice(-7).reduce((a, b) => a + b, 0), prevWeek = d.slice(0, 7).reduce((a, b) => a + b, 0);
  const max = Math.max(STATS.daily * 1.25, ...d), streak = streakNow();
  const pct = SET.wordGoals ? Math.min(1, words / STATS.goal) : 0, C = 2 * Math.PI * 64;
  const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
  const tree = groups => groups.map(([l, v, subs]) => `<div class="grp"><div class="row"><span>${l}</span><b>${v}</b></div>${subs.map(([sl, sv]) => `<div class="row sub"><span>${sl}</span><b>${sv}</b></div>`).join('')}</div>`).join('');
  // deadline: words a day still needed
  const left = Math.max(0, STATS.goal - words);
  let dl = 'No deadline. Add one to see the pace you need.';
  if (STATS.deadline) {
    // calendar days, counting today as a writing day: due today = 0, tomorrow = 1
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const days = Math.round((new Date(STATS.deadline + 'T00:00') - t0) / 864e5), per = fmt(Math.ceil(left / (days + 1)));
    dl = days < 0 ? 'That date has passed.'
      : !SET.wordGoals ? (days === 0 ? 'It’s due today.' : days === 1 ? 'Due tomorrow.' : `Due in <b>${days} days</b>.`)   // no goal: no pace to work out
      : !left ? '<b>Goal reached.</b> Anything more is a bonus.'
      : days === 0 ? `It’s due today: <b>${fmt(left)} words</b> to go.`
      : days === 1 ? `Due tomorrow: <b>${per} words a day</b>, today and tomorrow.`
      : `<b>${per} words a day</b> gets you there in ${days + 1} days, today included.`;
  }
  // a row compared against the range typical for essays: [label, value, unit, lo, hi, scaleMax]
  const cmp = ([l, v, u, lo, hi, mx]) => {
    const t = v < lo ? 'Shorter than typical' : v > hi ? 'Longer than typical' : 'Typical for essays';
    return `<div><span class="l">${l}</span><span class="v">${v}${u}</span><span class="m" style="--a:${lo / mx * 100}%;--b:${hi / mx * 100}%"><i style="left:${Math.min(100, v / mx * 100)}%"></i></span><span class="t${v > hi ? ' hi' : ''}">${t}</span></div>`;
  };
  const cmpP = ([l, v, lo, hi]) => {
    const t = v < lo ? 'Below typical' : v > hi ? 'Above typical' : 'Typical for essays';
    return `<div><span class="l">${l}</span><span class="v">${v}%</span><span class="m" style="--a:${lo}%;--b:${hi}%"><i style="left:${v}%"></i></span><span class="t">${t}</span></div>`;
  };
  const longest = sentences[sw.indexOf(Math.max(0, ...sw))] || '';
  const dayName = i => new Date(Date.now() - (d.length - 1 - i) * 864e5).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const streakDots = d.slice(-7).map((v, i) => `<i class="${v >= SET.streak ? 'on' : ''}${i === 6 ? ' t' : ''}" title="${dayName(d.length - 7 + i)} · ${fmt(v)} words"></i>`).join('');
  $('#stwrap').innerHTML = `
    <div class="sthero">
      <div class="ring" title="${SET.wordGoals ? `${fmt(words)} of ${fmt(STATS.goal)} words` : `${fmt(words)} words`}">
        <svg width="150" height="150" viewBox="0 0 150 150"><circle class="trk" cx="75" cy="75" r="64" fill="none" stroke-width="9"/>
          <circle class="val" cx="75" cy="75" r="64" fill="none" stroke-width="9" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
        <div class="in">${SET.wordGoals ? `<b>${Math.round(words / STATS.goal * 100)}%</b><span>${fmt(words)} / ${fmt(STATS.goal)}</span>` : `<b>${fmt(words)}</b><span>words</span>`}</div>
      </div>
      <div class="hfig">
        <div><span class="k">Today</span><span class="v">+${fmt(today)}</span><span class="s${today >= STATS.daily ? ' up' : ''}">${today >= STATS.daily ? 'Daily goal met' : `${fmt(STATS.daily - today)} to your daily goal`}</span></div>
        <div><span class="k">This week</span><span class="v">+${fmt(week)}</span><span class="s${week >= prevWeek ? ' up' : ''}">${week >= prevWeek ? '↑' : '↓'} ${fmt(Math.abs(week - prevWeek))} on last week</span></div>
        <div><span class="k">Streak</span><span class="v">${streak} ${streak === 1 ? 'day' : 'days'}</span><div class="sdots">${streakDots}</div></div>
      </div>
    </div>
    <div class="goals${SET.wordGoals ? '' : ' two'}" id="stGoals">
      ${SET.wordGoals ? '' : '<!--'}<label class="gcard"><span class="k">${icon('target', 13)}File goal</span><span class="gin"><input type="number" min="100" step="100" value="${STATS.goal}" data-g="goal"><span>words</span></span>
        <span class="s">${left ? `<b>${fmt(left)}</b> words to go` : '<b>Reached.</b> Nice.'}</span></label>${SET.wordGoals ? '' : '-->'}
      <label class="gcard"><span class="k">${icon('pencil', 13)}Daily goal</span><span class="gin"><input type="number" min="50" step="50" value="${STATS.daily}" data-g="daily"><span>words a day</span></span>
        <span class="s">Met on <b>${d.filter(v => v >= STATS.daily).length} of the last ${d.length}</b> days</span></label>
      <div class="gcard"><span class="k">${icon('flag', 13)}Deadline</span><span class="gin"><input type="date" value="${STATS.deadline}" data-g="deadline" aria-label="Deadline"></span>
        <span class="s">${dl}</span>${STATS.deadline ? '<button class="clr" data-g="clear">Clear deadline</button>' : ''}</div>
    </div>
    <div class="stsec"><h3>The last two weeks</h3>
      <div class="chart">${d.map((v, i) => `<i class="${v >= STATS.daily ? 'hit' : ''}${i === d.length - 1 ? ' t' : ''}" style="height:${v ? Math.max(4, v / max * 100) : 0}%" title="${dayName(i)} · ${fmt(v)} words"></i>`).join('')}
        <div class="gline" style="bottom:${STATS.daily / max * 100}%"><span>${fmt(STATS.daily)} a day</span></div></div>
      <div class="daysl"><span>${dayName(0)}</span><span>Today</span></div></div>
    <div class="stsec"><h3>This text</h3>
      <div class="figs">
        <div><b>${fmt(words)}</b><span>Words</span></div><div><b>${fmt(chars)}</b><span>Characters</span></div><div><b>${fmt(sentences.length)}</b><span>Sentences</span></div>
        <div><b>${ps.length}</b><span>Paragraphs</span></div><div><b>${Math.max(1, Math.round(words / 230))} min</b><span>Reading time</span></div><div><b>${Math.max(1, Math.round(words / 150))} min</b><span>Read aloud</span></div>
      </div></div>
    <div class="stsec"><h3>Readability</h3>
      <div class="rscore"><div class="num">${flesch}<small>${band[1]}</small></div>
        <div><div class="scale" style="--v:${flesch}%"><b style="left:30%"></b><b style="left:60%"></b><i style="left:${flesch}%"></i></div><div class="scalel"><span>Dense</span><span>Plain</span><span>Very easy</span></div></div></div>
      <p class="rsum">${band[2]}</p>
      <div class="cmp">${[['Average word', +avgL.toFixed(1), ' letters', 4.2, 5, 7], ['Average sentence', Math.round(avgS), ' words', 15, 22, 40], ['Longest sentence', Math.max(0, ...sw), ' words', 25, 40, 70]].map(cmp).join('')}</div>
      ${longest ? `<p class="longest" data-jump title="Show in the text"><small>Longest sentence · ${Math.max(0, ...sw)} words</small>${esc(longest)}</p>` : ''}
    </div>
    <div class="stsec"><h3>Vocabulary</h3>
      <div class="cmp">${[['Different words', uniqPct, 40, 60], ['Long words (7+ letters)', longPct, 15, 25]].map(cmpP).join('')}</div>
      <h3 style="margin-top:26px">Words you lean on</h3>
      <p class="lean">${top.map(([w, n]) => `<span style="font-size:${13 + Math.round(n / topMax * 7)}px">${esc(w)}<small>${n}</small></span>`).join('') || '<span style="color:var(--muted)">Nothing repeats much yet.</span>'}</p>
      <p class="stnote">Common short words are left out.</p></div>
    <div class="stsec"><h3 class="sprh">Writing sprints<button class="sbtn" data-sprstart>${icon('clock', 13)}Start a sprint</button></h3>
      ${STATS.sprints.length ? `<div class="sprlist">${STATS.sprints.slice(0, 5).map(r => { const hit = r.target && r.words >= r.target;
        return `<div class="sprrow"><span class="d">${esc(whenLabel(r.at))}</span><span class="f">${esc(r.file)}</span><span class="m">${r.min} min</span><b>${fmt(r.words)}</b><span class="p">${Math.round(r.words / r.min)}/min</span><span class="g ${r.target ? (hit ? 'hit' : 'miss') : ''}">${r.target ? (hit ? icon('check', 12) + fmt(r.target) : fmt(r.target)) : '–'}</span></div>`; }).join('')}</div>
        <p class="stnote">${(() => { const s = STATS.sprints, avg = Math.round(s.reduce((a, r) => a + r.words / r.min, 0) / s.length); return `${s.length} ${s.length === 1 ? 'sprint' : 'sprints'} so far, ${avg} words a minute on average. The last column is the word target.`; })()}</p>`
        : '<p class="stnote">No sprints yet. Pick a time, write without stopping, and it shows up here.</p>'}</div>
    <div class="stsec" style="margin-bottom:0"><h3>Recent sessions</h3>
      ${STATS.runs.length ? `<div class="tree">${tree(STATS.runs.slice(0, 4).map(r => { const open = Math.max(1, Math.round((r.end - r.at) / 60000)), act = Math.max(1, Math.round(r.active / 60000));
        return [sessionDay(r.at), `${r.words < 0 ? '−' : ''}${fmt(Math.abs(r.words))} words`,
          [['Session time', dur(open)], ['Active time', dur(act)], ['Pace', `${fmt(Math.max(0, Math.round(r.words / act * 60)))} words an hour`]]]; }))}</div>
      <p class="stnote">A session runs from your first edit until half an hour without one. Active time counts only while you’re writing, and pace is based on it.</p>`
        : '<p class="stnote">No sessions yet. They show up here once you start writing.</p>'}</div>`;
  stats._longest = longest;
}
// goals edit in place; the file goal is the same number the footer shows
$('#stwrap').addEventListener('change', e => {
  const k = e.target.dataset.g; if (!k) return;
  const keep = $('#stats .stscroll').scrollTop;
  if (k === 'goal') { const v = Math.max(100, Math.round(+e.target.value || 0)); (FILESET[fileKey()] ||= {}).goal = GOAL = v; /* Stats edits this file's goal */ $('#goalOf').textContent = 'of ' + fmt(GOAL); updateWords(); }
  else if (k === 'daily') STATS.daily = SET.daily = Math.max(50, Math.round(+e.target.value || 0));
  else if (k === 'deadline') STATS.deadline = e.target.value;
  renderStats(); $('#stats .stscroll').scrollTop = keep;
});
$('#stwrap').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.g) e.target.blur(); });
$('#stwrap').addEventListener('click', e => {
  if (e.target.closest('[data-g="clear"]')) { STATS.deadline = ''; renderStats(); return; }
  if (e.target.closest('[data-sprstart]')) { openSprint(); return; }
  if (e.target.closest('[data-jump]') && stats._longest) {
    // find the sentence in the page and scroll to it
    const needle = stats._longest.slice(0, 40), p = [...page.querySelectorAll('p')].find(x => x.innerText.includes(needle));
    closeStats(); if (p) { doc.scrollTo({ top: docY(p) - doc.clientHeight / 3, behavior: 'smooth' }); p.classList.remove('flashp'); void p.offsetWidth; p.classList.add('flashp'); }
  }
});
function showStats() {
  closeFly(); closeFind(); toggleFileMenu(false); selmenu.hidden = true; hideBib(); hideExport();
  if (!board.hidden) { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; }
  pauseFocus(); app.classList.add('at-stats'); stats.hidden = false;
  renderStats(); setNav('stats'); stats.querySelector('.stscroll').scrollTop = 0;
}
function hideStats() { if (stats.hidden) return; app.classList.remove('at-stats'); stats.hidden = true; }
function closeStats() { hideStats(); setNav('home'); render(); }

/* --- export --- */
// A dedicated section: pick a format, then only the choices that format can carry. The preview on the left
// is the file as it will come out: real page sizes and margins, paginated, scaled to fit.
const exv = $('#export');
const EX_FMTS = [
  ['pdf', 'PDF', '.pdf', 'paged', 'Looks the same everywhere. Best for printing and sending a final copy.'],
  ['docx', 'Word', '.docx', 'paged', 'Opens in Word and Google Docs with headings and styles intact, so others can keep editing.'],
  ['odt', 'OpenDocument', '.odt', 'paged', 'For LibreOffice and other open editors. Keeps headings and styles.'],
  ['rtf', 'Rich Text', '.rtf', 'paged', 'An older format almost any word processor can open. Keeps basic styling.'],
  ['epub', 'EPUB', '.epub', 'reader', 'For e-readers. Text reflows to the screen, so there are no fixed pages or margins.'],
  ['html', 'Web page', '.html', 'web', 'A single page you can post or open in any browser.'],
  ['md', 'Markdown', '.md', 'src', 'Plain text with # headings and *emphasis*. Fonts, colours and page layout don\'t carry over.'],
  ['txt', 'Plain text', '.txt', 'src', 'Just the words. No formatting at all.']
];
const EX_SIZES = { A4: [794, 1123], Letter: [816, 1056], A5: [559, 794] };
const EX_MARGINS = { Narrow: 48, Normal: 76, Wide: 104 };
const EX_FONTS = { Literata: 'var(--serif)', Georgia: "Georgia,'Times New Roman',serif", 'Times New Roman': "'Times New Roman',Times,serif", Poppins: 'var(--ui)', Mono: "ui-monospace,Consolas,'Courier New',monospace" };
const EX_SPACING = { Single: 1.35, Relaxed: 1.6, Double: 2 };
const EX_PAPER = [['White', '#FFFFFF', '#1D1D1F'], ['Cream', '#F6F0E2', '#2B261E'], ['Grey', '#ECECEC', '#1D1D1F'], ['Night', '#1B1D21', '#D9DADC']];
const EX_HEAD = [['Ink', null], ['Violet', '#6C47FF'], ['Navy', '#27406E'], ['Sepia', '#7A5333'], ['Forest', '#2F6B4F']];
const EX = { fmt: 'pdf', size: 'A4', margin: 'Normal', font: 'Literata', pt: 11, spacing: 'Relaxed', paper: 'White', head: 'Ink', title: true, nums: true, cmts: 'Leave out', bib: true, zoom: 'fit' };
const exFmt = () => EX_FMTS.find(f => f[0] === EX.fmt);
// comments: left out, numbered notes after the text, or (Word and OpenDocument) real comments in the margin, with replies
const EX_REALCM = ['docx', 'odt'];
const exCmMode = () => EX.cmts === 'In the margin' && !EX_REALCM.includes(EX.fmt) ? 'As notes' : EX.cmts;
let exCmts = [];

// Part of the file: the bars in Export's preview choose the first and last block that go out (EX.range, indices into
// the text's blocks). Null, or the whole text, exports everything.
function exBlockCount() { return [...page.children].filter(n => !n.matches('.meta')).length; }
function exRange(n = exBlockCount()) {
  const r = EX.range; if (!r || !n) return null;
  const from = Math.max(0, Math.min(r.from, n - 1)), to = Math.max(from, Math.min(r.to, n - 1));
  return from === 0 && to === n - 1 ? null : { from, to };
}
// the blocks left out, for the preview only: plain text, dimmed, so you can see what's cut and drag the bars back over it
// a copy of the page to export from, without page view's spacing (a drawing aid, not part of the text)
function pageCopy() {
  const c = page.cloneNode(true);
  [...c.children].forEach(b => { if (b.style.paddingTop) { b.style.removeProperty('padding-top'); if (!b.getAttribute('style')) b.removeAttribute('style'); } });
  return c;
}
function exOutside(R) {
  const src = pageCopy();
  src.querySelectorAll('.meta, .mk').forEach(n => n.remove());
  const all = [...src.children]; all.forEach((b, i) => { b.dataset.bi = i; b.classList.add('xdim'); });
  src.querySelectorAll('sup.fn').forEach(n => n.remove());
  src.querySelectorAll('hr.sbreak').forEach(n => { const p = Object.assign(document.createElement('p'), { className: 'xbreak xdim', textContent: '*  *  *' }); p.dataset.bi = n.dataset.bi; all[all.indexOf(n)] = p; n.replaceWith(p); });
  src.querySelectorAll('.cite').forEach(n => n.replaceWith(` (${n.dataset.label})`));
  src.querySelectorAll('span').forEach(n => n.replaceWith(...n.childNodes));
  const keep = b => b.textContent.trim() && (EX.title || !b.matches('h1,.sub'));
  return { before: all.filter((b, i) => i < R.from && keep(b)), after: all.filter((b, i) => i > R.to && keep(b)) };
}
function exContent(keepIdx) {
  // the document as it'll be written out: comments and idea marks become plain text (or numbered notes), citation chips become text
  const src = pageCopy(), notes = [], refs = [], mode = exCmMode();
  exCmts = [];
  src.querySelectorAll('.meta, .mk').forEach(n => n.remove());
  // only the part chosen in the preview; its notes, comments and sources are the only ones that go with it
  [...src.children].forEach((b, i) => { b.dataset.bi = i; });
  const R = exRange(src.children.length);
  if (R) [...src.children].forEach((b, i) => { if (i < R.from || i > R.to) b.remove(); });
  const cited = [...new Set([...src.querySelectorAll('.cite')].map(c => c.dataset.src))].map(id => SOURCES.find(s => s.id === id)).filter(Boolean);
  // footnotes always export; comments join the same numbered notes (in reading order) "As notes",
  // or stay on their passage as real comments "In the margin" (resolved ones are left out either way)
  src.querySelectorAll('sup.fn, .cm').forEach(n => {
    if (n.matches('sup.fn')) { notes.push({ fn: n.dataset.note || '' }); const r = Object.assign(document.createElement('sup'), { textContent: notes.length }); refs.push(r); n.replaceWith(r); return; }
    const c = comments.find(x => x.id === n.dataset.id && !x.resolved);
    if (!c) return;
    if (mode === 'As notes') { notes.push(c); const r = Object.assign(document.createElement('sup'), { textContent: notes.length }); refs.push(r); n.after(r); }
    else if (mode === 'In the margin') { exCmts.push(c); n.className = 'xcm'; n.removeAttribute('style'); n.dataset.n = exCmts.length; }
  });
  src.querySelectorAll('hr.sbreak').forEach(n => { const p = Object.assign(document.createElement('p'), { className: 'xbreak', textContent: '*  *  *' }); p.dataset.bi = n.dataset.bi; n.replaceWith(p); });
  src.querySelectorAll('.cite').forEach(n => n.replaceWith(Object.assign(document.createElement('span'), { className: 'xcite', textContent: ` (${n.dataset.label})` })));
  src.querySelectorAll('span:not(.xcite):not(.xcm)').forEach(n => n.replaceWith(...n.childNodes));
  if (!EX.title) [...src.children].forEach(n => { if (n.matches('h1,.sub')) n.remove(); });
  const blocks = [...src.children].filter(n => n.textContent.trim());
  if (!keepIdx) blocks.forEach(b => b.removeAttribute('data-bi'));   // the preview's markers stay out of the files
  if (notes.length) {
    // Word and OpenDocument make these real footnotes (formats.js): each reference carries its note's text, and the
    // Notes section is marked so they can leave it out. The other formats keep the numbered Notes section.
    const h = Object.assign(document.createElement('h2'), { textContent: 'Notes' }); h.dataset.notes = '1'; blocks.push(h);
    notes.forEach((c, i) => { const p = document.createElement('p'); p.className = 'xnote'; p.dataset.fnd = '1'; p.innerHTML = 'fn' in c ? `${i + 1}.&ensp;${esc(c.fn)}` : `${i + 1}.&ensp;<b>${esc(isMe(c.author) ? ((SET.name || '').trim() || 'You') : PEOPLE[c.author].name)}:</b> ${esc(c.body)}`; blocks.push(p);
      if (refs[i]) refs[i].dataset.fn = p.textContent.replace(/^\d+\.\s*/, ''); });
  }
  if (EX.bib && cited.length) {
    blocks.push(Object.assign(document.createElement('h2'), { textContent: 'Bibliography' }));
    cited.sort((a, b) => (a.authors[0] || '').localeCompare(b.authors[0] || '')).forEach(s => { const p = document.createElement('p'); p.className = 'xnote'; p.innerHTML = bibEntry(s); blocks.push(p); });
  }
  return blocks;
}
function exSource(blocks) {
  // what a .md / .txt file would actually contain
  const md = EX.fmt === 'md', mk = s => md ? `<span class="xmk">${s}</span>` : '';
  return blocks.map(b => {
    const t = esc(b.textContent.replace(/\s+/g, ' ').trim());
    if (b.tagName === 'H1') return md ? `${mk('#')} ${t}` : t.toUpperCase();
    if (b.tagName === 'H2') return md ? `${mk('##')} ${t}` : t;
    if (b.tagName === 'H3') return md ? `${mk('###')} ${t}` : t;
    if (b.tagName === 'H4') return md ? `${mk('####')} ${t}` : t;
    if (b.classList.contains('sub')) return md ? `${mk('*')}${t}${mk('*')}` : t;
    if (md) return b.innerHTML.replace(/\s+/g, ' ').trim().replace(/<\/?(b|strong)>/g, '<span class="xmk">**</span>').replace(/<\/?(i|em)>/g, '<span class="xmk">*</span>').replace(/<sup>(\d+)<\/sup>/g, '<span class="xmk">[^$1]</span>').replace(/<(?!\/?span)[^>]+>/g, '');
    return t;
  }).join('\n\n');
}
function renderExport() {
  const [, name, ext, kind, hint] = exFmt();
  $('#exExt').textContent = ext;
  // options: only what this format can carry
  const seg = (k, opts) => `<div class="segc" role="group">${opts.map(o => `<button data-ex="${k}" data-v="${o}" aria-pressed="${EX[k] === o}">${o}</button>`).join('')}</div>`;
  const sel = (k, opts) => `<select class="sinp" data-ex="${k}">${opts.map(o => `<option${EX[k] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
  const tg = (k, l) => `<div class="exrow"><span>${l}</span><button class="tgl" role="switch" data-ex="${k}" aria-checked="${EX[k]}" aria-label="${l}"></button></div>`;
  const sw = (k, list) => `<div class="exsw">${list.map(([n, c]) => `<button data-ex="${k}" data-v="${n}" style="--c:${c || EX_PAPER.find(p => p[0] === EX.paper)[2]}" aria-pressed="${EX[k] === n}" title="${n}" aria-label="${n}"></button>`).join('')}</div>`;
  let h = `<div class="exsec"><h3>Format</h3><div class="exfmts">${EX_FMTS.map(([k, l, e]) => `<button class="exfmt" data-fmt="${k}" aria-pressed="${EX.fmt === k}"><b>${l}</b><small>${e}</small></button>`).join('')}</div><p class="exhint">${hint}</p></div>`;
  if (kind === 'paged') h += `<div class="exsec"><h3>Page</h3><div class="exrow"><span>Size</span>${sel('size', Object.keys(EX_SIZES))}</div><div class="exrow"><span>Margins</span>${seg('margin', Object.keys(EX_MARGINS))}</div>${tg('nums', 'Page numbers')}</div>`;
  if (kind !== 'src') h += `<div class="exsec"><h3>Text</h3><div class="exrow"><span>Font</span>${sel('font', Object.keys(EX_FONTS))}</div>
    ${kind === 'reader' ? '' : `<div class="exrow"><span>Size</span><div class="step"><button data-exs="-1" aria-label="Smaller">−</button><span>${EX.pt} pt</span><button data-exs="1" aria-label="Larger">+</button></div></div>`}
    <div class="exrow"><span>Line spacing</span>${seg('spacing', Object.keys(EX_SPACING))}</div></div>`;
  if (kind === 'paged' || kind === 'web') h += `<div class="exsec"><h3>Colours</h3><div class="exrow"><span>Paper</span>${sw('paper', EX_PAPER.map(p => [p[0], p[1]]))}</div><div class="exrow"><span>Headings</span>${sw('head', EX_HEAD)}</div></div>`;
  const real = EX_REALCM.includes(EX.fmt), cm = exCmMode(), open = comments.filter(c => !c.resolved && anchorOf(c.id)).length;
  const cmHint = !open ? 'This file has no open comments.' : cm === 'In the margin' ? `${name} shows them as real comments, with their replies, so whoever opens the file can answer or resolve them.`
    : cm === 'As notes' ? `Numbered after the text, with who wrote them.${real ? '' : ` ${name} can’t hold real comments.`}` : 'Resolved comments are always left out.';
  h += `<div class="exsec"><h3>Include</h3>${tg('title', 'Title and subtitle')}
    <div class="exrow"><span>Comments</span><div class="segc" role="group">${['Leave out', 'As notes', ...(real ? ['In the margin'] : [])].map(o => `<button data-ex="cmts" data-v="${o}" aria-pressed="${cm === o}">${o}</button>`).join('')}</div></div>
    <p class="exhint excm">${cmHint}</p>${tg('bib', 'Bibliography')}
    <p class="exhint">To export only part of the file, drag the bars at its start and end in the preview.</p></div>`;
  const keep = $('#exOpts').scrollTop; $('#exOpts').innerHTML = h; $('#exOpts').scrollTop = keep;
  exPreview();
}
function exPreview() {
  const [, , , kind] = exFmt(), host = $('#exPages'), blocks = exContent(true);
  const R = exRange(), out = R ? exOutside(R) : { before: [], after: [] };
  host.style.zoom = 1; host.innerHTML = '';
  $('#exWhole').hidden = !R;
  if (kind === 'src') {   // each block on its own, so the bars can stop between them
    const one = (b, dim) => `<div class="xsb${dim ? ' xdim' : ''}"${b.dataset.bi != null ? ` data-bi="${b.dataset.bi}"` : ''}>${exSource([b])}</div>`;
    host.innerHTML = `<div class="xsrc">${out.before.map(b => one(b, true)).join('')}${blocks.map(b => one(b)).join('')}${out.after.map(b => one(b, true)).join('')}</div>`;
    const words = blocks.reduce((n, b) => n + (b.textContent.match(/[\p{L}\p{N}’'-]+/gu) || []).length, 0);
    $('#exMeta').textContent = `${words.toLocaleString()} words${R ? ' · part of the file' : ''}`;
    exZoom(); exBars(); return;
  }
  const paper = EX_PAPER.find(p => p[0] === EX.paper), head = EX_HEAD.find(x => x[0] === EX.head)[1];
  // reader and web ignore page size and colour choices the format can't keep
  const [W, H] = kind === 'reader' ? [420, 640] : kind === 'web' ? [860, 0] : EX_SIZES[EX.size];
  const M = kind === 'reader' ? 34 : kind === 'web' ? 72 : EX_MARGINS[EX.margin];
  const vars = { '--xpaper': kind === 'reader' ? '#FBF8F1' : paper[1], '--xink': kind === 'reader' ? '#26231D' : paper[2], '--xfont': EX_FONTS[EX.font],
    '--xsize': (kind === 'reader' ? 15 : EX.pt * 4 / 3) + 'px', '--xlh': EX_SPACING[EX.spacing] };
  vars['--xhead'] = kind === 'reader' || !head ? vars['--xink'] : head;
  const nums = kind === 'paged' && EX.nums, foot = nums ? 28 : 0;
  // real comments: the page gets a markup margin on its right, the way Word and LibreOffice show them
  const MW = kind === 'paged' && exCmts.length ? 230 : 0;
  const newPage = (cut) => {
    const pg = document.createElement('div'); pg.className = 'xpg' + (kind === 'reader' ? ' reader' : kind === 'web' ? ' web' : '') + (MW && !cut ? ' withcm' : '') + (cut ? ' xout' : '');
    Object.entries(vars).forEach(([k, v]) => pg.style.setProperty(k, v));
    pg.style.width = W + MW + 'px'; pg.style.height = H ? H + 'px' : 'auto';
    if (MW) pg.style.setProperty('--xpw', W + 'px');
    const pc = document.createElement('div'); pc.className = 'xpc';
    if (H) Object.assign(pc.style, { left: M + 'px', right: M + MW + 'px', top: M + 'px', bottom: (M + foot) + 'px' });
    else Object.assign(pc.style, { position: 'static', padding: `${M}px ${M + 40}px` });
    pg.append(pc); host.append(pg); return pc;
  };
  // fill pages block by block; a block that doesn't fit starts the next page (a heading never sits alone at a page's
  // foot). What's left out gets pages of its own, dimmed, so the part that goes out starts on a page of its own,
  // exactly as it will be in the file.
  const flow = (list, cut) => {
    if (!list.length) return;
    let pc = newPage(cut);
    if (!H) { list.forEach(b => pc.append(b)); return; }
    list.forEach(b => {
      pc.append(b);
      if (pc.scrollHeight > pc.clientHeight + 1 && pc.children.length > 1) {
        const prev = pc.children[pc.children.length - 2], move = /^H[1-4]$/.test(prev.tagName) ? [prev, b] : [b];
        pc = newPage(cut); pc.append(...move);
      }
    });
  };
  if (H) { flow(out.before, true); flow(blocks); flow(out.after, true); }
  else flow([...out.before, ...blocks, ...out.after]);   // one long page: the cut parts are only dimmed
  const pages = [...host.querySelectorAll(':scope > .xpg:not(.xout)')];
  if (nums) pages.forEach((p, i) => p.insertAdjacentHTML('beforeend', `<div class="xpn" style="bottom:${Math.round(M / 2)}px;left:0;width:${W}px">${i + 1}</div>`));
  // one balloon per comment, level with its passage; balloons stack downward rather than overlap
  if (MW) pages.forEach(pg => {
    const top0 = pg.getBoundingClientRect().top; let last = 0;
    pg.querySelectorAll('.xcm').forEach(a => {
      const c = exCmts[a.dataset.n - 1]; if (!c) return;
      const b = document.createElement('div'); b.className = 'xbal';
      const who = r => esc(PEOPLE[r.author]?.name || 'Unknown');
      b.innerHTML = `<b>${who(c)}</b><p>${esc(c.body)}</p>${(c.replies || []).map(r => `<div class="xrep"><b>${who(r)}</b><p>${esc(r.body)}</p></div>`).join('')}`;
      pg.append(b);
      const y = Math.max(a.getBoundingClientRect().top - top0 - 4, last + 6);
      b.style.top = y + 'px'; b.style.left = W + 12 + 'px'; b.style.width = MW - 24 + 'px';
      last = y + b.offsetHeight;
    });
  });
  const cmN = MW ? ` · ${exCmts.length} ${exCmts.length === 1 ? 'comment' : 'comments'}` : '';
  $('#exMeta').textContent = (kind === 'web' ? 'One page' : kind === 'reader' ? `About ${pages.length} screens` : `${pages.length} ${pages.length === 1 ? 'page' : 'pages'} · ${EX.size}${cmN}`) + (R ? ' · part of the file' : '');
  exZoom(); exBars();
}
// The two bars: one above the first block that goes out, one under the last (its notes and sources included). Drag
// one over the text to cut from the start or the end; each stops between blocks. Letting go lays the pages out again.
function exBars() {
  const host = $('#exPages'); host.querySelectorAll('.xcut').forEach(b => b.remove());
  const all = [...host.querySelectorAll('[data-bi]')]; if (all.length < 2) return;
  ['top', 'end'].forEach(side => {
    const b = document.createElement('div'); b.className = 'xcut ' + side; b.dataset.cut = side;
    b.innerHTML = `<span class="xgrip"></span><span class="xcl">${side === 'top' ? 'Drag down to start later' : 'Drag up to end sooner'}</span>`;
    b.title = side === 'top' ? 'Where the export starts' : 'Where the export ends';
    host.append(b);
  });
  exPlaceBars();
}
// block edges in the host's own units (the preview is scaled with zoom)
function exEdge(el, side) {
  const host = $('#exPages'), z = parseFloat(host.style.zoom) || 1, hr = host.getBoundingClientRect(), r = el.getBoundingClientRect();
  const page = el.closest('.xpg, .xsrc') || el, pr = page.getBoundingClientRect();
  return { y: ((side === 'top' ? r.top : r.bottom) - hr.top) / z, left: (pr.left - hr.left) / z, width: pr.width / z };
}
function exPlaceBars(from, to) {
  const host = $('#exPages'), all = [...host.querySelectorAll('[data-bi]')];
  let first, end;
  if (from == null) {   // as laid out: the first block that goes out, and the last thing (its notes and sources too)
    const out = [...host.querySelectorAll('.xpc > *, .xsrc > .xsb')].filter(b => !b.classList.contains('xdim'));
    first = out.find(b => b.dataset.bi != null); end = out.at(-1);
  } else {   // while dragging: the blocks the bars are on
    first = all.find(b => +b.dataset.bi === from); end = all.findLast(b => +b.dataset.bi === to);
  }
  const put = (bar, el, side) => { if (!bar || !el) return; const e = exEdge(el, side); Object.assign(bar.style, { top: (side === 'top' ? e.y - 9 : e.y + 1) + 'px', left: e.left + 'px', width: e.width + 'px' }); };
  put(host.querySelector('.xcut.top'), first, 'top'); put(host.querySelector('.xcut.end'), end, 'bottom');
}
let exDrag = null;
$('#exPages').addEventListener('pointerdown', e => {
  const bar = e.target.closest('.xcut'); if (!bar || e.button !== 0) return;
  e.preventDefault(); bar.setPointerCapture(e.pointerId);
  const host = $('#exPages'), all = [...host.querySelectorAll('[data-bi]')], inn = all.filter(b => !b.classList.contains('xdim'));
  exDrag = { bar, side: bar.dataset.cut, all, n: exBlockCount(), from: +inn[0].dataset.bi, to: +inn.at(-1).dataset.bi, y: e.clientY };
  bar.classList.add('on'); document.body.classList.add('xcutting');
});
$('#exPages').addEventListener('pointermove', e => {
  const d = exDrag; if (!d) return;
  d.y = e.clientY; exDragTo();
  // near the top or bottom of the preview: scroll
  const pv = $('#exPv'), r = pv.getBoundingClientRect(); clearInterval(d.scroll);
  const edge = e.clientY < r.top + 40 ? -1 : e.clientY > r.bottom - 40 ? 1 : 0;
  if (edge) d.scroll = setInterval(() => { pv.scrollTop += edge * 16; exDragTo(); }, 16);
});
function exDragTo() {
  const d = exDrag, y = d.y;
  // the block under the pointer, and which edge of it is nearer
  let at = null;
  for (const b of d.all) { const r = b.getBoundingClientRect(); if (y < r.bottom || b === d.all.at(-1)) { at = { b, i: +b.dataset.bi, below: y > (r.top + r.bottom) / 2 }; break; } }
  if (!at) return;
  if (d.side === 'top') d.from = Math.min(at.i + (at.below ? 1 : 0), d.to);
  else d.to = Math.max(at.i - (at.below ? 0 : 1), d.from);
  d.all.forEach(b => b.classList.toggle('xdim', +b.dataset.bi < d.from || +b.dataset.bi > d.to));
  exPlaceBars(d.from, d.to);
}
function exDragEnd() {
  const d = exDrag; if (!d) return; exDrag = null;
  clearInterval(d.scroll); document.body.classList.remove('xcutting');
  const pv = $('#exPv'), was = d.bar.getBoundingClientRect().top;
  EX.range = d.from === 0 && d.to >= d.n - 1 ? null : { from: d.from, to: d.to };
  exPreview();
  // keep the bar you dragged where it was on screen
  const bar = $('#exPages').querySelector(`.xcut.${d.side}`); if (bar) pv.scrollTop += bar.getBoundingClientRect().top - was;
}
$('#exPages').addEventListener('pointerup', exDragEnd);
$('#exPages').addEventListener('pointercancel', exDragEnd);
$('#exWhole').addEventListener('click', () => { EX.range = null; exPreview(); });
function exZoom() {
  const host = $('#exPages'), first = host.firstElementChild; if (!first) return;
  // Fit: a whole page in view, like a print preview (the web page only fits its width)
  const pv = $('#exPv'), w = (pv.clientWidth - 48) / first.offsetWidth, h = (pv.clientHeight - 72) / first.offsetHeight;
  host.style.zoom = EX.zoom === 'fit' ? Math.min(1, first.classList.contains('web') || first.classList.contains('xsrc') ? w : Math.min(w, h)).toFixed(3) : 1;
  exPlaceBars();   // the bars follow the new scale
}
function showExport() {
  closeFly(); closeFind(); toggleFileMenu(false); selmenu.hidden = true; hideBib(); hideStats(); hideCompare();
  if (!board.hidden) { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; }
  pauseFocus(); app.classList.add('at-exp'); exv.hidden = false;
  EX.size = FILESET[fileKey()]?.size || SET.exSize || EX.size;   // File settings › Export page size, else Settings
  EX.range = null;   // the whole file, until you drag the bars
  $('#exName').value = docTitle(); setNav('export'); renderExport(); $('#exPv').scrollTop = 0;
}
function hideExport() { hideCompare(); if (exv.hidden) return; app.classList.remove('at-exp'); exv.hidden = true; }
function closeExport() { hideExport(); setNav('home'); render(); if (SET.pages) { pageStyles(); schedulePages(); } }   // page view follows export's choices
$('#exBack').addEventListener('click', closeExport);
$('#exOpts').addEventListener('click', e => {
  const f = e.target.closest('[data-fmt]'), b = e.target.closest('button[data-ex]'), s = e.target.closest('[data-exs]');
  if (f) EX.fmt = f.dataset.fmt;
  else if (b && b.classList.contains('tgl')) EX[b.dataset.ex] = !EX[b.dataset.ex];
  else if (b) EX[b.dataset.ex] = b.dataset.v;
  else if (s) EX.pt = Math.max(9, Math.min(16, EX.pt + +s.dataset.exs));
  else return;
  renderExport();
});
$('#exOpts').addEventListener('change', e => { const k = e.target.dataset.ex; if (k) { EX[k] = e.target.value; renderExport(); } });
exv.querySelector('.exzoom').addEventListener('click', e => {
  const b = e.target.closest('[data-exz]'); if (!b) return;
  EX.zoom = b.dataset.exz; exv.querySelectorAll('[data-exz]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); exZoom();
});
window.addEventListener('resize', () => { if (!exv.hidden) exZoom(); });
// Export: the Save dialog, then the file. PDF is the preview's own pages printed to a file; the rest are built
// from the same content (src/export/formats.js). The folder you exported to last is offered next time.
const LANG_TAGS = { 'English (US)': 'en-US', 'English (UK)': 'en-GB', 'English (Canada)': 'en-CA', 'English (Australia)': 'en-AU', 'Español (Argentina)': 'es-AR', 'Español (Bolivia)': 'es-BO', 'Español (Chile)': 'es-CL', 'Español (Colombia)': 'es-CO', 'Español (Costa Rica)': 'es-CR', 'Español (Cuba)': 'es-CU', 'Español (Ecuador)': 'es-EC', 'Español (El Salvador)': 'es-SV', 'Español (España)': 'es-ES', 'Español (Estados Unidos)': 'es-US', 'Español (Filipinas)': 'es-PH', 'Español (Guatemala)': 'es-GT', 'Español (Guinea Ecuatorial)': 'es-GQ', 'Español (Honduras)': 'es-HN', 'Español (México)': 'es-MX', 'Español (Nicaragua)': 'es-NI', 'Español (Panamá)': 'es-PA', 'Español (Paraguay)': 'es-PY', 'Español (Perú)': 'es-PE', 'Español (Puerto Rico)': 'es-PR', 'Español (República Dominicana)': 'es-DO', 'Español (Uruguay)': 'es-UY', 'Español (Venezuela)': 'es-VE', 'Français': 'fr-FR', 'Deutsch': 'de-DE', 'Português (Portugal)': 'pt-PT', 'Português (Brasil)': 'pt-BR', 'Italiano': 'it-IT' };
// every language there can be a dictionary for (src-tauri/src/spell.rs), and each one's dictionary. The menus list
// the ones installed: some ship with the app, the others come as language packs.
const SPELL_DICTS = { 'English (US)': 'en_US', 'English (UK)': 'en_GB', 'English (Canada)': 'en_CA', 'English (Australia)': 'en_AU', 'Español (Argentina)': 'es_AR', 'Español (Bolivia)': 'es_BO', 'Español (Chile)': 'es_CL', 'Español (Colombia)': 'es_CO', 'Español (Costa Rica)': 'es_CR', 'Español (Cuba)': 'es_CU', 'Español (Ecuador)': 'es_EC', 'Español (El Salvador)': 'es_SV', 'Español (España)': 'es_ES', 'Español (Estados Unidos)': 'es_US', 'Español (Filipinas)': 'es_PH', 'Español (Guatemala)': 'es_GT', 'Español (Guinea Ecuatorial)': 'es_GQ', 'Español (Honduras)': 'es_HN', 'Español (México)': 'es_MX', 'Español (Nicaragua)': 'es_NI', 'Español (Panamá)': 'es_PA', 'Español (Paraguay)': 'es_PY', 'Español (Perú)': 'es_PE', 'Español (Puerto Rico)': 'es_PR', 'Español (República Dominicana)': 'es_DO', 'Español (Uruguay)': 'es_UY', 'Español (Venezuela)': 'es_VE', 'Français': 'fr', 'Deutsch': 'de_DE', 'Português (Portugal)': 'pt_PT', 'Português (Brasil)': 'pt_BR' };
const SPELL_LANGS = Object.keys(SPELL_DICTS).filter(n => !window.SPELL_INSTALLED || window.SPELL_INSTALLED.includes(SPELL_DICTS[n]));
function exOptions() {
  const [, , , kind] = exFmt(), paper = EX_PAPER.find(p => p[0] === EX.paper), head = EX_HEAD.find(x => x[0] === EX.head)[1];
  const [W, H] = EX_SIZES[EX.size] || EX_SIZES.A4;
  const plainPaper = kind !== 'paged' && kind !== 'web';
  // in a file someone else opens, "You" means nothing: your comments carry the name from Settings › Your name
  const me = (SET.name || '').trim() || 'You', who = k => (isMe(k) ? me : PEOPLE[k]?.name || 'Unknown');
  const ink = plainPaper ? '#1D1D1F' : paper[2];
  return {
    W, H, M: EX_MARGINS[EX.margin], nums: EX.nums, pt: EX.pt, lh: EX_SPACING[EX.spacing], font: EX.font,
    paper: plainPaper ? '#FFFFFF' : paper[1], ink, head: (!plainPaper && head) || ink,
    title: $('#exName').value.trim() || docTitle(), lang: LANG_TAGS[SET.lang] || 'en-US', author: me === 'You' ? '' : me,
    comments: exCmMode() === 'In the margin' ? exCmts.map(c => ({ author: who(c.author), body: c.body, replies: (c.replies || []).map(r => ({ author: who(r.author), body: r.body })) })) : [],
    zip: loadJSZip
  };
}
const EX_LABELS = { pdf: 'PDF document', docx: 'Word document', odt: 'OpenDocument text', rtf: 'Rich Text document', epub: 'EPUB book', html: 'Web page', md: 'Markdown', txt: 'Plain text' };
let exBusy = false;
async function doExport() {
  if (exBusy) return;
  const [fmt, , ext] = exFmt(), name = $('#exName').value.trim() || docTitle();
  const n = exCmMode() === 'In the margin' ? exCmts.length : 0;
  const inv = (c, a, o) => __TAURI__.core.invoke(c, a, o);
  const path = await inv('export_pick', { name, ext, label: EX_LABELS[fmt], dir: SET.exDir || null }).catch(e => { toast('Couldn’t open the Save dialog'); console.error(e); return null; });
  if (!path) return;
  exBusy = true; $('#exGo').disabled = true; const label = $('#exGo').textContent; $('#exGo').textContent = 'Exporting…';
  try {
    if (fmt === 'pdf') await exportPDF(path);
    else {
      const bytes = await EXPORT.build(fmt, exContent(), exOptions());
      await inv('export_write', bytes, { headers: { 'x-path': encodeURIComponent(path) } });
    }
    SET.exDir = path.replace(/[\\/][^\\/]*$/, '');
    const file = path.split(/[\\/]/).pop();
    toast(`Exported “${file}”${n ? ` with ${n} ${n === 1 ? 'comment' : 'comments'}` : ''}`, () => inv('export_reveal', { path }).catch(() => {}), 'Show in folder');
  } catch (e) { console.error(e); toast(`Couldn’t export “${name}${ext}”: ${String(e).slice(0, 80)}`); }
  finally { exBusy = false; $('#exGo').disabled = false; $('#exGo').textContent = label; exPreview(); }
}
$('#exGo').addEventListener('click', doExport);

/* --- page view (Settings › Writing): the text on sheets the size it's exported to --- */
// The sheets take the export's page size (File settings, else Settings), margins and type, so a page ends where it
// will in the PDF. Like export, a block that doesn't fit starts the next page, and a heading never sits alone at a
// page's foot. The space that moves a block down is a decoration in the editor (ED.setPads): the text never changes.
const PGV = { pads: '', n: 0, raf: 0 };
const pgNums = document.createElement('div'); pgNums.className = 'pgnums'; pgNums.setAttribute('aria-hidden', 'true'); doc.append(pgNums);
function pageGeom() {
  const [W, H] = EX_SIZES[FILESET[fileKey()]?.size || SET.exSize] || EX_SIZES.A4;
  const s = Math.max(.4, Math.min(TZ.z, (doc.clientWidth - 64) / W));   // zoom makes it bigger, as far as the window allows
  return { s, W: W * s, H: H * s, M: EX_MARGINS[EX.margin] * s, foot: (EX.nums ? 28 : 0) * s, gap: 24 };
}
// the page's look in page view: run by applySettings, after the usual text settings, so it wins over them
function pageStyles() {
  const on = !!SET.pages; app.classList.toggle('pageview', on);
  if (!on) { page.style.width = page.style.padding = page.style.minHeight = ''; return; }
  const g = pageGeom();
  page.style.fontFamily = EX_FONTS[EX.font] || FONTS[SET.font];
  page.style.fontSize = EX.pt * 4 / 3 * g.s + 'px'; page.style.lineHeight = EX_SPACING[EX.spacing];
  page.style.maxWidth = 'none'; page.style.width = g.W + 'px'; page.style.padding = `${g.M}px ${g.M}px 0`;
  page.style.setProperty('--pgh', g.H + 'px'); page.style.setProperty('--pgs', g.H + g.gap + 'px'); page.style.setProperty('--pgm', g.M + 'px');
}
const schedulePages = () => { if (!PGV.raf) PGV.raf = requestAnimationFrame(() => { PGV.raf = 0; paginate(); }); };
function paginate() {
  if (!window.ED) return;
  if (!SET.pages) { if (PGV.pads) { PGV.pads = ''; ED.setPads([]); } pgNums.innerHTML = ''; PGV.n = 0; return; }
  if (!page.offsetParent) return;   // the gallery or another view is in front: measure when the page is back
  pageStyles();
  const g = pageGeom(), stride = g.H + g.gap, cTop = g.M, cBot = g.H - g.M - g.foot, top0 = page.getBoundingClientRect().top;
  const pageOf = y => Math.floor(y / stride);
  // each block where it would be with this run's spacing: its gap to the block before (margins already collapsed,
  // and padding is inside the block, so the gap doesn't depend on the spacing given before) and its own height
  const list = ED.blocks().filter(b => getComputedStyle(b.dom).position !== 'absolute').map(({ pos, dom }) => {
    const r = dom.getBoundingClientRect(), old = parseFloat(dom.style.paddingTop) || 0, cs = getComputedStyle(dom);
    // export counts a block's bottom margin when it checks the fit, and keeps its top margin at the head of a page
    return { pos, dom, r, h: r.height - old, mt: parseFloat(cs.marginTop) || 0, mb: parseFloat(cs.marginBottom) || 0, head: /^H[1-4]$/.test(dom.tagName) };
  });
  const placed = [];
  const place = (i, prev) => {
    const b = list[i], top = prev ? prev.bottom + (b.r.top - list[i - 1].r.bottom) : b.r.top - top0;
    let pad = 0, k = pageOf(top), local = top - k * stride;
    if (local >= g.H) { k++; local -= stride; }                      // starts in the gap between two sheets
    if (local < cTop + b.mt) pad = cTop + b.mt - local;              // in the top margin: down to where text starts
    else if (local + b.h + b.mb > cBot && prev && pageOf(prev.bottom - 1) >= k) pad = stride + cTop + b.mt - local;   // doesn't fit, and isn't first on its page
    return { b, top, pad, bottom: top + pad + b.h };
  };
  for (let i = 0; i < list.length; i++) {
    let p = place(i, placed[i - 1]);
    const prev = placed[i - 1];
    // a heading would end its page: it goes to the next one with this block
    if (p.pad > cTop && prev && prev.b.head && !prev.pad) {
      const lt = prev.top - pageOf(prev.top) * stride, before = placed[i - 2];
      if (before && pageOf(before.bottom - 1) >= pageOf(prev.top)) {
        prev.pad = stride + cTop + prev.b.mt - lt; prev.bottom = prev.top + prev.pad + prev.b.h;
        p = place(i, prev);
      }
    }
    placed.push(p);
  }
  const pads = placed.filter(p => p.pad > .5).map(p => [p.b.pos, Math.round(p.pad)]), sig = JSON.stringify(pads);
  const n = Math.max(1, pageOf(Math.max(0, (placed.at(-1)?.bottom || 0) - 1)) + 1);
  page.style.minHeight = n * stride - g.gap + 'px';
  // what the page shows now (another file's text drops the spacing) against what it should show
  const shown = placed.every(p => Math.round(parseFloat(p.b.dom.style.paddingTop) || 0) === (p.pad > .5 ? Math.round(p.pad) : 0));
  if (sig !== PGV.pads || !shown) { PGV.pads = sig; ED.setPads(pads); layout(); drawSbarMarks(); }
  // page numbers, where export puts them (centred in the bottom margin)
  Object.assign(pgNums.style, { top: page.offsetTop + 'px', left: page.offsetLeft + 'px', width: g.W + 'px' });
  if (n !== PGV.n || pgNums.dataset.s !== String(stride)) {
    PGV.n = n; pgNums.dataset.s = stride;
    pgNums.innerHTML = EX.nums ? Array.from({ length: n }, (_, k) => `<span style="top:${k * stride + g.H - g.M / 2}px">${k + 1}</span>`).join('') : '';
  }
}
new ResizeObserver(() => { if (SET.pages) schedulePages(); }).observe(page);
window.addEventListener('resize', () => { if (SET.pages) { pageStyles(); schedulePages(); } });

/* --- settings --- */
// App-wide preferences. One schema drives the category list, the rows and the search; most rows act on the editor live.
const setv = $('#settings');
var SET = {   // var, not const: some renderers run at load before this line, and read SET?.x with a fallback
  font: 'Literata', size: 18, width: 'Medium', spacing: 'Relaxed', trail: true, typewriter: false, pages: false, dim: 'Paragraph', edges: true, mdkeys: true,
  theme: 'Dark', accent: '#6C47FF', rail: app.classList.contains('wide') ? 'Extended' : 'Collapsed',
  lang: 'English (US)', spell: true, complete: true, completeKey: 'Enter', completeMin: '8 letters', quotes: true, dashes: true,
  wordGoals: false, goal: 1500, daily: STATS.daily, idle: '2 min', streak: 100, sessionWords: true,
  noteColor: 'Take turns', noteSort: 'Newest first',
  name: 'You', marks: 'Corner marks', resolved: 'Collapse', peek: true,
  style: 'Chicago author-date',
  folder: '~/Documents/Writing', versions: '90 days', backup: false, backupDir: '',
  exFmt: 'PDF', exSize: 'A4', exFont: 'Same as the editor', exFolder: '',
  zoomPct: Math.round(TZ.z * 100) + '%', motion: true, sendKey: 'Ctrl Enter', syncAgo: true, keepLocal: true, updates: true,
  impComments: 'Keep as comments', impTitle: true, sprMin: '25 min', sprFocus: true, sprLock: false
};
// Saved settings. Zoom and the sidebar's width are per screen (kept in this computer's local storage), never in the folder.
if (BW && BW.settings) { const s = { ...BW.settings }; delete s.zoomPct; delete s.rail; Object.assign(SET, s); }
// What belongs to this computer, not the projects folder (persist.js keeps it): the open tabs and the export
// folders. A folder shared by two computers through cloud storage then holds nothing either one keeps changing.
// Before this, they were in workspace.json, where they're still read from the first time.
const DEVICE_KEY = 'we-device', DEVICE_SETTINGS = ['exDir', 'exFolder', 'backup', 'backupDir', 'keepLocal', 'updates'];
const DEVICE = (() => { try { return JSON.parse(localStorage.getItem(DEVICE_KEY)) || null; } catch { return null; } })();
// this computer, apart from any other with the same projects folder: new ids end in its mark (two computers adding a
// note at once never both make n12)
const DEVICE_ID = (DEVICE && DEVICE.id) || crypto.randomUUID().replace(/-/g, '').slice(0, 12), MARK = '.' + DEVICE_ID.slice(0, 5);
if (DEVICE && DEVICE.settings) for (const k of DEVICE_SETTINGS) if (DEVICE.settings[k] !== undefined) SET[k] = DEVICE.settings[k];
SET.me = ME;   // this computer's comment-author ID (see PEOPLE)
SET.names = NAMED;   // the names you gave comment authors (Rename…)
// Spanish and Portuguese gained a second variety (Argentina, Brasil): the names saved before mean Spain and Portugal
const LANG_RENAMED = { 'Español': 'Español (España)', 'Português': 'Português (Portugal)' };
if (LANG_RENAMED[SET.lang]) SET.lang = LANG_RENAMED[SET.lang];
Object.values(FILESET).forEach(fs => { if (fs && LANG_RENAMED[fs.lang]) fs.lang = LANG_RENAMED[fs.lang]; });
if (BOOT && BOOT.root) SET.folder = BOOT.root;
// words added with "Add to dictionary" (every language); kept in the workspace
const USERWORDS = bootOr('userWords', []);
if (/^~/.test(SET.exFolder || '')) SET.exFolder = '';   // the prototype's made-up path
delete SET.library;
// the backup folder lives in the app's own config (so it runs even before the page loads); Settings shows it
SET.backup = false; SET.backupDir = '';
if (window.__TAURI__) __TAURI__.core.invoke('backup_info').then(d => { SET.backup = !!d; SET.backupDir = d || ''; if (!setv.hidden) renderSettingsKeep(); runBackup(false); }).catch(() => {});
// The daily copy to the second folder: at start, then checked every hour (it only copies once a day)
async function runBackup(force) {
  if (!window.__TAURI__ || !SET.backup) return;
  try { await window.PERSIST?.save(); const d = await __TAURI__.core.invoke('backup_run', { force, elsewhere: window.PERSIST?.elsewhere() || [] }); if (d && force) toast('Backed up to the second folder'); }
  catch (e) { console.error('backup', e); if (!runBackup.warned) { runBackup.warned = true; toast(`Couldn’t back up: ${String(e).slice(0, 90)}`); } }
}
setInterval(() => runBackup(false), 36e5);
const PATH_EMPTY = { exFolder: 'Where you last exported', backupDir: 'Not set' };
// Settings › "Change…": the system folder picker
async function pickPath(k) {
  const inv = (c, a) => __TAURI__.core.invoke(c, a);
  const title = { folder: 'Move the projects folder to…', exFolder: 'Save exports to', backupDir: 'Back up to' }[k] || 'Choose a folder';
  const start = k === 'exFolder' ? SET.exFolder || SET.exDir : k === 'folder' ? null : null;
  const dir = await inv('folder_pick', { title, start: start || null }).catch(e => { toast('Couldn’t open the folder picker'); console.error(e); return null; });
  if (!dir) return false;
  if (k === 'exFolder') { SET.exFolder = SET.exDir = dir; }
  else if (k === 'backupDir') {
    try { const d = await inv('backup_set', { dest: dir }); SET.backup = true; SET.backupDir = d; await runBackup(true); }
    catch (e) { toast(String(e)); return false; }
  } else if (k === 'folder') {
    try {
      await window.PERSIST?.save();
      const old = SET.folder, root = await inv('store_move', { dest: dir });
      SET.folder = root; if (window.BOOT) BOOT.root = root;
      toast(`Moved to ${root}. The old folder is still at ${old}; delete it when you’re ready.`);
    } catch (e) { toast(`Couldn’t move the projects folder: ${String(e).slice(0, 100)}`); return false; }
  }
  renderSettingsKeep(); return true;
}
// Cloud storage: the folders the cloud apps on this computer keep (OneDrive, Google Drive, Dropbox, iCloud), found
// on disk by the Rust side (cloud.rs) — Wraither never goes online for this. The projects folder can move into one,
// as <cloud>\Wraither, and the cloud app uploads it. Settings › Files & saving, and the first start, offer it.
const CLOUD = { list: [], ready: null };
CLOUD.ready = window.__TAURI__ ? __TAURI__.core.invoke('cloud_folders').then(l => { CLOUD.list = l || []; }).catch(e => console.error('cloud folders', e)) : Promise.resolve();
// the cloud folder the projects folder is in, if any
// Settings › Keep on this computer (on unless turned off, per computer): the projects folder stays downloaded (cloud.rs)
function keepLocal() {
  if (!DESK || !cloudHere()) return;
  __TAURI__.core.invoke('cloud_pin', { on: SET.keepLocal !== false }).catch(e => console.error('keep on this computer', e));
}
CLOUD.ready.then(() => { drawSave(); if (SET.keepLocal !== false && !window.BOOT_ERROR && !(window.BOOT && BOOT.rootMissing)) keepLocal(); });
function cloudHere() {
  const f = (SET.folder || '').toLowerCase().replace(/[\\/]+$/, '');
  return CLOUD.list.find(c => { const p = c.path.toLowerCase().replace(/[\\/]+$/, ''); return f === p || f.startsWith(p + '\\'); }) || null;
}
// Moves the projects folder into a cloud folder. One that already holds a Wraither folder (another computer's) is
// never written into: it's offered to use instead (cloudUse).
async function cloudMove(c) {
  if (c.has_wraither) return cloudOffer(c);
  const inv = (k, a) => __TAURI__.core.invoke(k, a);
  try {
    await window.PERSIST?.save();
    const old = SET.folder, root = await inv('cloud_move', { path: c.path });
    SET.folder = root; if (window.BOOT) BOOT.root = root;
    // (on a first start the old folder holds only the starter file: no need to mention it)
    toast(window.BOOT && !BOOT.ws ? `Your writing is now in ${c.label}.` : `Your writing is now in ${c.label}. The old folder is still at ${old}; delete it when you’re ready.`);
    keepLocal(); drawSave();
  } catch (e) {
    if (String(e) === 'exists') { c.has_wraither = true; return cloudOffer(c); }
    toast(`Couldn’t move to ${c.label}: ${String(e).slice(0, 100)}`);
  }
  if (!setv.hidden) renderSettingsKeep();
}
// a Wraither folder from another computer is in that cloud folder: use it here too?
function cloudOffer(c) {
  closeFly();
  const fresh = window.BOOT && !BOOT.ws;
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc" role="dialog" aria-modal="true" aria-label="Use your writing from ${esc(c.label)}">
    <h3>Use your writing from ${esc(c.label)}?</h3>
    <p class="gdhint">${esc(c.label)} already has a Wraither folder, from another computer. Wraither can use it here too, so both computers work on the same projects.</p>
    ${fresh ? '' : `<p class="gdhint">The projects on this computer stay where they are, in ${esc(SET.folder)}. Open… brings any of them in.</p>`}
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-clouduse="${esc(c.path)}">Use it</button></div></div></div>`;
}
modal.addEventListener('click', async e => {
  const b = e.target.closest('[data-clouduse]'); if (!b) return;
  const c = CLOUD.list.find(x => x.path === b.dataset.clouduse); if (!c) return;
  b.disabled = true;
  // nothing of this computer's may be written into the other computer's folder: saving stops first, for good
  // (the page loads again from the new folder)
  await window.PERSIST?.stop();
  try { await __TAURI__.core.invoke('cloud_use', { path: c.path }); location.reload(); }
  catch (er) { window.PERSIST?.resume(); b.disabled = false; toast(`Couldn’t use it: ${String(er).slice(0, 100)}`); }
});
// The projects folder wasn't there at start: a cloud app signed out or not running yet, a drive not connected.
// The app opened on the usual folder instead (what you write meanwhile is saved there, never lost) and says so
// until you choose: try again (the folder has come back: the page loads from it), or work here for now (the next
// start looks for your folder again).
function rootMissingAsk(msg = '') {
  const p = BOOT.rootMissing, c = CLOUD.list.find(x => p.toLowerCase().startsWith(x.path.toLowerCase()));
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc must" role="dialog" aria-modal="true" aria-label="Your projects folder isn’t available">
    <h3>Your projects folder isn’t available</h3>
    <p class="gdhint">Wraither keeps your writing in <b>${esc(p)}</b>, but it isn’t there right now. ${c ? `Check that ${esc(c.label)} is running and signed in.` : 'If it’s in a cloud folder, check that its app is running and signed in. If it’s on another drive, connect it.'}</p>
    ${msg ? `<p class="srcmsg">${esc(msg)}</p>` : ''}
    <p class="gdhint">Working here for now keeps what you write in ${esc(BOOT.root)}, apart from your projects.</p>
    <div class="dact"><button class="cancel" data-rootlocal>Work here for now</button><button class="post" data-rootretry>Try again</button></div></div></div>`;
  modal.querySelector('[data-rootretry]').focus();
}
modal.addEventListener('click', async e => {
  if (e.target.closest('[data-rootlocal]')) { closeModal(true); return; }
  if (!e.target.closest('[data-rootretry]')) return;
  if (await __TAURI__.core.invoke('root_retry').catch(() => false)) location.reload();
  else rootMissingAsk('Still not there.');
});
// First start, with a cloud app on this computer: where should the writing live?
function cloudFirstRun() {
  if (!DESK || !window.BOOT || BOOT.ws || window.BOOT_ERROR) return;   // only on a new projects folder
  CLOUD.ready.then(() => {
    if (!CLOUD.list.length || cloudHere() || modal.innerHTML) return;   // nothing to choose, or another dialog is up
    const opts = [{ path: '', label: 'On this computer', sub: SET.folder }, ...CLOUD.list.map(c => ({ path: c.path, label: `In ${c.label}`,
      sub: c.has_wraither ? 'Use the writing already there, from your other computer.' : 'Backed up, and on your other computers.' }))];
    modal.innerHTML = `<div class="scrim"><div class="dialog where" role="dialog" aria-modal="true" aria-label="Where should your writing live?">
      <h3>Where should your writing live?</h3>
      <div class="wopts" role="radiogroup">${opts.map((o, i) => `<button role="radio" aria-checked="${i === 1}" data-where="${esc(o.path)}"><b>${esc(o.label)}</b><small>${esc(o.sub)}</small></button>`).join('')}</div>
      <p class="gdhint">The cloud app on this computer does the uploading. You can change this later in Settings › Files &amp; saving.</p>
      <div class="dact"><button class="post" data-wherego>Continue</button></div></div></div>`;
    modal.querySelector('[data-wherego]').focus();
  });
}
modal.addEventListener('click', e => {
  const o = e.target.closest('[data-where]');
  if (o) { modal.querySelectorAll('[data-where]').forEach(b => b.setAttribute('aria-checked', String(b === o))); return; }
  if (!e.target.closest('[data-wherego]')) return;
  const pick = modal.querySelector('[data-where][aria-checked="true"]'), c = pick && CLOUD.list.find(x => x.path === pick.dataset.where);
  closeModal();
  if (c) cloudMove(c);
});
// Updates (update.rs): once a day, unless Settings › About turns it off, GitHub is asked whether there's a newer
// version. One found puts a quiet Update button in the footer (never a toast); it, and Settings › About, open it.
const UPD = { version: '', found: null, state: '', err: '' };   // state: '', checking, latest, installing
if (DESK) __TAURI__.app.getVersion().then(v => { UPD.version = v; drawUpdate(); }).catch(() => {});
async function updateCheck(byHand) {
  if (!DESK || UPD.state === 'checking' || UPD.state === 'installing') return;
  UPD.state = 'checking'; UPD.err = ''; drawUpdate();
  try {
    UPD.found = await __TAURI__.core.invoke('update_check'); UPD.state = UPD.found ? '' : 'latest';
    try { localStorage.setItem('we-update-at', String(Date.now())); } catch {}
  } catch (e) { UPD.state = ''; UPD.err = String(e) === 'offline' ? 'No connection' : 'Couldn’t check'; console.error('update check', e); }
  drawUpdate();
}
function drawUpdate() {
  const b = $('#updGo');
  if (b) { b.hidden = !UPD.found; if (UPD.found) b.title = `Wraither ${UPD.found.version} is ready to install`; }
  // the notice in the corner: once per version, until it's used or closed (the footer's Update button stays)
  const n = $('#updNote'), f = UPD.found;
  let gone = ''; try { gone = localStorage.getItem('we-update-dismissed') || ''; } catch {}
  if (n) {
    const show = !!f && gone !== f.version && UPD.state !== 'installing';
    if (show) n.querySelector('.unv').textContent = `Wraither ${f.version} is available`;
    n.hidden = !show;
  }
  if (!setv.hidden) renderSettingsKeep();
}
// at start (after a moment) and every hour after, if the last check was a day ago or more
function updateDue() {
  if (!DESK || SET.updates === false || window.BOOT_ERROR || UPD.found) return;
  let at = 0; try { at = +localStorage.getItem('we-update-at') || 0; } catch {}
  if (Date.now() - at > 20 * 36e5) updateCheck();
}
setTimeout(updateDue, 10e3); setInterval(updateDue, 36e5);
$('#updGo')?.addEventListener('click', () => updateAsk());
function updateNoteGone() { try { localStorage.setItem('we-update-dismissed', UPD.found?.version || ''); } catch {} drawUpdate(); }
$('#updNote')?.addEventListener('click', e => {
  if (e.target.closest('[data-unclose]')) updateNoteGone();
  else if (e.target.closest('[data-unopen]')) { updateNoteGone(); updateAsk(); }
});
function updateAsk() {
  const f = UPD.found; if (!f) return;
  closeFly();
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc" role="dialog" aria-modal="true" aria-label="Update Wraither">
    <h3>Wraither ${esc(f.version)} is ready</h3>
    ${f.notes ? `<div class="updnotes">${esc(f.notes)}</div>` : ''}
    <p class="gdhint">Wraither saves everything, closes while it updates, and opens again by itself. It takes a minute or so.</p>
    <p class="srcmsg" id="updMsg" hidden></p>
    <div class="dact"><button class="cancel" data-close>Later</button><button class="post" data-updgo>Update and restart</button></div></div></div>`;
  modal.querySelector('[data-updgo]').focus();
}
modal.addEventListener('click', async e => {
  const b = e.target.closest('[data-updgo]'); if (!b || UPD.state === 'installing') return;
  b.disabled = true; b.textContent = 'Downloading…'; UPD.state = 'installing';
  // everything is saved, and nothing more is, before the installer replaces the app (it closes for it)
  try { await window.PERSIST?.stop(); await __TAURI__.core.invoke('update_install'); }
  catch (er) {
    window.PERSIST?.resume(); UPD.state = ''; b.disabled = false; b.textContent = 'Try again';
    const m = $('#updMsg'); m.hidden = false;
    m.textContent = String(er) === 'offline' ? 'No connection. Try again when you’re online.' : `Couldn’t update: ${String(er).slice(0, 100)}`;
  }
});
const ZOOMS = ['80%', '90%', '100%', '110%', '125%', '150%', '175%', '200%'];
const FONTS = { Literata: "var(--serif)", Georgia: "Georgia,'Times New Roman',serif", Poppins: "var(--ui)", Mono: "ui-monospace,Consolas,'Courier New',monospace" };
const WIDTHS = { Narrow: 620, Medium: 728, Wide: 860 }, SPACING = { Compact: 1.55, Relaxed: 1.75, Airy: 1.95 };
const ACCENTS = ['#6C47FF', '#3E7BFA', '#1FA97A', '#E0833A', '#D9486B', '#8A8F98'];
// Keyboard shortcuts: [name, default keys]. Settings › Shortcuts changes them (SET.keys keeps only the ones you
// changed), and every handler asks hitKey(e, name), so the keys shown are always the keys that work: in Settings,
// the Ctrl / sheet, menus, the command palette and tooltips (paintKeys).
const KEYS = [['Command palette', 'Ctrl K'], ['Open a project', 'Ctrl O'], ['New project', 'Ctrl N'], ['Save as', 'Ctrl Shift S'], ['Export', 'Ctrl E'], ['Print', 'Ctrl P'],
  ['Close tab', 'Ctrl W'], ['Next tab', 'Ctrl Tab'], ['Previous tab', 'Ctrl Shift Tab'],
  ['Find and replace', 'Ctrl F'], ['Insert footnote', 'Ctrl Alt F'], ['Bookmark this line', 'Ctrl Alt B'], ['Writing sprint', 'Ctrl Alt S'],
  ['Comment on selection', 'Ctrl Alt M'], ['Resolve comment', 'Ctrl Alt R'],
  ['Focus mode', 'Ctrl Shift F'], ['Expand or collapse the sidebar', 'Ctrl \\'], ['Settings', 'Ctrl ,'], ['Keyboard shortcuts', 'Ctrl /'],
  ['Bigger text', 'Ctrl +'], ['Smaller text', 'Ctrl −'], ['Text size back to 100%', 'Ctrl 0']];
// other keys that also do it while the default is in use (the same key on other layouts, the number pad, AltGr)
const KEY_ALT = { 'Bigger text': ['Ctrl ='], 'Smaller text': ['Ctrl -'], 'Next tab': ['Ctrl PageDown'], 'Previous tab': ['Ctrl PageUp'], 'Expand or collapse the sidebar': ['Ctrl Alt \\'] };
// the editor's own keys, which can't be changed
const KEYS_FIXED = { 'Ctrl B': 'Bold', 'Ctrl I': 'Italic', 'Ctrl U': 'Underline', 'Ctrl Z': 'Undo', 'Ctrl Y': 'Redo', 'Ctrl Shift Z': 'Redo', 'Ctrl C': 'Copy', 'Ctrl V': 'Paste', 'Ctrl X': 'Cut', 'Ctrl A': 'Select all', 'Ctrl S': 'Save' };
const keyDef = name => (KEYS.find(r => r[0] === name) || [])[1] || '';
const keyOf = name => SET?.keys?.[name] || keyDef(name);
// a key press written the way shortcuts are ("Ctrl Shift F"). Letters come from the physical key when Alt or AltGr
// turned them into something else; Shift isn't part of a symbol it was needed to type (/ on a Spanish keyboard).
function comboOf(e) {
  let k = e.key;
  if (/^Key[A-Z]$/.test(e.code) && !/^[a-z]$/i.test(k)) k = e.code[3];
  k = k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k;
  const sym = k.length === 1 && !/[\p{L}\p{N}]/u.test(k);
  return [(e.ctrlKey || e.metaKey) && 'Ctrl', e.altKey && 'Alt', e.shiftKey && !sym && 'Shift', k].filter(Boolean).join(' ');
}
function hitKey(e, name) {
  const c = comboOf(e), b = keyOf(name);
  return c === b || (b === keyDef(name) && (KEY_ALT[name] || []).includes(c));
}
// shortcut text in the page: <kbd data-key="Export"> shows the keys; data-keytip="Export|Export…" makes the title "Export… · Ctrl E"
function paintKeys(root = document) {
  root.querySelectorAll('kbd[data-key]').forEach(k => { k.textContent = keyOf(k.dataset.key); });
  root.querySelectorAll('[data-keytip]').forEach(el => { const [name, base] = el.dataset.keytip.split('|'); el.title = `${base} · ${keyOf(name)}`; });
}
paintKeys();
// [id, title, icon, intro, rows]; a row is [key, label, hint, control]
const SETTINGS = [
  ['writing', 'Writing', 'pencil', 'How the page looks while you write.', [
    ['preview'],
    ['font', 'Font', 'The typeface of your text. The interface keeps its own.', ['select', Object.keys(FONTS)]],
    ['size', 'Text size', '', ['step', 14, 24, 1, 'px']],
    ['zoomPct', 'Zoom on this screen', 'Only you see it, and lines keep their length. The Bigger text and Smaller text shortcuts change it while you write.', ['select', ZOOMS]],
    ['width', 'Line width', 'How wide the writing column gets.', ['seg', Object.keys(WIDTHS)]],
    ['spacing', 'Line spacing', '', ['seg', Object.keys(SPACING)]],
    ['pages', 'Page view', 'Write on pages the size you export to, so you see where each one ends. The page size, margins and type come from Export.', ['toggle']],
    ['trail', 'Heading trail', 'Shows where you are (H1 › H2 › H3 › H4) when you scroll past a heading.', ['toggle']],
    ['typewriter', 'Typewriter scrolling', 'Keeps the line you’re writing in the middle of the screen.', ['toggle']],
    ['dim', 'Focus mode keeps bright', 'Everything else fades while you write.', ['seg', ['Paragraph', 'Sentence', 'Everything']]],
    ['edges', 'Panels at the screen edges', 'In focus mode, moving the pointer to the left or right edge of the screen brings out the sidebar or the comments.', ['toggle']],
    ['mdkeys', 'Typing shortcuts', '# heading, ## subheading, ### minor heading, > quote, - list, 1. numbered list, **bold**, *italic*, --- then Enter for a section break.', ['toggle']]]],
  ['look', 'Appearance', 'palette', '', [
    ['theme', 'Theme', '', ['seg', ['Light', 'Dark', 'Darker']]],
    ['accent', 'Accent colour', 'Used for selection, the caret, links and your own comments.', ['swatch']],
    ['rail', 'Sidebar', 'Extended shows a label beside every icon. Same in the gallery and the editor. Its shortcut switches it anywhere.', ['seg', ['Collapsed', 'Extended']]],
    ['motion', 'Animations', 'Panels sliding, spinners and fades. Off makes everything appear at once.', ['toggle']]]],
  ['lang', 'Language', 'spellcheck', '', [
    ['lang', 'Spelling language', 'Each file can override this in File settings.', ['select', SPELL_LANGS]],
    ['spell', 'Check spelling as you type', 'Right-click a word for suggestions and synonyms.', ['toggle']],
    ['complete', 'Complete words as you type', 'Long words you’ve already used appear as you start typing them. Esc dismisses.', ['toggle']],
    ['completeKey', 'Accept a completion with', 'The other key works as usual.', ['seg', ['Enter', 'Tab']]],
    ['completeMin', 'Complete words of at least', '', ['seg', ['6 letters', '8 letters', '10 letters']]],
    ['quotes', 'Smart quotes', 'Turns "straight" quotes into “curly” ones.', ['toggle']],
    ['dashes', 'Em dashes', 'Two hyphens become —.', ['toggle']]]],
  ['goals', 'Goals & stats', 'target', '', [
    ['wordGoals', 'Word goals', 'A goal for each file: a bar in the footer and a ring in Stats.', ['toggle']],
    ['goal', 'Word goal for new projects', 'When word goals are on. Each file can have its own in File settings or Stats.', ['num', 100, 100000, 'words']],
    ['daily', 'Daily goal', 'The dashed line on the Stats chart. You can also change it from Stats.', ['num', 50, 20000, 'words a day']],
    ['idle', 'Active time pauses after', 'Stats only counts time you’re actually writing. After this long without typing, the clock stops.', ['select', ['1 min', '2 min', '5 min', '10 min']]],
    ['streak', 'A day counts toward your streak at', '', ['num', 1, 5000, 'words']],
    ['sessionWords', 'Show this session’s words in the footer', 'The +N next to the word count: what you’ve written since opening the file.', ['toggle']],
    ['sprMin', 'Writing sprints start at', 'You can still pick another length each time.', ['seg', ['10 min', '15 min', '25 min', '45 min']]],
    ['sprFocus', 'Turn on focus mode for sprints', '', ['toggle']],
    ['sprLock', 'Keep the app in front during sprints', 'Stays on top of every other window, and Alt Tab won’t switch away. To leave, pause or end the sprint.', ['toggle']]]],
  ['comments', 'Comments', 'message', '', [
    ['name', 'Your name', 'Shown on your comments and notes.', ['text']],
    ['marks', 'Mark commented text with', '', ['seg', ['Corner marks', 'Dotted underline']]],
    ['resolved', 'Resolved comments', '', ['seg', ['Collapse', 'Hide']]],
    ['sendKey', 'Post comments and replies with', '', ['seg', ['Ctrl Enter', 'Enter']]],
    ['peek', 'Quick look on hover', 'While the comments panel is hidden, resting on commented text or a linked idea shows it in a small card.', ['toggle']]]],
  ['notes', 'Notes', 'sticky', '', [
    ['noteColor', 'Colour for new notes', '', ['select', ['Take turns', 'Lemon', 'Peach', 'Mint', 'Sky', 'Lilac']]],
    ['noteSort', 'Order on the wall', 'Drag a note to put it anywhere on the wall; that becomes your arrangement.', ['seg', ['Your arrangement', 'Newest first', 'Oldest first']]]]],
  ['cite', 'Citations', 'book', 'Sources are shared by every project.', [
    ['style', 'Citation style', 'Used for chips in the text and the bibliography.', ['select', ['Chicago author-date', 'Chicago notes', 'MLA', 'APA']]]]],
  ['export', 'Export', 'download', 'Where Export starts. You can change all of it for each file.', [
    ['exFmt', 'Format', '', ['select', EX_FMTS.map(f => f[1])]],
    ['exSize', 'Page size', 'For PDF, Word, OpenDocument and Rich Text.', ['seg', Object.keys(EX_SIZES)]],
    ['exFont', 'Font', '', ['select', ['Same as the editor', ...Object.keys(EX_FONTS)]]],
    ['exFolder', 'Save exports to', '', ['path']]]],
  ['files', 'Files & saving', 'folder', 'Everything saves as you type, to the projects folder on this computer.', [
    ['folder', 'Projects folder', 'Every project, its versions and settings. Moving it copies everything, then switches.', ['path']],
    ['cloud', 'Cloud storage', 'Keeps your writing backed up, and on your other computers. The cloud app on this computer does the uploading; Wraither only saves to its folder.', ['cloud']],
    ['wrthDefault', 'Open .wrth files with Wraither', 'Double-clicking a project file in File Explorer opens it here, in a new tab. Windows decides which app opens a file, so the button takes you to its settings.', ['wrthdef']],
    ['keepLocal', 'Keep on this computer', 'Your projects stay downloaded, so they open with no connection. Off, the cloud app may keep only the ones you open lately.', ['toggle']],
    ['versions', 'Keep automatic versions for', 'Versions you named are kept until you delete them.', ['select', ['30 days', '90 days', '1 year', 'Forever']]],
    ['syncAgo', 'Show when it last saved', 'The “· just now” after Saved in the footer.', ['toggle']],
    ['backup', 'Back up to a second folder', 'A copy of every project, once a day. The last 30 days are kept.', ['toggle']],
    ['backupDir', 'Backup folder', 'Another drive or a folder your cloud storage syncs works best.', ['path']]]],
  ['import', 'Importing', 'upload', 'Markdown, plain text, Word, OpenDocument, web pages and Google Docs links. Drop files or a link on the gallery, or use Open….', [
    ['impComments', 'Comments in Word and OpenDocument files', 'Kept as comments, with their replies, on the passage they were about.', ['seg', ['Keep as comments', 'Leave out']]],
    ['impTitle', 'Name the file after its first heading', 'Off uses the file’s name instead.', ['toggle']]]],
  ['keys', 'Shortcuts', 'keyboard', 'Click a shortcut, then press the new keys. Esc keeps the old ones. Bold, italic, underline, undo, redo, copy and paste stay as they are.', KEYS.map(([l, k]) => ['key:' + l, l, '', ['key', k]])],
  ['about', 'About', 'feather', '', [
    ['version', 'Version', '', ['update']],
    ['updates', 'Check for updates', 'Once a day Wraither asks GitHub whether there’s a newer version. It’s the only time it goes online, and nothing about you or your writing is sent.', ['toggle']]]]
];
let setFrom = null, setQ = '', recKey = null, recMsg = '';
// who opens .wrth files when they're double-clicked (src-tauri/src/assoc.rs): asked when Settings shows, and again
// when Wraither comes back to the front (after changing it in Windows' settings)
let WDEF = '';
function wrthDefaultCheck() {
  if (!DESK || setv.hidden) return;
  __TAURI__.core.invoke('wrth_default').then(s => { if (s !== WDEF) { WDEF = s; if (!setv.hidden) renderSettingsKeep(); } }).catch(() => {});
}
window.addEventListener('focus', wrthDefaultCheck);
function setControl(k, c) {
  const v = SET[k], [type] = c;
  if (type === 'toggle') return `<button class="tgl" role="switch" aria-checked="${!!v}" data-sk="${k}" aria-label="Toggle"></button>`;
  if (type === 'seg') return `<div class="segc" role="group">${c[1].map(o => `<button data-sk="${k}" data-sv="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join('')}</div>`;
  if (type === 'select') return `<select class="sinp" data-sk="${k}">${c[1].map(o => `<option${v === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (type === 'step') return `<div class="step"><button data-sk="${k}" data-sd="-1" aria-label="Smaller">−</button><span>${v} ${c[4]}</span><button data-sk="${k}" data-sd="1" aria-label="Larger">+</button></div>`;
  if (type === 'num') return `<input class="sinp num" type="number" min="${c[1]}" max="${c[2]}" value="${v}" data-sk="${k}"><span class="sunit">${c[3]}</span>`;
  if (type === 'text') return `<input class="sinp" value="${esc(v)}" data-sk="${k}" style="width:180px">`;
  if (type === 'swatch') return `<div class="swatches">${ACCENTS.map(a => `<button style="--c:${a}" data-sk="${k}" data-sv="${a}" aria-pressed="${v === a}" aria-label="${a}"></button>`).join('')}</div>`;
  if (type === 'path') return `<span class="spath" title="${esc(v || '')}">${esc(v || PATH_EMPTY[k] || '')}</span><button class="sbtn" data-spath="${k}">${k === 'folder' ? 'Move…' : 'Change…'}</button>`;
  if (type === 'cloud') {
    const here = cloudHere();
    if (here) return `<span class="spath">In ${esc(here.label)}</span>`;
    if (!CLOUD.list.length) return `<span class="spath">No cloud folder on this computer</span><button class="sbtn" data-getcloud>Get OneDrive</button>`;
    return CLOUD.list.map((c, i) => `<button class="sbtn" data-cloud="${i}">${c.has_wraither ? 'Use' : 'Move to'} ${esc(c.label)}</button>`).join('');
  }
  if (type === 'wrthdef') {
    if (!WDEF) return '';
    const note = { default: 'Wraither opens them', other: 'Another app opens them', ask: 'Windows asks which app' }[WDEF];
    return `<span class="supd">${note}</span><button class="sbtn" data-wrthdef>${WDEF === 'default' ? 'Change…' : 'Make Wraither the default…'}</button>`;
  }
  if (type === 'update') {
    const f = UPD.found, s = UPD.state;
    const note = [UPD.version, s === 'checking' ? 'Checking…' : f ? `${f.version} is ready` : s === 'latest' ? 'Up to date' : UPD.err].filter(Boolean).join(' · ');
    return `<span class="supd">${esc(note)}</span><button class="sbtn" ${f ? 'data-updask' : 'data-updnow'}${s === 'checking' ? ' disabled' : ''}>${f ? 'Update…' : 'Check now'}</button>`;
  }
  if (type === 'key') {
    const name = k.slice(4), cur = keyOf(name), rec = recKey === k;
    return `${rec && recMsg ? `<span class="kmsg">${esc(recMsg)}</span>` : ''}${!rec && cur !== c[1] ? `<button class="kreset" data-kreset="${esc(name)}" title="Back to ${esc(c[1])}" aria-label="Back to ${esc(c[1])}">${icon('reopen', 13)}</button>` : ''}<button class="kbtn" data-skey="${esc(k)}"><kbd class="${rec ? 'rec' : ''}">${rec ? 'Press keys…' : esc(cur)}</kbd></button>`;
  }
  return '';
}
function renderSettings() {
  const q = setQ.trim().toLowerCase(), m = (...s) => !q || s.join(' ').toLowerCase().includes(q);
  const html = SETTINGS.map(([id, title, , intro, rows]) => {
    const shown = rows.filter(r => (r[0] !== 'keepLocal' || (DESK && cloudHere())) && (r[0] !== 'wrthDefault' || DESK) && (r[0] === 'preview' ? !q : m(title, r[1], r[2])));
    if (!shown.length) return '';
    return `<section class="sgrp" id="set-${id}"><h3>${title}</h3>${intro && !q ? `<p>${intro}</p>` : ''}${shown.map(([k, l, h, c]) => k === 'preview'
      ? `<div class="sprev"><div class="w" style="font-family:${FONTS[SET.font]};font-size:${SET.size}px;line-height:${SPACING[SET.spacing]};max-width:${Math.round(WIDTHS[SET.width] * .62)}px"><h4>The Case for Writing Slowly</h4><p>Most of what I write begins as a mess. A sentence arrives half-formed, then another that contradicts it.</p></div></div>`
      : `<div class="srow"><div class="sl"><b>${esc(l)}</b>${h ? `<small>${esc(h)}</small>` : ''}</div><div class="sc">${setControl(k, c)}</div></div>`).join('')}</section>`;
  }).join('');
  $('#setwrap').innerHTML = html || `<div class="snone">No settings match “${esc(setQ)}”.</div>`;
  $('#setnav').innerHTML = SETTINGS.map(([id, title, ic]) => `<button data-sgo="${id}">${icon(ic, 16)}${title}</button>`).join('');
  spySettings();
}
function spySettings() {   // highlight the category whose section is at the top
  const sc = $('#setscroll'), top = sc.getBoundingClientRect().top + 40;
  let cur = null; sc.querySelectorAll('.sgrp').forEach(s => { if (s.getBoundingClientRect().top <= top) cur = s.id.slice(4); });
  cur = cur || sc.querySelector('.sgrp')?.id.slice(4);
  if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) cur = sc.querySelector('.sgrp:last-child')?.id.slice(4) || cur;
  $('#setnav').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.sgo === cur)));
}
// What each setting does to the editor right now
function applySettings() {
  const root = document.documentElement.style;
  // text zoom (Ctrl + / −) is yours only: it scales the size and the column together, so lines keep their length
  page.style.fontFamily = FONTS[SET.font]; page.style.fontSize = SET.size * TZ.z + 'px';
  page.style.maxWidth = `min(${Math.round(WIDTHS[SET.width] * TZ.z)}px, 88%)`; page.style.lineHeight = SPACING[SET.spacing];   // zoomed text still keeps a margin either side
  const zc = $('#zoomChip'); if (zc) { zc.hidden = TZ.z === 1; zc.textContent = Math.round(TZ.z * 100) + '%'; zc.nextElementSibling.hidden = zc.hidden; }
  const a = SET.accent, th = SET.theme, lt = th === 'Light';
  document.documentElement.classList.toggle('light', lt);
  try { localStorage.setItem('we-theme', th.toLowerCase()); } catch (e) {}   // index.html reads it before the first paint
  root.setProperty('--brand', a); root.setProperty('--brand-text', lt ? `color-mix(in srgb, ${a} 82%, black)` : `color-mix(in srgb, ${a} 55%, white)`);
  root.setProperty('--brand-wash', `color-mix(in srgb, ${a} ${lt ? 12 : 20}%, transparent)`); root.setProperty('--select', `color-mix(in srgb, ${a} ${lt ? 22 : 32}%, transparent)`);
  root.setProperty('--draft', lt ? a : `color-mix(in srgb, ${a} 75%, white)`);   // Draft, the status a new file starts in, wears the accent
  // Darker overrides a few dark tokens inline; Dark and Light come from the stylesheet (:root / :root.light)
  [['--bg', '#060708'], ['--panel', '#101215'], ['--editor', '#0A0B0D'], ['--raised', '#181A1F'], ['--line', '#1A1D22']]
    .forEach(([k, d]) => th === 'Darker' ? root.setProperty(k, d) : root.removeProperty(k));
  document.body.classList.toggle('marks-underline', SET.marks === 'Dotted underline');
  app.classList.toggle('no-trail', !SET.trail);
  // the app checks spelling itself (dictionaries per language); the browser's own checker only in the plain-browser preview
  page.spellcheck = !DESK && SET.spell;
  ED.spell.setOn(DESK && SET.spell); ED.spell.setUserWords(USERWORDS);
  ED.complete.setOn(SET.complete !== false); ED.complete.setMin(parseInt(SET.completeMin) || 8); ED.complete.setKey(SET.completeKey);
  GOAL = FILESET[fileKey()]?.goal || SET.goal; $('#goalOf').textContent = 'of ' + fmt(GOAL);
  app.classList.toggle('no-goal', !SET.wordGoals);   // off until turned on in Settings › Goals & stats: no goal bar, no goal in Stats
  $('#langLabel').textContent = FILESET[fileKey()]?.lang || SET.lang || 'English (US)';
  page.lang = LANG_TAGS[$('#langLabel').textContent] || 'en-US';   // the text's language (hyphenation)
  ED.spell.setLang(SPELL_DICTS[$('#langLabel').textContent] || 'en_US');
  $('#session').style.display = SET.sessionWords ? '' : 'none';
  STATS.daily = SET.daily;
  document.body.classList.toggle('hide-resolved', SET.resolved === 'Hide');
  app.classList.toggle('typewriter', SET.typewriter);
  page.querySelectorAll('.cite').forEach(c => { const s = srcOf(c.dataset.src); if (s) c.dataset.label = citeLabel(s); });   // chips follow the citation style
  $('#bstyle').textContent = citeStyle();
  updateFocusDim();
  document.body.classList.toggle('no-motion', !SET.motion);
  const ago = $('#saveAgo'); if (ago) ago.style.display = SET.syncAgo ? '' : 'none';
  pageStyles(); schedulePages();   // page view: the export's page and type over the settings above
  drawFootnotes(true);   // the notes under the essay follow the text's width and size
  updateWords(); render();
}
// settings that reach into other screens: run when one of them changes
function settingChanged(k) {
  if (k === 'keepLocal') { keepLocal(); return; }
  if (k === 'updates') { if (SET.updates) updateCheck(); return; }
  if (k === 'backup' && DESK) {   // on: pick the folder if there's none yet; off: stop (backups already made stay)
    if (SET.backup) { SET.backup = false; renderSettingsKeep(); pickPath('backupDir'); }
    else __TAURI__.core.invoke('backup_set', { dest: null }).then(() => { SET.backupDir = ''; renderSettingsKeep(); }).catch(e => toast(String(e)));
    return;
  }
  if (k === 'versions') { const n = pruneVersions(); if (n) toast(`Removed ${n} automatic ${n === 1 ? 'version' : 'versions'} older than ${SET.versions}`); }
  if (k === 'zoomPct') { const z = parseInt(SET.zoomPct) / 100; if (TZ.steps.includes(z) && z !== TZ.z) { TZ.z = z; try { localStorage.setItem('we-zoom', String(z)); } catch {} applySettings(); updateDocNav(); } }
  else if (k === 'rail' && (SET.rail === 'Extended') !== app.classList.contains('wide')) setRail(SET.rail === 'Extended');
  else if (k === 'noteSort') renderGrid();
  else if (k === 'style' && !bib.hidden) { renderBibTable(); renderBibPane(); }
  else if (k === 'exFmt') EX.fmt = EX_FMTS.find(f => f[1] === SET.exFmt)[0];
  else if (k === 'exSize') EX.size = SET.exSize;
  else if (k === 'exFont') EX.font = EX_FONTS[SET.exFont] ? SET.exFont : (EX_FONTS[SET.font] ? SET.font : 'Literata');
  if (k.startsWith('ex') && !$('#export').hidden) renderExport();
}
function showSettings(go) {
  closeFly(); closeFind(); toggleFileMenu(false); closeModal(); selmenu.hidden = true;
  if (setv.hidden) setFrom = document.activeElement;
  setv.hidden = false; setQ = ''; $('#setq').value = ''; recKey = null; renderSettings(); wrthDefaultCheck();
  const sc = $('#setscroll'); sc.scrollTop = go ? secTop(go) : 0; spySettings();
}
const secTop = id => { const sc = $('#setscroll'); return sc.scrollTop + $('#set-' + id).getBoundingClientRect().top - sc.getBoundingClientRect().top - 8; };
function closeSettings() { setv.hidden = true; recKey = null; if (setFrom && setFrom.isConnected) setFrom.focus?.(); }
$('#setBack').addEventListener('click', closeSettings);
$('#setX').addEventListener('click', closeSettings);
setv.addEventListener('mousedown', e => { if (e.target === setv && setv.classList.contains('float')) closeSettings(); });   // click the dimmed page to close
$('#setq').addEventListener('input', e => { setQ = e.target.value; renderSettings(); $('#setscroll').scrollTop = 0; });
$('#setscroll').addEventListener('scroll', spySettings);
$('#setnav').addEventListener('click', e => { const b = e.target.closest('[data-sgo]'); if (b) $('#setscroll').scrollTo({ top: secTop(b.dataset.sgo), behavior: 'smooth' }); });
setv.addEventListener('click', e => {
  const t = e.target.closest('.tgl'); if (t) { SET[t.dataset.sk] = !SET[t.dataset.sk]; t.setAttribute('aria-checked', SET[t.dataset.sk]); applySettings(); settingChanged(t.dataset.sk); return; }
  const sv = e.target.closest('[data-sv]'); if (sv) { SET[sv.dataset.sk] = sv.dataset.sv; applySettings(); settingChanged(sv.dataset.sk); renderSettingsKeep(); return; }
  const sd = e.target.closest('[data-sd]'); if (sd) { const k = sd.dataset.sk; SET[k] = Math.max(14, Math.min(24, SET[k] + +sd.dataset.sd)); applySettings(); renderSettingsKeep(); return; }
  const sp = e.target.closest('[data-spath]'); if (sp) { pickPath(sp.dataset.spath); return; }
  const cb = e.target.closest('[data-cloud]'); if (cb) { const c = CLOUD.list[+cb.dataset.cloud]; if (c) cloudMove(c); return; }
  if (e.target.closest('[data-wrthdef]')) { __TAURI__.core.invoke('wrth_default_open').catch(err => toast("Couldn't open Windows' settings: " + err)); return; }
  if (e.target.closest('[data-updnow]')) { updateCheck(true); return; }
  if (e.target.closest('[data-updask]')) { updateAsk(); return; }
  if (e.target.closest('[data-getcloud]')) { __TAURI__.core.invoke('open_url', { url: 'https://www.microsoft.com/microsoft-365/onedrive/download' }).catch(() => {}); return; }
  const kr = e.target.closest('[data-kreset]'); if (kr) { setKey(kr.dataset.kreset, keyDef(kr.dataset.kreset)); renderSettingsKeep(); return; }
  const kb = e.target.closest('[data-skey]'); if (kb) { recKey = recKey === kb.dataset.skey ? null : kb.dataset.skey; recMsg = ''; renderSettingsKeep(); }
});
setv.addEventListener('change', e => {
  const k = e.target.dataset.sk; if (!k) return;
  SET[k] = e.target.type === 'number' ? Math.max(+e.target.min, Math.min(+e.target.max, +e.target.value || +e.target.min)) : e.target.value;
  applySettings(); settingChanged(k); renderSettingsKeep();
});
// a shortcut's new keys: kept in SET.keys (saved with the settings) unless they're the default again; shown everywhere
function setKey(name, combo) {
  const ks = { ...(SET.keys || {}) };
  if (combo === keyDef(name)) delete ks[name]; else ks[name] = combo;
  SET.keys = ks; paintKeys();
}
function renderSettingsKeep() { const sc = $('#setscroll'), y = sc.scrollTop; renderSettings(); sc.scrollTop = y; spySettings(); }
document.addEventListener('keydown', e => {
  if (!recKey && hitKey(e, 'Settings')) { e.preventDefault(); setv.hidden ? showSettings() : closeSettings(); return; }
  if (setv.hidden) return;
  if (recKey) {   // recording a new shortcut
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { recKey = null; recMsg = ''; renderSettingsKeep(); return; }
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
    const combo = comboOf(e), name = recKey.slice(4);
    // a shortcut needs Ctrl or Alt (or an F key), so typing still types; and each keys do one thing
    const taken = KEYS.find(([l]) => l !== name && (keyOf(l) === combo || (keyOf(l) === keyDef(l) && (KEY_ALT[l] || []).includes(combo))));
    if (!/(Ctrl|Alt)/.test(combo) && !/^(Shift )?F\d{1,2}$/.test(combo)) recMsg = 'Add Ctrl or Alt';
    else if (KEYS_FIXED[combo]) recMsg = `${combo} is ${KEYS_FIXED[combo]}`;
    else if (taken) recMsg = `${combo} is ${taken[0]}`;
    else { setKey(name, combo); recKey = null; recMsg = ''; }
    renderSettingsKeep(); return;
  }
  if (e.key === 'Escape' && !e.target.closest?.('input,select')) { e.preventDefault(); e.stopPropagation(); closeSettings(); }
}, true);
document.querySelectorAll('.rail [aria-label="Settings"], .gset:not(.gtog)').forEach(b => b.addEventListener('click', () => showSettings()));
$('#statsBack').addEventListener('click', closeStats);

/* --- bibliography (database view) --- */
const bib = $('#bib');
const SRC_TYPES = { book: ['Book', 'book'], article: ['Journal article', 'essays'], thesis: ['Thesis', 'scroll'], web: ['Web page', 'globe'] };
const SRC_FIELDS = {
  book: [['publisher', 'Publisher'], ['place', 'Place'], ['pages', '# of Pages'], ['isbn', 'ISBN']],
  article: [['pub', 'Publication'], ['volume', 'Volume'], ['issue', 'Issue'], ['pages', 'Pages'], ['doi', 'DOI']],
  thesis: [['university', 'University'], ['place', 'Place'], ['thesisType', 'Type']],
  web: [['site', 'Website'], ['url', 'URL'], ['accessed', 'Accessed']]
};
const SRC_TAIL = [['short', 'Short title'], ['lang', 'Language'], ['url', 'URL'], ['call', 'Call number'], ['extra', 'Extra']];
let bibSel = null, bibQ = '', bibSort = { k: 'title', dir: 1 }, nextSrc = bootCount('nextSrc', 9);
const srcOf = id => SOURCES.find(s => s.id === id);
const citesOf = id => [...page.querySelectorAll(`.cite[data-src="${id}"]`)];
// Chicago bibliography entry (HTML for the preview; textContent of it is what gets copied)
// a bibliography entry in the chosen style (Chicago both ways shares one entry format)
function bibEntry(s) {
  const st = citeStyle(), a = (s.authors || []).filter(x => x.trim()), yr = s.year || 'n.d.', T = esc(s.title || 'Untitled');
  if (st === 'APA') {
    const who = a.map(x => { const [last, first = ''] = x.split(',').map(t => t.trim()); return first ? `${last}, ${first.split(/\s+/).map(w => w[0] + '.').join(' ')}` : last; }).join(', ');
    const lead = `${who ? esc(who) + ' ' : ''}(${yr}). `;
    if (s.type === 'article') return `${lead}${T}. ${s.pub ? `<i>${esc(s.pub)}</i>${s.volume ? `, <i>${esc(s.volume)}</i>` : ''}${s.issue ? `(${esc(s.issue)})` : ''}${s.pages ? ', ' + esc(s.pages) : ''}.` : ''}`;
    if (s.type === 'web') return `${lead}<i>${T}</i>. ${s.site ? esc(s.site) + '. ' : ''}${s.url ? esc(s.url) : ''}`;
    return `${lead}<i>${T}</i>. ${s.publisher ? esc(s.publisher) + '.' : ''}`;
  }
  if (st === 'MLA') {
    const who = a.length ? esc(a.length > 2 ? a[0] + ', et al' : a.join(', and ')) + '. ' : '';
    if (s.type === 'article') return `${who}“${T}.” ${s.pub ? `<i>${esc(s.pub)}</i>, ` : ''}${s.volume ? 'vol. ' + esc(s.volume) + ', ' : ''}${s.issue ? 'no. ' + esc(s.issue) + ', ' : ''}${yr}${s.pages ? ', pp. ' + esc(s.pages) : ''}.`;
    if (s.type === 'web') return `${who}“${T}.” ${s.site ? `<i>${esc(s.site)}</i>, ` : ''}${s.url ? esc(s.url) + '.' : ''}`;
    return `${who}<i>${T}</i>. ${s.publisher ? esc(s.publisher) + ', ' : ''}${yr}.`;
  }
  return chicago(s);
}
function chicago(s) {
  const a = (s.authors || []).filter(x => x.trim());
  const who = a.length ? a.map((x, i) => i ? x.split(',').reverse().map(t => t.trim()).join(' ') : x).join(', ').replace(/, et al\.$/, ' et al.') + '. ' : '';
  const yr = s.year || 'n.d.', T = esc(s.title || 'Untitled');
  if (s.type === 'article') return `${esc(who)}“${T}.” ${s.pub ? `<i>${esc(s.pub)}</i>${s.volume ? ' ' + esc(s.volume) : ''}${s.issue ? ', no. ' + esc(s.issue) : ''} ` : ''}(${yr})${s.pages ? ': ' + esc(s.pages) : ''}.`;
  if (s.type === 'thesis') return `${esc(who)}“${T}.” ${esc(s.thesisType || 'Thesis')}${s.university ? ', ' + esc(s.university) : ''}, ${yr}.`;
  if (s.type === 'web') return `${esc(who)}“${T}.” ${s.site ? esc(s.site) + '. ' : ''}${s.url ? esc(s.url) + '.' : ''}`;
  return `${esc(who)}<i>${T}</i>. ${s.place ? esc(s.place) + ': ' : ''}${s.publisher ? esc(s.publisher) + ', ' : ''}${yr}.`;
}
function renderBibTable() {
  const q = bibQ.trim().toLowerCase();
  const key = { title: s => (s.title || '').toLowerCase(), creator: s => s.au.toLowerCase(), year: s => s.year || 0, cited: s => citesOf(s.id).length }[bibSort.k];
  const list = SOURCES.filter(s => !q || `${s.title} ${(s.authors || []).join(' ')} ${s.year || ''}`.toLowerCase().includes(q))
    .sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * bibSort.dir);
  const th = (k, l, r) => `<button data-sort="${k}" class="${r ? 'r ' : ''}${bibSort.k === k ? 'on' + (bibSort.dir < 0 ? ' desc' : '') : ''}">${l}${bibSort.k === k ? icon('chevron', 11) : ''}</button>`;
  $('#bth').innerHTML = th('title', 'Title') + th('creator', 'Creator') + th('year', 'Year', 1) + th('cited', 'Cited', 1);
  $('#btb').innerHTML = list.map(s => { const n = citesOf(s.id).length;
    return `<button class="btr${s.id === bibSel ? ' on' : ''}" role="option" aria-selected="${s.id === bibSel}" data-sid="${s.id}"><span class="t">${icon(SRC_TYPES[s.type][1], 15)}<span>${esc(s.title || 'Untitled source')}</span>${s.pdf ? '<em>PDF</em>' : ''}</span>
      <span class="c">${esc(s.au)}</span><span class="r">${s.year || '—'}</span><span class="r${n ? ' cited' : ''}">${n || ''}</span></button>`; }).join('') || '<div class="pnone" style="padding-left:32px">Nothing matches.</div>';
  $('#bcount').textContent = SOURCES.length;
  const cited = SOURCES.filter(s => citesOf(s.id).length).length;
  $('#bstat').textContent = `${SOURCES.length} sources · ${cited} cited in this file`;
}
function renderBibPane() {
  const s = srcOf(bibSel), box = $('#sinfo');
  if (!s) { box.className = 'sempty'; box.innerHTML = 'Select a source to see its details.'; $('#shead').textContent = 'Source'; $('#stools').innerHTML = ''; return; }
  box.className = 'sinfo';
  $('#shead').innerHTML = `${icon(SRC_TYPES[s.type][1], 15)}${SRC_TYPES[s.type][0]}`;
  $('#stools').innerHTML = `<button class="lbtn" data-sa="remove" aria-label="Remove from bibliography" title="Remove from bibliography">${icon('trash', 14)}</button>`;
  const ed = (f, v, ph = '') => `<dd contenteditable="plaintext-only" spellcheck="false" data-f="${f}" data-ph="${ph}">${esc(v == null ? '' : String(v))}</dd>`;
  const own = SRC_FIELDS[s.type], tail = SRC_TAIL.filter(([k]) => !own.some(([o]) => o === k));
  const n = citesOf(s.id).length;
  box.innerHTML = `
    <h3 class="stitle" contenteditable="plaintext-only" spellcheck="false" data-f="title" data-ph="Title">${esc(s.title || '')}</h3>
    <dl class="sfields">
      <dt>Item type</dt><dd><select class="ssel" data-f="type" aria-label="Item type">${Object.entries(SRC_TYPES).map(([k, [l]]) => `<option value="${k}"${k === s.type ? ' selected' : ''}>${l}</option>`).join('')}</select></dd>
      <dt>Author</dt>${ed('authors', (s.authors || []).join('\n'), 'Last, First · one per line')}
      <dt>Date</dt>${ed('year', s.year, 'Year')}
      ${own.concat(tail).map(([k, l]) => `<dt>${l}</dt>${ed(k, s[k])}`).join('')}
      <dt>Date added</dt><dd class="ro">${esc(s.added || 'Today')}</dd>
    </dl>
    <div class="ssec">Citation · ${esc(citeStyle().replace('Chicago author-date', 'Chicago'))}</div>
    <p class="scite" id="scite">${bibEntry(s)}</p>
    <div class="sacts"><button class="sbtn" data-sa="copy">${icon('copy', 13)}Copy</button><button class="sbtn" data-sa="show"${n ? '' : ' disabled'}>${icon('arrowright', 13)}${n ? `Show in text · ${n}` : 'Not cited in this file'}</button></div>`;
}
function showBib(id) {
  closeFly(); closeFind(); toggleFileMenu(false); selmenu.hidden = true; hideStats(); hideExport();
  if (!board.hidden) { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; }
  pauseFocus(); app.classList.add('at-bib'); bib.hidden = false;
  if (id) bibSel = id; else if (!bibSel) bibSel = SOURCES[0]?.id || null;
  renderBibTable(); renderBibPane(); setNav('bib');
  $('#btb .btr.on')?.scrollIntoView({ block: 'nearest' });
}
function hideBib() { if (bib.hidden) return; app.classList.remove('at-bib'); bib.hidden = true; }
function closeBib() { hideBib(); setNav('home'); render(); }
$('#bibBack').addEventListener('click', closeBib);
$('#bq').addEventListener('input', e => { bibQ = e.target.value; renderBibTable(); });
$('#bth').addEventListener('click', e => { const b = e.target.closest('[data-sort]'); if (!b) return; const k = b.dataset.sort;
  bibSort = { k, dir: bibSort.k === k ? -bibSort.dir : (k === 'year' || k === 'cited' ? -1 : 1) }; renderBibTable(); });
$('#btb').addEventListener('click', e => { const r = e.target.closest('.btr'); if (!r) return; bibSel = r.dataset.sid; renderBibTable(); renderBibPane(); });
$('#btb').addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const rows = [...$('#btb').querySelectorAll('.btr')], i = rows.findIndex(r => r.dataset.sid === bibSel);
  const nx = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (!nx) return;
  e.preventDefault(); bibSel = nx.dataset.sid; renderBibTable(); renderBibPane(); $('#btb .btr.on')?.focus();
});
// Edits save as you type; the list, the citation preview and any chips in the text follow along.
$('#sinfo').addEventListener('input', e => {
  const f = e.target.dataset.f, s = srcOf(bibSel); if (!f || !s || f === 'type') return;
  const v = e.target.innerText.trim();
  if (f === 'authors') s.authors = v.split('\n').map(x => x.trim()).filter(Boolean);
  else if (f === 'year') s.year = /^\d{1,4}$/.test(v) ? +v : v;
  else s[f] = v;
  s.au = shortAu(s);
  citesOf(s.id).forEach(c => { c.dataset.label = citeLabel(s); });
  $('#scite').innerHTML = bibEntry(s); renderBibTable();
});
$('#sinfo').addEventListener('change', e => { if (e.target.dataset.f === 'type') { srcOf(bibSel).type = e.target.value; renderBibTable(); renderBibPane(); } });
$('#sinfo').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.f && e.target.dataset.f !== 'authors') { e.preventDefault(); e.target.blur(); } });
$('#baside').addEventListener('click', e => {
  const a = e.target.closest('[data-sa]'); if (!a) return; const s = srcOf(bibSel);
  if (a.dataset.sa === 'copy') { const t = document.createElement('div'); t.innerHTML = bibEntry(s); try { navigator.clipboard.writeText(t.textContent); } catch (er) {} toast('Citation copied'); }
  else if (a.dataset.sa === 'show') { const c = citesOf(s.id)[0]; closeBib(); if (c) doc.scrollTo({ top: docY(c) - doc.clientHeight / 3, behavior: 'smooth' }); }
  else if (a.dataset.sa === 'remove') {
    if (citesOf(s.id).length) { toast('Cited in this file. Remove those citations first.'); return; }
    const i = SOURCES.indexOf(s); SOURCES.splice(i, 1);
    bibSel = (SOURCES[i] || SOURCES[i - 1] || {}).id || null; renderBibTable(); renderBibPane(); updateDocNav(); toast('Removed from bibliography');
  }
});
// Looking a source up online: a DOI at Crossref, an ISBN at Open Library (then Google Books). Only the DOI or ISBN
// you typed is sent, and only when you add it. The answer becomes the source's fields; you can still edit them all.
const DOI_RE = /^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,}\/\S+)$/i;
const isbnOf = v => { const d = v.replace(/[\s-]/g, '').toUpperCase(); return /^(\d{9}[\dX]|\d{13})$/.test(d) ? d : ''; };
// "Jorge Luis Borges" → "Borges, Jorge Luis" (names already written "Last, First" stay)
const lastFirst = n => { n = String(n || '').trim(); if (!n || n.includes(',')) return n; const p = n.split(/\s+/); return p.length < 2 ? n : `${p.pop()}, ${p.join(' ')}`; };
async function fetchJSON(url, ms = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal, headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error(r.status === 404 ? 'not found' : 'HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
async function lookupDOI(doi) {
  const m = (await fetchJSON(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)).message || {};
  const kind = m.type || '', type = /^(book|monograph|edited-book|reference-book)$/.test(kind) ? 'book' : kind === 'dissertation' ? 'thesis' : 'article';
  const pick = a => (Array.isArray(a) ? a[0] : a) || '';
  const date = (m.issued || m.published || m['published-print'] || m['published-online'] || {})['date-parts'];
  const s = { type, doi, title: [pick(m.title), pick(m.subtitle)].filter(Boolean).join(': '),
    authors: (m.author || []).map(a => a.family ? (a.given ? `${a.family}, ${a.given}` : a.family) : a.name || '').filter(Boolean),
    year: date && date[0] && date[0][0] ? String(date[0][0]) : '', url: m.URL || '', lang: m.language || '' };
  if (type === 'article') Object.assign(s, { pub: pick(m['container-title']), volume: m.volume || '', issue: m.issue || '', pages: m.page || '' });
  else if (type === 'book') Object.assign(s, { publisher: m.publisher || '', place: m['publisher-location'] || '', isbn: pick(m.ISBN) });
  else Object.assign(s, { university: pick(m.institution)?.name || m.publisher || '' });
  if (!s.title) throw new Error('not found');
  return s;
}
async function lookupISBN(isbn) {
  try {
    const d = (await fetchJSON(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`))[`ISBN:${isbn}`];
    if (d && d.title) return { type: 'book', isbn, title: [d.title, d.subtitle].filter(Boolean).join(': '), authors: (d.authors || []).map(a => lastFirst(a.name)),
      year: ((d.publish_date || '').match(/\d{4}/) || [''])[0], publisher: (d.publishers || [])[0]?.name || '', place: (d.publish_places || [])[0]?.name || '',
      pages: d.number_of_pages ? String(d.number_of_pages) : '' };
  } catch (e) { /* Google Books next */ }
  const v = (((await fetchJSON(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`)).items || [])[0] || {}).volumeInfo;
  if (!v || !v.title) throw new Error('not found');
  return { type: 'book', isbn, title: [v.title, v.subtitle].filter(Boolean).join(': '), authors: (v.authors || []).map(lastFirst),
    year: ((v.publishedDate || '').match(/\d{4}/) || [''])[0], publisher: v.publisher || '', pages: v.pageCount ? String(v.pageCount) : '', lang: v.language || '' };
}
// what an ISBN, DOI or address is, and what can be looked up from it
function srcKind(v) {
  v = v.trim(); const dm = v.match(DOI_RE), isbn = isbnOf(v);
  if (dm) return { type: 'article', doi: dm[1], look: () => lookupDOI(dm[1]) };
  if (isbn) return { type: 'book', isbn, look: () => lookupISBN(isbn) };
  if (/^https?:\/\//i.test(v)) return { type: 'web', url: v };
  return null;
}
// Add source: paste an ISBN or DOI (looked up and filled in) or a web address, or start blank with a type.
function openAddSource() {
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Add source">
    <h3>Add source</h3>
    <label class="fld">ISBN, DOI or URL<input id="srcId" placeholder="978-…, 10.…/… or https://…" autocomplete="off"></label>
    <p class="srcmsg" id="srcMsg" hidden></p>
    <div class="fld">Or start blank as<div class="pick" id="srcPick">${Object.entries(SRC_TYPES).map(([k, [l]], i) => `<button data-t="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div></div>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-addsrc>Add</button></div></div></div>`;
  $('#srcId').focus();
  $('#srcId').addEventListener('input', () => { const m = $('#srcMsg'); m.hidden = true; delete modal.querySelector('[data-addsrc]').dataset.anyway; modal.querySelector('[data-addsrc]').textContent = 'Add'; });
}
$('#addSrc').addEventListener('click', openAddSource);
function addSource(fields) {
  const s = { id: 's' + nextSrc++ + MARK, authors: [], title: '', added: 'Today', ...fields }; s.au = shortAu(s);
  SOURCES.unshift(s); closeModal(); bibSel = s.id; bibQ = ''; $('#bq').value = '';
  renderBibTable(); renderBibPane();
  if (!s.title) $('#sinfo .stitle')?.focus();
  return s;
}
modal.addEventListener('click', async e => {
  const btn = e.target.closest('[data-addsrc]'); if (!btn || btn.disabled) return;
  const idv = $('#srcId').value.trim(), k = idv ? srcKind(idv) : null, msg = $('#srcMsg');
  const blank = $('#srcPick [aria-pressed="true"]').dataset.t;
  if (!k) {
    if (idv) { msg.hidden = false; msg.textContent = 'That isn’t an ISBN, a DOI or a web address.'; return; }
    addSource({ type: blank }); return;
  }
  const { look, ...known } = k;
  if (!look || btn.dataset.anyway) { addSource(known); return; }
  btn.disabled = true; btn.textContent = 'Looking up…'; msg.hidden = true;
  try { const found = await look(); if (!modal.contains(btn)) return; addSource(found); }
  catch (err) {
    if (!modal.contains(btn)) return;
    btn.disabled = false; btn.dataset.anyway = '1'; btn.textContent = 'Add anyway';
    msg.hidden = false;
    msg.textContent = /not found/.test(String(err)) ? `Couldn’t find ${k.doi ? 'that DOI' : 'that ISBN'}. Check it, or add it and fill in the details.`
      : 'Couldn’t reach the catalogue (no connection?). Add it and fill in the details, or try again later.';
  }
});

function startRename() { renameTab(TABS.active); }

/* --- modals, command palette --- */
// a dialog marked .must (the projects folder is missing) is closed only by its own buttons: force
function closeModal(force) { if (!force && modal.querySelector('.dialog.must')) return; modal.innerHTML = ''; pal = null; }
modal.addEventListener('click', e => {
  if (e.target.matches('.scrim') || e.target.closest('[data-close]')) { closeModal(); return; }
  const pk = e.target.closest('.pick button');   // one choice in a row of buttons (Add a source: start blank as…)
  if (pk) { pk.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === pk))); return; }
  const row = e.target.closest('.pr'); if (row && pal) runPal(palFlat()[+row.dataset.i]);
});
modal.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'saName' || e.target.id === 'srcId' || e.target.id === 'apName' || e.target.id === 'npName' || e.target.id === 'gdUrl')) modal.querySelector('[data-create],[data-addsrc],[data-addp],[data-namep],[data-gdoc]')?.click(); });

const COMMANDS = [
  { k: 'new', l: 'New project', ic: 'plus', get h() { return keyOf('New project'); } }, { k: 'open', l: 'Open…', ic: 'folderopen', get h() { return keyOf('Open a project'); } },
  { k: 'import', l: 'Import a file…', ic: 'upload', h: '' }, ...(DESK ? [{ k: 'gdoc', l: 'Import from a Google Docs link…', ic: 'link', h: '' }] : []), { k: 'sprint', l: 'Start a writing sprint', ic: 'clock', get h() { return keyOf('Writing sprint'); } },
  { k: 'saveas', l: 'Save as…', ic: 'save', get h() { return keyOf('Save as'); } }, { k: 'export', l: 'Export…', ic: 'download', get h() { return keyOf('Export'); } },
  { k: 'print', l: 'Print', ic: 'printer', get h() { return keyOf('Print'); } }, { k: 'find', l: 'Find and replace', ic: 'find', get h() { return keyOf('Find and replace'); } },
  { k: 'cite', l: 'Insert citation', ic: 'book', h: '' }, { k: 'focus', l: 'Focus mode', ic: 'focus', get h() { return keyOf('Focus mode'); } },
  { k: 'history', l: 'Version history', ic: 'history', h: '' }, { k: 'savever', l: 'Save a version…', ic: 'plus', h: '' }, { k: 'compare', l: 'Compare versions or files', ic: 'columns', h: '' },{ k: 'comments', l: 'Show or hide comments', ic: 'message', h: '' },
  { k: 'notes', l: 'Go to Notes', ic: 'sticky', h: '' }, { k: 'goal', l: 'Set word goal', ic: 'target', h: '' },
  { k: 'rename', l: 'Rename file', ic: 'pencil', h: '' }, { k: 'gallery', l: 'All projects', ic: 'folder', h: '' },
  { k: 'bib', l: 'Open Bibliography', ic: 'research', h: '' }, { k: 'stats', l: 'Open Stats', ic: 'stats', h: '' },
  { k: 'fn', l: 'Insert footnote', ic: 'plus', get h() { return keyOf('Insert footnote'); } }, { k: 'sbreak', l: 'Insert section break', ic: 'dots', h: '' },
  { k: 'fileset', l: 'File settings…', ic: 'settings', h: '' }, { k: 'rail', l: 'Expand or collapse the sidebar', ic: 'panel', get h() { return keyOf('Expand or collapse the sidebar'); } },
  { k: 'prefs', l: 'Settings', ic: 'settings', get h() { return keyOf('Settings'); } }, { k: 'keys', l: 'Keyboard shortcuts', ic: 'keyboard', get h() { return keyOf('Keyboard shortcuts'); } },
  { k: 'zin', l: 'Bigger text', ic: 'plus', get h() { return keyOf('Bigger text'); } }, { k: 'zout', l: 'Smaller text', ic: 'heading', get h() { return keyOf('Smaller text'); } }
];
let pal = null;
function palGroups() {
  const q = pal.q.trim().toLowerCase(), m = s => !q || s.toLowerCase().includes(q);
  // a Google Docs link typed or pasted in: Enter imports it
  if (DESK && gdocId(pal.q)) { const ex = gdocFileOf(gdocId(pal.q)); return [['', [{ k: 'gdoc', url: pal.q.trim(), l: ex ? `Update “${fileNameOf(ex)}” from this Google Doc` : 'Import this Google Doc', ic: 'link', h: 'Enter' }]]]; }
  const inTab = n => { const t = TABS.list.find(x => (x.id === 'main' ? mainName() : x.id) === n); return t && (t.id === TABS.active ? 'Open now' : 'In a tab'); };
  const docs = singleProjects().map(p => ({ doc: true, l: p.name, h: inTab(p.name) || p.edited, ic: 'essays' })).filter(d => m(d.l));
  const heads = [...page.querySelectorAll('h1,h2,h3,h4')].map(h => ({ head: h, l: h.textContent.trim(), h: 'Heading', ic: 'heading' })).filter(x => q && m(x.l));
  if (pal.mode === 'open') return [['', [{ k: 'new', l: 'New project', ic: 'plus', get h() { return keyOf('New project'); } }, { k: 'import', l: 'Open a file on this computer…', ic: 'folderopen', h: '.wrth .docx .odt .md .txt .html' }, ...(DESK ? [{ k: 'gdoc', l: 'From a Google Docs link…', ic: 'link', h: 'docs.google.com' }] : [])].filter(c => m(c.l))], ['Projects', docs]];
  return q ? [['Commands', COMMANDS.filter(c => m(c.l))], ['Projects', docs], ['In this file', heads]] : [['Commands', COMMANDS], ['Recent projects', docs.slice(0, 3)]];
}
const palFlat = () => palGroups().flatMap(g => g[1]);
function drawPal() {
  let i = 0;
  const groups = palGroups().filter(g => g[1].length);
  const n = groups.reduce((a, g) => a + g[1].length, 0);
  pal.idx = Math.max(0, Math.min(pal.idx, n - 1));
  $('#plist').innerHTML = groups.map(([g, items]) => (g ? `<div class="pgrp">${g}</div>` : '') + items.map(it => {
    const j = i++;
    return `<button class="pr${j === pal.idx ? ' on' : ''}" data-i="${j}">${icon(it.ic, 15)}<span class="l">${esc(it.l)}</span><span class="h">${esc(it.h || '')}</span></button>`;
  }).join('')).join('') || '<div class="pnone">Nothing matches.</div>';
  $('#plist .pr.on')?.scrollIntoView({ block: 'nearest' });
}
let palRange = null;   // where the caret was in the text, for commands that insert something
function openPalette(mode) {
  const s0 = getSelection(); palRange = s0.rangeCount && page.contains(s0.anchorNode) && gallery.hidden ? s0.getRangeAt(0).cloneRange() : null;
  closeFly(); toggleFileMenu(false);
  pal = { mode, q: '', idx: 0 };
  const what = 'project';
  modal.innerHTML = `<div class="scrim"><div class="palette" role="dialog" aria-modal="true" aria-label="${mode === 'open' ? 'Open' : 'Command palette'}">
    <div class="pin">${icon(mode === 'open' ? 'folderopen' : 'search', 16)}<input id="pq2" autocomplete="off" placeholder="${mode === 'open' ? `Open a ${what}…` : `Search ${what}s, headings or commands…`}"><kbd>Esc</kbd></div>
    <div class="plist" id="plist"></div>
    <div class="pkeys"><span>↑ ↓ to move</span><span>Enter to ${mode === 'open' ? 'open' : 'run'}</span><span>Ctrl O lists ${what}s only</span></div></div></div>`;
  drawPal(); $('#pq2').focus();
}
modal.addEventListener('input', e => { if (e.target.id === 'pq2' && pal) { pal.q = e.target.value; pal.idx = 0; drawPal(); } });
modal.addEventListener('keydown', e => {
  if (e.target.id !== 'pq2' || !pal) return;
  const n = palFlat().length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pal.idx = (pal.idx + (e.key === 'ArrowDown' ? 1 : -1) + n) % Math.max(n, 1); drawPal(); }
  else if (e.key === 'Enter') { e.preventDefault(); runPal(palFlat()[pal.idx]); }
});
function runPal(it) {
  if (!it) return;
  closeModal();
  if (it.doc) { openProject(it.l); return; }
  if (it.head) { goTo(it.head); return; }
  const k = it.k;
  if (['fn', 'sbreak', 'cite'].includes(k) && !canDo('edit')) { toast('You can comment on this file, not change the text'); return; }
  if (['new', 'open', 'saveas', 'export', 'print', 'rename', 'history', 'gallery', 'savever', 'compare'].includes(k)) fileAction(k);
  else if (k === 'find') openFind();
  else if (k === 'cite') openCite();
  else if (k === 'focus') toggleFocus();
  else if (k === 'comments') $('[data-doc="comments"]').click();
  else if (k === 'notes') $('[data-nav="notes"]').click();
  else if (k === 'goal') showSettings('goals');
  else if (k === 'prefs') showSettings();
  else if (k === 'keys') openKeys();
  else if (k === 'bib') showBib();
  else if (k === 'stats') showStats();
  else if (k === 'fileset') openFileSettings();
  else if (k === 'import') pickImport();
  else if (k === 'gdoc') openGdoc(it.url || '', !!it.url);
  else if (k === 'sprint') openSprint();
  else if (k === 'rail') setRail(!app.classList.contains('wide'));
  else if (k === 'fn' || k === 'sbreak') {   // put the caret back where it was before the palette opened
    if (!palRange) { toast('Click in the text first, where it should go'); return; }
    page.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(palRange);
    k === 'fn' ? addFootnote() : insertBreak();
  }
  else if (k === 'zin' || k === 'zout') setZoom(k === 'zin' ? 1 : -1);
}
$('#cmdkBtn').addEventListener('click', () => openPalette('cmd'));

/* --- find & replace (uses the CSS Custom Highlight API) --- */
const findbar = $('#findbar'), fq = $('#fq'), fr = $('#fr'), fcount = $('#fcount');
let fm = [], fi = 0;
const HL = window.CSS && CSS.highlights && window.Highlight;
function openFind() {
  closeFly(); findbar.hidden = false;
  const s = window.getSelection().toString().trim();
  if (s && s.length < 60 && !s.includes('\n')) fq.value = s;
  fq.focus(); fq.select(); runFind(true);
}
function closeFind() { findbar.hidden = true; fm = []; if (HL) { CSS.highlights.delete('find'); CSS.highlights.delete('find-cur'); } }
function runFind(scroll) {
  fm = []; const q = fq.value;
  if (q) {
    const ql = q.toLowerCase();
    textNodes(page).forEach(n => {
      if (n.parentElement.closest('.meta')) return;
      const t = n.data.toLowerCase(); let i = t.indexOf(ql);
      while (i > -1) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + q.length); fm.push(r); i = t.indexOf(ql, i + q.length); }
    });
  }
  fi = Math.min(fi, Math.max(fm.length - 1, 0));
  paintFind(scroll);
}
function paintFind(scroll) {
  fcount.textContent = fq.value ? (fm.length ? `${fi + 1} of ${fm.length}` : 'No results') : '';
  if (!HL) return;
  CSS.highlights.set('find', new Highlight(...fm));
  if (fm[fi]) CSS.highlights.set('find-cur', new Highlight(fm[fi])); else CSS.highlights.delete('find-cur');
  if (scroll && fm[fi]) { const rc = fm[fi].getBoundingClientRect(); doc.scrollTo({ top: rc.top - doc.getBoundingClientRect().top + doc.scrollTop - doc.clientHeight / 3, behavior: 'smooth' }); }
}
const stepFind = d => { if (!fm.length) return; fi = (fi + d + fm.length) % fm.length; paintFind(true); };
fq.addEventListener('input', () => { fi = 0; runFind(true); });
fq.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); stepFind(e.shiftKey ? -1 : 1); } });
$('#fnext').addEventListener('click', () => stepFind(1));
$('#fprev').addEventListener('click', () => stepFind(-1));
$('#fclose').addEventListener('click', closeFind);
$('#findBtn').addEventListener('click', () => findbar.hidden ? openFind() : closeFind());
$('#frepT').addEventListener('click', e => { const r = $('#frep'), open = r.hidden; r.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open)); if (open) fr.focus(); });
function replaceRange(r) { r.deleteContents(); if (fr.value) r.insertNode(document.createTextNode(fr.value)); }
$('#fone').addEventListener('click', () => { if (!fm[fi]) return; replaceRange(fm[fi]); onEdit(); runFind(true); });
$('#fall').addEventListener('click', () => { const n = fm.length; if (!n) return; [...fm].reverse().forEach(replaceRange); onEdit(); runFind(false); toast(`Replaced ${n} ${n === 1 ? 'match' : 'matches'}`); });
page.addEventListener('input', () => { if (!findbar.hidden && fq.value) runFind(false); });

/* --- undo / redo, focus mode --- */
// Each file keeps its own history: switching tabs never mixes them up, and coming back to a file you can still undo
// there. A step is a run of typing (or deleting) with no pause; Enter, paste, formatting and app changes are steps of their own
const HIST = {};
const histOf = id => HIST[id] ||= { u: [], r: [] };
let histCur = null, histGroup = false, histGT = 0, histKind = '';
const HKEEP = new Set(['typo', 'sub', 'cm', 'cite', 'fn', 'idea', 'sbreak']);
function histKey(html) {   // what counts as a change: text and structure, not highlight marks or colours the app paints on
  const b = document.createElement('div'); b.innerHTML = html;
  b.querySelectorAll('.mk').forEach(n => n.remove());
  b.querySelectorAll('[style],[class]').forEach(n => { n.removeAttribute('style'); if (n.hasAttribute('class')) { const k = [...n.classList].filter(c => HKEEP.has(c)).join(' '); k ? n.className = k : n.removeAttribute('class'); } });
  return b.innerHTML;
}
function caretOff() {
  const s = getSelection(); if (!s.rangeCount || !page.contains(s.anchorNode)) return null;
  const r = document.createRange(); r.selectNodeContents(page); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString().length;
}
function setCaretOff(n, scroll = true) {
  if (n == null) return;
  const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT); let t, last = null;
  while ((t = w.nextNode())) { last = t; if (n <= t.length) break; n -= t.length; }
  if (!t && last) { t = last; n = last.length; } if (!t) return;
  const r = document.createRange(); r.setStart(t, Math.min(n, t.length)); r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  if (!scroll) return;
  const b = t.parentElement.getBoundingClientRect(), d = doc.getBoundingClientRect();
  if (b.top < d.top + 40 || b.bottom > d.bottom - 60) doc.scrollTop += b.top - d.top - d.height / 3;
}
const histSnap = () => ({ html: page.innerHTML, key: histKey(page.innerHTML), caret: caretOff() });
function histTick() {
  if (!histCur) { histCur = histSnap(); return; }
  const html = page.innerHTML; if (html === histCur.html) return;
  const key = histKey(html); if (key === histCur.key) { histCur.html = html; return; }
  const H = histOf(TABS.active);
  if (!histGroup) { H.u.push(histCur); if (H.u.length > 300) H.u.shift(); H.r.length = 0; }
  histGroup = true; clearTimeout(histGT); histGT = setTimeout(() => { histGroup = false; }, 1000);
  histCur = { html, key, caret: caretOff() }; histBtns();
}
const histObs = new MutationObserver(histTick);
histObs.observe(page, { childList: true, subtree: true, characterData: true, attributes: true });
const histFlush = () => { if (histObs.takeRecords().length) histTick(); };
function histReset() { histObs.takeRecords(); clearTimeout(histGT); histGroup = false; histKind = ''; histCur = histSnap(); histBtns(); }
function histBtns() {
  const H = histOf(TABS.active), ro = !canDo('edit');
  document.querySelectorAll('.eacts [data-edit]').forEach(b => {
    const n = b.dataset.edit === 'undo' ? H.u.length : H.r.length;
    b.setAttribute('aria-disabled', String(ro || !n));
  });
}
function histApply(st) {
  // Undo puts back the whole text. The page stays where you are; it only moves when what was undone is out of sight,
  // to that place, not to the caret: the caret goes back where it was, which after a change made from a menu or a
  // comment can be anywhere (often the top of the text).
  // blocks compared as saved (page.innerHTML), not as drawn: highlights and spelling marks aren't changes
  const blocksOf = html => { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.children].map(c => c.outerHTML); };
  const top = doc.scrollTop, old = blocksOf(page.innerHTML), fresh = blocksOf(st.html);
  histObs.takeRecords(); page.innerHTML = st.html; histObs.takeRecords();
  doc.scrollTop = top;
  histCur = { ...st }; histGroup = false; histKind = '';
  page.focus({ preventScroll: true }); setCaretOff(st.caret, false); doc.scrollTop = top;
  render(); onEdit(); updateDocNav(); histBtns();
  // the first block that differs, from the top or (for a block added or removed) the last from the bottom
  let i = 0; while (i < fresh.length && i < old.length && fresh[i] === old[i]) i++;
  const changed = i < Math.max(fresh.length, old.length) ? page.children[Math.min(i, page.children.length - 1)] : null;
  let at = top;
  if (changed) {
    const b = changed.getBoundingClientRect(), d = doc.getBoundingClientRect();
    if (b.bottom < d.top + 40 || b.top > d.bottom - 60) at = Math.max(0, top + b.top - d.top - d.height / 3);
  }
  doc.scrollTop = at; requestAnimationFrame(() => { doc.scrollTop = at; });
}
function histUndo() {
  if (RV) { toast('While reviewing, use Accept and Reject · Undo comes back when you’re done'); return; }
  if (!canDo('edit')) return; histFlush();
  const H = histOf(TABS.active); if (!H.u.length) { toast('Nothing to undo in this file'); return; }
  H.r.push(histSnap()); histApply(H.u.pop());
}
function histRedo() {
  if (RV) return;
  if (!canDo('edit')) return; histFlush();
  const H = histOf(TABS.active); if (!H.r.length) { toast('Nothing to redo'); return; }
  H.u.push(histSnap()); histApply(H.r.pop());
}
page.addEventListener('beforeinput', e => {
  if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') { e.preventDefault(); e.inputType === 'historyUndo' ? histUndo() : histRedo(); return; }
  const kind = /^insert(Text|CompositionText|ReplacementText)/.test(e.inputType) ? 'type' : /^delete(Content|Word|Soft|Hard)/.test(e.inputType) ? 'del' : 'other';
  if (kind !== histKind || kind === 'other') { histFlush(); histGroup = false; }
  histKind = kind;
  if (!histGroup && histCur) histCur.caret = caretOff();   // undo puts the caret back where this step began
});
// the editor handles cut, paste and drop itself (no beforeinput): each is a step of its own, and its undo puts
// the caret back there, not where the edit before it was
['cut', 'paste', 'drop'].forEach(t => page.addEventListener(t, () => { histFlush(); histGroup = false; histKind = ''; if (histCur) histCur.caret = caretOff(); }, true));
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(); if (k !== 'z' && k !== 'y') return;
  const a = document.activeElement;
  // the editor marks Ctrl Z / Ctrl Y as handled (only to stop the browser's own undo): in the page, they're ours
  if (e.defaultPrevented && a !== page) return;
  if (a && a !== page && (a.matches('input,textarea,[contenteditable="true"]') || a.closest('#modal .dialog'))) return;   // fields keep their own undo
  if (app.classList.contains('at-gallery') || !gallery.hidden) return;
  e.preventDefault();
  (k === 'y' || e.shiftKey) ? histRedo() : histUndo();
});
document.querySelector('.eacts').addEventListener('click', e => {
  const b = e.target.closest('[data-edit]'); if (!b) return;
  b.dataset.edit === 'undo' ? histUndo() : histRedo();
});
histReset();
function toggleFocus(force) {
  const on = app.classList.toggle('focus', force);
  window.DESKTOP?.setFullscreen(on);   // desktop: focus mode covers the whole screen, taskbar included
  $('#focusBtn').setAttribute('aria-pressed', String(on)); updateFocusDim();
  if (on) { closeFly(); const h = $('#focushint'); h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 2200); }
  if (!on) setEdge(null);
  pinComments(false, true);
  layout(); drawSbarMarks();
}
// Focus mode hides the comments; the comments button (or starting a comment) pins them open beside the text until it's
// clicked again or focus mode ends. Outside focus mode the button shows whether the panel is shown.
function pinComments(on, quiet) {
  if (on) setEdge(null);
  app.classList.toggle('pin-r', !!on);
  const focus = app.classList.contains('focus');
  $('.rail [data-doc="comments"]')?.setAttribute('aria-pressed', String(focus ? !!on : !app.classList.contains('no-comments')));
  if (!quiet) { render(); drawSbarMarks(); }
}
$('#focusBtn').addEventListener('click', () => toggleFocus());
// Focus mode, Settings › Writing › Panels at the screen edges: the pointer at the very left or right edge of the screen
// brings out the sidebar or the comments over the text. They go again when the pointer moves well away, unless
// something they opened is still in use (a sidebar panel, a menu, a reply being typed).
let edgeSide = null;
function setEdge(side) {
  if (edgeSide === side) return;
  edgeSide = side; app.classList.toggle('edge-l', side === 'l'); app.classList.toggle('edge-r', side === 'r');
  if (side === 'r') render();   // the threads are laid out against the text now that the panel shows
}
document.addEventListener('mousemove', e => {
  if (!app.classList.contains('focus') || SET.edges === false) { if (edgeSide) setEdge(null); return; }
  const x = e.clientX, W = document.documentElement.clientWidth;
  if (!edgeSide) { if (x <= 2) setEdge('l'); else if (x >= W - 3 && !app.classList.contains('pin-r')) setEdge('r'); return; }
  const busy = !ctx.hidden || [...document.querySelectorAll('.menu:not([hidden])')].some(m => m.offsetParent);
  if (edgeSide === 'l') { if (x > $('.rail').getBoundingClientRect().right + 32 && flyout.hidden && !busy) setEdge(null); }
  else { const c = $('.comments'); if (x < c.getBoundingClientRect().left - 32 && !c.contains(document.activeElement) && !busy) setEdge(null); }
});

/* --- shortcuts --- */
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
  // the keys for each come from Settings › Shortcuts (hitKey); Ctrl S stays as it is
  if (hitKey(e, 'Command palette')) { e.preventDefault(); openPalette('cmd'); }
  else if (hitKey(e, 'Open a project')) { e.preventDefault(); openPalette('open'); }
  else if (hitKey(e, 'Find and replace')) { e.preventDefault(); openFind(); }
  else if (hitKey(e, 'Save as')) { e.preventDefault(); saveAsFile(curFileId()); }
  else if (c && !e.shiftKey && !e.altKey && k === 's') { e.preventDefault(); toast('Saved · it also saves on its own as you type'); }
  else if (hitKey(e, 'Export')) { e.preventDefault(); showExport(); }
  else if (hitKey(e, 'Print')) { e.preventDefault(); fileAction('print'); }
  else if (hitKey(e, 'Focus mode')) { e.preventDefault(); toggleFocus(); }
  else if (hitKey(e, 'New project')) { e.preventDefault(); if (setv.hidden) openNewProject(); }
  else if (hitKey(e, 'Keyboard shortcuts')) { e.preventDefault(); modal.querySelector('.keys') ? closeModal() : openKeys(); }
  // text zoom (never the browser's page zoom)
  else if (hitKey(e, 'Bigger text')) { e.preventDefault(); setZoom(1); }
  else if (hitKey(e, 'Smaller text')) { e.preventDefault(); setZoom(-1); }
  else if (hitKey(e, 'Text size back to 100%')) { e.preventDefault(); setZoom(0); }
  // tabs: close the file in front, step through them
  else if (hitKey(e, 'Close tab')) { e.preventDefault(); if (editorInFront() && TABS.active) closeTab(TABS.active); }
  else if (hitKey(e, 'Next tab') || hitKey(e, 'Previous tab')) {
    e.preventDefault(); if (!editorInFront() || TABS.list.length < 2) return;
    const back = hitKey(e, 'Previous tab'), i = TABS.list.findIndex(t => t.id === TABS.active), n = TABS.list.length;
    switchTab(TABS.list[(i + (back ? n - 1 : 1)) % n].id);
  }
  // Escape backs out one step at a time: menus and dialogs first, then the full view you're in, then focus mode
  else if (e.key === 'Escape') {
    const inField = e.target.closest?.('input,select,textarea');
    if (modal.innerHTML) closeModal();
    else if (!fileMenu.hidden || !projMenu.hidden) toggleFileMenu(false);
    else if (!$('#tctx').hidden) $('#tctx').hidden = true;
    else if (!findbar.hidden) closeFind();
    else if (inField && e.target.value && e.target.matches('#nsearch,#bq,#gq')) { e.target.value = ''; e.target.dispatchEvent(new Event('input', { bubbles: true })); }   // a search box clears first
    else if (inField) e.target.blur();
    else if (!board.hidden) closeBoard();
    else if (!bib.hidden && !e.target.closest('#sinfo')) closeBib();
    else if (!stats.hidden) closeStats();
    else if (!exv.hidden) closeExport();
    else if (!cmv.hidden) closeCompare();
    else if (app.classList.contains('focus') && !flyKind && !openNoteId) toggleFocus(false);
  }
});
// Text zoom: d = +1 / -1 steps, 0 resets. Only changes how big the text looks on this screen.
function setZoom(d, quiet) {
  const st = TZ.steps, i = st.indexOf(TZ.z);
  const z = d === 0 ? 1 : st[Math.max(0, Math.min(st.length - 1, i + d))];
  if (z === TZ.z) { if (d && !quiet) toast(d > 0 ? 'Text is as big as it goes (200%)' : 'Text is as small as it goes (80%)'); return; }
  TZ.z = z; SET.zoomPct = Math.round(z * 100) + '%'; try { localStorage.setItem('we-zoom', String(z)); } catch {}
  applySettings(); render(); updateDocNav(); if (!setv.hidden) renderSettingsKeep();
}
$('#zoomChip').addEventListener('click', () => setZoom(0));
// Ctrl + wheel over the text zooms it a step per notch (a touchpad pinch adds up its small steps); the text under the
// pointer stays put. Anywhere else Ctrl + wheel does nothing, so the window itself never zooms.
let wheelZ = 0;
window.addEventListener('wheel', e => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  if (!doc.contains(e.target) || !gallery.hidden) return;
  wheelZ += e.deltaMode ? e.deltaY * 40 : e.deltaY;
  if (Math.abs(wheelZ) < 50) return;
  const d = wheelZ < 0 ? 1 : -1; wheelZ = 0;
  const r = doc.getBoundingClientRect(), y = e.clientY - r.top, at = (doc.scrollTop + y) / (doc.scrollHeight || 1);
  setZoom(d, true);
  if (SET.pages) paginate();
  doc.scrollTop = at * doc.scrollHeight - y;
}, { passive: false });
// Keyboard shortcuts sheet (Ctrl /): reads the current bindings, so a shortcut changed in Settings shows here too
function openKeys() {
  closeFly(); toggleFileMenu(false); pal = null;
  const kb = l => keyOf(l);
  const row = (l, k) => `<div class="krow"><span>${esc(l)}</span>${k.startsWith('`') ? `<code>${esc(k.slice(1))}</code>` : `<kbd>${esc(k)}</kbd>`}</div>`;
  const grp = (t, rows) => `<div class="kgrp"><h4>${t}</h4>${rows.map(r => row(...r)).join('')}</div>`;
  const md = SET.mdkeys !== false;
  modal.innerHTML = `<div class="scrim"><div class="dialog keys" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
    <div class="khead"><h3>Keyboard shortcuts</h3><kbd>Esc</kbd></div>
    <div class="kcols">
      <div>${grp('Files and tabs', [['Search everything', kb('Command palette')], ['Open a project', kb('Open a project')], ['New project', kb('New project')], ['Save as', kb('Save as')], ['Export', kb('Export')], ['Print', kb('Print')], ['Close tab', kb('Close tab')], ['Next / previous tab', kb('Next tab') + ' / ' + kb('Previous tab')]])}
        ${grp('View', [['Focus mode', kb('Focus mode')], ['Bigger / smaller text', kb('Bigger text') + ' / ' + kb('Smaller text')], ['Text size back to 100%', kb('Text size back to 100%')], ['Sidebar', kb('Expand or collapse the sidebar')], ['Settings', kb('Settings')], ['Keyboard shortcuts', kb('Keyboard shortcuts')], ['Back out one step', 'Esc']])}</div>
      <div>${grp('Writing', [['Bold / italic / underline', 'Ctrl B / I / U'], ['Undo / redo', 'Ctrl Z / Ctrl Y'], ['Find and replace', kb('Find and replace')], ['Footnote', kb('Insert footnote')], ['Bookmark this line', kb('Bookmark this line')], ['Writing sprint', kb('Writing sprint')], ['Move section up / down', 'Alt Shift ↑ / ↓']])}
        ${grp('Comments', [['Comment on selection', kb('Comment on selection')], ['Resolve comment', kb('Resolve comment')]])}
        ${md ? grp('As you type', [['Heading / subheading / minor', '`#, ## or ### then space'], ['Quote', '`> then space'], ['List / numbered list', '`- or 1. then space'], ['Bold / italic', '`**word** or *word*'], ['Section break', '`--- then Enter']]) : ''}</div>
    </div>
    <p class="kfoot">Change any of these in Settings › Shortcuts.</p></div></div>`;
  modal.querySelector('.scrim').addEventListener('mousedown', e => { if (e.target.classList.contains('scrim')) closeModal(); });
}
// a tab shortcut only acts while the editor (or one of its full views) is in front: not over the gallery, Settings or a dialog
const editorInFront = () => gallery.hidden && setv.hidden && !modal.innerHTML;

/* ---------- right-click menu (v2+) ---------- */
// What's under the pointer decides the menu: a misspelling, a citation, an idea link, a comment,
// a selection, or just the caret. Most entries reuse actions that already exist elsewhere.
const ctx = $('#ctx');
let ctxT = null;   // what the menu acts on
const mi = (k, ic, l, kb = '', cls = '') => `<button class="mi${cls ? ' ' + cls : ''}" role="menuitem" data-c="${k}">${ic ? icon(ic, 14) : ''}<span class="l">${l}</span>${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
const SEP = '<div class="msep"></div>';
function ctxItems(t) {
  if (t.kind === 'ver') return verMenu(t.id);
  if (t.kind === 'sprint') return sprintMenu();
  if (t.kind === 'cmt') return cmtMenu(t);
  if (!canDo('edit') && ['sel', 'typo', 'cite', 'idea', 'comment', undefined, 'text', 'line'].includes(t.kind)) return readOnlyCtx(t);
  // Notes wall: a note, or the empty wall
  if (t.kind === 'note') { const n = noteOf(t.id), k = linksOf(n.id).length;
    return `<div class="ctxh">${esc(n.title || 'Untitled note')}</div>${mi('nopen', 'sticky', 'Open')}
      <div class="ctxsw">${Object.entries(NOTE_COLORS).map(([c, v]) => `<button class="sw" data-c="ncol:${c}" style="--c:${v}" aria-label="${c}" title="${c[0].toUpperCase() + c.slice(1)}" aria-pressed="${n.color === c}"></button>`).join('')}</div>${SEP}
      ${k ? mi('ngoto', 'arrowright', k > 1 ? `Show in text · ${k}` : 'Show in text') : ''}${mi('ncopy', 'copy', 'Copy text')}${mi('ndup', 'copy', 'Duplicate')}${SEP}
      ${mi('ndel', 'trash', 'Delete note', '', 'danger')}`; }
  if (t.kind === 'wall') return `${mi('nnew', 'plus', 'New note')}`;
  // Bibliography: a source row, or the empty table
  if (t.kind === 'src') { const s = srcOf(t.id), n = citesOf(s.id).length;
    return `<div class="ctxh">${esc(citeLabel(s))}</div>${mi('srccopy2', 'copy', 'Copy citation')}${n ? mi('srcshow', 'arrowright', n > 1 ? `Show in text · ${n}` : 'Show in text') : ''}${mi('srcdup', 'copy', 'Duplicate')}${SEP}
      ${mi('srcrm', 'trash', 'Remove from bibliography', '', 'danger')}`; }
  if (t.kind === 'srclist') return `${mi('srcadd', 'plus', 'Add source…')}`;
  if (t.kind === 'typo') return `<div class="ctxh">Spelling</div>${(t.sugs || []).length ? t.sugs.map(w => `<button class="mi sug" role="menuitem" data-c="fix" data-w="${esc(w)}"><span class="l">${esc(w)}</span></button>`).join('') : '<div class="ctxh mnone">No suggestions</div>'}
    ${SEP}${mi('learn', 'check', 'Add to dictionary')}${mi('ignore', 'x', 'Ignore')}${synItem(t)}${SEP}${mi('paste', '', 'Paste', 'Ctrl V')}`;
  if (t.kind === 'cite') { const s = srcOf(t.el.dataset.src);
    return `<div class="ctxh">${esc(s ? citeLabel(s) : 'Citation')}</div>${mi('srcopen', 'research', 'Open in Bibliography')}${mi('srcswap', 'book', 'Change source…')}${mi('srccopy', 'copy', 'Copy citation')}${SEP}${mi('srcdel', 'trash', 'Remove citation', '', 'danger')}`; }
  if (t.kind === 'idea') { const L = links.find(l => l.id === t.el.dataset.id), n = L && noteOf(L.note);
    return `<div class="ctxh">${esc(n ? n.title || 'Untitled note' : 'Linked idea')}</div>${mi('ideaopen', 'sticky', 'Open note')}${mi('copy', 'copy', 'Copy text', 'Ctrl C')}${SEP}${mi('ideadel', 'x', 'Remove link', '', 'danger')}`; }
  if (t.kind === 'comment') return `<div class="ctxh">Comment</div>${mi('cmopen', 'message', 'Open comment')}${mi('cmresolve', 'check', 'Resolve', keyOf('Resolve comment'))}${mi('copy', 'copy', 'Copy text', 'Ctrl C')}`;
  if (t.kind === 'sel') {
    const q = t.text.length > 18 ? t.text.slice(0, 18).trim() + '…' : t.text;
    return `<div class="ctxfmt">${[['bold', 'Bold'], ['italic', 'Italic'], ['link', 'Link'], ['highlight', 'Highlight'], ['heading', 'Heading']].map(([k, l]) => `<button data-c="f-${k}" aria-label="${l}" title="${l}">${icon(k, 16)}</button>`).join('')}</div>${SEP}
      ${mi('cut', '', 'Cut', 'Ctrl X')}${mi('copy', '', 'Copy', 'Ctrl C')}${mi('paste', '', 'Paste', 'Ctrl V')}${SEP}
      ${mi('comment', 'message', 'Comment', keyOf('Comment on selection'))}${mi('idea', 'sticky', 'Link idea')}${mi('tonote', 'send', 'Send to a new note')}${mi('cite', 'book', 'Cite')}${SEP}
      <button class="mi" role="menuitem" data-c="find">${icon('find', 14)}<span class="q">Find “${esc(q)}”</span><kbd>Ctrl F</kbd></button>${synItem(t)}`;
  }
  const bm = t.line && bmOnLine(t.line.y);
  return `${mi('paste', '', 'Paste', 'Ctrl V')}${SEP}
    ${mi('bm', 'bookmark', bm ? 'Remove bookmark' : 'Bookmark this line', keyOf('Bookmark this line'))}${mi('cite', 'book', 'Insert citation')}${mi('h2', 'heading', 'Turn into heading')}${SEP}
    ${mi('para', '', 'Select paragraph')}${mi('find', 'find', 'Find', keyOf('Find and replace'))}${synItem(t)}`;
}
// "Synonyms ›": the thesaurus' meanings for the word under the pointer, each with its words; one replaces the word
const POS = { adj: 'Adjective', noun: 'Noun', verb: 'Verb', adv: 'Adverb', nom: 'Nom', adjectif: 'Adjectif', verbe: 'Verbe', adverbe: 'Adverbe' };
function synItem(t) {
  const ms = (t.syn || []).slice(0, 5); if (!ms.length) return '';
  return `${SEP}<div class="mi msub" role="menuitem" aria-haspopup="menu" tabindex="-1">${icon('book', 14)}<span class="l">Synonyms</span>${icon('chevron', 12)}
    <div class="menu ctxsub" role="menu">${ms.map((m, i) => `${m.pos && m.pos !== ms[i - 1]?.pos ? `<div class="ctxh">${esc(POS[m.pos] || m.pos)}</div>` : i ? SEP : ''}${m.words.slice(0, 6).map(w => `<button class="mi" role="menuitem" data-c="syn" data-w="${esc(w)}"><span class="l">${esc(w)}</span></button>`).join('')}`).join('')}</div></div>`;
}
function openCtx(e, t) {
  ctxT = t; if (t.kind !== 'ver') closeFly(); toggleFileMenu(false); selmenu.hidden = true;   // a version's menu sits on top of the History panel
  flyout.querySelectorAll('.ctxon').forEach(r => r.classList.remove('ctxon'));
  if (t.kind === 'ver') flyout.querySelector(`.frow.ver[data-ver="${t.id}"]`)?.classList.add('ctxon');
  ctx.innerHTML = ctxItems(t); ctx.hidden = false;
  const ar = app.getBoundingClientRect(), w = ctx.offsetWidth, h = ctx.offsetHeight;
  ctx.style.left = Math.min(e.clientX - ar.left + 2, ar.width - w - 8) + 'px';
  // below the pointer, or above it when there's no room underneath
  const y = e.clientY - ar.top;
  ctx.style.top = Math.max(8, y + 2 + h > ar.height - 8 ? y - h - 2 : y + 2) + 'px';
  // the synonyms submenu opens to the left when there's no room on the right
  ctx.classList.toggle('subleft', ctx.offsetLeft + w + 230 > ar.width);
}
// Submenus open on hover and stay open for a moment after the pointer leaves, so it can travel across to them
// (even diagonally, over other items); they're kept inside the window, moving up when near the bottom.
let subT = null;
function openSub(sub) {
  clearTimeout(subT);
  ctx.querySelectorAll('.msub.open').forEach(o => o !== sub && o.classList.remove('open'));
  if (sub.classList.contains('open')) return;
  sub.classList.add('open');
  const m = sub.querySelector('.ctxsub'), ar = app.getBoundingClientRect();
  m.style.top = ''; m.style.maxHeight = (ar.height - 16) + 'px';
  const r = m.getBoundingClientRect(), over = r.bottom - (ar.bottom - 8);
  if (over > 0) m.style.top = (m.offsetTop - Math.min(over, r.top - ar.top - 8)) + 'px';
}
function closeSubSoon(ms = 350) { clearTimeout(subT); subT = setTimeout(() => ctx.querySelectorAll('.msub.open').forEach(o => o.classList.remove('open')), ms); }
ctx.addEventListener('mouseover', e => {
  const sub = e.target.closest('.msub');
  if (sub) openSub(sub); else if (e.target.closest('.mi')) closeSubSoon();
});
ctx.addEventListener('mouseleave', () => closeSubSoon(500));
function closeCtx() { if (!ctx.hidden) { ctx.hidden = true; ctxT = null; } flyout.querySelectorAll('.ctxon').forEach(r => r.classList.remove('ctxon')); }
page.addEventListener('contextmenu', async e => {
  e.preventDefault();
  const el = e.target, s = window.getSelection();
  const inSel = s.rangeCount && !s.isCollapsed && s.toString().trim() && s.getRangeAt(0).intersectsNode(el.nodeType === 3 ? el.parentNode : el);
  // the word under the pointer: a misspelling gets its suggestions; any word gets synonyms
  const w = DESK && canDo('edit') && !el.closest('.cite,sup.fn') ? ED.spell.wordAtPoint(e.clientX, e.clientY) : null;
  const one = inSel && w && s.toString().trim() === w.word;   // a selection that is just this word
  let t;
  if (w && w.bad && (!inSel || one)) t = { kind: 'typo' };
  else if (el.closest('.cite')) t = { kind: 'cite', el: el.closest('.cite') };
  else if (inSel) t = { kind: 'sel', text: s.toString().trim().replace(/\s+/g, ' '), range: s.getRangeAt(0).cloneRange() };
  else if (el.closest('.il')) t = { kind: 'idea', el: el.closest('.il') };
  else if (el.closest('.cm')) t = { kind: 'comment', el: el.closest('.cm') };
  else t = { kind: 'caret', line: lineAt(e.clientY), block: el.closest(BLOCK) };
  if (w && (!inSel || one) && ['typo', 'caret', 'sel', 'comment'].includes(t.kind)) {
    t.w = w;
    const [sugs, syn] = await Promise.all([w.bad ? ED.spell.suggest(w.word).catch(() => []) : [], ED.spell.synonyms(w.word).catch(() => [])]);
    t.sugs = sugs; t.syn = syn;
  }
  openCtx(e, t);
});
// a word from the menu replaces the one right-clicked, if it's still there; a capital first letter stays capital
function replaceWord(t, w) {
  const v = ED.view, { from, to, word } = t.w;
  if (!v || v.state.doc.textBetween(from, to) !== word) { toast('The text changed. Right-click the word again.'); return; }
  if (/^\p{Lu}/u.test(word) && !/^\p{Lu}/u.test(w)) w = w[0].toUpperCase() + w.slice(1);
  ED.spell.replace(from, to, w); onEdit();
}
ctx.addEventListener('mousedown', e => e.preventDefault());   // keep the text selection while clicking
ctx.addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b || !ctxT) return;
  const k = b.dataset.c, t = ctxT; closeCtx();
  const restore = () => { if (t.range) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(t.range); savedRange = t.range.cloneRange(); } };
  const selectEl = el => { const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
  if (t.kind === 'ver') { verAction(k, t.id); return; }
  if (t.kind === 'cmt') { cmtAction(k, t); return; }
  if (t.kind === 'sprint') {
    if (k === 'sagain') { const r = SPR.result; clearSprintResult(); startSprint(r.planned, r.target, app.classList.contains('focus')); }
    else if (k === 'sdismiss') clearSprintResult();
    else k === 'spause' ? pauseSprint() : endSprint(false);
    return;
  }
  if (t.kind === 'note' || t.kind === 'wall') { noteAction(k, t.id); return; }
  if (t.kind === 'src' || t.kind === 'srclist') { srcAction(k, t.id); return; }
  if (k === 'fix' || k === 'syn') { replaceWord(t, b.dataset.w); return; }
  if (k === 'learn') { const w = t.w.word.toLowerCase(); if (!USERWORDS.includes(w)) USERWORDS.push(w); ED.spell.setUserWords(USERWORDS); toast(`Added “${t.w.word}” to the dictionary`, () => { USERWORDS.splice(USERWORDS.indexOf(w), 1); ED.spell.setUserWords(USERWORDS); }); return; }
  if (k === 'ignore') { ED.spell.ignore(t.w.word); toast(`Ignoring “${t.w.word}” until you close the app`); return; }
  else if (k === 'srcopen') showBib(t.el.dataset.src);
  else if (k === 'srcswap') { const r = document.createRange(); r.setStartAfter(t.el); r.collapse(true); citeRange = r; replaceChip = t.el; openFly('sources', srcBtn); citeMode = true; fillFlyout(); }
  else if (k === 'srccopy') { const d = document.createElement('div'); d.innerHTML = bibEntry(srcOf(t.el.dataset.src)); try { navigator.clipboard.writeText(d.textContent); } catch (er) {} toast('Citation copied'); }
  else if (k === 'srcdel') {
    const el = t.el, par = el.parentNode, nx = el.nextSibling;
    el.remove(); updateDocNav(); onEdit();
    toast('Citation removed', () => {
      if (!par.isConnected) { toast('That paragraph is gone, so the citation can’t go back'); return; }
      par.insertBefore(el, nx && nx.parentNode === par ? nx : null); updateDocNav(); onEdit();
    });
  }
  else if (k === 'ideaopen') { const L = links.find(l => l.id === t.el.dataset.id); if (L) openNote(L.note, true); }
  else if (k === 'ideadel') { const id = t.el.dataset.id; unwrap(t.el); links = links.filter(l => l.id !== id); render(); updateDocNav(); }
  else if (k === 'cmopen') {   // unlike a click on the text, this brings the comments panel back if it was hidden
    selected = t.el.dataset.id; showCommentsPanel(); render();
    document.querySelector(`.comments .thread[data-id="${selected}"]`)?.scrollIntoView({ block: 'nearest', behavior: SET.motion ? 'smooth' : 'auto' });
  }
  else if (k === 'cmresolve') { const c = comments.find(x => x.id === t.el.dataset.id); if (c) { c.resolved = true; if (selected === c.id) selected = null; render(); toast('Resolved'); } }
  else if (k === 'copy') { if (t.el) selectEl(t.el); else restore(); document.execCommand('copy'); toast('Copied'); }
  else if (k === 'cut') { restore(); document.execCommand('cut'); onEdit(); }
  else if (k === 'paste') { restore(); pasteFromMenu(); }
  else if (k.startsWith('f-')) {
    restore(); const f = k.slice(2);
    if (f === 'bold' || f === 'italic') document.execCommand(f);
    else if (f === 'link') { openLinkBox(); return; }
    else if (f === 'highlight') document.execCommand('hiliteColor', false, 'rgba(242,182,97,.28)');
    else if (f === 'heading') document.execCommand('formatBlock', false, 'h2');
    onEdit();
  }
  else if (k === 'comment') { restore(); openComposer(); }
  else if (k === 'idea') { restore(); openPicker(); }
  else if (k === 'tonote') { restore(); sendToNote(); }
  else if (k === 'cite') { restore(); openCite(); }
  else if (k === 'find') { restore(); openFind(); }
  else if (k === 'bm') { if (t.line) { const ex = bmOnLine(t.line.y); ex ? removeBookmark(ex) : addBookmark(t.line.pt); } }
  else if (k === 'h2') { if (t.block) { selectEl(t.block); document.execCommand('formatBlock', false, 'h2'); window.getSelection().collapseToEnd(); onEdit(); } }
  else if (k === 'para') { if (t.block) selectEl(t.block); }
});
document.addEventListener('mousedown', e => { if (!ctx.hidden && !ctx.contains(e.target)) closeCtx(); });
/* right-click on the Notes wall and in the Bibliography */
bgrid.addEventListener('contextmenu', e => {
  const p = e.target.closest('.pi'); e.preventDefault();
  openCtx(e, p ? { kind: 'note', id: p.dataset.note } : { kind: 'wall' });
});
$('#btb').addEventListener('contextmenu', e => {
  const r = e.target.closest('.btr'); e.preventDefault();
  if (r) { bibSel = r.dataset.sid; renderBibTable(); renderBibPane(); }   // right-click selects the row, like a file list
  openCtx(e, r ? { kind: 'src', id: r.dataset.sid } : { kind: 'srclist' });
});
[bgrid, $('#btb')].forEach(el => el.addEventListener('scroll', closeCtx));
function noteAction(k, id) {
  const n = id && noteOf(id);
  if (k === 'nnew') { $('#newNote').click(); return; }
  if (!n) return;
  if (k === 'nopen') { openNoteId = id; openedFromEssay = false; renderOpen(); }
  else if (k.startsWith('ncol:')) { n.color = k.slice(5); renderGrid(); render(); }
  else if (k === 'ngoto') { const l = linksOf(id)[0]; closeBoard(); selected = l.id; render(); const a = anchorOf(l.id); if (a) doc.scrollTo({ top: docY(a) - doc.clientHeight / 3, behavior: 'smooth' }); }
  else if (k === 'ncopy') { try { navigator.clipboard.writeText([n.title, n.body].filter(Boolean).join('\n\n')); } catch (er) {} toast('Note copied'); }
  else if (k === 'ndup') { const c = { ...n, id: 'n' + nextNote++ + MARK, title: n.title ? n.title + ' (copy)' : '', at: Date.now(), when: undefined }; notes.splice(notes.indexOf(n) + 1, 0, c); renderGrid(); }
  else if (k === 'ndel') { deleteNote(n); renderGrid(); render(); updateDocNav(); }
}
function srcAction(k, id) {
  if (k === 'srcadd') { $('#addSrc').click(); return; }
  const s = srcOf(id); if (!s) return;
  if (k === 'srccopy2') { const d = document.createElement('div'); d.innerHTML = bibEntry(s); try { navigator.clipboard.writeText(d.textContent); } catch (er) {} toast('Citation copied'); }
  else if (k === 'srcshow') { const c = citesOf(id)[0]; closeBib(); if (c) doc.scrollTo({ top: docY(c) - doc.clientHeight / 3, behavior: 'smooth' }); }
  else if (k === 'srcdup') { const c = { ...s, authors: [...(s.authors || [])], id: 's' + Date.now().toString(36), title: (s.title || 'Untitled') + ' (copy)', added: 'Today' }; SOURCES.splice(SOURCES.indexOf(s) + 1, 0, c); bibSel = c.id; renderBibTable(); renderBibPane(); }
  else if (k === 'srcrm') { bibSel = id; $('#stools .lbtn')?.click(); }   // same rule as the footer's trash: cited sources stay
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ctx.hidden) { e.stopImmediatePropagation(); closeCtx(); } }, true);
doc.addEventListener('scroll', closeCtx);
window.addEventListener('blur', closeCtx);

/* ---------- saved versions + compare ---------- */
// Every file keeps its own versions, oldest first: { id, name (null = automatic), at (ms), html }.
// Automatic ones are taken when you leave a file (switch or close its tab) and after 2 minutes without typing,
// only if the text changed. "Save a version…" takes a named one. Restoring never overwrites: the current text is saved first.
const VERS = {}, VLAST = {};   // VLAST: the text each file had at its last version (or when it was opened)
let verSeq = bootCount('verSeq', 1), vIdle = null;
if (BOOT && BOOT.versions) Object.assign(VERS, BOOT.versions);   // saved version history, per file
const curFileId = () => TABS.active || 'main';
const fileNameOf = id => id === 'main' ? mainName() : id;
const fidOf = name => name === mainName() ? 'main' : name;
const liveHTML = id => id === curFileId() ? page.innerHTML : fileHTMLOf(fileNameOf(id));
const cleanBox = html => { const b = document.createElement('div'); b.innerHTML = html; b.querySelectorAll('.meta,.fnotes').forEach(n => n.remove()); return b; };
const sig = html => cleanBox(html).textContent.replace(/\s+/g, ' ').trim();
const htmlWords = html => (cleanBox(html).textContent.match(/[\p{L}\p{N}’'-]+/gu) || []).length;
// VOPEN: each file's text as it was when this session first opened it. The first version a session takes for a
// file is preceded by that text (unless history already has it), so whatever happens to the page afterwards
// (cleared, pasted over, a bug), the text the file had on disk is never lost.
const VOPEN = {}, VGONE = new Set();   // VGONE: "file|version" ids deleted on purpose (persist.js won't bring them back)
function noteOpening(id, html) { if (!(id in VOPEN)) VOPEN[id] = { html, at: Date.now(), kept: false }; }
function keepOpening(id, list) {
  const o = VOPEN[id]; if (!o || o.kept) return;
  o.kept = true;
  const s = sig(o.html);
  if (!s || list.some(v => sig(v.html) === s)) return;
  list.push({ id: newVerId(list), name: null, at: o.at, html: o.html });
}
// version ids never repeat within a file, even if the saved counter fell behind (an older workspace.json)
function newVerId(list) {
  const used = new Set(list.map(v => v.id));
  let id; do { id = 'v' + (100 + verSeq++) + MARK; } while (used.has(id));
  return id;
}
VLAST.main = sig(page.innerHTML); noteOpening('main', page.innerHTML);
function versionsOf(id) {
  if (!VERS[id]) {
    // the sample essay comes with a made-up history; it's built from the essay as it was opened, never from
    // whatever is on the page now, and only for the sample itself
    const base = id === 'main' && (VOPEN.main ? VOPEN.main.html : liveHTML('main'));
    VERS[id] = base && /The Case for Writing Slowly/.test(base) ? seedVersions(base) : [];
  }
  return VERS[id];
}
// sample history for the essay: a first draft, an autosave, the version before the intro was cut, this morning's autosave
function seedVersions(base) {
  const at = (d, h, m) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, m, 0, 0); return +t; };
  const mk = fn => {
    const box = document.createElement('div'); box.innerHTML = base;
    const B = [...box.children].filter(c => !c.matches('.meta,.fnotes'));
    const by = s => B.find(b => b.textContent.trim().startsWith(s));
    const cut = el => el && el.remove();
    const last = el => { if (!el) return; const s = el.textContent.match(/[^.!?]+[.!?]+[”’"]?\s*/g); if (s && s.length > 1) el.textContent = s.slice(0, -1).join('').trim(); };
    const rep = (el, a, b) => { if (el && el.textContent.includes(a)) el.textContent = el.textContent.replace(a, b); };
    fn({ B, by, cut, last, rep }); return box.innerHTML;
  };
  const INTRO = 'I used to open every essay with a story about my grandfather’s workshop: the smell of pine, the pencil behind his ear. It took me three years to notice it never had anything to do with the argument.';
  return [
    { id: 'v1', name: 'First draft', at: at(5, 9, 30), html: mk(({ B, by, cut, last, rep }) => {
      rep(B[0], 'The Case for Writing Slowly', 'On Writing Slowly'); cut(B.find(b => b.tagName === 'BLOCKQUOTE')); cut(B.find(b => b.tagName === 'H3'));
      cut(by('I keep')); cut(by('There is')); cut(by('The rest')); last(by('Most of what')); rep(by('Writing slowly'), 'enough room', 'room'); }) },
    { id: 'v2', name: null, at: at(4, 21, 13), html: mk(({ B, by, cut, last, rep }) => {
      rep(B[0], 'The Case for Writing Slowly', 'On Writing Slowly'); cut(by('There is')); cut(by('The rest')); last(by('Most of what')); }) },
    { id: 'v3', name: 'Before cutting the intro', at: at(1, 18, 5), html: mk(({ B, by, cut }) => {
      const sub = B.find(b => b.classList.contains('sub')); if (sub) { const p = document.createElement('p'); p.textContent = INTRO; sub.after(p); } cut(by('There is')); }) },
    { id: 'v4', name: null, at: Math.min(at(0, 10, 42), Date.now() - 36e5), html: mk(({ by, last }) => { last(by('So this edit')); last(by('The rest')); }) }
  ];
}
const sameDay = (a, b) => a.toDateString() === b.toDateString();
function dayLabel(ts) {
  const d = new Date(ts), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
  return sameDay(d, t) ? 'Today' : sameDay(d, y) ? 'Yesterday' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
const clock = ts => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const whenLabel = ts => `${dayLabel(ts)}, ${clock(ts)}`;
const verLabel = v => v.name || `Autosave, ${whenLabel(v.at)}`;
function saveVersion(id, name, html, force) {
  html = html ?? liveHTML(id);
  const list = versionsOf(id), last = list[list.length - 1], s = sig(html);
  if (name && last && !last.name && sig(last.html) === s) { last.name = name; VLAST[id] = s; if (flyKind === 'history') fillFlyout(); return last; }   // naming what's already saved
  keepOpening(id, list);
  if (!force && VLAST[id] === s) return null;      // nothing changed since the last version
  const v = { id: newVerId(list), name: name || null, at: Date.now(), html };
  list.push(v); VLAST[id] = s;
  if (flyKind === 'history') fillFlyout();
  if (window.PERSIST) setTimeout(PERSIST.save, 0);   // versions go to disk right away, not on the next tick
  return v;
}
function removeVersion(id, vid) { const l = versionsOf(id), i = l.findIndex(v => v.id === vid); if (i > -1) { l.splice(i, 1); VGONE.add(`${id}|${vid}`); } if (flyKind === 'history') fillFlyout(); }
// Safety net: a large deletion in one step (select all + type, cutting most of the text, a bad paste over it)
// first keeps the text as it was, so it's always one click away in History. The editor calls this with the
// text from just before the change.
window.ED_bigCut = html => { try { if (htmlWords(html) >= 20) saveVersion(curFileId(), null, html); } catch (e) { console.error('safety version failed', e); } };
page.addEventListener('input', () => { touchFile(curFileId()); clearTimeout(vIdle); vIdle = setTimeout(() => saveVersion(curFileId()), 120000); });
setTimeout(purgeTrash, 3000);   // once saving (persist.js) is running, so removals reach the disk
// Settings › Keep automatic versions for: older automatic versions go (at start, then hourly). Named versions and
// each file's newest version always stay. The projects folder's backups still hold what was removed for a while.
const KEEP_MS = { '30 days': 30 * 864e5, '90 days': 90 * 864e5, '1 year': 365 * 864e5 };
function pruneVersions() {
  const ms = KEEP_MS[SET.versions]; if (!ms) return 0;
  const cut = Date.now() - ms; let n = 0;
  for (const [id, list] of Object.entries(VERS)) {
    if (!Array.isArray(list) || list.length < 2) continue;
    const newest = list[list.length - 1];
    for (let i = list.length - 1; i >= 0; i--) {
      const v = list[i];
      if (!v.name && v.at < cut && v !== newest) { list.splice(i, 1); VGONE.add(`${id}|${v.id}`); n++; }
    }
  }
  if (n && flyKind === 'history') fillFlyout();
  return n;
}
pruneVersions(); setInterval(pruneVersions, 36e5);
function openSaveVersion() {
  closeFly();
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Save a version">
    <h3>Save a version</h3>
    <p class="dsub">A named version is kept until you delete it. Automatic ones are taken as you work and kept for ${esc((SET?.versions || '90 days').toLowerCase())}.</p>
    <label class="fld">Name<input id="verName" placeholder="Sent to the editor" autocomplete="off"></label>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-savever>Save version</button></div></div></div>`;
  const n = $('#verName'); n.focus();
  const go = () => {
    const id = curFileId(), v = saveVersion(id, n.value.trim() || 'Untitled version', undefined, true); closeModal();
    toast(`Saved “${v.name}”`, () => { v.name = null; });
  };
  modal.querySelector('[data-savever]').addEventListener('click', go);
  n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}

// --- the diff: blocks are lined up first (LCS), then a reworded block gets a word-level diff ---
const blocksFrom = els => els.map(el => {
  const tag = el.tagName.toLowerCase(), k = el.classList.contains('sub') ? 'sub' : tag;
  let text = tag === 'hr' ? '* * *' : (tag === 'ul' || tag === 'ol') ? [...el.children].map((li, i) => (tag === 'ol' ? (i + 1) + '. ' : '• ') + li.textContent.trim()).join('\n') : el.textContent;
  return { k, text: text.replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').trim(), el };
}).filter(b => b.text);
const blocksOf = html => blocksFrom([...cleanBox(html).children]);
const liveEls = () => [...page.children].filter(c => !c.matches('.meta,.fnotes'));
const toks = s => s.match(/\s+|[\p{L}\p{N}’'_-]+|[^\s\p{L}\p{N}]/gu) || [];
const wordsIn = s => (s.match(/[\p{L}\p{N}’'-]+/gu) || []).length;
function lcsOps(a, b, eq) {
  const n = a.length, m = b.length, W = m + 1;
  if (n * m > 4e6) return { ops: [...a.map((_, i) => ['-', i, -1]), ...b.map((_, j) => ['+', -1, j])], len: 0 };   // too big to line up: one swap
  const T = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    T[i * W + j] = eq(a[i], b[j]) ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
  const ops = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (eq(a[i], b[j])) ops.push(['=', i++, j++]);
    else if (T[(i + 1) * W + j] >= T[i * W + j + 1]) ops.push(['-', i++, -1]);
    else ops.push(['+', -1, j++]);
  }
  while (i < n) ops.push(['-', i++, -1]);
  while (j < m) ops.push(['+', -1, j++]);
  return { ops, len: T[0] };
}
function sim(x, y) {
  const a = (x.toLowerCase().match(/[\p{L}\p{N}’'-]+/gu) || []), b = (y.toLowerCase().match(/[\p{L}\p{N}’'-]+/gu) || []);
  if (!a.length || !b.length) return 0;
  return 2 * lcsOps(a, b, (p, q) => p === q).len / (a.length + b.length);
}
function wordDiff(x, y) {
  const a = toks(x), b = toks(y), { ops } = lcsOps(a, b, (p, q) => p === q);
  const L = [], R = [], push = (S, t, s) => { const l = S[S.length - 1]; l && l[0] === t ? l[1] += s : S.push([t, s]); };
  let add = 0, rem = 0;
  ops.forEach(([o, i, j]) => {
    if (o === '=') { push(L, '=', a[i]); push(R, '=', b[j]); }
    else if (o === '-') { push(L, '-', a[i]); rem += wordsIn(a[i]); }
    else { push(R, '+', b[j]); add += wordsIn(b[j]); }
  });
  // a lone space between two changes joins them, so a reworded phrase reads as one mark
  const glue = S => { for (let k = S.length - 2; k > 0; k--) if (S[k][0] === '=' && !S[k][1].trim() && S[k - 1][0] !== '=' && S[k + 1][0] === S[k - 1][0]) { S[k - 1][1] += S[k][1] + S[k + 1][1]; S.splice(k, 2); } return S; };
  const out = (S, tag) => glue(S).map(([t, s]) => t === '=' ? esc(s) : `<${tag}>${esc(s)}</${tag}>`).join('');
  return { l: out(L, 'del'), r: out(R, 'ins'), add, rem };
}
function diffBlocks(A, B) {
  const { ops } = lcsOps(A, B, (x, y) => x.k === y.k && x.text === y.text);
  const rows = []; let dels = [], inss = [];
  const flush = () => {
    let i = 0, j = 0;
    while (i < dels.length && j < inss.length) {
      const a = A[dels[i]], b = B[inss[j]];
      if (sim(a.text, b.text) >= .4) rows.push({ k: 'chg', ai: dels[i++], bi: inss[j++] });
      else if (j + 1 < inss.length && sim(a.text, B[inss[j + 1]].text) >= .4) rows.push({ k: 'ins', ai: -1, bi: inss[j++] });
      else rows.push({ k: 'del', ai: dels[i++], bi: -1 });
    }
    while (i < dels.length) rows.push({ k: 'del', ai: dels[i++], bi: -1 });
    while (j < inss.length) rows.push({ k: 'ins', ai: -1, bi: inss[j++] });
    dels = []; inss = [];
  };
  ops.forEach(([o, i, j]) => { if (o === '=') { flush(); rows.push({ k: 'eq', ai: i, bi: j }); } else if (o === '-') dels.push(i); else inss.push(j); });
  flush();
  return rows;
}

// --- the Compare view ---
const cmv = $('#compare');
const CM = { a: '', b: '', show: 'all', cur: -1, open: new Set(), rows: [], A: [], B: [], ch: [], live: false };
function srcHTML(s) {
  const [t, id, vid] = s.split('|');
  if (t === 'c') return liveHTML(id);
  return (versionsOf(id).find(v => v.id === vid) || {}).html || '';
}
function srcLabel(s) {
  const [t, id, vid] = s.split('|');
  if (t === 'c') return id === curFileId() ? ['Current text', 'Now'] : [fileNameOf(id), 'Another file'];
  const v = versionsOf(id).find(x => x.id === vid); return v ? [v.name || 'Autosave', whenLabel(v.at)] : ['Missing version', ''];
}
const srcVersion = s => { const [t, id, vid] = s.split('|'); return t === 'v' && id === curFileId() ? versionsOf(id).find(v => v.id === vid) : null; };
function cmOptions(sel) {
  const id = curFileId(), o = (v, l) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`;
  const others = galleryItems().map(it => it.key).filter(k => fidOf(k) !== id);
  return `<optgroup label="${esc(fileNameOf(id))}">${o('c|' + id, 'Current text')}${[...versionsOf(id)].reverse().map(v => o(`v|${id}|${v.id}`, `${v.name || 'Autosave'} · ${whenLabel(v.at)}`)).join('')}</optgroup>
    ${others.length ? `<optgroup label="Other files">${others.map(k => o('c|' + fidOf(k), k)).join('')}</optgroup>` : ''}`;
}
const KIND = { chg: 'Reworded', ins: 'Added', del: 'Removed' };
function renderCompare() {
  CM.live = CM.b === 'c|' + curFileId();
  const A = CM.A = blocksOf(srcHTML(CM.a)), B = CM.B = CM.live ? blocksFrom(liveEls()) : blocksOf(srcHTML(CM.b));
  const rows = CM.rows = diffBlocks(A, B);
  let add = 0, rem = 0, head = '';
  const ch = CM.ch = [];
  const cell = (b, inner, extra = '') => `<div class="cc ${b.k}">${extra}<p>${inner}</p></div>`, gap = '<div class="cc gap"></div>';
  const back = r => CM.live && r.k !== 'ins' ? `<button class="cmback" data-cmback="${rows.indexOf(r)}" title="Put this back into the current text">${icon('reopen', 12)}Bring back</button>` : '';
  rows.forEach(r => {
    const a = A[r.ai], b = B[r.bi];
    if (r.k === 'eq') r.html = cell(a, esc(a.text)) + cell(b, esc(b.text));
    else if (r.k === 'chg') { const d = wordDiff(a.text, b.text); add += d.add; rem += d.rem; r.html = cell(a, d.l, back(r)) + cell(b, d.r); }
    else if (r.k === 'del') { rem += wordsIn(a.text); r.html = cell(a, esc(a.text), back(r)) + gap; }
    else { add += wordsIn(b.text); r.html = gap + cell(b, esc(b.text)); }
    const blk = b || a;
    if (r.k !== 'eq') { r.n = ch.length; ch.push({ k: r.k, ctx: /^h[1-4]$/.test(blk.k) ? '' : head, q: blk.text, head: /^h[1-4]$/.test(blk.k) }); }
    if (/^h[1-4]$/.test(blk.k)) head = blk.text;
  });
  // rows, with unchanged runs folded away in "Changes only"
  let html = '';
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.k === 'eq' && CM.show === 'changes' && !CM.open.has(i)) {
      let j = i; while (j + 1 < rows.length && rows[j + 1].k === 'eq') j++;
      const n = j - i + 1; html += `<button class="cmfold" data-cmfold="${i}" data-cmto="${j}">${icon('chevdown', 13)}${n} unchanged ${n === 1 ? 'paragraph' : 'paragraphs'}</button>`; i = j; continue;
    }
    html += `<div class="crow ${r.k}${r.n === CM.cur && r.k !== 'eq' ? ' cur' : ''}" data-r="${i}"${r.k !== 'eq' ? ` data-n="${r.n}"` : ''}>${r.html}</div>`;
  }
  const la = srcLabel(CM.a), lb = srcLabel(CM.b);
  $('#cmSheet').innerHTML = `<div class="cmlabels"><div class="l"><i></i><b>${esc(la[0])}</b><span>${esc(la[1])}</span></div><div class="r"><i></i><b>${esc(lb[0])}</b><span>${esc(lb[1])}</span></div></div>
    <div class="cmrows">${CM.a === CM.b ? '<div class="cmsame">Both sides show the same text. Pick something else to compare with.</div>' : !ch.length && CM.show === 'changes' ? '<div class="cmsame">No differences. These two texts are the same.</div>' : html}</div>`;
  $('#cmMeta').textContent = `${ch.length} ${ch.length === 1 ? 'change' : 'changes'}`;
  // the choices column
  const n = k => ch.filter(c => c.k === k).length, parts = [];
  if (n('chg')) parts.push(`${n('chg')} reworded`); if (n('ins')) parts.push(`${n('ins')} added`); if (n('del')) parts.push(`${n('del')} removed`);
  const sum = parts.length ? `Paragraphs and headings: ${parts.join(', ')}.` : 'Nothing changed between these two.';
  $('#cmOpts').innerHTML = `
    <div class="exsec"><h3>Compare</h3>
      <div class="cmpick"><label><i style="background:var(--red)"></i>Before</label><select class="sinp" data-cmside="a" aria-label="Before">${cmOptions(CM.a)}</select>
        <label><i style="background:var(--green)"></i>After</label><select class="sinp" data-cmside="b" aria-label="After">${cmOptions(CM.b)}</select></div>
      <button class="cmswap" data-cmswap>${icon('swap', 13)}Swap sides</button></div>
    <div class="exsec"><div class="cmfig"><div class="add"><b>+${fmt(add)}</b><small>words added</small></div><div class="rem"><b>−${fmt(rem)}</b><small>words removed</small></div><div><b>${ch.length}</b><small>${ch.length === 1 ? 'change' : 'changes'}</small></div></div>
      <p class="cmsum">${sum}</p></div>
    <div class="exsec"><h3>Show</h3><div class="segc" role="group" aria-label="Show"><button data-cmshow="all" aria-pressed="${CM.show === 'all'}">Whole text</button><button data-cmshow="changes" aria-pressed="${CM.show === 'changes'}">Changes only</button></div></div>
    <div class="exsec"><h3 class="cmh">Changes${ch.length ? `<span class="cmnav"><span id="cmPos">${CM.cur > -1 ? CM.cur + 1 : '–'} of ${ch.length}</span><button data-cmstep="-1" aria-label="Previous change" title="Previous change (Alt ↑)">${icon('chevup', 14)}</button><button data-cmstep="1" aria-label="Next change" title="Next change (Alt ↓)">${icon('chevdown', 14)}</button></span>` : ''}</h3>
      <div class="cmlist">${ch.map((c, i) => `<button class="cmit ${c.k}${i === CM.cur ? ' on' : ''}" data-cmgo="${i}"><i></i><span class="k">${KIND[c.k]}${c.head ? ' heading' : ''}${c.ctx ? `<small>in ${esc(c.ctx)}</small>` : ''}</span><span class="q">${esc(c.q)}</span></button>`).join('') || '<p class="cmnote">No differences.</p>'}</div></div>`;
  // restoring: only a saved version of the file that's open
  const v = srcVersion(CM.a) || srcVersion(CM.b);
  $('#cmFoot').innerHTML = v ? `<button class="exgo" data-cmrestore="${v.id}">${icon('reopen', 15)}Restore this version</button><p class="cmnote">Brings back “${esc(verLabel(v))}”. Your current text is saved as a version first, so nothing is lost.</p>`
    : `<button class="exgo ghost" data-cmsavever>${icon('plus', 15)}Save a version…</button><p class="cmnote">Pick a saved version of this file on either side to restore it.</p>`;
}
function goChange(i, smooth = true) {
  if (!CM.ch.length) return;
  CM.cur = (i + CM.ch.length) % CM.ch.length;
  cmv.querySelectorAll('.crow.cur, .cmit.on').forEach(e => e.classList.remove('cur', 'on'));
  const row = $('#cmSheet').querySelector(`.crow[data-n="${CM.cur}"]`), it = $('#cmOpts').querySelector(`[data-cmgo="${CM.cur}"]`);
  it?.classList.add('on'); it?.scrollIntoView({ block: 'nearest' });
  const pos = $('#cmPos'); if (pos) pos.textContent = `${CM.cur + 1} of ${CM.ch.length}`;
  if (row) { row.classList.add('cur'); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); row.scrollIntoView({ block: 'center', behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' }); }
}
function showCompare(o = {}) {
  closeFly(); closeFind(); toggleFileMenu(false); selmenu.hidden = true; hideBib(); hideStats(); hideExport();
  if (!board.hidden) { app.classList.remove('notes'); board.hidden = true; openNoteId = null; nopen.innerHTML = ''; }
  const id = curFileId(), list = versionsOf(id), last = list[list.length - 1];
  // no saved versions yet: start from another file rather than the same text on both sides
  const other = singleProjects().map(p => fidOf(p.name)).find(f => f !== id);
  CM.a = o.a || (last ? `v|${id}|${last.id}` : other ? 'c|' + other : 'c|' + id); CM.b = o.b || 'c|' + id; CM.cur = -1; CM.open = new Set();
  pauseFocus(); app.classList.add('at-cmp'); cmv.hidden = false;
  renderCompare(); $('#cmPv').scrollTop = 0;
}
function hideCompare() { const v = $('#compare'); if (!v || v.hidden) return; app.classList.remove('at-cmp'); v.hidden = true; }
function closeCompare() { hideCompare(); setNav('home'); render(); }
function restoreVersion(v) {
  const id = curFileId(), before = page.innerHTML;
  saveVersion(id, null, before, true);
  page.innerHTML = v.html; VLAST[id] = sig(v.html);
  closeCompare(); updateWords(); updateDocNav(); drawFootnotes?.(true);
  toast(`Restored “${verLabel(v)}”`, () => { page.innerHTML = before; VLAST[id] = sig(before); render(); updateWords(); updateDocNav(); drawFootnotes?.(true); });
}
// Bring back one paragraph from the older side into the live text (Undo puts it back as it was)
function bringBack(ri) {
  const r = CM.rows[ri], a = CM.A[r.ai]; if (!r || !a) return;
  const clone = a.el.cloneNode(true), snap = page.innerHTML;
  // Undo goes back to the text as it was (the editor redraws the blocks, so the elements themselves don't last)
  const undo = () => { page.innerHTML = snap; render(); };
  if (r.k === 'chg') CM.B[r.bi].el.replaceWith(clone);
  else {
    let prev = null; for (let k = ri - 1; k >= 0; k--) if (CM.rows[k].bi > -1) { prev = CM.B[CM.rows[k].bi].el; break; }
    if (prev) prev.after(clone); else { const first = liveEls()[0]; first ? first.before(clone) : page.append(clone); }
  }
  const done = () => { page.dispatchEvent(new Event('input', { bubbles: true })); updateWords(); updateDocNav(); if (!cmv.hidden) renderCompare(); };
  done();
  toast(r.k === 'chg' ? 'Put back the earlier wording' : 'Put that paragraph back', () => { undo(); done(); });
}
$('#cmBack').addEventListener('click', closeCompare);
$('#cmOpts').addEventListener('change', e => { const s = e.target.dataset.cmside; if (!s) return; CM[s] = e.target.value; CM.cur = -1; CM.open.clear(); renderCompare(); $('#cmPv').scrollTop = 0; });
$('#cmOpts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-cmswap')) { [CM.a, CM.b] = [CM.b, CM.a]; CM.cur = -1; renderCompare(); }
  else if (b.dataset.cmshow) { CM.show = b.dataset.cmshow; CM.open.clear(); const c = CM.cur; renderCompare(); if (c > -1) goChange(c, false); else $('#cmPv').scrollTop = 0; }
  else if (b.dataset.cmstep) goChange(CM.cur < 0 ? (+b.dataset.cmstep > 0 ? 0 : -1) : CM.cur + +b.dataset.cmstep);
  else if (b.dataset.cmgo) goChange(+b.dataset.cmgo);
});
$('#cmSheet').addEventListener('click', e => {
  const f = e.target.closest('[data-cmfold]'); if (f) { for (let i = +f.dataset.cmfold; i <= +f.dataset.cmto; i++) CM.open.add(i); const y = $('#cmPv').scrollTop; renderCompare(); $('#cmPv').scrollTop = y; return; }
  const bb = e.target.closest('[data-cmback]'); if (bb) { bringBack(+bb.dataset.cmback); return; }
  const row = e.target.closest('.crow[data-n]'); if (row) goChange(+row.dataset.n, false);
});
$('#cmFoot').addEventListener('click', e => {
  const r = e.target.closest('[data-cmrestore]'); if (r) { const v = versionsOf(curFileId()).find(x => x.id === r.dataset.cmrestore); if (v) restoreVersion(v); return; }
  if (e.target.closest('[data-cmsavever]')) openSaveVersion();
});
// Alt ↑ / Alt ↓ step through the changes while Compare is open
document.addEventListener('keydown', e => {
  if (cmv.hidden || !e.altKey || e.ctrlKey || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || e.target.closest?.('select,input')) return;
  e.preventDefault(); goChange(CM.cur < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : CM.cur + (e.key === 'ArrowDown' ? 1 : -1));
});

/* ---------- saved versions: right-click to compare, restore, name or delete ---------- */
flyout.addEventListener('contextmenu', e => {
  const r = e.target.closest('.frow.ver[data-ver]'); if (!r || flyKind !== 'history' || r.dataset.ver === 'cur') return;
  e.preventDefault(); openCtx(e, { kind: 'ver', id: r.dataset.ver });
});
function verMenu(vid) {
  const v = versionsOf(curFileId()).find(x => x.id === vid); if (!v) return '';
  return `<div class="ctxh">${esc(v.name || 'Autosave')} · ${esc(whenLabel(v.at))}</div>${mi('vcmp', 'columns', 'Compare with current text')}${mi('vrestore', 'reopen', 'Restore this version')}${SEP}
    ${mi('vname', 'pencil', v.name ? 'Rename…' : 'Name this version…')}${SEP}${mi('vdel', 'trash', 'Delete version', '', 'danger')}`;
}
function verAction(k, vid) {
  const id = curFileId(), list = versionsOf(id), v = list.find(x => x.id === vid); if (!v) return;
  const reopen = () => openFly('history', histBtn);
  if (k === 'vcmp') showCompare({ a: `v|${id}|${vid}`, b: 'c|' + id });
  else if (k === 'vrestore') restoreVersion(v);
  else if (k === 'vname') openNameVersion(v, reopen);
  else if (k === 'vdel') {
    const i = list.indexOf(v), label = verLabel(v); list.splice(i, 1); VGONE.add(`${id}|${v.id}`); reopen();
    toast(`Deleted “${label}”`, () => { list.splice(i, 0, v); VGONE.delete(`${id}|${v.id}`); if (flyKind === 'history') fillFlyout(); });
  }
}
function openNameVersion(v, after) {
  modal.innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-label="Name this version">
    <h3>${v.name ? 'Rename version' : 'Name this version'}</h3>
    <p class="dsub">Saved ${esc(whenLabel(v.at))}. A named version is kept until you delete it.</p>
    <label class="fld">Name<input id="verName" value="${esc(v.name || '')}" placeholder="Sent to the editor" autocomplete="off"></label>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-vname>Save</button></div></div></div>`;
  const n = $('#verName'); n.focus(); n.select();
  const go = () => { const old = v.name; v.name = n.value.trim() || null; closeModal(); after?.(); if (v.name !== old) toast(v.name ? `Named “${v.name}”` : 'Back to an automatic version', () => { v.name = old; if (flyKind === 'history') fillFlyout(); }); };
  modal.querySelector('[data-vname]').addEventListener('click', go);
  n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}

/* ---------- import: .md, .txt, .html and Word (.docx) become a new project ---------- */
// Open… in the gallery, the Open palette, the command palette, or a file dropped on the gallery.
// Only structure comes in (headings, quotes, lists, bold/italic, links, breaks); fonts, colours and images stay out.
function mdInline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*|__(.+?)__/g, (m, a, b) => `<b>${a || b}</b>`).replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)|(^|\W)_([^_\s][^_]*?)_(?!\w)/g, (m, p1, a, p2, b) => `${p1 ?? p2 ?? ''}<i>${a || b}</i>`)
    .replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/!\[[^\]]*\]\([^)]*\)/g, '');
}
// Footnotes ([^1] in the text, "[^1]: the note" anywhere): each reference becomes a marker that survives the paste
// cleaner, and fnMarks() turns markers back into the editor's footnotes. A reference with no note is left as typed.
const FN_TOKEN = /⁣F(\d+)⁣/g;
function mdFootnotes(t, fns) {
  const defs = {}, lines = t.replace(/\r/g, '').split('\n'), keep = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s{0,3}\[\^([^\]\s]+)\]:\s?(.*)$/);
    if (!m) { keep.push(lines[i]); continue; }
    let note = m[2];
    while (i + 1 < lines.length && /^(\s{2,}|\t)\S/.test(lines[i + 1])) note += ' ' + lines[++i].trim();
    defs[m[1]] = note.trim();
  }
  return keep.join('\n').replace(/\[\^([^\]\s]+)\]/g, (m, id) => id in defs ? `⁣F${fns.push(defs[id]) - 1}⁣` : m);
}
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fnMarks = (html, fns) => fns.length ? html.replace(FN_TOKEN, (m, i) => `<sup class="fn" contenteditable="false" data-fid="f${Date.now().toString(36)}${nextFn++}" data-note="${attr(fns[+i] ?? '')}"></sup>`) : html;
function mdToHTML(t, fns) {
  if (fns) t = mdFootnotes(t, fns);
  const out = []; let para = [], list = null, quote = [];
  const flushP = () => { if (para.length) out.push(`<p>${mdInline(para.join(' '))}</p>`); para = []; };
  const flushL = () => { if (list) out.push(`<${list.t}>${list.items.map(i => `<li>${mdInline(i)}</li>`).join('')}</${list.t}>`); list = null; };
  const flushQ = () => { if (quote.length) out.push(`<blockquote>${mdInline(quote.join(' '))}</blockquote>`); quote = []; };
  const flush = () => { flushP(); flushL(); flushQ(); };
  t.replace(/\r/g, '').split('\n').forEach(line => {
    let m;
    if (!line.trim()) { flush(); return; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { flush(); out.push('<hr class="sbreak">'); return; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flush(); const n = Math.min(m[1].length, 4); out.push(`<h${n}>${mdInline(m[2].replace(/\s+#+\s*$/, ''))}</h${n}>`); return; }
    if ((m = line.match(/^\s*>\s?(.*)$/))) { flushP(); flushL(); quote.push(m[1]); return; }
    if ((m = line.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/))) { flushP(); flushQ(); const tg = /\d/.test(m[1]) ? 'ol' : 'ul'; if (!list || list.t !== tg) { flushL(); list = { t: tg, items: [] }; } list.items.push(m[2]); return; }
    if (list) { list.items[list.items.length - 1] += ' ' + line.trim(); return; }
    if (quote.length) { quote.push(line.trim()); return; }
    para.push(line.trim());
  });
  flush(); return out.join('');
}
const txtToHTML = t => t.replace(/\r/g, '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p.replace(/\s*\n\s*/g, ' '))}</p>`).join('');
let mammothP = null;
const loadMammoth = () => mammothP ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = '/vendor/mammoth.browser.min.js';
  s.onload = () => window.mammoth ? ok(window.mammoth) : no(); s.onerror = () => { mammothP = null; no(); }; document.head.append(s);
});
// OpenDocument (.odt, LibreOffice / Google Docs export): a zip whose text lives in content.xml
let jszipP = null;
const loadJSZip = () => jszipP ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = '/vendor/jszip.min.js';
  s.onload = () => window.JSZip ? ok(window.JSZip) : no(); s.onerror = () => { jszipP = null; no(); }; document.head.append(s);
});
// A footnote's text as the editor keeps it: plain text, its paragraphs joined by spaces
const noteText = parts => parts.map(t => t.replace(/[\s ]+/g, ' ').trim()).filter(Boolean).join(' ');
// Word footnotes and endnotes: the converter (mammoth) writes each as a "[1]" link to a numbered list at the end.
// Each link becomes a footnote marker with its note's text, and the list goes.
function docxFootnotes(html, fns) {
  const d = new DOMParser().parseFromString(html, 'text/html'), notes = {};
  d.querySelectorAll('li[id^="footnote-"], li[id^="endnote-"]').forEach(li => {
    li.querySelectorAll('a[href^="#footnote-ref-"], a[href^="#endnote-ref-"]').forEach(a => a.remove());   // the ↑ back-links
    const parts = [...li.querySelectorAll('p')].map(p => p.textContent);
    notes[li.id] = noteText(parts.length ? parts : [li.textContent]);
    const list = li.parentElement; li.remove(); if (list && !list.children.length) list.remove();
  });
  d.querySelectorAll('a[href^="#footnote-"], a[href^="#endnote-"]').forEach(a => {
    const t = notes[a.getAttribute('href').slice(1)]; if (t == null) return;
    const sup = a.parentElement?.tagName === 'SUP' && a.parentElement.childNodes.length === 1 ? a.parentElement : a;
    sup.replaceWith(t ? `⁣F${fns.push(t) - 1}⁣` : '');
  });
  return d.body.innerHTML;
}
function odtToHTML(xml, fns = []) {
  const d = new DOMParser().parseFromString(xml, 'application/xml');
  const NS = { text: 'urn:oasis:names:tc:opendocument:xmlns:text:1.0', style: 'urn:oasis:names:tc:opendocument:xmlns:style:1.0', fo: 'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0', office: 'urn:oasis:names:tc:opendocument:xmlns:office:1.0', xlink: 'http://www.w3.org/1999/xlink' };
  // automatic styles: which spans are bold or italic, and which paragraphs are really quotes or titles
  const ST = {};
  [...d.getElementsByTagNameNS(NS.style, 'style')].forEach(s => {
    const tp = s.getElementsByTagNameNS(NS.style, 'text-properties')[0];
    ST[s.getAttributeNS(NS.style, 'name')] = { parent: s.getAttributeNS(NS.style, 'parent-style-name') || '',
      b: tp?.getAttributeNS(NS.fo, 'font-weight') === 'bold', i: tp?.getAttributeNS(NS.fo, 'font-style') === 'italic' };
  });
  const base = n => { let s = n, k = 0; while (ST[s]?.parent && k++ < 8) s = ST[s].parent; return (s || n || '').replace(/_20_/g, ' '); };
  const sty = el => el.getAttributeNS(NS.text, 'style-name') || '';
  // comments (office:annotation): pulled out of the text; their passage is marked with private-use tokens
  // (id opens, id closes) that survive the paste cleaner and become comment anchors after it
  const notes = [], byName = {}, ended = new Set(), DC = 'http://purl.org/dc/elements/1.1/', LOEXT = 'urn:org:documentfoundation:names:experimental:office:xmlns:loext:1.0';
  [...d.getElementsByTagNameNS(NS.office, 'annotation-end')].forEach(e => ended.add(e.getAttributeNS(NS.office, 'name')));
  const note = n => {
    const name = n.getAttributeNS(NS.office, 'name') || '', parent = n.getAttributeNS(LOEXT, 'parent-name') || '';
    let author = (n.getElementsByTagNameNS(DC, 'creator')[0]?.textContent || '').trim();
    const at = Date.parse(n.getElementsByTagNameNS(DC, 'date')[0]?.textContent || '') || null;
    let paras = [...n.getElementsByTagNameNS(NS.text, 'p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    // older LibreOffice / Google Docs exports write a reply as its own comment: Reply to Name (date): "quote" …
    let reply = parent ? byName[parent] : null;
    const rm = paras[0]?.match(/^Reply to (.+?) \([^)]*\):\s*"[^"]*"\s*(.*)$/s);
    if (rm) { reply = reply || notes[notes.length - 1]; paras[0] = rm[2].trim(); paras = paras.filter(Boolean); }
    // "Unknown Author" with the name typed alone on the first line ("Lautaro:") → use that name
    if (!author || /^unknown author$/i.test(author)) {
      const nm = paras.length > 1 && paras[0].match(/^([\p{L}][\p{L}'’.-]*(?: [\p{L}][\p{L}'’.-]*){0,2}):$/u);
      if (nm) { author = nm[1]; paras.shift(); } else author = 'Unknown author';
    }
    const c = { name, author, at, body: paras.join('\n'), replies: [] };
    if (reply) { reply.replies.push(c); return ''; }
    const id = 'imp' + Math.random().toString(36).slice(2, 8); c.id = id; notes.push(c); if (name) byName[name] = c;
    return name && ended.has(name) ? `${id}` : `${id}`;   // : no end mark, the comment covers its paragraph
  };
  const inl = el => [...el.childNodes].map(n => {
    if (n.nodeType === 3) return esc(n.nodeValue);
    if (n.nodeType !== 1) return '';
    const ln = n.localName;
    if (ln === 'annotation') return note(n);
    if (ln === 'annotation-end') { const c = byName[n.getAttributeNS(NS.office, 'name')]; return c ? `${c.id}` : ''; }
    if (ln === 'span') { const s = ST[sty(n)] || {}; let h = inl(n); if (s.i) h = `<i>${h}</i>`; if (s.b) h = `<b>${h}</b>`; return h; }
    if (ln === 'a') { const u = n.getAttributeNS(NS.xlink, 'href') || ''; return /^https?:/.test(u) ? `<a href="${esc(u)}">${inl(n)}</a>` : inl(n); }
    if (ln === 's') return ' '.repeat(+n.getAttributeNS(NS.text, 'c') || 1);
    if (ln === 'tab') return ' ';
    if (ln === 'line-break') return '<br>';
    if (ln === 'frame') return n.getElementsByTagNameNS('urn:oasis:names:tc:opendocument:xmlns:drawing:1.0', 'image').length ? '<img>' : '';
    // footnotes and endnotes (the editor has one kind) become footnote markers that fnMarks() turns into footnotes
    if (ln === 'note') {
      const body = [...n.children].find(c => c.localName === 'note-body');
      const plain = el => [...el.childNodes].map(c => c.nodeType === 3 ? c.nodeValue : c.nodeType !== 1 ? '' : ['s', 'tab', 'line-break'].includes(c.localName) ? ' ' : c.localName === 'annotation' ? '' : plain(c)).join('');
      const t = body ? noteText([...body.children].map(plain)) : '';
      return t ? `⁣F${fns.push(t) - 1}⁣` : '';
    }
    if (ln === 'bookmark' || ln === 'bookmark-start' || ln === 'bookmark-end' || ln === 'soft-page-break') return '';
    return inl(n);
  }).join('');
  const block = el => {
    const ln = el.localName;
    if (ln === 'h') { const lv = Math.min(4, Math.max(1, +el.getAttributeNS(NS.text, 'outline-level') || 1)); return `<h${lv}>${inl(el)}</h${lv}>`; }
    if (ln === 'p') {
      const b = base(sty(el)), h = inl(el); if (!h.replace(/\w+|\w+|[]/g, '').trim()) return '';
      if (/^title$/i.test(b)) return `<h1>${h}</h1>`;
      if (/^subtitle$/i.test(b)) return `<p>${h}</p>`;   // becomes the editor's own subtitle line
      if (/quot/i.test(b)) return `<blockquote>${h}</blockquote>`;
      return `<p>${h}</p>`;
    }
    if (ln === 'list') {
      const items = [...el.children].filter(c => c.localName === 'list-item' || c.localName === 'list-header');
      return `<ul>${items.map(it => `<li>${[...it.children].map(c => c.localName === 'list' ? block(c) : inl(c)).join(' ')}</li>`).join('')}</ul>`;
    }
    if (ln === 'section' || ln === 'table' || ln === 'table-row' || ln === 'table-cell' || ln === 'table-rows') return [...el.children].map(block).join('');
    return '';
  };
  const body = d.getElementsByTagNameNS(NS.office, 'text')[0];
  return { html: body ? [...body.children].map(block).join('') : '', notes };
}
// Word (.docx): comments live in word/comments.xml (replies are linked in commentsExtended.xml). Before mammoth
// converts the file, each comment range in document.xml is swapped for the same anchor tokens .odt uses
async function docxPrep(buf) {
  const Z = await loadJSZip(), zip = await Z.loadAsync(buf), docF = zip.file('word/document.xml'), cmF = zip.file('word/comments.xml');
  if (!docF) return { buf, notes: [] };
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', W14 = 'http://schemas.microsoft.com/office/word/2010/wordml', W15 = 'http://schemas.microsoft.com/office/word/2012/wordml';
  const cx = new DOMParser().parseFromString(cmF ? await cmF.async('string') : '<x/>', 'application/xml');
  const parentOf = {};   // paraId of a reply's last paragraph → paraId of its parent's
  const exF = zip.file('word/commentsExtended.xml');
  if (exF) [...new DOMParser().parseFromString(await exF.async('string'), 'application/xml').getElementsByTagNameNS(W15, 'commentEx')]
    .forEach(e => { const p = e.getAttributeNS(W15, 'paraIdParent'); if (p) parentOf[e.getAttributeNS(W15, 'paraId')] = p; });
  const notes = [], byWid = {}, byPara = {}, isReply = new Set();
  [...cx.getElementsByTagNameNS(W, 'comment')].forEach(n => {
    const wid = n.getAttributeNS(W, 'id'), ps = [...n.getElementsByTagNameNS(W, 'p')];
    let author = (n.getAttributeNS(W, 'author') || '').trim();
    let paras = ps.map(p => [...p.getElementsByTagNameNS(W, 't')].map(t => t.textContent).join('').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!author || /^(unknown author|author)$/i.test(author)) {
      const nm = paras.length > 1 && paras[0].match(/^([\p{L}][\p{L}'’.-]*(?: [\p{L}][\p{L}'’.-]*){0,2}):$/u);
      if (nm) { author = nm[1]; paras.shift(); } else author = 'Unknown author';
    }
    const c = { author, at: Date.parse(n.getAttributeNS(W, 'date') || '') || null, body: paras.join('\n'), replies: [] };
    const pid = ps.length ? ps[ps.length - 1].getAttributeNS(W14, 'paraId') : '';
    const parent = pid && parentOf[pid] ? byPara[parentOf[pid]] : null;
    if (parent) { parent.replies.push(c); isReply.add(wid); }
    else { c.id = 'imp' + Math.random().toString(36).slice(2, 8); notes.push(c); }
    byWid[wid] = parent || c; if (pid) byPara[pid] = parent || c;
  });
  const run = s => `<w:r><w:t xml:space="preserve">${s}</w:t></w:r>`, ranged = new Set();
  let xml = await docF.async('string');
  xml = xml.replace(/<w:commentRangeStart\b[^>]*?w:id="(\d+)"[^>]*\/>/g, (m, wid) => { if (isReply.has(wid) || !byWid[wid]) return ''; ranged.add(wid); return run(`${byWid[wid].id}`); })
    .replace(/<w:commentRangeEnd\b[^>]*?w:id="(\d+)"[^>]*\/>/g, (m, wid) => isReply.has(wid) || !byWid[wid] ? '' : run(`${byWid[wid].id}`))
    // a comment with only a reference mark (no range) covers its paragraph, like .odt comments without an end
    .replace(/<w:commentReference\b[^>]*?w:id="(\d+)"[^>]*\/>/g, (m, wid) => isReply.has(wid) || ranged.has(wid) || !byWid[wid] ? '' : `<w:t xml:space="preserve">${byWid[wid].id}</w:t>`);
  xml = xml.replace(/(<w:pStyle w:val="Subtitle"\s*\/>[\s\S]*?<\/w:pPr>)/g, `$1${run('')}`);   // the subtitle line, as with .odt
  zip.file('word/document.xml', xml);
  return { buf: await zip.generateAsync({ type: 'arraybuffer' }), notes };
}
// after the paste cleaner: turn comment tokens into anchors (one per comment, inside one block), and the subtitle marker into p.sub
function finishImportMarks(box, notes) {
  box.querySelectorAll('p').forEach(p => { if (p.textContent.startsWith('')) { p.className = 'sub'; p.innerHTML = p.innerHTML.replace('', ''); } });
  const placed = new Set();
  box.querySelectorAll('p,h1,h2,h3,h4,li,blockquote').forEach(b => {
    if (!/[]/.test(b.innerHTML)) return;
    let h = b.innerHTML;
    // whole-paragraph comments (no end mark)
    h = h.replace(/(\w+)/g, (m, id) => { placed.add(id); b.dataset.whole = (b.dataset.whole || '') + id + ' '; return ''; });
    // ranged comments: an open with no close in this block runs to its end; a close with no open here is dropped
    const opens = [...h.matchAll(/(\w+)/g)].map(m => m[1]);
    opens.forEach(id => { if (!h.includes(`${id}`)) h += `${id}`; });
    h = h.replace(/(\w+)/g, (m, id) => opens.includes(id) ? m : '');
    h = h.replace(/(\w+)/g, (m, id) => { placed.add(id); return `<span class="cm" data-id="${id}">`; }).replace(/(\w+)/g, '</span>');
    b.innerHTML = h;
    (b.dataset.whole || '').trim().split(' ').filter(Boolean).forEach(id => { const s = document.createElement('span'); s.className = 'cm'; s.dataset.id = id; s.append(...b.childNodes); b.append(s); });
    delete b.dataset.whole;
  });
  box.innerHTML = box.innerHTML.replace(/[-]/g, '');
  box.querySelectorAll('span.cm').forEach(s => { if (!s.textContent.trim()) { s.replaceWith(...s.childNodes); } });
  // comments become real ones: authors join PEOPLE, the anchored passage is the quote
  const out = [], cols = PERSON_COLS;
  const who = name => {
    const key = 'imp:' + name.toLowerCase(); if (key in PEOPLE) return key;
    if (name.toLowerCase() === (SET.name || '').trim().toLowerCase()) return ME;   // your own comments, back from Word
    const known = Object.keys(PEOPLE).find(k => !isMe(k) && PEOPLE[k].name.toLowerCase() === name.toLowerCase()); if (known) return known;
    PEOPLE[key] = { name, ini: name.trim()[0].toUpperCase(), color: cols[Object.keys(PEOPLE).length % cols.length] }; return key;
  };
  notes.forEach(c => {
    const a = box.querySelector(`span.cm[data-id="${c.id}"]`); if (!a) return;
    const when = ms => ms ? whenLabel(ms) : '';
    out.push({ id: c.id, author: who(c.author), time: when(c.at), body: c.body, original: a.textContent.replace(FN_TOKEN, (m, i) => String(+i + 1)).replace(/\s+/g, ' ').trim().slice(0, 120),   // a footnote in the passage reads as its number, as on the page
      replies: c.replies.map(r => ({ author: who(r.author), time: when(r.at), body: r.body })) });
  });
  return out;
}
const IMPORT_EXT = ['md', 'markdown', 'txt', 'text', 'html', 'htm', 'docx', 'odt'];
// a file to import, read and cleaned: its title (if it has one), text, comments, footnotes
async function readImport(f) {
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!IMPORT_EXT.includes(ext)) { toast(`Can’t import “${f.name}”. Try Markdown, plain text, Word (.docx), OpenDocument (.odt) or a web page.`); return null; }
  let raw = '', isHTML = false, notes = []; const fns = [];
  try {
    if (ext === 'docx') {
      const lib = await loadMammoth(); let buf = await f.arrayBuffer();
      try { ({ buf, notes } = await docxPrep(buf)); } catch { notes = []; }   // comments are a bonus; the text still imports without them
      raw = (await lib.convertToHtml({ arrayBuffer: buf }, { styleMap: ["p[style-name='Title'] => h1:fresh", "p.Title => h1:fresh","p[style-name='Quote'] => blockquote:fresh", "p[style-name='Intense Quote'] => blockquote:fresh"] })).value; isHTML = true;
      raw = docxFootnotes(raw, fns);
    }
    else if (ext === 'odt') { const Z = await loadJSZip(), zip = await Z.loadAsync(await f.arrayBuffer()), c = zip.file('content.xml'); if (!c) throw 0; ({ html: raw, notes } = odtToHTML(await c.async('string'), fns)); isHTML = true; }
    else if (ext === 'html' || ext === 'htm') { raw = await f.text(); isHTML = true; }
    else { const t = await f.text(); raw = ext === 'txt' || ext === 'text' ? txtToHTML(t) : mdToHTML(t, fns); }
  } catch { toast(`Couldn’t read “${f.name}”`); return null; }
  // the first top heading becomes the title; everything else goes through the paste cleaner
  const doc0 = new DOMParser().parseFromString(raw, 'text/html').body;
  const first = doc0.querySelector('h1'); let title = '';
  // the title: a first-level heading with no text before it (web pages often wrap everything in <main> or <article>)
  const ahead = first && (() => { const r = doc0.ownerDocument.createRange(); r.setStart(doc0, 0); r.setEndBefore(first); return r.toString().trim(); })();
  if (first && !ahead) { if (SET.impTitle) title = first.textContent.trim(); first.remove(); }
  if (SET.impComments === 'Leave out') notes = [];   // their anchors fall away in finishImportMarks
  let { html, dropped } = cleanPaste(doc0.innerHTML), imported = [];
  if (/[-]/.test(html)) {   // .odt comment anchors and subtitle marker
    const box = document.createElement('div'); box.innerHTML = html; imported = finishImportMarks(box, notes);
    box.querySelectorAll('p,h2,h3,h4,li,blockquote').forEach(b => { if (!b.textContent.trim()) b.remove(); });
    html = box.innerHTML;
  }
  html = fnMarks(html, fns);   // Markdown footnotes
  return { title, html, imported, dropped, fns: fns.length };
}
// a file becomes a new project; opts.gdoc: the Google Doc it came from, kept with the file so a later import of the
// same document updates it (updateFromGdoc) instead of making another project
async function importFile(f, opts = {}) {
  const r = await readImport(f); if (!r) return null;
  let { title, html, imported, dropped, fns } = r;
  if (!title) { title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim(); title = title.charAt(0).toUpperCase() + title.slice(1); }
  title = title || 'Imported file';
  const name = uniqueName(title);
  const body = html || '<p class="tnew"></p>', full = `<div class="meta" contenteditable="false">Draft</div><h1>${esc(name)}</h1>${body}`;
  const words = (cleanBox(body).textContent.match(/[\p{L}\p{N}’'-]+/gu) || []).length;
  PROJECTS.unshift({ name, edited: 'Just now', docs: [{ t: name, when: 'Just now', words }] });
  TABS.cache[name] = { id: name, title: name, html: full };
  touchFile(name);
  if (opts.gdoc) { imported.forEach(c => { c.gdoc = true; }); FILESET[name] = { ...FILESET[name], gdoc: opts.gdoc, gdocBase: gdocKeys(full) }; }
  fileDataOf(name).comments.push(...imported);   // the imported file's own comments
  return { name, dropped, notes: imported.length, fns };
}
async function importFiles(files, opts) {
  files = [...files]; if (!files.length) return;
  const done = []; let dropped = 0, notes = 0, fns = 0;
  for (const f of files) { const r = await importFile(f, opts); if (r) { done.push(r.name); dropped += r.dropped; notes += r.notes; fns += r.fns; } }
  if (!done.length) return;
  closeModal(); app.classList.remove('at-gallery'); gallery.hidden = true;
  hideStats(); hideBib(); hideExport();   // a drop can come from any screen; the new file opens in the editor
  done.forEach(nm => openTab(nm)); setNav('home');
  toast(`${done.length > 1 ? `Imported ${done.length} files` : `Imported “${done[0]}”`}${notes || fns ? ' with ' + [notes && `${notes} ${notes === 1 ? 'comment' : 'comments'}`, fns && `${fns} ${fns === 1 ? 'footnote' : 'footnotes'}`].filter(Boolean).join(' and ') : ''}${dropped ? ` · ${dropped} ${dropped === 1 ? 'image' : 'images'} left out` : ''}`);
}
function pickImport() {
  if (DESK) { pickOpen(); return; }   // the app: one Open dialog for .wrth files and documents to import
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.md,.markdown,.txt,.docx,.odt,.html,.htm';
  inp.addEventListener('change', () => importFiles(inp.files)); inp.click();
}
// Open… in the app: .wrth files open (and join the gallery); other documents are imported into new files
async function pickOpen() {
  const inv = (c, a) => __TAURI__.core.invoke(c, a);
  let paths;
  try { paths = await inv('wrth_pick_open', { dir: SET.openDir || null }); } catch (e) { toast(`Couldn’t open: ${e}`); return; }
  if (!paths.length) return;
  SET.openDir = paths[0].replace(/[\\/][^\\/]*$/, '');
  const docs = [];
  for (const p of paths) {
    if (/\.wrth$/i.test(p)) { await openWrthPath(p); continue; }
    try { docs.push(new File([await inv('picked_read', { path: p })], p.split(/[\\/]/).pop())); }
    catch (e) { toast(`Couldn’t read “${p.split(/[\\/]/).pop()}”`); }
  }
  if (docs.length) importFiles(docs);
}
// Import from a Google Docs link: the app downloads the document's Word copy from Google (gdoc.rs) and imports it like
// a .docx, comments and footnotes included. Only documents shared "Anyone with the link" can be fetched this way.
const gdocId = s => (String(s || '').match(/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})/) || [])[1] || null;
function gdocNote(s) {
  s = String(s || '').trim();
  if (!s || gdocId(s)) return '';
  const k = (s.match(/docs\.google\.com\/(spreadsheets|presentation|forms|drawings)\//) || [])[1];
  if (k) return `That’s a Google ${{ spreadsheets: 'Sheets', presentation: 'Slides', forms: 'Forms', drawings: 'Drawings' }[k]} link. Only Google Docs can be imported.`;
  if (/drive\.google\.com\//.test(s)) return 'That’s a file in Google Drive, not a Google Doc. Download it and open it with Open….';
  return /^https?:\/\/|\.\w{2,}\//.test(s) ? 'That isn’t a Google Docs link. It looks like docs.google.com/document/d/…' : '';
}
const GDOC_ERR = {
  offline: 'Couldn’t reach Google. Check your connection and try again.',
  private: 'This document is private. In Google Docs, set Share › General access to “Anyone with the link”, or download it as Word (File › Download) and open that.',
  missing: 'Google can’t find that document. Check the link.',
};
// what gdoc_fetch sends: the title's length (4 bytes), the title, then the .docx
function gdocFile(buf) {
  const n = new DataView(buf).getUint32(0, true);
  const title = new TextDecoder().decode(new Uint8Array(buf, 4, n)).replace(/\s*[\\/:*?"<>|]+\s*/g, ' ').trim() || 'Google Doc';
  return new File([new Uint8Array(buf, 4 + n)], title + '.docx');
}
// the project a Google Doc was imported into (not one in the Trash): importing it again updates that project
const gdocFileOf = docId => docId && Object.keys(FILESET).find(id => FILESET[id]?.gdoc === docId
  && !GAL.trash.has(fileNameOf(id)) && singleProjects().some(p => p.name === fileNameOf(id))) || null;
// A Google Doc's text as the update compares it: each block's kind and words, in order (comment marks, spacing and the
// status tag don't count). Kept with the project at each import (FILESET.gdocBase), so the next update can tell what
// you changed here from what changed in the Google Doc.
const gdocKey = el => el.tagName + '|' + mText(el);
const gdocKeys = html => mBlocks(html).filter(b => !b.matches('.meta,.fnotes') && mText(b)).map(gdocKey);
const gdocWho = () => ('gdoc' in PEOPLE ? 'gdoc' : (newPerson('gdoc', 'The Google Doc', 'var(--muted)'), 'gdoc'));
// A newer copy of a Google Doc already imported, as a revision of its project. The text it has now is saved to History
// first ("Before updating from Google Docs") and the result is a named version ("Updated from Google Docs").
//  • Not edited here since the last import: the project takes the document's text (Undo on the toast).
//  • Edited here too: as with a copy that came back (mergeCopy), each paragraph the Google Doc changed, added or
//    removed is a change to Accept or Reject. Paragraphs only you changed (or deleted) stay as you have them.
// Your own comments stay, back on their words (or the first paragraph); the ones from Google are replaced by its own.
async function updateFromGdoc(id, f) {
  if (RV) { toast('Finish the review you’re in first, then update it again'); return false; }
  const r = await readImport(f); if (!r) return false;
  const name = fileNameOf(id);
  closeModal(); app.classList.remove('at-gallery'); gallery.hidden = true; hideStats(); hideBib(); hideExport();
  openTab(name); setNav('home');
  if (curFileId() !== id || DATAKEY !== id || !window.ED) return false;   // it couldn't be opened (openTab said why)
  histFlush?.();
  const before = page.innerHTML, prevC = comments.slice();
  const meta = page.querySelector(':scope > .meta')?.outerHTML || '<div class="meta" contenteditable="false">Draft</div>';
  const h1 = page.querySelector(':scope > h1')?.outerHTML || `<h1>${esc(name)}</h1>`;
  const theirs = meta + h1 + (r.html || '<p class="tnew"></p>');
  const tKeys = gdocKeys(theirs), mKeys = gdocKeys(before), base = FILESET[id]?.gdocBase;
  const eq = (a, b) => !!a && !!b && a.length === b.length && a.every((k, i) => k === b[i]);
  const setBase = () => { FILESET[id] = { ...FILESET[id], gdocBase: tKeys }; };
  if (eq(tKeys, mKeys)) { setBase(); toast(`“${name}” already matches the Google Doc`); return true; }
  // the Google Doc's comments: its new ones replace the old (Google gives them new ids every time)
  r.imported.forEach(c => { c.gdoc = true; });
  const oldG = new Set(comments.filter(c => c.gdoc).map(c => c.id)), mine = comments.filter(c => !c.gdoc);
  const own = new Set(mine.filter(c => anchorOf(c.id)).map(c => c.id));   // yours that are on the text now
  saveVersion(id, 'Before updating from Google Docs', before, true);
  const finishUp = () => {
    // comments that lost their words: where their quote is now; yours, else on the first paragraph
    comments.forEach(c => { if (!anchorOf(c.id) && (own.has(c.id) || c.gdoc)) mReanchor(c.id, c.original, own.has(c.id) ? page.querySelector(':scope > p') : null); });
    setBase(); render(); onEdit(); updateWords(); updateDocNav(); drawFootnotes?.(true);
    saveVersion(id, 'Updated from Google Docs', page.innerHTML, true); touchFile(id);
  };
  // not edited here since the last import: nothing of yours to weigh against it
  if (eq(base, mKeys)) {
    comments.length = 0; comments.push(...mine, ...r.imported);
    page.innerHTML = theirs; finishUp();
    toast(`Updated “${name}” from Google Docs`, () => {
      if (curFileId() !== id || RV) return;
      page.innerHTML = before; comments.length = 0; comments.push(...prevC); VLAST[id] = sig(before);
      touchFile(id); render(); onEdit(); updateWords(); updateDocNav(); drawFootnotes?.(true);
    });
    return true;
  }
  // edited here too. Your text without the old Google comments, then its new ones placed in paragraphs both have.
  const pre = document.createElement('div'); pre.innerHTML = before;
  pre.querySelectorAll('.cm[data-id]').forEach(s => { if (oldG.has(s.dataset.id)) s.replaceWith(...s.childNodes); });
  page.innerHTML = pre.innerHTML; comments.length = 0; comments.push(...mine);
  const tBlocks = mBlocks(theirs), ops = mAlign(mBlocks(page.innerHTML), tBlocks);
  for (const [k, i, j] of ops) if (k === 'same') for (const c of r.imported) {
    if (anchorOf(c.id)) continue;
    const o = mSpanOffsets(tBlocks[j], c.id); if (o) mAnchorAt(c.id, page.querySelectorAll(':scope > *')[i], o[0], o[1]);
  }
  comments.push(...r.imported);
  // What differs. With the text of the last import to go by, only what the Google Doc changed comes up: a paragraph
  // it still has as it was (you changed or deleted it here) and one it never had (you added it) stay yours.
  const B = base ? new Set(base) : null, safe = page.innerHTML, myB = mBlocks(safe), items = [], plan = [];
  const wrapped = (html, tag, rid, attrs) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); mWrap(el, tag, rid); return el.outerHTML; };
  for (const [k, i, j] of ops) {
    const m = i != null ? myB[i].outerHTML : null, t = j != null ? tBlocks[j].outerHTML : null;
    if (k === 'same' || (B && k === 'del' && !B.has(gdocKey(myB[i]))) || (B && k === 'chg' && B.has(gdocKey(tBlocks[j])))) { plan.push({ k: 'same', mine: m }); continue; }
    if (B && k === 'add' && B.has(gdocKey(tBlocks[j]))) continue;
    const rid = 'g' + (items.length + 1), e = { k, rid, mine: m, theirs: t };
    if (k === 'del') { e.show = wrapped(m, 'del', rid, { 'data-rvgone': rid }); items.push({ id: rid, label: `Deleted “${rvClip(mText(myB[i]))}”` }); }
    else if (k === 'add') { e.show = wrapped(t, 'ins', rid, { 'data-rvp': rid, class: ((tBlocks[j].className || '') + ' rvp').trim() }); items.push({ id: rid, label: `Added “${rvClip(mText(tBlocks[j]))}”` }); }
    else {
      const lists = /^(UL|OL)$/.test(myB[i].tagName) || /^(UL|OL)$/.test(tBlocks[j].tagName);
      e.show = lists ? wrapped(m, 'del', rid, { 'data-rvgone': rid }) + wrapped(t, 'ins', rid, { 'data-rvp': rid, class: 'rvp' })
        : mWordDiff(myB[i].textContent, tBlocks[j].textContent, tBlocks[j].tagName.toLowerCase(), rid).outerHTML;
      items.push({ id: rid, label: `Changed “${rvClip(mText(tBlocks[j]))}”` });
    }
    plan.push(e);
  }
  if (!items.length) { page.innerHTML = plan.map(e => e.mine).join(''); finishUp(); toast(`Updated “${name}” from Google Docs · your own edits stay as they are`); return true; }
  const draw = () => {
    let sp = page.parentElement; while (sp && !/(auto|scroll)/.test(getComputedStyle(sp).overflowY)) sp = sp.parentElement;   // stay where you are
    const sc = sp?.scrollTop;
    page.innerHTML = plan.map(e => e.k === 'same' ? e.mine : !(e.rid in RV.res) ? e.show : RV.res[e.rid] ? (e.theirs || '') : (e.mine || '')).join('');
    if (sp && sc != null) sp.scrollTop = sc;
    render();
  };
  const finish = acc => { finishUp(); toast(`Updated “${name}” from Google Docs · ${acc} of ${items.length} ${items.length === 1 ? 'change' : 'changes'} taken · the version from before is in History`); };
  RV = { items, cur: 0, res: {}, before, safe, who: gdocWho(), plan: true, onResolve: draw, onDone: finish };
  histReset();
  app.classList.add('reviewing'); page.contentEditable = 'false'; selmenu.hidden = true;
  draw(); drawRv(true);
  return true;
}
/* --- changes from another computer --- */
// A projects folder in cloud storage can be open on two computers. When the other one saves, persist.js notices (the
// file's stamp changed) and hands what's on disk here along with what this computer last saved or read (the base).
// Three-way, so nothing either computer wrote is lost:
//  • a paragraph only one side changed, added or deleted: that side's version, without asking;
//  • a paragraph both changed: Accept or Reject, as with a Google Docs update (the text from before and the other
//    computer's are both saved in History first);
//  • comments, notes, links and sources: item by item (one changed or added on either side is kept).
const otherWho = () => ('other' in PEOPLE ? 'other' : (newPerson('other', 'Another computer', 'var(--muted)'), 'other'));
const J = x => JSON.stringify(x === undefined ? null : x);
// lists of items with ids, three-way: kept if either side added or changed it; gone if one side deleted it and the
// other left it as it was. Both changed it: this computer's.
function mergeById(base = [], ours = [], theirs = [], keyOf = x => x && x.id) {
  const K = x => J(keyOf(x)), B = new Map((base || []).map(x => [K(x), x])), O = new Map((ours || []).map(x => [K(x), x])), T = new Map((theirs || []).map(x => [K(x), x]));
  const out = [], seen = new Set();
  const take = k => {
    if (seen.has(k)) return; seen.add(k);
    const b = B.get(k), o = O.get(k), t = T.get(k);
    if (o === undefined) { if (t !== undefined && (b === undefined || J(t) !== J(b))) out.push(t); return; }
    if (t === undefined) { if (b === undefined || J(o) !== J(b)) out.push(o); return; }
    out.push(J(o) === J(b) ? t : J(t) === J(b) ? o : merge3(b, o, t));
  };
  (ours || []).forEach(x => take(K(x))); (theirs || []).forEach(x => take(K(x)));
  return out;
}
// any JSON, three-way: what one side changed wins; objects merge key by key, lists item by item (by id, name, key
// or time); a value both changed: this computer's
function merge3(b, o, t) {
  if (J(o) === J(b)) return t;
  if (J(t) === J(b) || J(o) === J(t)) return o;
  if (Array.isArray(o) && Array.isArray(t)) {
    const keyOf = x => x && typeof x === 'object' ? (x.id ?? x.name ?? x.key ?? x.at) : x;
    if ([...o, ...t].every(x => keyOf(x) !== undefined)) return mergeById(Array.isArray(b) ? b : [], o, t, keyOf);
    return o;
  }
  if (o && t && typeof o === 'object' && typeof t === 'object') {
    const out = {};
    for (const k of new Set([...Object.keys(o), ...Object.keys(t)])) {
      const v = merge3(b && typeof b === 'object' ? b[k] : undefined, o[k], t[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return o;
}
// a file's comments, notes, links, sources and settings as the other computer saved them
function incomingData(id, theirsRaw, baseRaw) {
  let T = {}, B = {}; try { T = JSON.parse(theirsRaw || '{}'); } catch {} try { B = JSON.parse(baseRaw || '{}'); } catch {}
  const O = JSON.parse(J(fileDataOf(id)));
  const d = Object.fromEntries(['comments', 'notes', 'links', 'sources'].map(k => [k, mergeById(B[k], O[k], T[k])]));
  if (id === DATAKEY) { comments = d.comments; notes = d.notes; links = d.links; SOURCES = d.sources; SOURCES.forEach(s => { s.au = shortAu(s); }); }
  else FILEDATA[id] = { ...(FILEDATA[id] || {}), ...d };
  const fs = merge3(B.fileset, FILESET[id], T.fileset); if (fs) FILESET[id] = fs;
  if (T.people) addPeople(T.people, id);
}
// versions the other computer added (each computer's version ids carry its own mark, so they never collide)
function incomingVersions(id, raws) {
  const list = versionsOf(id), have = new Set(list.map(v => v.id));
  for (const raw of raws || []) { try { const v = JSON.parse(raw); if (v && v.id && !have.has(v.id) && !VGONE.has(id + '|' + v.id)) { list.push(v); have.add(v.id); } } catch {} }
  list.sort((a, b) => (a.at || 0) - (b.at || 0));
}
// The file's text. Returns false when it can't be done now (a review is open on that file): persist.js tries again.
function incomingText(id, theirs, base) {
  const onIt = TABS.onPage === id, t = tabOf(id) || TABS.cache[id];
  const ours = onIt ? page.innerHTML : t ? t.html : null;
  if (theirs == null || theirs === ours) return true;
  const name = fileNameOf(id);
  // the caret stays where it was (counted in characters from the top), so typing goes on where you were
  const keepCaret = f => { const at = document.activeElement === page ? caretOff() : null; f(); if (at != null) setCaretOff(at); };
  const put = html => { if (onIt) { histFlush?.(); keepCaret(() => { page.innerHTML = html; }); render(); onEdit(); updateWords(); updateDocNav(); drawFootnotes?.(true); } else if (t) t.html = html; };
  // nothing changed here since the last save: it simply takes the other computer's text (Undo brings yours back)
  if (ours == null || ours === base) { put(theirs); if (onIt) toast(`“${name}” was updated on another computer`); return true; }
  // both changed it. The other computer's text is kept in History whatever happens.
  if (onIt && RV) return false;
  saveVersion(id, 'From another computer', theirs, true);
  if (!onIt) { toast(`“${name}” was also changed on another computer · its text is in History`); return true; }
  saveVersion(id, 'Before changes from another computer', ours, true);
  const BH = new Set(mBlocks(base || '').map(b => b.outerHTML));
  const myB = mBlocks(ours), tB = mBlocks(theirs), ops = mAlign(myB, tB), plan = [], items = [];
  const wrapped = (html, tag, rid, attrs) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); mWrap(el, tag, rid); return el.outerHTML; };
  for (const [k, i, j] of ops) {
    const m = i != null ? myB[i].outerHTML : null, th = j != null ? tB[j].outerHTML : null;
    if (k === 'same') { plan.push({ k: 'same', mine: m }); continue; }
    if (k === 'del') { if (!BH.has(m)) plan.push({ k: 'same', mine: m }); continue; }        // added here: stays; deleted there and untouched here: goes
    if (k === 'add') { if (!BH.has(th)) plan.push({ k: 'same', mine: th }); continue; }      // added there: comes in; deleted here: stays deleted
    if (BH.has(m)) { plan.push({ k: 'same', mine: th }); continue; }                          // only the other computer changed it
    if (BH.has(th)) { plan.push({ k: 'same', mine: m }); continue; }                          // only this one did
    const rid = 'x' + (items.length + 1), lists = /^(UL|OL)$/.test(myB[i].tagName) || /^(UL|OL)$/.test(tB[j].tagName);
    plan.push({ k, rid, mine: m, theirs: th, show: lists ? wrapped(m, 'del', rid, { 'data-rvgone': rid }) + wrapped(th, 'ins', rid, { 'data-rvp': rid, class: 'rvp' })
      : mWordDiff(myB[i].textContent, tB[j].textContent, tB[j].tagName.toLowerCase(), rid).outerHTML });
    items.push({ id: rid, label: `Changed “${rvClip(mText(tB[j]))}”` });
  }
  const finishUp = () => { render(); onEdit(); updateWords(); updateDocNav(); drawFootnotes?.(true); saveVersion(id, 'With changes from another computer', page.innerHTML, true); };
  if (!items.length) { histFlush?.(); keepCaret(() => { page.innerHTML = plan.map(e => e.mine).join(''); }); finishUp(); toast(`“${name}” was also changed on another computer · both sets of changes are in`); return true; }
  const draw = () => {
    let sp = page.parentElement; while (sp && !/(auto|scroll)/.test(getComputedStyle(sp).overflowY)) sp = sp.parentElement;
    const sc = sp?.scrollTop;
    page.innerHTML = plan.map(e => e.k === 'same' ? e.mine : !(e.rid in RV.res) ? e.show : RV.res[e.rid] ? (e.theirs || '') : (e.mine || '')).join('');
    if (sp && sc != null) sp.scrollTop = sc;
    render();
  };
  const finish = acc => { finishUp(); toast(`${acc} of ${items.length} ${items.length === 1 ? 'change' : 'changes'} from the other computer taken · both texts from before are in History`); };
  RV = { items, cur: 0, res: {}, before: ours, safe: ours, who: otherWho(), plan: true, onResolve: draw, onDone: finish };
  histReset();
  app.classList.add('reviewing'); page.contentEditable = 'false'; selmenu.hidden = true;
  draw(); drawRv(true);
  toast(`“${name}” was also changed on another computer · ${items.length === 1 ? 'one paragraph both changed' : items.length + ' paragraphs both changed'} to go through`);
  return true;
}
// The workspace (projects, sections, settings, your dictionary, stats) as merged by persist.js: put in place.
function applyWorkspace(m) {
  if (Array.isArray(m.projects)) { PROJECTS.length = 0; PROJECTS.push(...m.projects); }
  const g = m.gallery || {};
  Object.assign(GAL, { sections: g.sections || GAL.sections, of: g.of || {}, names: g.names || {}, nextSec: g.nextSec || GAL.nextSec, sort: g.sort || GAL.sort, trashAt: g.trashAt || {}, order: g.order || [] });
  ['trash', 'gone', 'collapsed'].forEach(k => { GAL[k] = new Set(g[k] || []); });
  if (m.fileAt) { for (const k of Object.keys(FILEAT)) if (!(k in m.fileAt)) delete FILEAT[k]; Object.assign(FILEAT, m.fileAt); }
  if (Array.isArray(m.userWords)) { USERWORDS.length = 0; USERWORDS.push(...m.userWords); }
  if (m.settings) { const s = { ...m.settings }; for (const k of ['zoomPct', 'rail', 'folder', 'me', 'names', ...DEVICE_SETTINGS]) delete s[k]; Object.assign(SET, s); applySettings(); }
  if (m.stats) Object.assign(STATS, m.stats);
  const c = m.counters || {};
  nextId = Math.max(nextId, c.nextId || 0); nextNote = Math.max(nextNote, c.nextNote || 0); nextLink = Math.max(nextLink, c.nextLink || 0);
  nextSrc = Math.max(nextSrc, c.nextSrc || 0); verSeq = Math.max(verSeq, c.verSeq || 0);
  if (!gallery.hidden) renderGallery();
  renderTabs();
}
// A conflict copy of a project (persist.js, findConflicts): the cloud app kept both because two computers saved it
// before either had synced. Bringing it in: what only the copy has comes in, what only this one has stays, and
// paragraphs that differ come up to Accept or Reject (the copy's text is saved in History first). Then the copy goes.
function conflictAsk(id, f, done) {
  if (modal.innerHTML) { setTimeout(() => conflictAsk(id, f, done), 5000); return; }
  const name = fileNameOf(id), c = CLOUD.list.find(x => (BOOT.root || '').toLowerCase().startsWith(x.path.toLowerCase()));
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc" role="dialog" aria-modal="true" aria-label="Two copies of ${esc(name)}">
    <h3>Two copies of “${esc(name)}”</h3>
    <p class="gdhint">It was saved on two computers at once, so ${c ? esc(c.label) : 'your cloud storage'} kept both. Bring the other copy’s changes into this one? Paragraphs that differ come up to accept or reject, and the other copy is then removed. A backup of it is kept.</p>
    <div class="dact"><button class="cancel" data-close>Not now</button><button class="post" data-conflictgo>Bring changes in</button></div></div></div>`;
  modal.querySelector('[data-conflictgo]').onclick = async () => {
    closeModal(); app.classList.remove('at-gallery'); gallery.hidden = true; openTab(name); setNav('home');
    if (TABS.onPage !== id || RV) { toast(`Couldn’t open “${name}” to bring the changes in`); return; }
    incomingData(id, f.data, '{}');
    incomingVersions(id, f.versions);
    incomingText(id, f.html, null);
    await window.PERSIST?.save();
    await done();
  };
}
function openGdoc(url = '', go = false) {
  closeFly();
  modal.innerHTML = `<div class="scrim"><div class="dialog gdoc" role="dialog" aria-modal="true" aria-label="Import from Google Docs">
    <h3>Import from Google Docs</h3>
    <label class="fld">Paste a Google Docs link<input id="gdUrl" placeholder="https://docs.google.com/document/d/…" autocomplete="off" spellcheck="false"></label>
    <p class="srcmsg" id="gdMsg" hidden></p>
    <p class="gdhint">Works with documents shared “Anyone with the link”. It comes in as a new project, with its comments.</p>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-gdoc disabled>Import</button></div></div></div>`;
  const inp = $('#gdUrl'), btn = modal.querySelector('[data-gdoc]'), msg = $('#gdMsg');
  const hint = modal.querySelector('.gdhint'), hint0 = hint.textContent;
  const check = () => {
    const n = gdocNote(inp.value), ex = gdocFileOf(gdocId(inp.value)); msg.hidden = !n; msg.textContent = n; btn.disabled = !gdocId(inp.value);
    // imported before: this updates that project rather than making another
    hint.textContent = ex ? `Already imported as “${fileNameOf(ex)}”. This updates it, and the text it has now stays in History.` : hint0;
    btn.textContent = ex ? 'Update' : 'Import';
  };
  inp.addEventListener('input', check);
  inp.value = url; check(); inp.focus();
  if (go && gdocId(url)) btn.click();
}
modal.addEventListener('click', async e => {
  const btn = e.target.closest('[data-gdoc]'); if (!btn || btn.disabled) return;
  const inp = $('#gdUrl'), msg = $('#gdMsg'), id = gdocId(inp.value); if (!id) return;
  btn.disabled = inp.disabled = true; btn.textContent = 'Downloading…'; msg.hidden = true;
  let file;
  try {
    file = gdocFile(await __TAURI__.core.invoke('gdoc_fetch', { id }));
  } catch (err) {
    if (!modal.contains(btn)) return;   // the dialog was closed while it downloaded
    btn.disabled = inp.disabled = false; inp.dispatchEvent(new Event('input')); inp.focus();
    const k = String(err); msg.textContent = GDOC_ERR[k] || `Couldn’t import it from Google (${k.slice(0, 60)}). Try again, or download it as Word and open that.`; msg.hidden = false;
    return;
  }
  if (!modal.contains(btn)) return;
  const ex = gdocFileOf(id);
  if (ex) await updateFromGdoc(ex, file);
  else await importFiles([file], { gdoc: id });   // closes the dialog and opens the new project
  if (modal.contains(btn)) { btn.disabled = inp.disabled = false; inp.dispatchEvent(new Event('input')); }   // it couldn't be read
});
// a Google Docs link pasted while the gallery is in front imports it (not while typing in a field there)
document.addEventListener('paste', e => {
  if (!DESK || gallery.hidden || modal.firstChild || e.target.closest?.('input,textarea,[contenteditable="true"]')) return;
  const t = e.clipboardData?.getData('text/plain') || '';
  if (gdocId(t)) { e.preventDefault(); openGdoc(t.trim(), true); }
});
// "Show in folder": File Explorer with the file selected (a file not saved yet: the projects folder)
async function revealFile(id) {
  await window.PERSIST?.save();
  const p = window.PERSIST?.pathOf(id);
  __TAURI__.core.invoke(p ? 'wrth_reveal' : 'store_reveal', p ? { path: p } : undefined).catch(() => toast('Couldn’t open the folder'));
}
// Save as…: a copy of the file, wherever you pick, that then opens in its own tab (the original stays as it is)
async function saveAsFile(id) {
  const P = window.PERSIST, inv = (c, a) => __TAURI__.core.invoke(c, a); if (!P) return;
  await P.save();
  await P.entry(id); await P.save();   // a file not saved yet gets its place first
  const from = P.pathOf(id), title = fileNameOf(id);
  let to; try { to = await inv('wrth_pick_save', { name: `${title} (copy)`, dir: P.dirOf(from), title: 'Save as' }); } catch (e) { toast(`Couldn’t save: ${e}`); return; }
  if (!to) return;
  if (Object.keys(P.LIB).some(k => P.pathOf(k).toLowerCase() === to.toLowerCase())) { toast('That file is open in Wraither. Pick another name.'); return; }
  try { await inv('wrth_copy', { from, to, uuid: crypto.randomUUID(), title: P.stemOf(to) }); }
  catch (e) { toast(`Couldn’t save: ${e}`); return; }
  await openWrthPath(to);
  // the copy's own title is its file name (the text, history and everything else came along)
  const nid = Object.keys(P.LIB).find(k => P.pathOf(k).toLowerCase() === to.toLowerCase());
  if (nid && nid === TABS.active) { $('#docTitle').textContent = P.stemOf(to); renderTabs(); }
  toast(`Saved a copy as “${P.stemOf(to)}”`);
}
// Duplicate: a copy of the file beside it ("Name (copy)", then "Name (copy 2)"…), with its text, comments, notes, history
// and settings, as a new project. From the gallery it goes right after the original, in the same section, and the
// gallery stays; from the editor it opens in a tab. Never over a file that's there: wrth_copy would replace it.
async function duplicateFile(id, galKey) {
  const P = window.PERSIST, inv = (c, a) => __TAURI__.core.invoke(c, a);
  if (!P) return;
  await P.entry(id); await P.save();
  // named after what you call it now: a rename (the gallery's name), else the file's name on disk, not its first key
  const from = P.pathOf(id), dir = P.dirOf(from), sep = from.includes('\\') ? '\\' : '/', key = fileNameOf(id);
  const title = (GAL.names[key] || P.stemOf(from) || key).trim();
  let name, to;
  for (let n = 1; ; n++) {
    name = `${title} (copy${n > 1 ? ' ' + n : ''})`; to = dir + sep + name + '.wrth';
    const lc = to.toLowerCase();
    if (Object.keys(P.LIB).some(k => P.pathOf(k).toLowerCase() === lc)) continue;
    if (await inv('wrth_exists', { path: to }).catch(() => true)) continue;
    break;
  }
  try { await inv('wrth_copy', { from, to, uuid: crypto.randomUUID(), title: name }); }
  catch (e) { toast(`Couldn’t duplicate: ${String(e).slice(0, 100)}`); return; }
  await openWrthPath(to);
  const nid = Object.keys(P.LIB).find(k => P.pathOf(k).toLowerCase() === to.toLowerCase());
  if (!nid) return;
  if (galKey != null) {   // beside the original in the gallery, in its section (Pinned stays the original's)
    const key = fileNameOf(nid), sec = GAL.of[galKey];
    if (sec && sec !== 'pinned') GAL.of[key] = sec; else delete GAL.of[key];
    const order = galleryItems().map(it => it.key).filter(k => k !== key), at = order.indexOf(galKey);
    order.splice(at < 0 ? 0 : at + 1, 0, key); GAL.order = order;
    showGallery();
  }
  toast(`Duplicated as “${fileNameOf(nid)}”`);
}
// Move to…: the same file in another folder (or under another name)
async function moveToFile(id) {
  const P = window.PERSIST, inv = (c, a) => __TAURI__.core.invoke(c, a); if (!P) return;
  await P.entry(id); await P.save();
  const from = P.pathOf(id);
  let to; try { to = await inv('wrth_pick_save', { name: P.stemOf(from), dir: P.dirOf(from), title: 'Move to' }); } catch (e) { toast(`Couldn’t move: ${e}`); return; }
  if (!to || to.toLowerCase() === from.toLowerCase()) return;
  try { await P.moveFile(id, to); } catch (e) { toast(`Couldn’t move it: ${e}`); return; }
  if (P.stemOf(to) !== P.stemOf(from)) { const t = tabOf(id) || TABS.cache[id]; if (t) t.title = P.stemOf(to); if (id === TABS.active || (id === 'main' && !TABS.active)) $('#docTitle').textContent = P.stemOf(to); renderTabs(); }
  toast(`Moved to ${P.dirOf(to)}`);
}
// A project's new name (tab rename, gallery rename): its title, and its file's name on disk
function renameFileTo(id, v) {
  if (!v) return;
  const t = tabOf(id) || TABS.cache[id]; if (t) t.title = v;
  if (id === TABS.active || (id === 'main' && !awayMain())) $('#docTitle').textContent = v;
  renderTabs();
  window.PERSIST?.renameFile(id, v);
}
// .wrth files dropped on the window open (desktop.js / drops.rs find where they are on disk)
if (DESK) __TAURI__.event.listen('wrth-dropped', async e => { for (const p of e.payload || []) await openWrthPath(p); });
// files double-clicked in Explorer while the app is already open come here, each opening in a new tab
if (DESK) __TAURI__.event.listen('open-files', async e => { for (const p of e.payload || []) await openWrthPath(p); });
const showEditorView = () => { closeModal(); app.classList.remove('at-gallery'); gallery.hidden = true; hideStats(); hideBib(); hideExport(); setNav('home'); };
// Opens a .wrth file by its path (Open…, a double-click in Explorer). A file the gallery already has opens as
// itself, even if it was moved (same uuid); a new one is added to the gallery.
async function openWrthPath(p) {
  const inv = (c, a) => __TAURI__.core.invoke(c, a), P = window.PERSIST, base = p.split(/[\\/]/).pop().replace(/\.wrth$/i, '');
  if (!P) return;
  let f;
  try { f = await inv('wrth_read', { path: p }); }
  catch (e) { toast(/not a Wraither/.test(String(e)) ? `“${base}” isn’t a Wraither file` : `Couldn’t open “${base}”: ${e}`); return; }
  if (f.note) toast(f.note);
  const root = (BOOT && BOOT.root) || '', lc = s => String(s).toLowerCase();
  const inRoot = lc(p).startsWith(lc(root.replace(/[\\/]+$/, '') + '\\')) ? p.slice(root.replace(/[\\/]+$/, '').length + 1) : p;
  const known = Object.entries(P.LIB).find(([, e]) => lc(WRTH.absPath(root, e.path)) === lc(p)) || (f.uuid && Object.entries(P.LIB).find(([, e]) => e.uuid === f.uuid));
  if (known) {
    const [id, e] = known;
    // the same file from somewhere else: a copy that went to someone and came back. Its comments and changes merge in.
    if (lc(WRTH.absPath(root, e.path)) !== lc(p) && !(BOOT.missing && BOOT.missing[id])) { showEditorView(); openTab(fileNameOf(id)); mergeCopy(id, f, base); return; }
    e.path = inRoot;   // found again where it was, or where it was moved while missing
    if (BOOT.missing && BOOT.missing[id]) { delete BOOT.missing[id]; addOpened(id, f); }
    showEditorView(); openTab(fileNameOf(id)); return;
  }
  const name = uniqueName(f.title || base || 'Untitled');
  P.LIB[name] = { path: inRoot, uuid: f.uuid || crypto.randomUUID(), fresh: !f.uuid };
  addOpened(name, f, true);
  if (!PROJECTS.some(x => x.docs.some(d => d.t === name))) PROJECTS.unshift({ name, edited: 'Just now', docs: [{ t: name, when: 'Just now', words: htmlWords(f.html || '') }] });
  FILEAT[name] = Date.now();
  showEditorView(); openTab(name);
}
// a file read from disk becomes known to the app: its text, versions and data, counted as already saved
function addOpened(id, f, foreign) {
  const P = window.PERSIST, list = [];
  for (const raw of f.versions || []) { try { const v = JSON.parse(raw); if (v && v.id) { list.push(v); P.written[`${id}|v|${v.id}`] = raw; } } catch {} }
  VERS[id] = list;
  let data = {}; try { data = f.data ? JSON.parse(f.data) : {}; } catch {}
  addPeople(data.people, id); ownAuthors(data.comments, foreign ? 'u:unknown' : ME);
  if (id === DATAKEY) { comments = data.comments || []; notes = data.notes || []; links = data.links || []; SOURCES = data.sources || []; }
  else FILEDATA[id] = { comments: data.comments || [], notes: data.notes || [], links: data.links || [], sources: data.sources || [] };
  if (data.fileset) FILESET[id] = data.fileset;
  P.written[`${id}|html`] = f.html; P.written[`${id}|data`] = f.data;
  const title = f.title || id;
  TABS.cache[id] = { id, title: id === 'main' ? title : id, html: f.html ?? docHTML(id) };
}
// files the app was started with: a double-click on a .wrth file in Explorer, or "Open with" (desktop.js calls
// this once saving is ready)
async function openLaunchFiles() {
  try { for (const p of await __TAURI__.core.invoke('launch_files')) await openWrthPath(p); } catch (e) { console.warn(e); }
}
// drop files anywhere in the window to import them: an overlay over the content area (never the sidebar), above everything.
// Each dropped file becomes its own project and opens in a tab, from any screen (gallery, editor, Notes, Stats…).
const gdrop = document.createElement('div'); gdrop.className = 'gdrop'; gdrop.hidden = true;
gdrop.innerHTML = `<div class="gdc">${icon('upload', 22)}<b>Drop to import</b><span>Markdown, plain text, Word, OpenDocument or a web page</span></div>`;
const dropNote = gdrop.querySelector('.gdc span');
document.body.append(gdrop);
function showDrop(on) {
  if (!on) { gdrop.hidden = true; return; }
  const a = app.getBoundingClientRect();
  const side = !gallery.hidden ? gallery.querySelector('.gside') : app.querySelector('.rail');
  const s = side?.getBoundingClientRect(), l = s && s.width ? s.right : a.left;
  Object.assign(gdrop.style, { left: l + 'px', top: a.top + 'px', width: (a.right - l) + 'px', height: a.height + 'px' }); gdrop.hidden = false;
}
let dropDepth = 0;
// files anywhere; a link (a browser tab or address dragged in) only over the gallery, where it can't mean a link in the text
const hasLink = e => DESK && !gallery.hidden && !(e.dataTransfer?.types || []).includes('Files') && [...(e.dataTransfer?.types || [])].includes('text/uri-list');
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files') || hasLink(e);
window.addEventListener('dragenter', e => { if (!hasFiles(e)) return; dropDepth++; dropNote.textContent = hasLink(e) ? 'A Google Docs link' : 'Markdown, plain text, Word, OpenDocument or a web page'; showDrop(true); });
window.addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
window.addEventListener('dragleave', e => { if (hasFiles(e) && --dropDepth <= 0) { dropDepth = 0; showDrop(false); } });
window.addEventListener('drop', e => {
  dropDepth = 0; showDrop(false);
  if (!hasFiles(e)) return;
  e.preventDefault(); e.stopPropagation();   // never let a file land inside the text as a link or open in the window
  if (hasLink(e)) { const u = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split(/\r?\n/).find(l => l && !l.startsWith('#')) || ''; openGdoc(u.trim(), true); return; }
  const all = [...e.dataTransfer.files], wrth = all.filter(f => /\.wrth$/i.test(f.name)), docs = all.filter(f => !wrth.includes(f));
  // .wrth files open where they are: WebView2 tells the app their place on disk (drops.rs), which opens them
  if (wrth.length) { if (DESK && window.chrome?.webview?.postMessageWithAdditionalObjects) window.chrome.webview.postMessageWithAdditionalObjects('wraither-drop', wrth); else toast('Open Wraither files with Open…'); }
  if (docs.length) importFiles(docs);
}, true);
window.addEventListener('dragend', () => { dropDepth = 0; showDrop(false); });

/* ---------- writing sprints: a timer with an optional word target, logged in Stats ---------- */
const SPR = { on: false, paused: false, dur: 0, target: 0, start: 0, banked: 0, w0: 0, words: 0, file: 'main', tick: null };
const sprElapsed = () => SPR.banked + (SPR.on && !SPR.paused ? Date.now() - SPR.start : 0);
function openSprint() {
  if (SPR.on) { toast('A sprint is already running · click the timer in the footer to pause or end it'); return; }
  closeFly();
  const last = STATS.sprints[0];
  modal.innerHTML = `<div class="scrim"><div class="dialog spr" role="dialog" aria-modal="true" aria-label="Writing sprint">
    <h3>Writing sprint</h3>
    <p class="dsub">Write without stopping until the time is up. Edits, comments and notes can wait.</p>
    <div class="fld">How long<div class="segc sprdur" role="group">${[10, 15, 25, 45].map(m => `<button data-min="${m}" aria-pressed="${m === (parseInt(SET.sprMin) || 25)}">${m} min</button>`).join('')}</div></div>
    <label class="fld">Word target <span class="opt">optional</span><input id="sprTarget" type="number" min="0" step="50" placeholder="None" value="${last?.target || ''}"></label>
    <label class="chk sprfocus"><input type="checkbox" id="sprFocus"${SET.sprFocus ? ' checked' : ''}> Turn on focus mode</label>
    ${SET.sprLock ? `<p class="sprlocknote">${icon('lock', 13)}The app stays in front until the sprint is paused or over. <button data-sprlockset>Change in Settings</button></p>` : ''}
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-sprgo>Start sprint</button></div></div></div>`;
  modal.querySelector('.sprdur').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (!b) return; modal.querySelectorAll('[data-min]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
  modal.querySelector('[data-sprgo]').addEventListener('click', () => {
    const min = +modal.querySelector('[data-min][aria-pressed="true"]').dataset.min, target = Math.max(0, Math.round(+$('#sprTarget').value || 0)), focus = $('#sprFocus').checked;
    closeModal(); startSprint(min, target, focus);
  });
  modal.querySelector('[data-sprlockset]')?.addEventListener('click', () => { closeModal(); showSettings('goals'); });
}
function startSprint(min, target, focus) {
  clearTimeout(SPR.fade); SPR.result = null; $('.foot')?.classList.remove('sprlit');
  Object.assign(SPR, { on: true, paused: false, dur: min * 60000, target, start: Date.now(), banked: 0, file: curFileId(), w0: countWords(), words: 0, lock: !!SET.sprLock }); lockAsk = false;
  clearInterval(SPR.tick); SPR.tick = setInterval(drawSprint, 1000); drawSprint();
  if (!gallery.hidden) { app.classList.remove('at-gallery'); gallery.hidden = true; }
  hideStats(); hideBib(); hideExport(); setNav('home'); render();
  if (focus && !app.classList.contains('focus')) toggleFocus(true);
  page.focus();
}
function drawSprint() {
  const pill = $('#sprintPill'); if (!pill) return;
  sprLockWindow();
  const done = !SPR.on && SPR.result;
  pill.hidden = !SPR.on && !done; $('#sprGo').hidden = SPR.on || !!done;   // the timer takes the start button's place
  pill.classList.toggle('done', !!done);
  if (done) {   // the sprint just ended: its result, in the timer's place, until it fades or is clicked
    const r = SPR.result;
    pill.classList.remove('paused');
    pill.innerHTML = `<span class="ok">${icon(r.hit ? 'check' : 'clock', 13)}</span><span class="t">+${fmt(r.words)}</span><span class="w">${r.timeUp ? (r.hit ? 'target reached' : 'time’s up') : 'sprint ended'} · ${r.min} min</span>`;
    pill.title = `${r.pace} words a minute${r.target ? ` · target ${fmt(r.target)}` : ''} · saved in Stats · click for another sprint`;
    return;
  }
  if (!SPR.on) return;
  if (curFileId() === SPR.file) SPR.words = Math.max(0, countWords() - SPR.w0);
  const left = Math.max(0, SPR.dur - sprElapsed()), s = Math.ceil(left / 1000), C = 2 * Math.PI * 7;
  pill.classList.toggle('paused', SPR.paused);
  pill.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" class="tr"/><circle cx="9" cy="9" r="7" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - left / SPR.dur)}" transform="rotate(-90 9 9)"/></svg>
    <span class="t">${SPR.paused ? 'Paused' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`}</span><span class="w">+${fmt(SPR.words)}${SPR.target ? ` / ${fmt(SPR.target)}` : ''}</span>${SPR.lock && !SPR.paused ? `<span class="lk">${icon('lock', 12)}</span>` : ''}`;
  pill.title = SPR.paused ? 'Sprint paused · click to resume or end' : SPR.lock ? 'Writing sprint · the app stays in front · click to pause or end' : 'Writing sprint · click to pause or end';
  if (!left) endSprint(true);
}
function pauseSprint() { if (SPR.paused) { SPR.paused = false; SPR.start = Date.now(); } else { SPR.banked = sprElapsed(); SPR.paused = true; } drawSprint(); }
function endSprint(timeUp) {
  if (!SPR.on) return;
  if (curFileId() === SPR.file) SPR.words = Math.max(0, countWords() - SPR.w0);
  const ms = Math.min(SPR.dur, sprElapsed()), min = Math.max(1, Math.round(ms / 60000)), words = SPR.words;
  SPR.on = false; lockAsk = false; clearInterval(SPR.tick); drawSprint();
  if (ms < 30000 && !words) { toast('Sprint cancelled'); return; }
  const run = { at: Date.now(), min, planned: SPR.dur / 60000, words, target: SPR.target, file: fileNameOf(SPR.file) };
  STATS.sprints.unshift(run);
  // No dialog and focus mode stays on: the result takes the timer's place in the footer, lights up for a moment
  // and then sits there quietly until it fades (or you click it: another sprint, or dismiss)
  const hit = !!(run.target && words >= run.target);
  SPR.result = { words, min, hit, timeUp, target: run.target, planned: run.planned, pace: Math.round(words / min) };
  drawSprint();
  const foot = $('.foot'); foot?.classList.remove('sprlit'); void foot?.offsetWidth; foot?.classList.add('sprlit');
  clearTimeout(SPR.fade); SPR.fade = setTimeout(clearSprintResult, 45000);
}
function clearSprintResult() { clearTimeout(SPR.fade); if (!SPR.result) return; SPR.result = null; $('.foot')?.classList.remove('sprlit'); drawSprint(); }
$('#sprintPill').addEventListener('click', e => openCtx(e, { kind: 'sprint' }));
$('#sprGo').addEventListener('click', () => openSprint());
document.addEventListener('keydown', e => {
  if (!hitKey(e, 'Writing sprint') || !setv.hidden) return;
  e.preventDefault();   // starts a sprint; during one, pauses or resumes it
  if (!SPR.on) openSprint(); else { pauseSprint(); toast(SPR.paused ? `Sprint paused · ${keyOf('Writing sprint')} to resume` : 'Sprint resumed'); }
});
// Sprint lock (Settings › Goals & stats): the window stays on top during a running sprint. The desktop app sets the
// window always-on-top and takes focus back when another program tries to come forward; here, leaving the
// window (Alt Tab, clicking elsewhere) shows the same dialog you'd get in the app
let lockAsk = false, lockTop = false;
// Desktop: always-on-top while a locked sprint runs (not while paused or over). Only calls the window when it changes.
function sprLockWindow() {
  const on = !!(SPR.on && !SPR.paused && SPR.lock);
  if (on !== lockTop) { lockTop = on; window.DESKTOP?.setAlwaysOnTop(on); }
}
function sprintLockAsk() {
  if (!SPR.on || SPR.paused || !SPR.lock) return;
  window.DESKTOP?.focus();   // take focus back from the program that tried to come forward
  if (lockAsk) return;
  lockAsk = true; closeCtx?.();
  const left = Math.max(0, SPR.dur - sprElapsed()), m = Math.floor(left / 60000), s = Math.ceil(left / 1000) % 60;
  modal.innerHTML = `<div class="scrim"><div class="dialog sprlock" role="alertdialog" aria-modal="true" aria-label="Sprint lock is on">
    <div class="lkico">${icon('lock', 18)}</div>
    <h3>Sprint lock is on</h3>
    <p class="dsub">The app stays in front until this sprint is over. ${left >= 60000 ? `${m} min` : `${s} s`} left, ${fmt(SPR.words)} ${SPR.words === 1 ? 'word' : 'words'} so far. To switch to another program, pause or end the sprint.</p>
    <div class="dact"><button class="cancel" data-lk="keep">Keep writing</button><span class="sp"></span><button class="cancel" data-lk="pause">Pause sprint</button><button class="post" data-lk="end">End sprint</button></div></div></div>`;
  const done = how => {
    lockAsk = false; closeModal();
    if (how === 'pause') { pauseSprint(); toast('Sprint paused · you can switch programs. Resume from the timer in the footer'); }
    else if (how === 'end') endSprint(false);
    else page.focus();
  };
  modal.querySelectorAll('[data-lk]').forEach(b => b.addEventListener('click', () => done(b.dataset.lk)));
  modal.querySelector('.scrim').addEventListener('mousedown', e => { if (e.target === e.currentTarget) { e.stopPropagation(); done('keep'); } }, true);
  modal.querySelector('[data-lk="keep"]').focus();
  modal.querySelector('.dialog').addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done('keep'); } });
}
window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) sprintLockAsk(); }, 0));
document.addEventListener('visibilitychange', () => { if (document.hidden) sprintLockAsk(); });

/* --- reviewing changes: the bar that walks through them, Accept / Reject (used by merging a copy, below) --- */
// Nothing lands in the file until you accept it, and a version is saved before the review starts, so all of it can be
// taken back from Version history.
var RV = null;
const rvClip = s => { s = s.trim(); return s.length > 42 ? s.slice(0, 40).trimEnd() + '…' : s; };
function rvMark(tag, id, text) { const e = document.createElement(tag); e.className = 'rv'; e.dataset.rv = id; if (tag === 'del') e.contentEditable = 'false'; if (text != null) e.textContent = text; return e; }
function rvResolve(id, ok, quiet) {
  RV.res[id] = ok; RV.onResolve(id, ok);
  if (!quiet) { rvStep(1); drawRv(true); }
}
const rvLeft = () => RV.items.filter(i => !(i.id in RV.res));
function rvStep(d) {   // move to the next (or previous) change still waiting
  const L = RV.items.length; if (!rvLeft().length) return;
  let i = RV.cur; for (let k = 0; k < L; k++) { i = (i + (d || 1) + L) % L; if (!(RV.items[i].id in RV.res)) { RV.cur = i; return; } }
}
function drawRv(scroll) {
  const bar = $('#rvbar'), p = PEOPLE[RV.who], left = rvLeft(), all = RV.items.length;
  page.querySelectorAll('.rv.cur').forEach(e => e.classList.remove('cur'));
  const av = `<span class="a" style="background:${p.color}">${p.ini}</span>`;
  if (!left.length) {
    const acc = Object.values(RV.res).filter(Boolean).length;
    bar.innerHTML = `<div class="rvl">${av}<b>All ${all} changes reviewed</b><span class="rvs">${acc} accepted · ${all - acc} rejected</span><span class="sp"></span><button class="rvok" data-rb="done">${icon('accept', 14)}Done</button></div>`;
  } else {
    if (RV.items[RV.cur].id in RV.res) rvStep(1);
    const cur = RV.items[RV.cur], some = Object.keys(RV.res).length, pos = RV.items.indexOf(cur) + 1;
    bar.innerHTML = `<div class="rvl">${av}<b>${p.name}’s changes</b><span class="rvs" title="Made while you were away">${left.length} of ${all} left</span><span class="sp"></span>
        <button class="fbtn" data-rb="rejall">Reject ${some ? 'the rest' : 'all'}</button><button class="fbtn" data-rb="accall">Accept ${some ? 'the rest' : 'all'}</button></div>
      <div class="rvc"><button class="ib" data-rb="prev" aria-label="Previous change">${icon('chevup', 15)}</button><button class="ib" data-rb="next" aria-label="Next change">${icon('chevron', 15)}</button>
        <span class="rvd" title="${esc(cur.label)}">${pos}. ${esc(cur.label)}</span>
        <button class="rvno" data-rb="rej">${icon('x', 13)}Reject</button><button class="rvok" data-rb="acc">${icon('accept', 13)}Accept</button></div>`;
    const els = page.querySelectorAll(`[data-rv="${cur.id}"]`); els.forEach(e => e.classList.add('cur'));
    if (scroll && els[0]) els[0].scrollIntoView({ block: 'center', behavior: SET.motion ? 'smooth' : 'auto' });
  }
  bar.hidden = false;
}
$('#rvbar').addEventListener('click', e => {
  const b = e.target.closest('[data-rb]'); if (!b || !RV) return;
  const k = b.dataset.rb, cur = RV.items[RV.cur];
  if (k === 'acc' || k === 'rej') rvResolve(cur.id, k === 'acc');
  else if (k === 'prev' || k === 'next') { rvStep(k === 'prev' ? -1 : 1); drawRv(true); }
  else if (k === 'accall' || k === 'rejall') { rvLeft().forEach(i => rvResolve(i.id, k === 'accall', true)); onEdit(); drawRv(); }
  else if (k === 'done') rvFinish(false);
});
page.addEventListener('click', e => {   // click a suggestion in the text to jump to it
  const m = RV && e.target.closest('[data-rv]'); if (!m) return;
  const i = RV.items.findIndex(x => x.id === m.dataset.rv); if (i >= 0) { RV.cur = i; drawRv(); }
});
function rvFinish(all) {
  const acc = Object.values(RV.res).filter(Boolean).length, rej = RV.items.length - acc, done = RV.onDone;
  RV = null; app.classList.remove('reviewing'); $('#rvbar').hidden = true;
  applyAccess(); histReset(); onEdit(); updateDocNav();
  done(acc, rej);   // the merge says what happened itself
}
/* --- a copy that came back: merging it into your file --- */
// You send someone a .wrth file; they comment (and maybe edit) and send it back. Opening their copy merges it into
// yours: their new comments go where their words are and their replies join your threads. Where the same comment
// differs, or they kept one you'd deleted, you choose. If the text differs, each changed, added or removed paragraph
// is a change to review (Accept / Reject), and a version is saved first so all of it can be taken back.
// Notes, idea links and sources stay yours.
const mText = el => el.textContent.replace(/\s+/g, ' ').trim();
function mBlocks(html) {
  const d = document.createElement('div'); d.innerHTML = html || '';
  d.querySelectorAll('.mk').forEach(m => m.remove());
  return [...d.children];
}
// line up two lists of paragraphs: [kind, mine index, theirs index], kind = same / chg / add (theirs only) / del (yours only)
function mAlign(A, B) {
  const a = A.map(b => b.tagName + '|' + mText(b)), b = B.map(x => x.tagName + '|' + mText(x)), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = []; let i = 0, j = 0, dels = [], adds = [];
  // in a stretch that differs, a paragraph of yours and one of theirs that share most words are the same paragraph,
  // changed; the rest were deleted or added
  const words = t => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const alike = (x, y) => { const p = words(a[x]), q = words(b[y]); if (!p.size || !q.size) return false; let k = 0; p.forEach(w => q.has(w) && k++); return k / (p.size + q.size - k) >= 0.35; };
  const flush = () => {
    let q = 0;
    for (const x of dels) {
      const y = adds.findIndex((v, n) => n >= q && alike(x, v));
      if (y < 0) { ops.push(['del', x, null]); continue; }
      adds.slice(q, y).forEach(v => ops.push(['add', null, v])); ops.push(['chg', x, adds[y]]); q = y + 1;
    }
    adds.slice(q).forEach(v => ops.push(['add', null, v])); dels = []; adds = [];
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { flush(); ops.push(['same', i++, j++]); }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) adds.push(j++);
    else dels.push(i++);
  }
  flush(); return ops;
}
// character offsets of a comment's words in a paragraph (all its pieces)
function mSpanOffsets(block, id) {
  const ps = [...block.querySelectorAll(`.cm[data-id="${CSS.escape(id)}"]`)]; if (!ps.length) return null;
  const r = document.createRange(); r.selectNodeContents(block); r.setEndBefore(ps[0]);
  const from = r.toString().length; r.setEndAfter(ps.at(-1));
  return [from, r.toString().length];
}
// a character offset in a paragraph on the page → an editor position
function mPos(block, off) {
  const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT); let n, at = 0, last = null;
  while ((n = w.nextNode())) { if (off <= at + n.length) return ED.posAt(n, off - at); at += n.length; last = n; }
  return last ? ED.posAt(last, last.length) : null;
}
function mAnchorAt(id, block, from, to) {
  const a = mPos(block, from), b = mPos(block, to);
  return a != null && b != null && ED.addComment(id, a, b);
}
// a comment that lost its words: its quote, if it's somewhere on the page; else the whole paragraph given
function mReanchor(id, quote, fallback) {
  if (anchorOf(id)) return true;
  const q = (quote || '').replace(/\s+/g, ' ').trim();
  if (q) for (const b of page.querySelectorAll(':scope > *')) { const i = b.textContent.indexOf(q); if (i >= 0 && !b.matches('[data-rvgone],[data-rvp]')) return mAnchorAt(id, b, i, i + q.length); }
  return !!fallback && fallback.isConnected && mAnchorAt(id, fallback, 0, fallback.textContent.length);
}
// a changed paragraph while it's reviewed: its words, yours and theirs, with only what differs marked. Accepting puts
// their paragraph in (with its formatting and comments), rejecting puts yours back.
function mWordDiff(mineText, theirText, tag, rid) {
  const A = mineText.split(/(\s+)/).filter(Boolean), B = theirText.split(/(\s+)/).filter(Boolean), n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const el = document.createElement(tag); el.dataset.rvx = rid; let i = 0, j = 0;
  const put = (kind, t) => { const last = el.lastChild; if (kind && last && last.nodeType === 1 && last.tagName === kind.toUpperCase()) last.append(t); else if (kind) el.append(rvMark(kind, rid, t)); else el.append(t); };
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { put(null, A[i]); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) put('ins', B[j++]);
    else put('del', A[i++]);
  }
  return el;
}
// a paragraph's words inside a review mark (a list: each item's words)
function mWrap(el, tag, rid) {
  const parts = /^(UL|OL)$/.test(el.tagName) ? [...el.children] : [el];
  parts.forEach(x => { const m = rvMark(tag, rid); m.append(...x.childNodes); x.append(m); });
}
const mWhoName = ks => { const ns = [...new Set(ks.filter(k => !isMe(k)).map(k => PEOPLE[k].name))]; return ns.length ? (ns.length > 2 ? ns.slice(0, 2).join(', ') + ' and others' : ns.join(' and ')) : null; };

function mergeCopy(id, f, base) {
  if (RV) { toast('Finish the review you’re in first, then open the copy again'); return; }
  if (DATAKEY !== id || !window.ED) { toast(`Couldn’t merge “${base}”: its file isn’t on the page`); return; }
  let data = {}; try { data = f.data ? JSON.parse(f.data) : {}; } catch {}
  addPeople(data.people, id);
  const theirs = ownAuthors(JSON.parse(JSON.stringify(data.comments || [])));
  histFlush?.();
  const before = page.innerHTML;
  // which comments you once had (in a saved version) but deleted
  const hadBefore = cid => versionsOf(id).some(v => v.html && v.html.includes(`data-id="${cid}"`));
  const mine = new Map(comments.map(c => [c.id, c]));
  // the comments this merge looks after: yours that are on the text now, and the ones it adds. (A comment that had
  // already lost its words stays as it was.)
  const tended = new Set(comments.filter(c => anchorOf(c.id)).map(c => c.id));
  const tBlocks = mBlocks(f.html);
  const added = [], conflicts = [], back = [], newReplyAuthors = []; let replies = 0;
  for (const t of theirs) {
    let m = mine.get(t.id);
    // the same id for a different comment (two computers both counted to c7): theirs gets a new id
    if (m && m.author !== t.author && m.original !== t.original && m.body !== t.body) {
      const nid = 'c' + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
      tBlocks.forEach(b => b.querySelectorAll(`.cm[data-id="${CSS.escape(t.id)}"]`).forEach(s => { s.dataset.id = nid; }));
      t.id = nid; m = null;
    }
    if (!m) { (hadBefore(t.id) ? back : added).push(t); continue; }
    // replies: theirs that yours doesn't have join the thread
    for (const r of t.replies || []) if (!m.replies.some(x => x.body === r.body && (x.author === r.author || (isMe(x.author) && r.author === 'u:unknown')))) { m.replies.push(r); replies++; newReplyAuthors.push(r.author); }
    const diff = [];
    if (m.body !== t.body) diff.push('text');
    if (!!m.resolved !== !!t.resolved) diff.push('resolved');
    if (m.author !== t.author && !(isMe(m.author) && (isMe(t.author) || t.author === 'u:unknown'))) diff.push('author');   // their app didn't know it was yours
    if (diff.length) conflicts.push({ kind: 'diff', id: m.id, mine: { body: m.body, resolved: !!m.resolved, author: m.author }, theirs: { body: t.body, resolved: !!t.resolved, author: t.author }, diff });
  }
  // whose copy it is: the people (with the app, not imported names) behind what's new in it
  const fresh = [...added.map(c => c.author), ...newReplyAuthors, ...conflicts.map(x => x.theirs.author)].filter(k => /^[up]:/.test(k) && k !== 'u:unknown' && !isMe(k));
  const who = mWhoName(fresh), whoCopy = who ? `${who}’s copy` : `the copy “${base}”`;
  const whoKey = fresh[0] || ('copy' in PEOPLE ? 'copy' : (newPerson('copy', 'The copy', 'var(--muted)'), 'copy'));
  // the text: paragraph by paragraph
  const myBlocks = [...page.querySelectorAll(':scope > *')], ops = mAlign(mBlocks(before), tBlocks);
  // new comments in paragraphs both copies have: where their words are, now
  const placed = new Set();
  for (const [k, i, j] of ops) if (k === 'same') for (const c of added) {
    if (placed.has(c.id)) continue;
    const o = mSpanOffsets(tBlocks[j], c.id); if (o && mAnchorAt(c.id, page.querySelectorAll(':scope > *')[i], o[0], o[1])) placed.add(c.id);
  }
  added.forEach(c => { comments.push(c); tended.add(c.id); });
  const safe = page.innerHTML;   // what the file keeps while the review is on: your text with their comments placed so far
  // changed, added and removed paragraphs become changes to review. The review keeps its own plan (each paragraph:
  // yours, theirs, or both on offer) and draws the whole text from it through the editor after every decision.
  const myB = mBlocks(safe), items = [], plan = [];
  const wrapped = (html, tag, rid, attrs) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); mWrap(el, tag, rid); return el.outerHTML; };
  for (const [k, i, j] of ops) {
    const mine = i != null ? myB[i].outerHTML : null, theirs = j != null ? tBlocks[j].outerHTML : null;
    if (k === 'same') { plan.push({ k, mine }); continue; }
    const rid = 'm' + (items.length + 1), e = { k, rid, mine, theirs };
    if (k === 'del') { e.show = wrapped(mine, 'del', rid, { 'data-rvgone': rid }); items.push({ id: rid, label: `Deleted “${rvClip(mText(myB[i]))}”` }); }
    else if (k === 'add') { e.show = wrapped(theirs, 'ins', rid, { 'data-rvp': rid, class: ((tBlocks[j].className || '') + ' rvp').trim() }); items.push({ id: rid, label: `Added “${rvClip(mText(tBlocks[j]))}”` }); }
    else {
      const lists = /^(UL|OL)$/.test(myB[i].tagName) || /^(UL|OL)$/.test(tBlocks[j].tagName);
      e.show = lists ? wrapped(mine, 'del', rid, { 'data-rvgone': rid }) + wrapped(theirs, 'ins', rid, { 'data-rvp': rid, class: 'rvp' })
        : mWordDiff(myB[i].textContent, tBlocks[j].textContent, tBlocks[j].tagName.toLowerCase(), rid).outerHTML;   // word by word
      items.push({ id: rid, label: `Changed “${rvClip(mText(tBlocks[j]))}”` });
    }
    plan.push(e);
  }
  const draw = () => {
    let sp = page.parentElement; while (sp && !/(auto|scroll)/.test(getComputedStyle(sp).overflowY)) sp = sp.parentElement;   // stay where you are
    const sc = sp?.scrollTop;
    page.innerHTML = plan.map(e => e.k === 'same' ? e.mine : !(e.rid in RV.res) ? e.show : RV.res[e.rid] ? (e.theirs || '') : (e.mine || '')).join('');
    if (sp && sc != null) sp.scrollTop = sc;
    render();
  };
  // once everything's decided: comments that lost their words (yours in a paragraph you let go, theirs in one you
  // didn't take) go where their quote is, else on the paragraph next to where they were
  const finish = (acc, rej) => {
    const near = new Map(); let lastKept = null;
    plan.forEach(e => {
      const kept = e.k === 'same' ? e.mine : RV_RES_FINAL[e.rid] ? e.theirs : e.mine, w = document.createElement('div'); w.innerHTML = (e.mine || '') + (e.theirs || '');
      w.querySelectorAll('.cm[data-id]').forEach(sp => near.has(sp.dataset.id) || near.set(sp.dataset.id, kept ? mText(new DOMParser().parseFromString(kept, 'text/html').body) : lastKept));
      if (kept) lastKept = mText(new DOMParser().parseFromString(kept, 'text/html').body);
    });
    const blockByText = t => t ? [...page.querySelectorAll(':scope > *')].find(b => mText(b) === t) : null;
    comments.forEach(c => { if (tended.has(c.id) && !anchorOf(c.id)) mReanchor(c.id, c.original, blockByText(near.get(c.id)) || page.querySelector(':scope > p')); });
    render(); onEdit();
    mergeConflicts(conflicts, back, who, () => {
      const n = added.length + back.filter(c => c.kept).length, parts = [];
      if (n) parts.push(`${n} ${n === 1 ? 'comment' : 'comments'}`); if (replies) parts.push(`${replies} ${replies === 1 ? 'reply' : 'replies'}`);
      if (items.length) parts.push(`${acc} of ${items.length} ${items.length === 1 ? 'change' : 'changes'} taken`);
      toast(parts.length ? `Merged ${whoCopy} · ${parts.join(', ')} · the version from before is in History` : `${whoCopy} has nothing new`);
    });
  };
  let RV_RES_FINAL = {};
  if (!added.length && !replies && !conflicts.length && !back.length && !items.length) { toast(`${whoCopy} has nothing new`); return; }
  saveVersion(id, `Before merging ${whoCopy}`, before, true);
  if (!items.length) { finish(0, 0); return; }
  RV = { items, cur: 0, res: {}, before, safe, who: whoKey, plan: true, onResolve: () => { RV_RES_FINAL = { ...RV.res }; draw(); }, onDone: finish };
  histReset();
  app.classList.add('reviewing'); page.contentEditable = 'false'; selmenu.hidden = true;
  draw(); drawRv(true);
}
// the comments where you choose: the same comment changed on both sides, or one you deleted that they kept
function mergeConflicts(conflicts, back, who, done) {
  if (!conflicts.length && !back.length) { done(); return; }
  const q = s => esc(rvClip(s || ''));
  const row = (x, i) => {
    const c = comments.find(y => y.id === x.id) || {}, quote = c.original ? `<span class="mq">“${q(c.original)}”</span>` : '';
    const lines = [];
    if (x.diff.includes('text')) lines.push(`<div class="md"><span>Yours</span>${esc(x.mine.body)}</div><div class="md"><span>Theirs</span>${esc(x.theirs.body)}</div>`);
    if (x.diff.includes('resolved')) lines.push(`<div class="md"><span>Status</span>${x.theirs.resolved ? 'Resolved in their copy, open in yours' : 'Open in their copy, resolved in yours'}</div>`);
    if (x.diff.includes('author')) lines.push(`<div class="md"><span>Belongs to</span>${esc(PEOPLE[x.mine.author].name)} in yours, ${esc(PEOPLE[x.theirs.author].name)} in theirs</div>`);
    const whose = isMe(x.mine.author) ? 'Your comment' : `${esc(PEOPLE[x.mine.author].name)}’s comment`;
    return `<div class="mrow" data-mi="${i}"><div class="mh">${whose} ${quote}</div>${lines.join('')}
      <div class="mch" role="radiogroup"><button data-pick="mine" aria-pressed="true">Keep yours</button><button data-pick="theirs" aria-pressed="false">Use theirs</button></div></div>`;
  };
  const brow = (c, i) => `<div class="mrow" data-bi="${i}"><div class="mh">${isMe(c.author) ? 'Your comment' : esc(PEOPLE[c.author].name) + '’s comment'} <span class="mq">“${q(c.original)}”</span></div>
      <div class="md"><span>Deleted</span>You deleted it; their copy still has it: “${q(c.body)}”</div>
      <div class="mch" role="radiogroup"><button data-pick="mine" aria-pressed="true">Leave it deleted</button><button data-pick="theirs" aria-pressed="false">Bring it back</button></div></div>`;
  const n = conflicts.length + back.length;
  modal.innerHTML = `<div class="scrim"><div class="dialog mergedlg" role="dialog" aria-modal="true" aria-label="Choose what to keep">
    <h3>${n === 1 ? 'One comment differs' : `${n} comments differ`}</h3>
    <p class="dsub">${esc(who ? who + '’s copy' : 'Their copy')} and yours don’t agree on ${n === 1 ? 'this comment' : 'these'}. Choose what to keep.</p>
    <div class="mlist">${conflicts.map(row).join('')}${back.map(brow).join('')}</div>
    <div class="dact"><button class="post" data-mdone>Done</button></div></div></div>`;
  const apply = () => {
    modal.querySelectorAll('.mrow').forEach(r => {
      const theirs = r.querySelector('[data-pick="theirs"]').getAttribute('aria-pressed') === 'true';
      if (r.dataset.mi != null) { const x = conflicts[+r.dataset.mi], c = comments.find(y => y.id === x.id);   // theirs: only what differs
        if (c && theirs) { if (x.diff.includes('text')) c.body = x.theirs.body; if (x.diff.includes('resolved')) c.resolved = x.theirs.resolved; if (x.diff.includes('author')) c.author = x.theirs.author; } }
      else if (theirs) { const c = back[+r.dataset.bi]; c.kept = true; comments.push(c); mReanchor(c.id, c.original, page.querySelector(':scope > p')); }
    });
    closeModal(); render(); onEdit(); done();
  };
  modal.querySelector('.mlist').addEventListener('click', e => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    b.parentElement.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  });
  modal.querySelector('[data-mdone]').addEventListener('click', apply);
  modal.querySelector('[data-mdone]').focus();
}
const sprintMenu = () => SPR.result && !SPR.on
  ? `<div class="ctxh">${fmt(SPR.result.words)} words in ${SPR.result.min} min · ${SPR.result.pace} a minute</div>${mi('sagain', 'clock', `Another ${SPR.result.planned}-minute sprint`)}${mi('sdismiss', 'x', 'Dismiss')}`
  : `<div class="ctxh">Writing sprint</div>${mi('spause', SPR.paused ? 'reopen' : 'clock', SPR.paused ? 'Resume' : 'Pause')}${mi('send', 'check', 'End sprint now')}`;

/* ---------- File settings: what this one file does differently from Settings ---------- */
function openFileSettings() {
  closeFly(); toggleFileMenu(false);
  const id = fileKey(), f = FILESET[id] || {};
  const sel = (k, list, def) => `<select class="sinp" data-fs="${k}"><option value="">Same as Settings · ${esc(def)}</option>${list.map(x => `<option${x === f[k] ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  modal.innerHTML = `<div class="scrim"><div class="dialog fset" role="dialog" aria-modal="true" aria-label="File settings">
    <h3>File settings</h3>
    <p class="dsub">Only for “${esc(docTitle())}”. Anything left on “Same as Settings” follows Settings.</p>
    <div class="fsgrid">
      <label>Word goal</label><span class="fsnum"><input class="sinp num" type="number" min="100" max="100000" step="100" data-fs="goal" value="${f.goal || ''}" placeholder="${SET.goal}"><span>words</span></span>
      <label>Spelling language</label>${sel('lang', SPELL_LANGS, SET.lang || 'English (US)')}
      <label>Citation style</label>${sel('style', ['Chicago author-date', 'Chicago notes', 'MLA', 'APA'], SET.style)}
      <label>Export page size</label>${sel('size', Object.keys(EX_SIZES), SET.exSize || 'A4')}
    </div>
    <div class="dact"><button class="cancel" data-close>Cancel</button><button class="post" data-fssave>Save</button></div></div></div>`;
  modal.querySelector('[data-fssave]').addEventListener('click', () => {
    const v = k => modal.querySelector(`[data-fs="${k}"]`).value, g = Math.round(+v('goal'));
    FILESET[id] = { ...FILESET[id], goal: g >= 100 ? Math.min(100000, g) : undefined, lang: v('lang') || undefined, style: v('style') || undefined, size: v('size') || undefined };
    closeModal(); applySettings(); updateWords(); if (!bib.hidden) { renderBibTable(); renderBibPane(); }
    toast('File settings saved');
  });
}
// Print: the Export preview's pages, as laid out (a paged format; EPUB, web and text files print as PDF)
// Lay the preview's pages out for print (Print and PDF both use this); returns the page size and a clean-up
function preparePrint() {
  const [w, h] = EX_SIZES[EX.size] || EX_SIZES.A4;
  let st = $('#printPage'); if (!st) { st = document.createElement('style'); st.id = 'printPage'; document.head.append(st); }
  st.textContent = `@page{size:${w}px ${h}px;margin:0}`;
  // print a copy of the pages straight under <body>, so nothing around them can clip or scale them
  $('#printRoot')?.remove();
  const root = document.createElement('div'), copy = $('#exPages').cloneNode(true);
  copy.querySelectorAll('.xout, .xcut').forEach(n => n.remove());   // only the part that goes out, without the bars
  root.id = 'printRoot'; copy.removeAttribute('id'); copy.style.zoom = 1; root.append(copy); document.body.append(root);
  document.body.classList.add('printing');
  return { w, h, done: () => { document.body.classList.remove('printing'); root.remove(); } };
}
function printDoc() {
  if (exv.hidden) showExport();
  if (exFmt()[3] !== 'paged') { EX.fmt = 'pdf'; renderExport(); }
  const p = preparePrint();
  const done = () => { p.done(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 500); }, 60);
}
async function exportPDF(path) {
  const p = preparePrint();
  try {
    await document.fonts.ready;
    await __TAURI__.core.invoke('export_pdf', { path, width: p.w / 96, height: p.h / 96 });
  } finally { p.done(); }
}
$('#exPrint').addEventListener('click', printDoc);

/* ---------- comment shortcuts, start-up ---------- */
document.addEventListener('keydown', e => {
  if (hitKey(e, 'Comment on selection')) { e.preventDefault(); openComposer(); }
  if (hitKey(e, 'Resolve comment') && selected) { e.preventDefault(); const c = comments.find(x => x.id === selected); if (c && mayRemove(c)) { c.resolved = true; selected = null; render(); } }
  if (e.key === 'Escape' && openMenu) { openMenu = null; render(); }
});
// start in the gallery, with the tabs holding the main file
function startApp() {
  initTabs();
  closeFly(); closeFind(); closeModal(); toggleFileMenu(false); hideBib(); hideStats();
  renderTabs();
  const gq = $('#gq'), ph = 'Search projects and files';
  gq.placeholder = ph; gq.setAttribute('aria-label', ph);
  render();
  let back = false; try { back = restoreTabs(); } catch (e) { console.error('reopening the last tabs', e); }
  if (!back) showGallery();
  if (window.BOOT && BOOT.rootMissing) rootMissingAsk(); else cloudFirstRun();
}
// Like a browser: the tabs open when the app closed come back, each where it was scrolled, with the same one in front,
// and the editor or the gallery as you left it. It all happens before the window is first drawn (desktop.js keeps the
// page hidden until the app has laid itself out), so nothing is seen opening. Files that are gone, in the Trash or
// can't be read are left out. (persist.js keeps the session on this computer: DEVICE.)
// each tab's place as you scroll it (not while another view hides the editor, which reads as 0)
doc.addEventListener('scroll', () => { const t = doc.offsetParent && typeof tabOf === 'function' && tabOf(TABS.active); if (t && TABS.onPage === t.id) t.scroll = doc.scrollTop; }, { passive: true });
function restoreTabs() {
  const s = (DEVICE && DEVICE.session) || bootOr('session', null); if (!s || !Array.isArray(s.tabs)) return false;
  const name = id => fileNameOf(id), known = new Set(singleProjects().map(p => p.name));
  const ids = s.tabs.filter((id, i, a) => typeof id === 'string' && a.indexOf(id) === i && (id === 'main' || TABS.cache[id])
    && known.has(name(id)) && !GAL.trash.has(name(id)) && !(BOOT && BOOT.missing && BOOT.missing[id]));
  if (!ids.length) return false;
  const mainT = tabOf('main'), sc = s.scroll || {};
  // the main file is on the page now: it stays in the list until another file takes the page, so its text is kept
  TABS.list = ids.map(id => id === 'main' ? mainT : TABS.cache[id]).filter(Boolean);
  if (!ids.includes('main') && mainT) TABS.list.unshift(mainT);
  TABS.list.forEach(t => { if (sc[t.id] != null) t.scroll = +sc[t.id] || 0; });
  const active = ids.includes(s.active) ? s.active : ids[0];
  // the editor first (a scroll position set while the gallery covers it doesn't hold), then the tab
  if (s.editor) { app.classList.remove('at-gallery'); gallery.hidden = true; setNav('home'); }
  switchTab(active);
  if (!ids.includes('main')) closeTab('main');
  if (s.editor) { render(); doc.scrollTop = tabOf(active)?.scroll || 0; }
  else showGallery();
  renderTabs();
  return true;
}

window.addEventListener('resize', () => { layout(); drawSbarMarks(); });
narrow.addEventListener('change', () => { layout(); drawSbarMarks(); });
page.addEventListener('input', () => { clearTimeout(page._sbT); page._sbT = setTimeout(drawSbarMarks, 300); });
updateWords();
startApp();
EX.font = EX_FONTS[SET.exFont] ? SET.exFont : (EX_FONTS[SET.font] ? SET.font : 'Literata');   // Settings › Export › Font, from the start
applySettings();   // the saved text zoom and reading settings apply from the first file, not only after switching tabs
if (document.fonts) document.fonts.ready.then(() => { layout(); drawSbarMarks(); schedulePages(); });
