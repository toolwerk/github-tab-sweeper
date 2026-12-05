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
// The symbol field is a plain text field: type an emoji, a short text or both (up to four characters).
// The 🙂 button next to it opens the picker; picking an emoji replaces the emoji in the field and keeps the typed text.
const segs = s => [...new Intl.Segmenter().segment(s)].map(g => g.segment);
const limit = s => segs(s.trim()).slice(0, 4).join('');
const withEmoji = (value, emoji) => limit(emoji + segs(value).filter(g => !/\p{Extended_Pictographic}/u.test(g)).join(''));

let picker = null;
function closePicker() { picker?.remove(); picker = null; }

function openPicker(anchor, input, suggestion) {
  const same = picker?.anchor === anchor;
  closePicker();
  if (same) return; // second click on the button closes it
  picker = document.createElement('div'); picker.className = 'picker'; picker.anchor = anchor;
  const search = document.createElement('input'); search.type = 'text'; search.placeholder = 'Search symbols: broom, mail, haus …';
  const grid = document.createElement('div'); grid.className = 'grid';
  picker.append(search, grid);
  const pick = sym => { input.value = withEmoji(input.value, sym); input.dispatchEvent(new Event('change')); closePicker(); };
  // Under the button, or above it when there is no room; called again after every search so there is no gap.
  const place = () => {
    const r = anchor.getBoundingClientRect(), h = picker.offsetHeight, w = picker.offsetWidth;
    const below = window.innerHeight - r.bottom >= 250 || r.top < 250;
    picker.style.top = `${(below ? r.bottom + 4 : r.top - h - 4) + window.scrollY}px`;
    picker.style.left = `${Math.max(8, Math.min(r.right - w, document.documentElement.clientWidth - w - 8)) + window.scrollX}px`;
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
    if (!list.length) grid.textContent = 'No match.';
    if (picker.isConnected) place();
  };
  search.oninput = fill;
  search.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); grid.querySelector('button')?.click(); } };
  document.body.append(picker);
  fill();
  search.focus();
}
document.addEventListener('mousedown', e => { if (picker && !picker.contains(e.target) && e.target !== picker.anchor) closePicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

async function saveIcon(repo, sym) {
  const key = repo.toLowerCase();
  if (sym) repoIcons[key] = sym; else delete repoIcons[key];
  await chrome.storage.sync.set({ repoIcons });
}

function pickButton() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pickbtn'; b.textContent = '🙂';
  b.title = 'Choose a symbol';
  return b;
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
    const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '✕';
    del.title = 'Remove, back to the automatic symbol'; del.style.visibility = inp.value ? 'visible' : 'hidden';
    inp.onchange = async () => {
      inp.value = limit(inp.value); await saveIcon(repo, inp.value);
      del.style.visibility = inp.value ? 'visible' : 'hidden';
    };
    del.onclick = async () => { await saveIcon(repo, ''); renderRepos(); };
    const pb = pickButton();
    pb.onclick = () => openPicker(pb, inp, suggestSymbol(repo));
    row.append(name, inp, pb, del);
    return row;
  });
  document.getElementById('repos').replaceChildren(...rows);
}

const addRepo = document.getElementById('addRepo'), addSym = document.getElementById('addSym'), addPick = document.getElementById('addPick');
const repoName = () => addRepo.value.trim().replace(/^https:\/\/github\.com\//, '');
const validRepo = r => /^[^/\s]+\/[^/\s]+$/.test(r);
const showHint = () => { addSym.placeholder = validRepo(repoName()) ? (suggestSymbol(repoName()) || autoSymbol(repoName())) : 'Symbol'; };
addRepo.oninput = showHint;
addSym.onchange = () => { addSym.value = limit(addSym.value); };
addPick.onclick = () => openPicker(addPick, addSym, validRepo(repoName()) ? suggestSymbol(repoName()) : null);

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = repoName();
  if (!validRepo(repo)) return;
  await saveIcon(repo, limit(addSym.value) || suggestSymbol(repo) || autoSymbol(repo));
  e.target.reset();
  showHint();
  renderRepos();
};

for (const id of SWITCHES) {
  document.getElementById(id).onchange = e => chrome.storage.sync.set({ [id]: e.target.checked });
}

chrome.storage.sync.get({ statusFavicon: false, repoIcon: false, titleNumber: false, repoIcons: {} }).then(v => {
  for (const id of SWITCHES) document.getElementById(id).checked = v[id];
  repoIcons = v.repoIcons;
  renderRepos();
});
