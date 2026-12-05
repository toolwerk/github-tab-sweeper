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
const segs = s => [...new Intl.Segmenter().segment(s)].map(g => g.segment);
const isEmoji = g => /\p{Extended_Pictographic}/u.test(g);

let picker = null;
function closePicker() { picker?.remove(); picker = null; }

// Picker under a button: search box and a grid. Paste or type any emoji into the search box to use one that is not in the grid.
function openPicker(anchor, onPick, suggestion) {
  const same = picker?.anchor === anchor;
  closePicker();
  if (same) return; // second click on the button closes it
  picker = document.createElement('div'); picker.className = 'picker'; picker.anchor = anchor;
  const search = document.createElement('input'); search.type = 'text'; search.placeholder = 'Search, or paste any emoji';
  const grid = document.createElement('div'); grid.className = 'grid';
  picker.append(search, grid);
  const pick = sym => { closePicker(); onPick(sym); };
  // Under the button, or above it when there is no room; called again after every search so there is no gap.
  const place = () => {
    const r = anchor.getBoundingClientRect(), h = picker.offsetHeight, w = picker.offsetWidth;
    const below = window.innerHeight - r.bottom >= 250 || r.top < 250;
    picker.style.top = `${(below ? r.bottom + 4 : r.top - h - 4) + window.scrollY}px`;
    picker.style.left = `${Math.max(8, Math.min(r.right - w, document.documentElement.clientWidth - w - 8)) + window.scrollX}px`;
  };
  const fill = () => {
    const q = segs(search.value);
    const typed = [...new Set(q.filter(isEmoji))]; // emoji the user pasted or typed
    const words = q.filter(g => !isEmoji(g)).join('').toLowerCase().split(/\s+/).filter(Boolean);
    const found = PICK.filter(([, k]) => words.every(w => k.includes(w))).map(([s]) => s);
    const list = [...typed, ...(suggestion && !q.length ? [suggestion] : []), ...found.filter(s => !typed.includes(s))];
    grid.replaceChildren(...list.map(s => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = s;
      if (s === suggestion && !q.length) b.title = 'Suggestion from the name';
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

// Repositories of the open tabs plus those with an entry. A repository without an entry shows its automatic symbol, dimmed.
async function renderRepos() {
  const open = (await itemTabs()).map(t => parseItem(t.url).repo);
  const shown = new Map();
  for (const r of [...open, ...Object.keys(repoIcons)]) if (!shown.has(r.toLowerCase())) shown.set(r.toLowerCase(), r);
  const rows = [...shown.values()].sort((a, b) => a.localeCompare(b)).map(repo => {
    const own = repoIcons[repo.toLowerCase()];
    const row = document.createElement('div'); row.className = 'reporow';
    const name = document.createElement('span'); name.className = 'name'; name.textContent = repo;
    if (!own) name.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: 'automatic' }));
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'emojibtn' + (own ? '' : ' auto');
    btn.textContent = own || autoSymbol(repo); btn.title = 'Choose a symbol';
    btn.onclick = () => openPicker(btn, async sym => { await saveIcon(repo, sym); renderRepos(); }, suggestSymbol(repo));
    const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '✕';
    del.title = 'Remove, back to the automatic symbol'; del.style.visibility = own ? 'visible' : 'hidden';
    del.onclick = async () => { await saveIcon(repo, ''); renderRepos(); };
    row.append(name, btn, del);
    return row;
  });
  document.getElementById('repos').replaceChildren(...rows);
}

// Adding a repository that is not open in a tab. The button stays off until the name is valid.
const addRepo = document.getElementById('addRepo'), addPick = document.getElementById('addPick'), addBtn = document.getElementById('addBtn');
const addMsg = document.getElementById('addMsg');
let addChoice = null;
const repoName = () => addRepo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
const validRepo = r => /^[^/\s]+\/[^/\s]+$/.test(r);
function updateAdd() {
  const r = repoName(), ok = validRepo(r);
  addBtn.disabled = !ok;
  addMsg.textContent = r && !ok ? 'Enter the repository as owner/repo, for example toolwerk/github-tab-sweeper.' : '';
  addPick.textContent = addChoice || (ok ? (suggestSymbol(r) || autoSymbol(r)) : '🙂');
  addPick.classList.toggle('auto', !addChoice);
}
addRepo.oninput = updateAdd;
addPick.onclick = () => openPicker(addPick, sym => { addChoice = sym; updateAdd(); }, validRepo(repoName()) ? suggestSymbol(repoName()) : null);

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = repoName();
  if (!validRepo(repo)) return;
  await saveIcon(repo, addChoice || suggestSymbol(repo) || autoSymbol(repo));
  addChoice = null; e.target.reset(); updateAdd(); renderRepos();
};
updateAdd();

for (const id of SWITCHES) {
  document.getElementById(id).onchange = e => chrome.storage.sync.set({ [id]: e.target.checked });
}

chrome.storage.sync.get({ statusFavicon: false, repoIcon: false, titleNumber: false, repoIcons: {} }).then(async v => {
  for (const id of SWITCHES) document.getElementById(id).checked = v[id];
  repoIcons = cleanIcons(v.repoIcons); // older versions allowed text
  if (Object.keys(repoIcons).length !== Object.keys(v.repoIcons).length) await chrome.storage.sync.set({ repoIcons });
  renderRepos();
});
