// Content script on github.com: puts a symbol for the repository and the number in front of the tab title of
// issue and PR pages ("🌀 #417 Title"), so both survive in narrow tab strips. Each part is opt-in. Needs shared.js.
(() => {
  let cfg = { repoIcon: false, titleNumber: false, repoIcons: {} }; // opt-in, see options page
  // What was written and GitHub's own title live on <html>, not in this script. A copy of the script that is
  // injected after an extension reload then sees the title its predecessor set and does not put a second prefix on it.
  const root = document.documentElement;

  function restore() {
    if (root.dataset.tsApplied !== undefined && document.title === root.dataset.tsApplied) document.title = root.dataset.tsOriginal;
    delete root.dataset.tsApplied;
    delete root.dataset.tsOriginal;
  }

  function update() {
    if (!chrome.runtime?.id) return; // extension was reloaded: this copy is orphaned
    const item = parseItem(location.href);
    const repo = item ? item.repo : repoOfUrl(location.href);
    const sym = cfg.repoIcon && repo ? repoSymbol(repo, cfg.repoIcons) : '';
    const prefix = (sym ? `${sym} ` : '') + (item && cfg.titleNumber ? `#${item.number} ` : '');
    if (!prefix) return restore();
    let base = document.title;
    if (root.dataset.tsApplied !== undefined && base === root.dataset.tsApplied) base = root.dataset.tsOriginal; // our own title: start from GitHub's again
    let clean = base;
    if (item) {
      base = base.replace(new RegExp(`^(?:(?:\\S+ )?#${item.number} )+`), ''); // a prefix with the number from an older version or the userscript
      const m = base.match(/^(.*?)(?: by [^·]+)? · (?:Issue|Pull Request) #\d+ · \S+$/);
      clean = m ? m[1] : base;
    }
    const next = prefix + clean;
    root.dataset.tsOriginal = base;
    root.dataset.tsApplied = next;
    if (document.title !== next) document.title = next;
  }

  let timer = null;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 100); };
  new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true });

  chrome.storage.sync.get(cfg).then(v => { cfg = v; update(); });
  chrome.storage.onChanged.addListener(c => {
    if (c.repoIcon) cfg.repoIcon = c.repoIcon.newValue === true;
    if (c.titleNumber) cfg.titleNumber = c.titleNumber.newValue === true;
    if (c.repoIcons) cfg.repoIcons = c.repoIcons.newValue || {};
    update();
  });
})();
