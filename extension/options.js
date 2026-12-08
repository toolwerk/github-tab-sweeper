// Settings page: three opt-in switches and the symbol per repository. Everything is stored in chrome.storage.sync.
const SWITCHES = ['statusFavicon', 'projectIcon', 'repoIcon', 'titleNumber', 'pageButton'];
let repoIcons = {};

const segs = s => [...new Intl.Segmenter().segment(s)].map(g => g.segment);
const isEmoji = g => /\p{Extended_Pictographic}/u.test(g);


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
    btn.onclick = () => SymbolPicker.open(btn, async sym => { await saveIcon(repo, sym); renderRepos(); }, suggest(repo));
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
  if (SymbolPicker.anchor && !SymbolPicker.anchor.isConnected) SymbolPicker.close();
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
addPick.onclick = () => SymbolPicker.open(addPick, sym => { addChoice = sym; updateAdd(); }, validRepo(repoName()) ? suggest(repoName()) : null);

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

chrome.storage.sync.get({ statusFavicon: false, projectIcon: false, repoIcon: false, titleNumber: false, pageButton: false, repoIcons: {} }).then(async v => {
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
