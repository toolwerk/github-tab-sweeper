// Settings page: three opt-in switches and the symbol per repository. Everything is stored in chrome.storage.sync.
const SWITCHES = ['statusFavicon', 'repoIcon', 'titleNumber'];
let repoIcons = {};

const PICK = ['⭐','🔥','💧','🌿','🌀','⚡','🔷','🔶','🐙','🦊','🐳','🐝','🦉','🐢','🦋','🐞','🌙','☀️','❄️','🌈','🪐','🌵','🍄','🌸',
  '🔴','🟠','🟡','🟢','🔵','🟣','🟤','⚫','🏠','🏢','🏗️','🔧','⚙️','🧩','🔌','🔒','🔑','🛒','💼','🧾','📜','📚','📱','🖥️','🌐','🗺️',
  '🤖','🧪','🧮','🎨','🎧','🎮','🚀','📦','🗄️','✉️','🔍','🔊','🧱','🧊','💻','🐘','✅','⚖️','🔄','🌡️'];
let picker = null;

function closePicker() { picker?.remove(); picker = null; }

// Small grid of symbols under the field; typing your own still works.
function openPicker(input, suggestion) {
  closePicker();
  picker = document.createElement('div'); picker.className = 'picker';
  const add = (sym, label) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = sym; if (label) b.title = label;
    b.onclick = () => { input.value = sym; input.dispatchEvent(new Event('change')); closePicker(); };
    picker.append(b);
  };
  if (suggestion) add(suggestion, 'Suggestion from the name');
  PICK.forEach(s => add(s));
  document.body.append(picker);
  const r = input.getBoundingClientRect(), h = picker.offsetHeight, w = picker.offsetWidth;
  const below = window.innerHeight - r.bottom >= h + 8 || r.top < h + 8;
  picker.style.top = `${(below ? r.bottom + 4 : r.top - h - 4) + window.scrollY}px`;
  picker.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8)) + window.scrollX}px`;

}
document.addEventListener('mousedown', e => { if (picker && !picker.contains(e.target) && !e.target.classList.contains('sym')) closePicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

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
    inp.onfocus = () => openPicker(inp, suggestSymbol(repo));
    row.append(name, inp);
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
addSym.onfocus = () => openPicker(addSym, /^[^/\s]+\/[^/\s]+$/.test(addRepo.value.trim()) ? suggestSymbol(addRepo.value.trim()) : null);

for (const id of SWITCHES) {
  document.getElementById(id).onchange = e => chrome.storage.sync.set({ [id]: e.target.checked });
}

chrome.storage.sync.get({ statusFavicon: false, repoIcon: false, titleNumber: false, repoIcons: {} }).then(v => {
  for (const id of SWITCHES) document.getElementById(id).checked = v[id];
  repoIcons = v.repoIcons;
  renderRepos();
});
