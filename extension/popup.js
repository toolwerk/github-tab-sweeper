// Item URL: github.com/<owner>/<repo>/(issues|pull)/<n>
const ITEM_URL = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(issues|pull)\/(\d+)/;

function parseItem(url) {
  const m = (url || '').match(ITEM_URL);
  return m ? { repo: m[1], kind: m[2] === 'pull' ? 'pull' : 'issue', number: Number(m[3]), key: `${m[1]}#${m[3]}` } : null;
}

// Runs inside the GitHub tab. Reads the state octicon in the header badge, the favicon
// (fallback) and the linked items: PRs in an issue's "Development" box, issues in a PR's sidebar.
function readPageState() {
  const icon = [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href).join(' ');
  const svg = document.querySelector(
    '[class*="StateLabel-StateLabel"] svg, span.State svg, [data-testid="header-state"] svg'
  );
  const octicon = svg ? ([...svg.classList].find(c => /^octicon-/.test(c)) || '') : '';
  const isPull = /\/pull\/\d+/.test(location.pathname);
  const sel = isPull
    ? '[data-testid="sticky-sidebar"] a[href*="/issues/"], #partial-discussion-sidebar a[data-hovercard-type="issue"]'
    : '[data-testid="issue-viewer-linked-pr-container"] a[href*="/pull/"], [data-testid="closer-link"][href*="/pull/"], [data-testid="issue-metadata-fixed"] a[href*="/pull/"]';
  const links = [...new Set([...document.querySelectorAll(sel)].map(a => a.href))];
  return { icon, octicon, links };
}

const OCTICON_STATE = {
  'octicon-git-merge': 'merged',
  'octicon-issue-closed': 'closed',
  'octicon-skip': 'not-planned',
  'octicon-git-pull-request-closed': 'pr-closed',
  'octicon-issue-opened': 'open',
  'octicon-git-pull-request': 'open',
  'octicon-git-pull-request-draft': 'draft',
};

// Favicon fill colours, dark and light theme.
const PURPLE = ['#c297ff', '#a371f7', '#8250df', '#8957e5'];
const RED = ['#ff7b72', '#f85149', '#cf222e', '#da3633'];
const GREEN = ['#56d364', '#3fb950', '#1a7f37', '#2da44e', '#238636'];
const GRAY = ['#b1bac4', '#8b949e', '#59636e', '#6e7781', '#848d97'];

function classifyIcon(icon, isPull) {
  const m = decodeURIComponent(icon || '').match(/fill=["']?(#[0-9a-f]{3,8})/i);
  if (!m) return 'unknown';
  const c = m[1].toLowerCase();
  if (PURPLE.includes(c)) return isPull ? 'merged' : 'closed';
  if (RED.includes(c)) return 'pr-closed';
  if (GREEN.includes(c)) return 'open';
  if (GRAY.includes(c)) return isPull ? 'draft' : 'not-planned';
  return 'unknown';
}

const DONE = new Set(['closed', 'not-planned', 'merged', 'pr-closed']);
const STATE_LABEL = {
  closed: 'closed', 'not-planned': 'not planned', merged: 'merged', 'pr-closed': 'closed',
  open: 'open', draft: 'draft', unknown: 'unknown',
};

// Octicons (MIT, GitHub Inc.), 16px paths.
const OCTICONS = {
  'git-merge': ["M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z"],
  'git-pull-request-closed': ["M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 5.5a.75.75 0 0 1 .75.75v3.378a2.251 2.251 0 1 1-1.5 0V7.25a.75.75 0 0 1 .75-.75Zm-2.03-5.273a.75.75 0 0 1 1.06 0l.97.97.97-.97a.748.748 0 0 1 1.265.332.75.75 0 0 1-.205.729l-.97.97.97.97a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018l-.97-.97-.97.97a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l.97-.97-.97-.97a.75.75 0 0 1 0-1.06ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z"],
  'git-pull-request-draft': ["M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 14a2.25 2.25 0 1 1 0-4.5 2.25 2.25 0 0 1 0 4.5ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM14 7.5a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Zm0-4.25a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Z"],
  'git-pull-request': ["M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"],
  'issue-closed': ["M11.28 6.78a.75.75 0 0 0-1.06-1.06L7.25 8.69 5.78 7.22a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l3.5-3.5Z", "M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0Zm-1.5 0a6.5 6.5 0 1 0-13 0 6.5 6.5 0 0 0 13 0Z"],
  'issue-opened': ["M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z", "M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"],
  'skip': ["M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm9.78-2.22-5.5 5.5a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l5.5-5.5a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042Z"],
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
  return t.replace(/^[\p{Extended_Pictographic}️‍\s]+/u, '') || t;
}

async function inspect(tab) {
  let info = { icon: tab.favIconUrl || '', octicon: '', links: [] };
  if (!tab.discarded) {
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPageState });
      if (res?.result) info = { ...res.result, icon: res.result.icon || info.icon };
    } catch (_) { /* not scriptable: favicon only */ }
  }
  const item = parseItem(tab.url);
  const state = OCTICON_STATE[info.octicon] || classifyIcon(info.icon, item.kind === 'pull');
  const links = info.links.map(parseItem).filter(Boolean).map(i => i.key);
  return { ...item, tab, state, links, title: cleanTitle(tab) };
}

// One item per issue/PR; several tabs of the same item are closed together.
async function scan() {
  const tabs = (await chrome.tabs.query({})).filter(t => ITEM_URL.test(t.url || ''));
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

async function render() {
  const list = document.getElementById('list');
  list.replaceChildren(Object.assign(document.createElement('div'), { className: 'muted', textContent: 'Scanning…' }));
  document.getElementById('close').disabled = true;
  current = await scan();
  const groups = buildGroups(current);
  const unknown = [...current.values()].filter(i => i.state === 'unknown');

  list.replaceChildren();
  const repos = new Set(groups.map(g => g.repo));
  let lastRepo = null;
  for (const g of groups) {
    if (repos.size > 1 && g.repo !== lastRepo) {
      list.append(Object.assign(document.createElement('div'), { className: 'repo', textContent: g.repo }));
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
      className: 'muted', textContent: `Nothing to close among ${current.size} GitHub issue and PR tabs.`,
    }));
  }
  const ubox = document.getElementById('unknownBox');
  ubox.hidden = !unknown.length;
  document.getElementById('unknown').replaceChildren(...unknown.map(i => itemEl(i, false)));
  update();
}

function selectedTabs() {
  const keys = [...document.querySelectorAll('#list input[data-key]:checked')].map(c => c.dataset.key);
  return keys.flatMap(k => current.get(k).tabs.map(t => t.id));
}

function update() {
  const n = selectedTabs().length;
  const btn = document.getElementById('close');
  btn.textContent = `Close ${n} tab${n === 1 ? '' : 's'}`;
  btn.disabled = n === 0;
  renderSummary();
}

// Header: "8 of 11 done" plus a count per state with its icon.
function renderSummary() {
  const items = [...current.values()];
  const done = items.filter(i => DONE.has(i.state));
  document.getElementById('count').textContent = items.length ? `${done.length} of ${items.length} done` : '';
  const order = [
    ['closed', 'issue', 'closed'], ['not-planned', 'issue', 'not planned'],
    ['merged', 'pull', 'merged'], ['pr-closed', 'pull', 'PR closed'],
  ];
  const chips = order.map(([state, kind, label]) => {
    const n = done.filter(i => i.state === state).length;
    if (!n) return null;
    const c = document.createElement('span'); c.className = 'chip';
    c.append(stateIcon(state, kind), `${n} ${label}`);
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
  await chrome.tabs.remove(selectedTabs());
  render();
};

document.getElementById('rescan').onclick = async () => {
  document.getElementById('list').textContent = 'Reloading tabs…';
  const tabs = (await chrome.tabs.query({})).filter(t => ITEM_URL.test(t.url || ''));
  await Promise.all(tabs.map(t => { const p = waitLoaded(t.id); chrome.tabs.reload(t.id); return p; }));
  render();
};

render();
