// Content script on github.com: replaces the tab icon of issue and PR pages with the state octicon in a
// bright colour, so the state stays readable in narrow tab strips, and the tab icon of a repository with the icon or
// monogram chosen for it. Needs shared.js (OCTICONS, OCTICON_STATE, tab icon functions) and lucide.js.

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
let tabIcons = {}; // icon or monogram per repository (repoTabIcons); it has no switch of its own
let tabIconMode = 'status'; // issue and PR pages: 'status' shows the state symbol, 'badge' the repository icon with it as a badge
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

function stateSvg(item, state) {
  const project = projectIcon && item.kind === 'issue' && state === 'open' ? projectSvg() : null;
  if (project) return project;
  const name = STATE_ICON[state] || (item.kind === 'pull' ? 'git-pull-request' : 'issue-opened');
  const paths = OCTICONS[name].map(d => `<path d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="${FAVICON_COLOR[state]}">${paths}</svg>`;
}

const showSvg = svg => show('data:image/svg+xml,' + encodeURIComponent(svg));

// Pages without a state (code, actions, lists), or with the status icon off: the repository's own tab icon, if any.
// Issue and PR pages: the state symbol, or in the badge mode the repository icon with the state as a badge.
function update() {
  if (!chrome.runtime?.id) return; // extension was reloaded: this copy is orphaned
  const item = parseItem(location.href);
  const repo = item?.repo || repoOfUrl(location.href);
  const own = repo ? tabIconOf(repo, tabIcons) : null;
  const { octicon } = item && enabled ? readPageState() : {};
  const state = OCTICON_STATE[octicon];
  if (!state) return own ? showSvg(tabIconSvg(own)) : restore();
  const status = stateSvg(item, state);
  showSvg(own && tabIconMode === 'badge' ? tabIconWithBadge(own, status) : status);
}

// GitHub navigates without reloading and fills in the state late, so watch the head and the page.
let timer = null;
const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 150); };
new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true });
new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

chrome.storage.sync.get({ statusFavicon: false, projectIcon: false, repoTabIcons: {}, tabIconMode: 'status' }).then(v => {
  enabled = v.statusFavicon; projectIcon = v.projectIcon; tabIcons = v.repoTabIcons || {}; tabIconMode = v.tabIconMode;
  update();
});
chrome.storage.onChanged.addListener(c => {
  if (c.statusFavicon) enabled = c.statusFavicon.newValue === true;
  if (c.projectIcon) projectIcon = c.projectIcon.newValue === true;
  if (c.repoTabIcons) tabIcons = c.repoTabIcons.newValue || {};
  if (c.tabIconMode) tabIconMode = c.tabIconMode.newValue || 'status';
  if (c.statusFavicon || c.projectIcon || c.repoTabIcons || c.tabIconMode) update();
});
