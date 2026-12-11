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
  let octicon = svg ? ([...svg.classList].find(c => /^octicon-/.test(c)) || '') : '';
  // An issue in a project with a status field ("In review") shows that status instead of Open/Closed, with a
  // project icon. The real state is still in the badge's data-status.
  if (!octicon) {
    const badge = document.querySelector('[data-testid="header-state"][data-status], [class*="StateLabel-StateLabel"][data-status]');
    const ds = (badge?.getAttribute('data-status') || '').toLowerCase();
    const skip = /not planned|duplicate/i.test(badge?.textContent || '');
    octicon = { open: 'octicon-issue-opened', closed: skip ? 'octicon-skip' : 'octicon-issue-closed',
      pullopened: 'octicon-git-pull-request', pullmerged: 'octicon-git-merge', pullclosed: 'octicon-git-pull-request-closed',
      pulldraft: 'octicon-git-pull-request-draft' }[ds] || '';
  }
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
  'octicon-duplicate': 'not-planned',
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

// Octicons (MIT, GitHub Inc.), 16px paths.
const OCTICONS = {
  'git-merge': ["M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z"],
  'git-pull-request-closed': ["M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 5.5a.75.75 0 0 1 .75.75v3.378a2.251 2.251 0 1 1-1.5 0V7.25a.75.75 0 0 1 .75-.75Zm-2.03-5.273a.75.75 0 0 1 1.06 0l.97.97.97-.97a.748.748 0 0 1 1.265.332.75.75 0 0 1-.205.729l-.97.97.97.97a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018l-.97-.97-.97.97a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l.97-.97-.97-.97a.75.75 0 0 1 0-1.06ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z"],
  'git-pull-request-draft': ["M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 14a2.25 2.25 0 1 1 0-4.5 2.25 2.25 0 0 1 0 4.5ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM14 7.5a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Zm0-4.25a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Z"],
  'git-pull-request': ["M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"],
  'issue-closed': ["M11.28 6.78a.75.75 0 0 0-1.06-1.06L7.25 8.69 5.78 7.22a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l3.5-3.5Z", "M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0Zm-1.5 0a6.5 6.5 0 1 0-13 0 6.5 6.5 0 0 0 13 0Z"],
  'issue-opened': ["M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z", "M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"],
  'mark-github': ["M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"],
  'skip': ["M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm9.78-2.22-5.5 5.5a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l5.5-5.5a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042Z"],
};

// Symbol per repository: only the one the user picked (storage key repoIcons, "owner/repo" lower case), otherwise none.
function repoSymbol(repo, icons) {
  return (icons || {})[repo.toLowerCase()] || '';
}

// Suggestion for a repository by keywords in its name, or null. Only offered when adding a repository.
const NAME_HINTS = [
  [/security|auth|crypto|vault/, '🔒'], [/plugin|extension|addon/, '🧩'], [/doc|wiki|knowledge|guide/, '📚'],
  [/test|(^|[-_])qa([-_]|$)/, '✅'], [/design|theme|style|css|(^|[-_])ui([-_]|$)/, '🎨'], [/docker|k8s|infra|deploy|devops|server/, '🐳'],
  [/mobile|ios|android|phone/, '📱'], [/shop|store|pay|billing|invoice|rechnung/, '🛒'], [/mail|chat|message|slack/, '✉️'],
  [/(^|[-_])ai([-_]|$)|agent|llm|gpt|claude|ml/, '🤖'], [/data|(^|[-_])db([-_]|$)|sql|postgres|mysql/, '🗄️'],
  [/(^|[-_])api([-_]|$)/, '🔌'], [/tool|cli|util|script/, '🔧'], [/config|dotfiles|setting/, '⚙️'],
  [/map|geo|route/, '🗺️'], [/game|play/, '🎮'], [/build|release|(^|[-_])ci([-_]|$)/, '🏗️'],
  [/web|site|www|frontend|landing/, '🌐'], [/app|service|backend/, '📦'],
];

function suggestSymbol(name) {
  const n = (name.includes('/') ? name.split('/')[1] : name).toLowerCase();
  const hit = n && NAME_HINTS.find(([re]) => re.test(n));
  return hit ? hit[1] : null;
}

// A repository symbol is exactly one emoji. Entries with text (older versions allowed it) are dropped.
const isEmojiSymbol = s => {
  const g = [...new Intl.Segmenter().segment(String(s ?? '').trim())];
  return g.length === 1 && /\p{Extended_Pictographic}/u.test(g[0].segment);
};
const cleanIcons = icons => Object.fromEntries(Object.entries(icons || {}).filter(([, v]) => isEmojiSymbol(v)));

// Tab icon per repository (storage key repoTabIcons, "owner/repo" lower case): a Lucide icon "i:<name>:<colour>" or a
// monogram "m:<one or two characters>:<colour>". Kept apart from repoIcons (the emoji in the title), because older
// versions drop every entry of repoIcons that is not an emoji, also through sync.
// Own colours, each readable on a light (#ffffff) and a dark (#1f1f23) tab strip.
const TAB_COLORS = {
  red: '#e5484d', orange: '#e8710a', amber: '#c08400', lime: '#5f9e1a', green: '#2f9e44', teal: '#0f9b8e',
  cyan: '#1a8fbf', blue: '#3b7ddd', indigo: '#6b63e6', violet: '#9b59d9', pink: '#d6409f', slate: '#7a8494',
};
const MONOGRAM_MAX = 2;

// { kind: 'icon', name, color } or { kind: 'monogram', text, color }, or null for anything else (unknown icon or colour,
// empty or too long monogram, an emoji in it). Such entries are ignored, never deleted: a newer version may know them.
function parseTabIcon(v) {
  if (typeof v !== 'string') return null;
  const first = v.indexOf(':'), last = v.lastIndexOf(':');
  if (first !== 1 || last <= first) return null;
  const kind = v[0], body = v.slice(2, last), color = v.slice(last + 1);
  if (!Object.hasOwn(TAB_COLORS, color)) return null;
  if (kind === 'i') {
    return typeof LUCIDE !== 'undefined' && Object.hasOwn(LUCIDE, body) ? { kind: 'icon', name: body, color } : null;
  }
  if (kind === 'm') {
    const g = [...new Intl.Segmenter().segment(body.trim())].map(s => s.segment);
    // No emoji, spaces or control and direction marks, and at most a few code points per character (no "Zalgo" text).
    // Flags (regional indicators) and keycaps are emoji outside Extended_Pictographic.
    const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3|\uFE0F/u;
    if (!g.length || g.length > MONOGRAM_MAX || g.some(s => emoji.test(s) || /\s|\p{C}/u.test(s) || [...s].length > 3)) return null;
    return { kind: 'monogram', text: g.join(''), color };
  }
  return null;
}

const tabIconValue = spec => spec.kind === 'icon' ? `i:${spec.name}:${spec.color}` : `m:${spec.text}:${spec.color}`;
const tabIconOf = (repo, tabIcons) => parseTabIcon((tabIcons || {})[repo.toLowerCase()]);

const xmlEscape = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The elements of the tab icon on a 24x24 grid as [tag, attributes, children or text].
function tabIconParts(spec) {
  const color = TAB_COLORS[spec.color];
  if (spec.kind === 'icon') {
    return [['g', { fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      LUCIDE[spec.name].n.map(([tag, attrs]) => [tag, attrs])]];
  }
  const size = [...new Intl.Segmenter().segment(spec.text)].length > 1 ? 13.5 : 17;
  return [
    ['rect', { x: 0, y: 0, width: 24, height: 24, rx: 4, fill: color, 'fill-opacity': '.22' }],
    ['text', { x: 12, y: 12.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: color, 'font-weight': 700,
      'font-size': size, 'font-family': 'system-ui, sans-serif' }, spec.text],
  ];
}

const partsToString = parts => parts.map(([tag, attrs, kids]) =>
  `<${tag}${Object.entries(attrs).map(([k, v]) => ` ${k}="${xmlEscape(v)}"`).join('')}>`
  + (Array.isArray(kids) ? partsToString(kids) : kids === undefined ? '' : xmlEscape(kids)) + `</${tag}>`).join('');
const tabIconInner = spec => partsToString(tabIconParts(spec));

// The tab icon as an SVG document (for a data: URL).
function tabIconSvg(spec) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${tabIconInner(spec)}</svg>`;
}

// The tab icon as an <svg> element, built without innerHTML (GitHub pages may enforce Trusted Types).
function tabIconNode(spec) {
  const ns = 'http://www.w3.org/2000/svg';
  const build = ([tag, attrs, kids]) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (Array.isArray(kids)) e.append(...kids.map(build)); else if (kids !== undefined) e.textContent = kids;
    return e;
  };
  return build(['svg', { viewBox: '0 0 24 24', class: 'tabicon' }, tabIconParts(spec)]);
}

// The tab icon with a status symbol (an SVG document, any viewBox) as a badge of 9 of 16 px in the lower right corner.
// The icon is cut out in a circle behind the badge, so the badge stays readable on it.
function tabIconWithBadge(spec, statusSvg) {
  const s = 13.5, at = 24 - s, cx = at + s / 2;
  const badge = statusSvg.replace(/^<svg\b/, `<svg x="${at}" y="${at}" width="${s}" height="${s}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><mask id="cut">`
    + `<rect width="24" height="24" fill="#fff"/><circle cx="${cx}" cy="${cx}" r="${s / 2 + 1.5}" fill="#000"/></mask></defs>`
    + `<g mask="url(#cut)">${tabIconInner(spec)}</g>${badge}</svg>`;
}

// "owner/repo" of any github.com page that belongs to a repository (code, actions, pull request list, ...), else null.
// First path segments that are GitHub's own pages and not an owner are skipped.
const NOT_AN_OWNER = new Set(['settings', 'orgs', 'organizations', 'users', 'notifications', 'marketplace', 'explore', 'topics',
  'sponsors', 'apps', 'features', 'pricing', 'login', 'logout', 'join', 'new', 'issues', 'pulls', 'search', 'codespaces', 'dashboard',
  'account', 'enterprises', 'about', 'collections', 'trending', 'readme', 'security', 'sessions', 'signup', 'customer-stories',
  'contact', 'site', 'git-guides', 'resources', 'solutions', 'team', 'enterprise', 'models', 'copilot', 'watching', 'stars',
  'discussions', 'projects', 'password_reset', 'password_reset_confirmation', 'assets', 'login-callback', 'sponsors']);
function repoOfUrl(url) {
  const m = (url || '').match(/^https:\/\/github\.com\/([^/?#]+)\/([^/?#]+)/);
  return m && !NOT_AN_OWNER.has(m[1].toLowerCase()) ? `${m[1]}/${m[2]}` : null;
}
