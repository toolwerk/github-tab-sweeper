// Settings page: the opt-in switches, each with a small example, and the symbol per repository. Everything is stored in chrome.storage.sync.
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
    const el = document.createElement('div'); el.className = 'reporow'; el.dataset.repo = repo.toLowerCase();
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
  markMatch();
  if (SymbolPicker.anchor && !SymbolPicker.anchor.isConnected) SymbolPicker.close();
}

// Adding a repository that is not open in a tab. The button stays off until the name is valid.
const addRepo = document.getElementById('addRepo'), addPick = document.getElementById('addPick'), addBtn = document.getElementById('addBtn');
const addMsg = document.getElementById('addMsg');
let addChoice = null;
const repoName = () => addRepo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
const validRepo = r => /^[^/\s]+\/[^/\s]+$/.test(r);
// A repository that already has a symbol is marked in the list, and the button replaces its symbol ("Update").
const existingIcon = () => validRepo(repoName()) ? repoIcons[repoName().toLowerCase()] || '' : '';
function markMatch() {
  const key = existingIcon() ? repoName().toLowerCase() : null;
  for (const el of document.querySelectorAll('.reporow')) el.classList.toggle('match', el.dataset.repo === key);
}
// The symbol the button would save: your choice, else the one the repository already has, else a suggestion from the name.
const addSymbol = () => validRepo(repoName()) ? (addChoice || existingIcon() || suggest(repoName())) : null;
function updateAdd() {
  const r = repoName(), ok = validRepo(r), had = existingIcon(), sym = addSymbol();
  addBtn.disabled = !ok || !sym || sym === had;
  addBtn.textContent = had ? 'Update' : 'Add';
  addMsg.className = 'hint' + (r && !ok ? ' err' : '');
  addMsg.textContent = r && !ok ? 'Enter the repository as owner/repo, for example toolwerk/github-tab-sweeper.'
    : had ? `This repository already has the symbol ${had}. Choose another one with the button and click Update to replace it.`
    : ok && !sym ? 'No suggestion for this name. Choose a symbol with the 🙂 button.' : '';
  markMatch();
  addPick.textContent = sym || '🙂';
  addPick.classList.toggle('auto', !addChoice);
}
addRepo.oninput = updateAdd;
addPick.onclick = () => SymbolPicker.open(addPick, sym => { addChoice = sym; updateAdd(); }, validRepo(repoName()) ? suggest(repoName()) : null);

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = repoName();
  if (!validRepo(repo)) return;
  const sym = addSymbol();
  if (!sym || sym === existingIcon()) return;
  await saveIcon(repo, sym);
  addChoice = null; e.target.reset(); updateAdd(); renderRepos();
};
updateAdd();

// A small "without / with" example under every switch. Schematic, built from the same octicons and colours the
// extension uses. The "with" row is dimmed while the switch is off.
const svgIcon = (paths, color) =>
  `<svg viewBox="0 0 16 16" fill="${color}">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;
const oct = (name, color) => svgIcon(OCTICONS[name], color);
// GitHub's own tab icon, as the "without" rows show it.
const GITHUB_ICON = svgIcon(['M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656'], 'currentColor');
// The project status icons as GitHub draws them in the header badge (Todo, In progress), in the colour favicon.js derives.
const PROJECT_COLOR = 'hsl(124, 50%, 65%)';
const TODO_ICON = svgIcon(['M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z', 'M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z'], PROJECT_COLOR);
const PROGRESS_ICON = svgIcon(['M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0M1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0', 'M8 3a5 5 0 0 1 5 5 .75.75 0 0 1-1.5 0A3.5 3.5 0 0 0 8 4.5.75.75 0 0 1 8 3'], PROJECT_COLOR);
const PROJECT_TABS = [['No project', null], ['Todo', TODO_ICON], ['In progress', PROGRESS_ICON]];
const TITLE = 'Fix login error on the settings page · Issue #42 · acme/web';
const PR_TITLE = 'Add dark mode · Pull Request #57 · acme/web';
const tab = (icon, title, cls = '') => `<div class="tab ${cls}">${icon}<span>${title}</span></div>`;
const page = button => `<div class="page"><i></i>${button ? '<b>🌀</b>' : ''}</div>`;

const DEMOS = {
  statusFavicon: [tab(GITHUB_ICON, TITLE) + tab(GITHUB_ICON, PR_TITLE),
    tab(oct('issue-opened', GREEN[0]), TITLE) + tab(oct('git-merge', PURPLE[0]), PR_TITLE)],
  projectIcon: [PROJECT_TABS.map(([title]) => tab(oct('issue-opened', GREEN[0]), title, 'small')).join(''),
    PROJECT_TABS.map(([title, icon]) => tab(icon || oct('issue-opened', GREEN[0]), title, 'small')).join('')],
  repoIcon: [tab(GITHUB_ICON, TITLE), tab(GITHUB_ICON, '🌀 ' + TITLE)],
  titleNumber: [tab(GITHUB_ICON, TITLE), tab(GITHUB_ICON, '#42 ' + TITLE)],
  pageButton: [page(false), page(true)],
};

for (const [id, [without, withIt]] of Object.entries(DEMOS)) {
  const demo = document.createElement('div');
  demo.className = 'demo off'; demo.id = id + 'Demo';
  demo.innerHTML = `<div class="row without"><span class="lbl">Without</span>${without}</div>`
    + `<div class="row with"><span class="lbl">With</span>${withIt}</div>`;
  document.getElementById(id).closest('label').after(demo);
}
const showDemo = id => document.getElementById(id + 'Demo').classList.toggle('off', !document.getElementById(id).checked);
// The project status replaces the status icon, so it only works while that one is on. Its stored value stays.
function lockProject() {
  const project = document.getElementById('projectIcon');
  project.disabled = !document.getElementById('statusFavicon').checked;
  project.closest('label').classList.toggle('locked', project.disabled);
  project.closest('label').title = project.disabled ? 'Turn on "Status icon in the tab" first' : '';
  document.getElementById('projectIconDemo').classList.toggle('locked', project.disabled);
}

for (const id of SWITCHES) {
  document.getElementById(id).onchange = e => { chrome.storage.sync.set({ [id]: e.target.checked }); showDemo(id); lockProject(); };
}
lockProject(); // locked until the stored settings say otherwise

chrome.storage.sync.get({ statusFavicon: false, projectIcon: false, repoIcon: false, titleNumber: false, pageButton: false, repoIcons: {} }).then(async v => {
  for (const id of SWITCHES) { document.getElementById(id).checked = v[id]; showDemo(id); }
  lockProject();
  repoIcons = cleanIcons(v.repoIcons); // older versions allowed text
  if (Object.keys(repoIcons).length !== Object.keys(v.repoIcons).length) await chrome.storage.sync.set({ repoIcons });
  updateAdd(); // the browser may have restored a repository into the form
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
  if (c.repoIcons) { repoIcons = cleanIcons(c.repoIcons.newValue); renderRepos(); updateAdd(); }
  for (const id of SWITCHES) if (c[id]) { document.getElementById(id).checked = c[id].newValue === true; showDemo(id); }
  if (c.statusFavicon) lockProject();
});
