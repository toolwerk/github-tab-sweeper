// Shared by popup.js and background.js: finding GitHub issue/PR tabs and reading their state.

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

// Reads one tab: state from the page (octicon), falling back to the favicon colour.
async function detect(tab) {
  let info = { icon: tab.favIconUrl || '', octicon: '', links: [] };
  if (!tab.discarded && tab.status === 'complete') {
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPageState });
      if (res?.result) info = { ...res.result, icon: res.result.icon || info.icon };
    } catch (_) { /* not scriptable: favicon only */ }
  }
  const item = parseItem(tab.url);
  const state = OCTICON_STATE[info.octicon] || classifyIcon(info.icon, item.kind === 'pull');
  const links = info.links.map(parseItem).filter(Boolean).map(i => i.key);
  return { ...item, state, links };
}

async function itemTabs() {
  return (await chrome.tabs.query({})).filter(t => ITEM_URL.test(t.url || ''));
}
