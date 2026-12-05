// Settings page: three opt-in switches and the symbol per repository. Everything is stored in chrome.storage.sync.
const SWITCHES = ['statusFavicon', 'repoIcon', 'titleNumber'];
let repoIcons = {};

// Symbols with search words (English and German), for the picker.
const PICK = [
  ['⭐','star stern favorite favorit'],['🔥','fire flame feuer hot'],['💧','water drop wasser tropfen'],['🌿','leaf plant blatt pflanze green grün'],
  ['🌀','cyclone spiral wirbel'],['⚡','lightning bolt blitz energy strom'],['🔷','diamond blue blau'],['🔶','diamond orange'],
  ['🐙','octopus krake github'],['🦊','fox fuchs'],['🐳','whale docker wal container'],['🐝','bee biene'],['🦉','owl eule'],['🐢','turtle schildkröte'],
  ['🦋','butterfly schmetterling'],['🐞','bug beetle käfer ladybug fehler'],['🌙','moon mond night nacht'],['☀️','sun sonne'],['❄️','snow schnee ice eis'],
  ['🌈','rainbow regenbogen'],['🪐','planet saturn'],['🌵','cactus kaktus'],['🍄','mushroom pilz'],['🌸','flower blume blossom blüte'],
  ['🔴','red circle rot'],['🟠','orange circle'],['🟡','yellow circle gelb'],['🟢','green circle grün'],['🔵','blue circle blau'],['🟣','purple circle lila'],
  ['🟤','brown circle braun'],['⚫','black circle schwarz'],['🏠','home house haus'],['🏢','office building büro gebäude firma'],['🏗️','construction build bau'],
  ['🔧','wrench tool werkzeug schraubenschlüssel'],['🛠️','tools werkzeuge hammer wrench'],['🔨','hammer'],['🪛','screwdriver schraubendreher'],['🧰','toolbox werkzeugkasten'],
  ['⚙️','gear settings config zahnrad einstellungen'],['🧩','puzzle plugin extension baustein'],['🔌','plug api stecker'],['🔒','lock security schloss sicher'],
  ['🔑','key schlüssel auth'],['🛡️','shield schild security'],['🛒','cart shop warenkorb einkauf'],['💼','briefcase business aktentasche'],['🧾','receipt invoice rechnung beleg'],
  ['📜','scroll certificate urkunde ausweis'],['📚','books docs wiki bücher dokumentation'],['📝','memo note notiz'],['📁','folder ordner'],['📌','pin pinned merken'],
  ['🏷️','label tag'],['📊','chart statistik diagramm'],['📈','growth wachstum chart'],['📱','phone mobile handy app'],['🖥️','desktop computer monitor server'],
  ['💻','laptop code computer'],['🌐','globe web internet welt'],['🌍','earth world erde'],['🗺️','map karte geo'],['🤖','robot ai agent roboter ki'],
  ['🧪','test tube prototype labor versuch'],['🧮','abacus calculation berechnung rechnen'],['🎨','art design palette farbe'],['🎧','headphones support kopfhörer'],
  ['🎮','game spiel controller'],['🚀','rocket launch release start'],['📦','package paket box'],['🗄️','cabinet database datenbank archiv'],['✉️','mail letter brief'],
  ['🔔','bell notification glocke'],['🔍','search magnifier lupe suche find'],['🔊','speaker sound lautsprecher ton'],['🧱','brick bausteine wall'],['🧊','ice cube würfel 3d'],
  ['🐘','elephant elefant php laravel'],['✅','check done test erledigt haken'],['⚖️','scales law compliance recht waage'],['🔄','refresh update sync aktualisieren'],
  ['🌡️','thermometer heizung temperatur'],['🧹','broom sweep clean besen fegen aufräumen kehren'],['🗑️','trash wastebasket bin delete papierkorb müll löschen'],
  ['🎯','target goal ziel'],['💡','idea bulb idee glühbirne'],['🕒','clock time uhr zeit'],['🚦','traffic light ampel'],['☕','coffee kaffee'],['🍎','apple apfel'],
  ['🐍','snake python schlange'],['🦀','crab rust krabbe'],['🐧','penguin linux pinguin'],['🦄','unicorn einhorn'],['👀','eyes review augen'],['🧠','brain gehirn'],
];
let picker = null;

function closePicker() { picker?.remove(); picker = null; }

// Grid of symbols under the field with a search box; typing your own symbol into the field still works.
function openPicker(input, suggestion) {
  closePicker();
  picker = document.createElement('div'); picker.className = 'picker'; picker.owner = input;
  const search = document.createElement('input'); search.type = 'text'; search.placeholder = 'Search symbols: broom, mail, haus …';
  const grid = document.createElement('div'); grid.className = 'grid';
  picker.append(search, grid);
  const pick = sym => { input.value = sym; input.dispatchEvent(new Event('change')); closePicker(); };
  // Under the field, or above it when there is no room; called again after every search so there is no gap.
  const place = () => {
    const r = input.getBoundingClientRect(), h = picker.offsetHeight, w = picker.offsetWidth;
    const below = window.innerHeight - r.bottom >= 250 || r.top < 250;
    picker.style.top = `${(below ? r.bottom + 4 : r.top - h - 4) + window.scrollY}px`;
    picker.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8)) + window.scrollX}px`;
  };
  const fill = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const list = PICK.filter(([, k]) => words.every(w => k.includes(w))).map(([s]) => s);
    if (suggestion && !words.length) list.unshift(suggestion);
    grid.replaceChildren(...list.map((s, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = s;
      if (suggestion && !words.length && i === 0) b.title = 'Suggestion from the name';
      b.onclick = () => pick(s);
      return b;
    }));
    if (!list.length) grid.textContent = 'No match. Enter keeps your text.';
    if (picker.isConnected) place();
  };
  search.oninput = fill;
  picker.setQuery = q => { search.value = q; fill(); }; // typing in the field filters the grid
  search.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); grid.querySelector('button')?.click(); } };
  document.body.append(picker);
  fill();
}
document.addEventListener('mousedown', e => { if (picker && !picker.contains(e.target) && !e.target.classList.contains('sym')) closePicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

// A symbol is an emoji, a short text or both ("🧹", "TS", "🧹TS"): the first four characters, so it fits in a narrow tab.
const firstSymbol = s => [...new Intl.Segmenter().segment(s.trim())].slice(0, 4).map(g => g.segment).join('');

async function saveIcon(repo, sym) {
  const key = repo.toLowerCase();
  if (sym) repoIcons[key] = sym; else delete repoIcons[key];
  await chrome.storage.sync.set({ repoIcons });
}

async function renderRepos() {
  const open = (await itemTabs()).map(t => parseItem(t.url).repo);
  const shown = new Map();
  for (const r of [...open, ...Object.keys(repoIcons)]) if (!shown.has(r.toLowerCase())) shown.set(r.toLowerCase(), r);
  const rows = [...shown.values()].sort((a, b) => a.localeCompare(b)).map(repo => {
    const row = document.createElement('div'); row.className = 'reporow';
    const name = document.createElement('span'); name.className = 'name'; name.textContent = repo;
    const inp = document.createElement('input'); inp.type = 'text'; inp.className = 'sym';
    inp.value = repoIcons[repo.toLowerCase()] || ''; inp.placeholder = autoSymbol(repo);
    inp.onchange = async () => { inp.value = firstSymbol(inp.value); await saveIcon(repo, inp.value); };
    inp.onfocus = () => { openPicker(inp, suggestSymbol(repo)); inp.select(); }; // typing replaces the old symbol
    const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '✕';
    del.title = 'Remove, back to the automatic symbol'; del.style.visibility = repoIcons[repo.toLowerCase()] ? 'visible' : 'hidden';
    del.onclick = async () => { await saveIcon(repo, ''); renderRepos(); };
    inp.oninput = () => { del.style.visibility = inp.value.trim() ? 'visible' : 'hidden'; if (picker?.owner === inp) picker.setQuery(inp.value); };
    inp.onkeydown = e => { if (e.key === 'Enter') closePicker(); };
    row.append(name, inp, del);
    return row;
  });
  document.getElementById('repos').replaceChildren(...rows);
}

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = document.getElementById('addRepo').value.trim().replace(/^https:\/\/github\.com\//, '');
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) return;
  const sym = firstSymbol(document.getElementById('addSym').value) || suggestSymbol(repo) || autoSymbol(repo);
  await saveIcon(repo, sym);
  e.target.reset();
  showHint();
  renderRepos();
};

const addRepo = document.getElementById('addRepo'), addSym = document.getElementById('addSym');
const showHint = () => {
  const r = addRepo.value.trim().replace(/^https:\/\/github\.com\//, '');
  addSym.placeholder = /^[^/\s]+\/[^/\s]+$/.test(r) ? (suggestSymbol(r) || autoSymbol(r)) : '🙂';
};
addRepo.oninput = showHint;
addSym.oninput = () => { if (picker?.owner === addSym) picker.setQuery(addSym.value); };
addSym.onkeydown = e => { if (e.key === 'Enter') closePicker(); };
addSym.onfocus = () => { addSym.select(); openPicker(addSym, /^[^/\s]+\/[^/\s]+$/.test(addRepo.value.trim()) ? suggestSymbol(addRepo.value.trim()) : null); };

for (const id of SWITCHES) {
  document.getElementById(id).onchange = e => chrome.storage.sync.set({ [id]: e.target.checked });
}

chrome.storage.sync.get({ statusFavicon: false, repoIcon: false, titleNumber: false, repoIcons: {} }).then(v => {
  for (const id of SWITCHES) document.getElementById(id).checked = v[id];
  repoIcons = v.repoIcons;
  renderRepos();
});
