const STATE_LABEL = {
  closed: 'closed', 'not-planned': 'not planned', merged: 'merged', 'pr-closed': 'closed',
  open: 'open', draft: 'draft', unknown: 'unknown',
};

function stateIcon(state, kind) {
  const name = {
    closed: 'issue-closed', 'not-planned': 'skip', merged: 'git-merge', 'pr-closed': 'git-pull-request-closed',
    draft: 'git-pull-request-draft', open: kind === 'pull' ? 'git-pull-request' : 'issue-opened',
  }[state] || (kind === 'pull' ? 'git-pull-request' : 'issue-opened');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('class', `icon ${state}`);
  for (const d of OCTICONS[name]) {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); svg.append(p);
  }
  return svg;
}

// "🌀 Title by user · Pull Request #12 · owner/repo" -> "Title"
function cleanTitle(tab) {
  let t = tab.title || tab.url;
  const m = t.match(/^(.*?)(?: by [^·]+)? · (?:Issue|Pull Request) #\d+ · \S+$/);
  if (m) t = m[1];
  return t.replace(/^[\p{Extended_Pictographic}️‍\s]+/u, '').replace(/^#\d+\s+/, '') || t;
}

async function inspect(tab) {
  return { ...(await detect(tab)), tab, title: cleanTitle(tab) };
}

// One item per issue/PR; several tabs of the same item are closed together.
async function scan() {
  const tabs = await itemTabs();
  const results = await Promise.all(tabs.map(inspect));
  const items = new Map();
  for (const r of results) {
    const it = items.get(r.key);
    if (!it) { items.set(r.key, { ...r, tabs: [r.tab], links: new Set(r.links) }); continue; }
    it.tabs.push(r.tab);
    r.links.forEach(l => it.links.add(l));
    if (it.state === 'unknown') it.state = r.state;
  }
  return items;
}

// Groups linked items (both directions) and keeps only groups with something to close.
// Each group: [{ item, children: [item] }], issues first with their PRs below.
function buildGroups(items) {
  const adj = new Map([...items.keys()].map(k => [k, new Set()]));
  for (const it of items.values()) {
    for (const l of it.links) {
      if (items.has(l) && l !== it.key) { adj.get(it.key).add(l); adj.get(l).add(it.key); }
    }
  }
  const seen = new Set(), groups = [];
  for (const start of items.keys()) {
    if (seen.has(start)) continue;
    const comp = [], stack = [start];
    seen.add(start);
    while (stack.length) {
      const k = stack.pop(); comp.push(items.get(k));
      for (const n of adj.get(k)) if (!seen.has(n)) { seen.add(n); stack.push(n); }
    }
    if (!comp.some(i => DONE.has(i.state))) continue;
    const byNum = (a, b) => a.number - b.number;
    const issues = comp.filter(i => i.kind === 'issue').sort(byNum);
    const pulls = comp.filter(i => i.kind === 'pull').sort(byNum);
    const placed = new Set(), rows = [];
    for (const is of issues) {
      const children = pulls.filter(p => !placed.has(p.key) && adj.get(is.key).has(p.key));
      children.forEach(p => placed.add(p.key));
      rows.push({ item: is, children });
    }
    pulls.filter(p => !placed.has(p.key)).forEach(p => rows.push({ item: p, children: [] }));
    groups.push({ repo: comp[0].repo, rows, first: Math.min(...comp.map(i => i.number)) });
  }
  return groups.sort((a, b) => a.repo.localeCompare(b.repo) || b.first - a.first);
}

function itemEl(it, child) {
  const done = DONE.has(it.state);
  const el = document.createElement('label');
  el.className = `item${child ? ' child' : ''}${done ? '' : ' keep'}`;
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  if (done) { cb.checked = true; cb.dataset.key = it.key; } else { cb.disabled = true; cb.style.visibility = 'hidden'; }
  const text = document.createElement('div'); text.className = 'text';
  const title = document.createElement('div'); title.className = 'title'; title.textContent = it.title;
  const meta = document.createElement('div'); meta.className = 'meta';
  const extra = it.tabs.length > 1 ? ` · ${it.tabs.length} tabs` : '';
  meta.textContent = `#${it.number} · ${STATE_LABEL[it.state]}${done ? '' : ' · stays open'}${extra}`;
  text.append(title, meta);
  el.title = it.tabs[0].url;
  el.append(cb, stateIcon(it.state, it.kind), text);
  return el;
}

let current = new Map();

// While tabs are scanned or reloaded the old numbers would be wrong: clear count and chips, lock the buttons.
// render() fills everything in again when it is done.
function busy(text) {
  document.getElementById('list').replaceChildren(Object.assign(document.createElement('div'), { className: 'muted', textContent: text }));
  document.getElementById('count').textContent = text;
  document.getElementById('summary').hidden = true;
  document.getElementById('unknownBox').hidden = true;
  document.getElementById('closeNote').hidden = true;
  document.getElementById('closeNote').textContent = '';
  document.getElementById('close').textContent = 'Close';
  document.getElementById('close').disabled = true;
  document.getElementById('rescan').disabled = true;
}

async function render() {
  const list = document.getElementById('list');
  busy('Scanning…');
  current = await scan();
  const { repoTabIcons = {} } = await chrome.storage.sync.get({ repoTabIcons: {} });
  const groups = buildGroups(current);
  const unknown = [...current.values()].filter(i => i.state === 'unknown');

  list.replaceChildren();
  const repos = new Set(groups.map(g => g.repo));
  let lastRepo = null;
  for (const g of groups) {
    if (repos.size > 1 && g.repo !== lastRepo) {
      const head = Object.assign(document.createElement('div'), { className: 'repo', textContent: g.repo });
      const tabIcon = tabIconOf(g.repo, repoTabIcons);
      if (tabIcon) head.prepend(tabIconNode(tabIcon));
      list.append(head);
      lastRepo = g.repo;
    }
    const box = document.createElement('div'); box.className = 'group';
    for (const row of g.rows) {
      const parent = itemEl(row.item, false);
      box.append(parent);
      const kids = row.children.map(c => itemEl(c, true));
      kids.forEach(k => box.append(k));
      const pcb = parent.querySelector('input');
      if (!pcb.disabled && kids.length) {
        pcb.addEventListener('change', () => kids.forEach(k => {
          const c = k.querySelector('input'); if (!c.disabled) c.checked = pcb.checked;
        }));
      }
    }
    list.append(box);
  }
  if (!groups.length) {
    list.append(Object.assign(document.createElement('div'), {
      className: 'muted', textContent: 'No completed issues or PRs to close.',
    }));
  }
  const ubox = document.getElementById('unknownBox');
  ubox.hidden = !unknown.length;
  document.getElementById('unknown').replaceChildren(...unknown.map(i => itemEl(i, false)));
  document.getElementById('rescan').disabled = false;
  update();
}

function selectedItems() {
  return [...document.querySelectorAll('#list input[data-key]:checked')].map(c => current.get(c.dataset.key));
}

function itemLabel(items) {
  if (items.length !== 1) return 'issues and PRs';
  return items[0].kind === 'issue' ? 'issue' : 'PR';
}

function update() {
  const items = selectedItems();
  const n = items.reduce((total, item) => total + item.tabs.length, 0);
  const btn = document.getElementById('close');
  btn.textContent = `Close ${n} tab${n === 1 ? '' : 's'}`;
  btn.disabled = n === 0;
  const note = document.getElementById('closeNote');
  note.hidden = n === items.length;
  note.textContent = note.hidden ? '' : `${n} open tabs for ${items.length} selected ${itemLabel(items)}.`;
  renderSummary();
}

// The header and chips count each issue or PR once.
function renderSummary() {
  const items = [...current.values()];
  const done = items.filter(i => DONE.has(i.state));
  document.getElementById('count').textContent = items.length ? `${done.length} of ${items.length} ${itemLabel(items)} done` : '';
  const order = [
    ['closed', 'issue', 'closed'], ['not-planned', 'issue', 'not planned'],
    ['merged', 'pull', 'merged'], ['pr-closed', 'pull', 'PR closed'],
  ];
  // A chip also switches its kind on or off in the list: all checked -> uncheck them, otherwise check them all.
  const boxesOf = state => [...document.querySelectorAll('#list input[data-key]')].filter(cb => current.get(cb.dataset.key)?.state === state);
  const chips = order.map(([state, kind, label]) => {
    const n = done.filter(i => i.state === state).length;
    if (!n) return null;
    const boxes = boxesOf(state), on = boxes.filter(cb => cb.checked).length;
    const c = document.createElement('button'); c.type = 'button';
    c.className = `chip${on === 0 ? ' off' : on < boxes.length ? ' some' : ''}`;
    c.setAttribute('aria-pressed', on > 0);
    c.title = on === boxes.length ? `Deselect all ${label}` : `Select all ${label}`;
    c.append(stateIcon(state, kind), on > 0 && on < boxes.length ? `${on} of ${n} ${label}` : `${n} ${label}`);
    c.onclick = () => { const all = on === boxes.length; boxes.forEach(cb => { cb.checked = !all; }); update(); };
    return c;
  }).filter(Boolean);
  const box = document.getElementById('summary');
  box.replaceChildren(...chips);
  box.hidden = !chips.length;
}

function waitLoaded(tabId) {
  return new Promise(resolve => {
    const done = () => { chrome.tabs.onUpdated.removeListener(fn); clearTimeout(t); resolve(); };
    const fn = (id, info) => { if (id === tabId && info.status === 'complete') setTimeout(done, 800); };
    const t = setTimeout(done, 15000);
    chrome.tabs.onUpdated.addListener(fn);
  });
}

document.getElementById('list').addEventListener('change', update);

document.getElementById('close').onclick = async () => {
  await chrome.tabs.remove(selectedItems().flatMap(item => item.tabs.map(tab => tab.id)));
  render();
};

document.getElementById('rescan').onclick = async () => {
  busy('Reloading tabs…');
  const tabs = await itemTabs();
  await Promise.all(tabs.map(t => { const p = waitLoaded(t.id); chrome.tabs.reload(t.id); return p; }));
  render();
};

// Opens the settings with the repository of the tab you came from, so its row is highlighted there.
document.getElementById('settings').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const repo = repoOfUrl(tab?.url);
  const base = chrome.runtime.getURL('options.html');
  const url = repo ? `${base}#${encodeURIComponent(repo)}` : base;
  const [existing] = await chrome.tabs.query({ url: `${base}*` });
  if (existing) {
    await chrome.tabs.update(existing.id, { url, active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url });
  }
  window.close();
};

// "This repository": the symbol of the tab you came from, changeable right here without opening the settings.
async function initHere() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const repo = repoOfUrl(tab?.url);
  if (!repo) return;
  const key = repo.toLowerCase();
  const box = document.getElementById('here'), btn = document.getElementById('hbtn'), del = document.getElementById('hdel');
  const note = document.getElementById('hnote');
  let { repoIcons = {}, repoTabIcons = {}, repoIcon = false } =
    await chrome.storage.sync.get({ repoIcons: {}, repoTabIcons: {}, repoIcon: false });
  // The button shows the tab icon and the emoji side by side, whichever there are.
  const show = () => {
    const own = repoIcons[key], tabIcon = tabIconOf(repo, repoTabIcons);
    btn.replaceChildren(...(tabIcon ? [tabIconNode(tabIcon)] : []), ...(own || !tabIcon ? [own || '🙂'] : []));
    btn.classList.toggle('none', !own && !tabIcon);
    del.style.visibility = own || tabIcon ? 'visible' : 'hidden';
    note.hidden = repoIcon || (!own && !!tabIcon); // the note is about the emoji in the title
  };
  // Each change reads the stored value first, not the one from an older copy of this popup.
  const save = async sym => {
    ({ repoIcons = {} } = await chrome.storage.sync.get({ repoIcons: {} }));
    if (sym) repoIcons[key] = sym; else delete repoIcons[key];
    await chrome.storage.sync.set({ repoIcons });
    show();
  };
  const saveTabIcon = async value => {
    ({ repoTabIcons = {} } = await chrome.storage.sync.get({ repoTabIcons: {} }));
    if (value) repoTabIcons[key] = value; else delete repoTabIcons[key];
    await chrome.storage.sync.set({ repoTabIcons });
    show();
  };
  document.getElementById('hrepo').textContent = repo;
  btn.onclick = () => {
    document.body.style.minHeight = '440px'; // room for the picker with its tabs, colours and grid
    SymbolPicker.open(btn, save, suggest(repo), {
      onClose: () => { document.body.style.minHeight = ''; },
      onRemove: repoIcons[key] ? () => save('') : null,
      tabIcon: repoTabIcons[key], onPickTabIcon: saveTabIcon, onRemoveTabIcon: () => saveTabIcon(''),
    });
  };
  del.onclick = async () => { await save(''); await saveTabIcon(''); };
  box.hidden = false;
  show();
}
initHere();

render();
