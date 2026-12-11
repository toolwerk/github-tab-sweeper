// Content script on github.com: a small button in the corner of repository pages that shows the tab icon or symbol of
// the repository and opens the picker, so both can be chosen without leaving GitHub. Opt-in (pageButton).
// Needs shared.js, lucide.js and picker.js.
(() => {
  const ID = 'tab-sweeper-badge';
  document.getElementById(ID)?.remove(); // the button of a copy from before an extension reload
  let cfg = { pageButton: false, repoIcons: {}, repoTabIcons: {} };
  let host = null, btn = null, repo = null;

  const dark = () => {
    const mode = document.documentElement.dataset.colorMode;
    return mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  };

  async function save(sym) {
    const { repoIcons = {} } = await chrome.storage.sync.get({ repoIcons: {} });
    const key = repo.toLowerCase();
    if (sym) repoIcons[key] = sym; else delete repoIcons[key];
    await chrome.storage.sync.set({ repoIcons });
  }

  async function saveTabIcon(value) {
    const { repoTabIcons = {} } = await chrome.storage.sync.get({ repoTabIcons: {} });
    const key = repo.toLowerCase();
    if (value) repoTabIcons[key] = value; else delete repoTabIcons[key];
    await chrome.storage.sync.set({ repoTabIcons });
  }

  function build() {
    host = document.createElement('div'); host.id = ID;
    host.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483000;';
    const root = host.attachShadow({ mode: 'open' });
    btn = document.createElement('button'); btn.type = 'button';
    root.append(Object.assign(document.createElement('style'), { textContent: `
      button { all: unset; box-sizing: border-box; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center;
        font: 19px/1 system-ui, sans-serif; cursor: pointer; background: var(--bg); border: 1px solid var(--line);
        box-shadow: 0 2px 8px rgba(0,0,0,.25); transition: transform .12s; --bg: #fff; --line: #d0d7de; }
      button.dark { --bg: #2a2a30; --line: #3f3f48; }
      button:hover { transform: scale(1.08); }
      button.none { opacity: .55; } button.none:hover { opacity: 1; }
      button:focus-visible { outline: 2px solid #2f81f7; outline-offset: 2px; }
      svg { width: 20px; height: 20px; }` }), btn);
    btn.onclick = () => {
      const own = cfg.repoIcons[repo.toLowerCase()];
      const tabIcon = cfg.repoTabIcons[repo.toLowerCase()];
      SymbolPicker.open(btn, save, suggest(repo), { dark: dark(), onRemove: own ? () => save('') : null,
        tabIcon, onPickTabIcon: saveTabIcon, onRemoveTabIcon: () => saveTabIcon('') });
    };
    document.documentElement.append(host);
  }

  function update() {
    if (!chrome.runtime?.id) return; // extension was reloaded: this copy is orphaned
    const r = cfg.pageButton ? repoOfUrl(location.href) : null;
    if (!r) { if (SymbolPicker.anchor === btn) SymbolPicker.close(); host?.remove(); host = null; btn = null; repo = null; return; }
    if (repo && repo !== r && SymbolPicker.anchor === btn) SymbolPicker.close();
    repo = r;
    if (!host?.isConnected) build();
    const own = cfg.repoIcons[r.toLowerCase()];
    const tabIcon = tabIconOf(r, cfg.repoTabIcons);
    if (tabIcon) btn.replaceChildren(tabIconNode(tabIcon)); else btn.textContent = own || '🙂';
    btn.className = (own || tabIcon ? '' : 'none ') + (dark() ? 'dark' : '');
    btn.title = own || tabIcon ? `Symbol for ${r}: click to change` : `Choose a symbol for ${r}`;
  }

  // GitHub navigates without reloading, so watch the head (the title changes with every page).
  let timer = null;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 150); };
  new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true });

  chrome.storage.sync.get(cfg).then(v => { cfg = v; update(); });
  chrome.storage.onChanged.addListener(c => {
    if (c.pageButton) cfg.pageButton = c.pageButton.newValue === true;
    if (c.repoIcons) cfg.repoIcons = c.repoIcons.newValue || {};
    if (c.repoTabIcons) cfg.repoTabIcons = c.repoTabIcons.newValue || {};
    update();
  });
})();
