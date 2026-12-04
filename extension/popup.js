const ITEM_URL = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(issues|pull)\/\d+/;

// Read state from the page itself. The state badge carries an octicon per state; its
// text is unreliable (issues in a project show the project status, e.g. "Done").
// GitHub also sets a data: SVG favicon whose fill colour encodes the state.
function readPageState() {
  const icon = [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href).join(' ');
  const svg = document.querySelector(
    '[class*="StateLabel-StateLabel"] svg, span.State svg, [data-testid="header-state"] svg'
  );
  const octicon = svg ? ([...svg.classList].find(c => /^octicon-/.test(c)) || '') : '';
  return { icon, octicon };
}

const OCTICON_STATE = {
  'octicon-git-merge': 'merged',
  'octicon-issue-closed': 'closed',
  'octicon-skip': 'not-planned',
  'octicon-git-pull-request-closed': 'pr-closed',
  'octicon-issue-opened': 'open',
  'octicon-git-pull-request': 'open',
  'octicon-git-pull-request-draft': 'open',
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
  if (GRAY.includes(c)) return isPull ? 'open' : 'not-planned'; // draft PR vs. not-planned issue
  return 'unknown';
}

function classify({ octicon, icon }, url) {
  return OCTICON_STATE[octicon] || classifyIcon(icon, /\/pull\//.test(url));
}

async function inspect(tab) {
  let info = { icon: tab.favIconUrl || '', octicon: '' };
  if (!tab.discarded) {
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPageState });
      if (res?.result) info = { icon: res.result.icon || info.icon, octicon: res.result.octicon };
    } catch (_) { /* tab not scriptable, fall back to favIconUrl */ }
  }
  return { tab, state: classify(info, tab.url), ...info };
}

async function scan() {
  const tabs = (await chrome.tabs.query({})).filter(t => ITEM_URL.test(t.url || ''));
  return Promise.all(tabs.map(inspect));
}

function waitLoaded(tabId) {
  return new Promise(resolve => {
    const done = () => { chrome.tabs.onUpdated.removeListener(fn); clearTimeout(t); resolve(); };
    const fn = (id, info) => { if (id === tabId && info.status === 'complete') setTimeout(done, 800); };
    const t = setTimeout(done, 15000);
    chrome.tabs.onUpdated.addListener(fn);
  });
}

const STATE_LABEL = {
  closed: 'closed', 'not-planned': 'not planned', 'pr-closed': 'closed', merged: 'merged', unknown: 'unknown',
};

// "Title by user · Pull Request #12 · owner/repo" -> { text: "#12 Title", repo: "owner/repo" }
function splitTitle(tab) {
  const m = (tab.title || '').match(/^(.*?)(?: by [^·]+)? · (?:Issue|Pull Request) #(\d+) · (\S+)$/);
  return m ? { text: `#${m[2]} ${m[1]}`, repo: m[3] } : { text: tab.title || tab.url, repo: '' };
}

function row(r, withBox) {
  const div = document.createElement('label');
  div.className = 'row';
  if (withBox) {
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = true; cb.value = r.tab.id;
    div.append(cb);
  }
  const st = document.createElement('span'); st.className = `state ${r.state}`; st.textContent = STATE_LABEL[r.state];
  const { text, repo } = splitTitle(r.tab);
  const title = document.createElement('span'); title.className = 'title'; title.textContent = text;
  if (repo) { const rp = document.createElement('small'); rp.textContent = repo; title.append(rp); }
  title.title = `${r.tab.url}\nocticon: ${r.octicon || '–'}`;
  div.append(st, title);
  return div;
}

async function render() {
  const list = document.getElementById('list');
  const closeBtn = document.getElementById('close');
  list.textContent = 'Scanning…'; closeBtn.disabled = true;
  const results = await scan();
  const done = results.filter(r => r.state !== 'open' && r.state !== 'unknown');
  const unknown = results.filter(r => r.state === 'unknown');

  list.replaceChildren();
  if (!done.length) list.textContent = `No closed or merged items among ${results.length} GitHub tabs.`;
  done.forEach(r => list.append(row(r, true)));

  const ubox = document.getElementById('unknownBox');
  ubox.hidden = !unknown.length;
  document.getElementById('unknown').replaceChildren(...unknown.map(r => row(r, false)));

  const update = () => {
    const n = list.querySelectorAll('input:checked').length;
    closeBtn.textContent = `Close ${n} tab${n === 1 ? '' : 's'}`;
    closeBtn.disabled = n === 0;
  };
  list.onchange = update; update();
}

document.getElementById('close').onclick = async () => {
  const ids = [...document.querySelectorAll('#list input:checked')].map(c => Number(c.value));
  await chrome.tabs.remove(ids);
  render();
};

document.getElementById('rescan').onclick = async () => {
  document.getElementById('list').textContent = 'Reloading tabs…';
  const tabs = (await chrome.tabs.query({})).filter(t => ITEM_URL.test(t.url || ''));
  await Promise.all(tabs.map(t => { const p = waitLoaded(t.id); chrome.tabs.reload(t.id); return p; }));
  render();
};

render();
