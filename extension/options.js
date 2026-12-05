// Settings page: three opt-in switches and the symbol per repository. Everything is stored in chrome.storage.sync.
const SWITCHES = ['statusFavicon', 'repoIcon', 'titleNumber'];
let repoIcons = {};

const firstSymbol = s => { const [g] = new Intl.Segmenter().segment(s.trim()); return g ? g.segment : ''; };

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
    row.append(name, inp);
    return row;
  });
  document.getElementById('repos').replaceChildren(...rows);
}

document.getElementById('repoAdd').onsubmit = async e => {
  e.preventDefault();
  const repo = document.getElementById('addRepo').value.trim().replace(/^https:\/\/github\.com\//, '');
  const sym = firstSymbol(document.getElementById('addSym').value);
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo) || !sym) return;
  await saveIcon(repo, sym);
  e.target.reset();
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
