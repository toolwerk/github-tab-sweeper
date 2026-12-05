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
  ['🏷️','label tag'],['📊','chart statistik diagramm report bericht'],['📈','growth wachstum chart'],['📱','phone mobile handy app'],['🖥️','desktop computer monitor server'],
  ['💻','laptop code computer'],['🌐','globe web internet welt'],['🌍','earth world erde'],['🗺️','map karte geo'],['🤖','robot ai agent roboter ki'],
  ['🧪','test tube prototype labor versuch'],['🧮','abacus calculation berechnung rechnen'],['🎨','art design palette farbe'],['🎧','headphones support kopfhörer'],
  ['🎮','game spiel controller'],['🚀','rocket launch release start'],['📦','package paket box'],['🗄️','cabinet database datenbank archiv'],['✉️','mail letter brief'],
  ['🔔','bell notification glocke alarm'],['🔍','search magnifier lupe suche find'],['🔊','speaker sound lautsprecher ton'],['🧱','brick bausteine wall'],['🧊','ice cube würfel 3d'],
  ['🐘','elephant elefant php laravel'],['✅','check done test erledigt haken'],['⚖️','scales law compliance recht waage'],['🔄','refresh update sync aktualisieren'],
  ['🌡️','thermometer heizung temperatur'],['🧹','broom sweep clean besen fegen aufräumen kehren'],['🗑️','trash wastebasket bin delete papierkorb müll löschen'],
  ['🎯','target goal ziel'],['💡','idea bulb idee glühbirne'],['🕒','clock time uhr zeit'],['🚦','traffic light ampel'],['☕','coffee kaffee'],['🍎','apple apfel'],
  ['🐍','snake python schlange'],['🦀','crab rust krabbe'],['🐧','penguin linux pinguin'],['🦄','unicorn einhorn'],['👀','eyes review augen'],['🧠','brain gehirn'],
  ['📅','calendar kalender termin date datum'],['⏰','alarm clock wecker timer'],['💰','money geld finance finanzen'],
  ['👥','team users people leute kunden customer'],['🛰️','satellite satellit gps'],['🏥','hospital health gesundheit'],
];
const segs = s => [...new Intl.Segmenter().segment(s)].map(g => g.segment);
const isEmoji = g => /\p{Extended_Pictographic}/u.test(g);

// Suggestion for a repository: the name rules from shared.js, then the search words of the picker
// (words of three letters or more, "alarm" finds 🔔). null when nothing fits.
function suggest(repo) {
  const bySuffix = suggestSymbol(repo);
  if (bySuffix) return bySuffix;
  const tokens = repo.split('/')[1].toLowerCase().split(/[^a-zäöüß0-9]+/).filter(t => t.length >= 3);
  for (const t of tokens) {
    const hit = PICK.find(([, k]) => k.split(' ').some(w => w === t || w.startsWith(t)));
    if (hit) return hit[0];
  }
  return null;
}

// The popup opens this page with #owner%2Frepo: that repository is the tab you came from, so its row is marked.
let currentRepo = null;
const readHash = () => { try { currentRepo = decodeURIComponent(location.hash.slice(1)).toLowerCase() || null; } catch { currentRepo = null; } };
function showCurrent(block = 'center') {
  renderRepos().then(() => document.querySelector('.reporow.current')?.scrollIntoView({ block, behavior: 'smooth' }));
}
readHash();
window.addEventListener('hashchange', () => { readHash(); showCurrent(); });

// The marked row follows you: switching to another GitHub tab (or navigating in it) marks that repository.
// Without a #repo in the address, the GitHub tab you used last is the starting point.
function setCurrent(repo) {
  const r = repo?.toLowerCase();
  if (!r || r === currentRepo) return;
  currentRepo = r;
  showCurrent('nearest');
}
async function startCurrent() {
  if (currentRepo) return;
  const tabs = (await chrome.tabs.query({ url: 'https://github.com/*' })).filter(t => repoOfUrl(t.url));
  tabs.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
  if (tabs[0]) currentRepo = repoOfUrl(tabs[0].url).toLowerCase();
}
chrome.tabs.onActivated.addListener(async ({ tabId }) => { try { setCurrent(repoOfUrl((await chrome.tabs.get(tabId)).url)); } catch (_) {} });
chrome.tabs.onUpdated.addListener((id, info, tab) => { if (tab.active && info.url) setCurrent(repoOfUrl(tab.url)); });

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

// Two groups: the repositories with a symbol of your own, and the ones that only appear because a tab is open
// (they get the automatic symbol, dimmed). Removing an entry moves a repository from the first group to the second
// as long as a tab of it is open.
// Every repository with a github.com tab open, not only issues and pull requests.
async function openRepos() {
  const repos = (await chrome.tabs.query({ url: 'https://github.com/*' })).map(t => repoOfUrl(t.url)).filter(Boolean);
  return [...new Map(repos.map(r => [r.toLowerCase(), r])).values()];
}

async function renderRepos() {
  const open = await openRepos();
  const mine = Object.keys(repoIcons).map(k => open.find(r => r.toLowerCase() === k) || k);
  const auto = open.filter(r => !repoIcons[r.toLowerCase()]);
  const byName = (a, b) => a.localeCompare(b);

  const row = (repo, own) => {
    const el = document.createElement('div'); el.className = 'reporow';
    const name = Object.assign(document.createElement('span'), { className: 'name', textContent: repo });
    if (repo.toLowerCase() === currentRepo) {
      el.classList.add('current');
      name.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: 'current tab' }));
    }
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'emojibtn' + (own ? '' : ' auto');
    btn.textContent = own || '🙂'; btn.title = 'Choose a symbol';
    btn.onclick = () => openPicker(btn, async sym => { await saveIcon(repo, sym); renderRepos(); }, suggest(repo));
    const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '✕';
    del.title = 'Remove this symbol'; del.style.visibility = own ? 'visible' : 'hidden';
    del.onclick = async () => { await saveIcon(repo, ''); renderRepos(); };
    el.append(name, btn, del);
    return el;
  };
  const group = (title, note, rows) => {
    const g = document.createElement('div');
    g.append(Object.assign(document.createElement('h3'), { className: 'subhead', textContent: title }));
    if (note) g.append(Object.assign(document.createElement('p'), { className: 'hint', textContent: note }));
    g.append(...rows);
    return g;
  };

  const parts = [];
  parts.push(group('Your symbols', mine.length ? '' : 'None yet. Click the 🙂 of a repository below, or use the form, to choose one.',
    mine.sort(byName).map(r => row(r, repoIcons[r.toLowerCase()]))));
  if (auto.length) {
    parts.push(group('Open in a tab, no symbol yet',
      'These are listed only because a tab of them is open, so you can give them a symbol. Without one, their tab titles stay as they are.',
      auto.sort(byName).map(r => row(r, ''))));
  }
  document.getElementById('repos').replaceChildren(...parts);
  if (picker && !picker.anchor.isConnected) closePicker();
}

// Adding a repository that is not open in a tab. The button stays off until the name is valid.
const addRepo = document.getElementById('addRepo'), addPick = document.getElementById('addPick'), addBtn = document.getElementById('addBtn');
const addMsg = document.getElementById('addMsg');
let addChoice = null;
const repoName = () => addRepo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
const validRepo = r => /^[^/\s]+\/[^/\s]+$/.test(r);
function updateAdd() {
  const r = repoName(), ok = validRepo(r), sym = ok ? (addChoice || suggest(r)) : null;
  addBtn.disabled = !ok || !sym;
  addMsg.className = 'hint' + (r && !ok ? ' err' : '');
  addMsg.textContent = r && !ok ? 'Enter the repository as owner/repo, for example toolwerk/github-tab-sweeper.'
    : ok && !sym ? 'No suggestion for this name. Choose a symbol with the 🙂 button.' : '';
  addPick.textContent = sym || '🙂';
  addPick.classList.toggle('auto', !addChoice);
}
addRepo.oninput = updateAdd;
addPick.onclick = () => openPicker(addPick, sym => { addChoice = sym; updateAdd(); }, validRepo(repoName()) ? suggest(repoName()) : null);

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = repoName();
  if (!validRepo(repo)) return;
  const sym = addChoice || suggest(repo);
  if (!sym) return;
  await saveIcon(repo, sym);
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
  await startCurrent();
  showCurrent();
});

// The list follows the tabs: new, changed and closed tabs update it, without flicker when the repositories stay the same.
let lastOpen = '';
let refreshTimer = null;
function refreshOpen() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(async () => {
    const sig = (await openRepos()).map(r => r.toLowerCase()).sort().join('|');
    if (sig !== lastOpen) { lastOpen = sig; renderRepos(); }
  }, 300);
}
chrome.tabs.onCreated.addListener(refreshOpen);
chrome.tabs.onRemoved.addListener(refreshOpen);
chrome.tabs.onUpdated.addListener((id, info) => { if (info.url || info.status === 'complete') refreshOpen(); });
// Changes made elsewhere (another settings tab, another profile through sync) show up here too.
chrome.storage.onChanged.addListener(c => {
  if (c.repoIcons) { repoIcons = cleanIcons(c.repoIcons.newValue); renderRepos(); }
  for (const id of SWITCHES) if (c[id]) document.getElementById(id).checked = c[id].newValue === true;
});
