// Settings page: the opt-in switches, each with a small example, and the tab icon and symbol per repository.
// Everything is stored in chrome.storage.sync.
const SWITCHES = ['statusFavicon', 'projectIcon', 'repoIcon', 'titleNumber', 'pageButton'];
let repoIcons = {};
let repoTabIcons = {};
const validTabIcons = () => Object.keys(repoTabIcons).filter(k => parseTabIcon(repoTabIcons[k]));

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


// chrome.storage.sync allows 8 KB per key. When a save fails, the reason shows under the form.
async function store(values) {
  try {
    await chrome.storage.sync.set(values);
  } catch (e) {
    addMsg.className = 'hint err';
    addMsg.textContent = `Could not save: ${e.message || e}`;
    throw e;
  }
}
async function saveIcon(repo, sym) {
  const key = repo.toLowerCase();
  if (sym) repoIcons[key] = sym; else delete repoIcons[key];
  await store({ repoIcons });
}
async function saveTabIcon(repo, value) {
  const key = repo.toLowerCase();
  if (value) repoTabIcons[key] = value; else delete repoTabIcons[key];
  await store({ repoTabIcons });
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
  const keys = [...new Set([...Object.keys(repoIcons), ...validTabIcons()])];
  const mine = keys.map(k => open.find(r => r.toLowerCase() === k) || k);
  const auto = open.filter(r => !keys.includes(r.toLowerCase()));
  const byName = (a, b) => a.localeCompare(b);

  const row = repo => {
    const key = repo.toLowerCase(), own = repoIcons[key] || '', tabIcon = tabIconOf(repo, repoTabIcons);
    const el = document.createElement('div'); el.className = 'reporow'; el.dataset.repo = repo.toLowerCase();
    const name = Object.assign(document.createElement('span'), { className: 'name', textContent: repo });
    if (repo.toLowerCase() === currentRepo) {
      el.classList.add('current');
      name.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: 'current tab' }));
    }
    const pick = (anchor, startTab) => SymbolPicker.open(anchor, async sym => { await saveIcon(repo, sym); renderRepos(); }, suggest(repo), {
      startTab, onRemove: own ? async () => { await saveIcon(repo, ''); renderRepos(); } : null,
      tabIcon: repoTabIcons[key], onPickTabIcon: async v => { await saveTabIcon(repo, v); renderRepos(); },
      onRemoveTabIcon: async () => { await saveTabIcon(repo, ''); renderRepos(); },
    });
    const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'emojibtn tabbtn' + (tabIcon ? '' : ' auto');
    if (tabIcon) tbtn.append(tabIconNode(tabIcon)); else tbtn.textContent = '—';
    tbtn.title = 'Choose a tab icon'; tbtn.onclick = () => pick(tbtn, tabIcon?.kind === 'monogram' ? 'monogram' : 'icons');
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'emojibtn' + (own ? '' : ' auto');
    btn.textContent = own || '🙂'; btn.title = 'Choose a symbol for the title';
    btn.onclick = () => pick(btn, 'emoji');
    const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '✕';
    del.title = 'Remove the tab icon and the symbol'; del.style.visibility = own || tabIcon ? 'visible' : 'hidden';
    del.onclick = async () => { await saveIcon(repo, ''); await saveTabIcon(repo, ''); renderRepos(); };
    el.append(name, tbtn, btn, del);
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
  parts.push(group('Your icons and symbols', mine.length ? '' : 'None yet. Click the — or 🙂 of a repository below, or use the form, to choose one.',
    mine.sort(byName).map(r => row(r))));
  if (auto.length) {
    parts.push(group('Open in a tab, nothing chosen yet',
      'These are listed only because a tab of them is open, so you can give them a tab icon or symbol. Without one, their tabs stay as they are.',
      auto.sort(byName).map(r => row(r))));
  }
  showRepoDemo();
  document.getElementById('repos').replaceChildren(...parts);
  markMatch();
  if (SymbolPicker.anchor && !SymbolPicker.anchor.isConnected) SymbolPicker.close();
}

// Adding a repository that is not open in a tab. The button stays off until the name is valid.
const addRepo = document.getElementById('addRepo'), addPick = document.getElementById('addPick'), addBtn = document.getElementById('addBtn');
const addMsg = document.getElementById('addMsg');
let addChoice = null; // emoji chosen in the form
let addTabChoice = null; // tab icon chosen in the form
const repoName = () => addRepo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
const validRepo = r => /^[^/\s]+\/[^/\s]+$/.test(r);
// A repository that already has a symbol is marked in the list, and the button replaces its symbol ("Update").
const existingIcon = () => validRepo(repoName()) ? repoIcons[repoName().toLowerCase()] || '' : '';
const existingTabIcon = () => validRepo(repoName()) && parseTabIcon(repoTabIcons[repoName().toLowerCase()])
  ? repoTabIcons[repoName().toLowerCase()] : '';
function markMatch() {
  const key = existingIcon() || existingTabIcon() ? repoName().toLowerCase() : null;
  for (const el of document.querySelectorAll('.reporow')) el.classList.toggle('match', el.dataset.repo === key);
}
// The symbol the button would save: your choice, else the one the repository already has, else a suggestion from the name.
// The suggestion only counts while there is no tab icon (chosen or stored), so a tab icon alone does not add an emoji too.
const addSymbol = () => validRepo(repoName())
  ? (addChoice || existingIcon() || (addTabChoice || existingTabIcon() ? null : suggest(repoName()))) : null;
// The tab icon the button would save: your choice, else the one the repository already has.
const addTabIcon = () => validRepo(repoName()) ? (addTabChoice || existingTabIcon()) : null;
// Something to save: an emoji or a tab icon that differs from what the repository has.
const addChanges = () => {
  const sym = addSymbol(), tab = addTabIcon();
  return { sym: sym && sym !== existingIcon() ? sym : null, tab: tab && tab !== existingTabIcon() ? tab : null };
};
function updateAdd() {
  const r = repoName(), ok = validRepo(r), had = existingIcon(), hadTab = existingTabIcon(), sym = addSymbol();
  const { sym: newSym, tab: newTab } = addChanges();
  addBtn.disabled = !ok || (!newSym && !newTab);
  addBtn.textContent = had || hadTab ? 'Update' : 'Add';
  addMsg.className = 'hint' + (r && !ok ? ' err' : '');
  addMsg.textContent = r && !ok ? 'Enter the repository as owner/repo, for example toolwerk/github-tab-sweeper.'
    : had || hadTab ? 'This repository already has a tab icon or symbol. Choose another one with the button and click Update to replace it.'
    : ok && !sym && !addTabIcon() ? 'No suggestion for this name. Choose a tab icon or symbol with the 🙂 button.' : '';
  markMatch();
  const tabSpec = parseTabIcon(addTabIcon());
  addPick.replaceChildren(...(tabSpec ? [tabIconNode(tabSpec)] : []), ...(sym || !tabSpec ? [sym || '🙂'] : []));
  addPick.classList.toggle('auto', !addChoice && !addTabChoice);
}
addRepo.oninput = updateAdd;
addPick.onclick = () => SymbolPicker.open(addPick, sym => { addChoice = sym; updateAdd(); }, validRepo(repoName()) ? suggest(repoName()) : null, {
  tabIcon: addTabIcon() || undefined, onPickTabIcon: v => { addTabChoice = v; updateAdd(); },
  onRemoveTabIcon: addTabChoice ? () => { addTabChoice = null; updateAdd(); } : null,
});

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = repoName();
  if (!validRepo(repo)) return;
  const { sym, tab } = addChanges();
  if (!sym && !tab) return;
  try {
    if (sym) await saveIcon(repo, sym);
    if (tab) await saveTabIcon(repo, tab);
  } catch (_) { return; } // the reason shows under the form
  addChoice = null; addTabChoice = null; e.target.reset(); updateAdd(); renderRepos();
};
updateAdd();

// A small "without / with" example under every switch. Schematic, built from the same octicons and colours the
// extension uses. The "with" row is dimmed while the switch is off.
const svgIcon = (paths, color) =>
  `<svg viewBox="0 0 16 16" fill="${color}">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;
const oct = (name, color) => svgIcon(OCTICONS[name], color);
// GitHub's own tab icon, as the "without" rows show it.
const GITHUB_ICON = oct('mark-github', 'currentColor');
// The project status icons as GitHub draws them in the header badge (Todo, In progress), in the colour favicon.js derives.
const PROJECT_COLOR = 'hsl(124, 50%, 65%)';
const TODO_ICON = oct('issue-opened', PROJECT_COLOR);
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

const demoBox = (id, without, withIt) => {
  const demo = document.createElement('div');
  demo.className = 'demo off'; demo.id = id + 'Demo';
  demo.innerHTML = `<div class="row without"><span class="lbl">Without</span>${without}</div>`
    + `<div class="row with"><span class="lbl">With</span>${withIt}</div>`;
  return demo;
};
for (const [id, [without, withIt]] of Object.entries(DEMOS)) document.getElementById(id).closest('label').after(demoBox(id, without, withIt));

// The tab icon: an example repository with a Lucide icon. The "with" row is the one that applies as soon as a
// repository has a tab icon. Built from our own data only.
const DEMO_ICON = { kind: 'icon', name: 'plug', color: 'orange' };
const DEMO_SVG = tabIconSvg(DEMO_ICON);
const repoDemo = demoBox('repoIcons', tab(GITHUB_ICON, 'acme/web'), tab(DEMO_SVG, 'acme/web'));
document.getElementById('repos').before(repoDemo);
const showRepoDemo = () => repoDemo.classList.toggle('off', !validTabIcons().length);

// Issue and PR pages: one row per mode, the chosen one normal, the other dimmed.
const ISSUE_SVG = oct('issue-opened', GREEN[0]), PR_SVG = oct('git-merge', PURPLE[0]);
const badged = state => tabIconWithBadge(DEMO_ICON, state.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const MODE_TABS = {
  status: [DEMO_SVG, ISSUE_SVG, PR_SVG],
  badge: [DEMO_SVG, badged(ISSUE_SVG), badged(PR_SVG)],
};
const modeDemo = document.createElement('div'); modeDemo.className = 'demo';
modeDemo.innerHTML = Object.entries(MODE_TABS).map(([mode, icons]) =>
  `<div class="row" data-mode="${mode}"><span class="lbl">${mode === 'status' ? 'Status symbol' : 'With status badge'}</span>`
  + icons.map((icon, i) => tab(icon, ['Code', 'Issue #42', 'PR #57'][i], 'tiny')).join('') + '</div>').join('');
const modeBox = document.getElementById('tabIconModeBox');
modeBox.querySelector('.hint').before(modeDemo);
// The mode only matters while the status icon is on, so it is hidden otherwise. The stored value stays.
function showMode(mode) {
  if (mode) for (const r of modeBox.querySelectorAll('input')) r.checked = r.value === mode;
  const chosen = modeBox.querySelector('input:checked')?.value || 'status';
  for (const r of modeDemo.querySelectorAll('.row')) r.classList.toggle('dim', r.dataset.mode !== chosen);
  modeBox.hidden = !document.getElementById('statusFavicon').checked;
}
for (const r of modeBox.querySelectorAll('input')) r.onchange = () => { chrome.storage.sync.set({ tabIconMode: r.value }); showMode(); };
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
  document.getElementById(id).onchange = e => { chrome.storage.sync.set({ [id]: e.target.checked }); showDemo(id); lockProject(); showMode(); };
}
lockProject(); // locked until the stored settings say otherwise

chrome.storage.sync.get({ statusFavicon: false, projectIcon: false, repoIcon: false, titleNumber: false, pageButton: false,
  repoIcons: {}, repoTabIcons: {}, tabIconMode: 'status' }).then(async v => {
  for (const id of SWITCHES) { document.getElementById(id).checked = v[id]; showDemo(id); }
  lockProject();
  showMode(v.tabIconMode === 'badge' ? 'badge' : 'status');
  repoTabIcons = v.repoTabIcons || {}; // entries this version does not know stay untouched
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
  if (c.repoTabIcons) { repoTabIcons = c.repoTabIcons.newValue || {}; renderRepos(); updateAdd(); }
  for (const id of SWITCHES) if (c[id]) { document.getElementById(id).checked = c[id].newValue === true; showDemo(id); }
  if (c.statusFavicon) { lockProject(); showMode(); }
  if (c.tabIconMode) showMode(c.tabIconMode.newValue === 'badge' ? 'badge' : 'status');
});
