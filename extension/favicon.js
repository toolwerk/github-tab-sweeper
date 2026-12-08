// Content script on github.com: replaces the tab icon of issue and PR pages with the state octicon in a
// bright colour, so the state stays readable in narrow tab strips. Needs shared.js (OCTICONS, OCTICON_STATE).

const FAVICON_ID = 'tab-sweeper-favicon';
const FAVICON_COLOR = {
  open: '#56d364', draft: '#b1bac4', merged: '#c297ff', closed: '#c297ff', 'not-planned': '#b1bac4', 'pr-closed': '#ff7b72',
};
const STATE_ICON = {
  closed: 'issue-closed', 'not-planned': 'skip', merged: 'git-merge', 'pr-closed': 'git-pull-request-closed',
  draft: 'git-pull-request-draft',
};

let enabled = false; // opt-in, see options page
let projectIcon = false; // opt-in: show the project status of an open issue instead of its state
let hidden = null; // the page's own icon links, kept while ours is shown

function ourLink() { return document.getElementById(FAVICON_ID); }

function restore() {
  ourLink()?.remove();
  (hidden || []).forEach(l => document.head.appendChild(l));
  hidden = null;
}

function show(href) {
  let link = ourLink();
  if (link && link.href === href) return;
  if (!hidden) hidden = [...document.head.querySelectorAll('link[rel~="icon"]')].filter(l => l.id !== FAVICON_ID);
  hidden.forEach(l => l.remove());
  if (!link) { link = document.createElement('link'); link.id = FAVICON_ID; link.rel = 'icon'; }
  link.href = href;
  document.head.appendChild(link);
}

// An open issue in a project shows its project status (Todo, In progress, ...) in the header badge, with its own
// icon and colour. Redraws that icon in a brighter colour of the same hue, or null if there is none.
function projectSvg() {
  const badge = document.querySelector('[data-testid="header-state"][data-status="open"]');
  const icon = badge?.querySelector('svg[class*="statusLabelIcon"]');
  if (!icon || !icon.children.length || /^open$/i.test(badge.textContent.trim())) return null;
  let color = '#56d364';
  const m = getComputedStyle(badge).backgroundColor.match(/\d+(\.\d+)?/g);
  if (m && m.length >= 3 && (m[3] === undefined || Number(m[3]) > 0.5)) {
    const [r, g, b] = m.slice(0, 3).map(n => Number(n) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    color = `hsl(${Math.round(h * 60)}, ${Math.round(Math.max(s, .5) * 100)}%, 65%)`;
  }
  const inner = [...icon.children].map(c => c.outerHTML.replace(/currentColor/g, color)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.getAttribute('viewBox') || '0 0 16 16'}" fill="${color}">${inner}</svg>`;
}

function update() {
  if (!chrome.runtime?.id) return; // extension was reloaded: this copy is orphaned
  const item = parseItem(location.href);
  const { octicon } = item && enabled ? readPageState() : {};
  const state = OCTICON_STATE[octicon];
  if (!state) return restore();
  const own = projectIcon && item.kind === 'issue' && state === 'open' ? projectSvg() : null;
  if (own) return show('data:image/svg+xml,' + encodeURIComponent(own));
  const name = STATE_ICON[state] || (item.kind === 'pull' ? 'git-pull-request' : 'issue-opened');
  const paths = OCTICONS[name].map(d => `<path d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="${FAVICON_COLOR[state]}">${paths}</svg>`;
  show('data:image/svg+xml,' + encodeURIComponent(svg));
}

// GitHub navigates without reloading and fills in the state late, so watch the head and the page.
let timer = null;
const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 150); };
new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true });
new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

chrome.storage.sync.get({ statusFavicon: false, projectIcon: false }).then(v => { enabled = v.statusFavicon; projectIcon = v.projectIcon; update(); });
chrome.storage.onChanged.addListener(c => {
  if (c.statusFavicon) enabled = c.statusFavicon.newValue === true;
  if (c.projectIcon) projectIcon = c.projectIcon.newValue === true;
  if (c.statusFavicon || c.projectIcon) update();
});
