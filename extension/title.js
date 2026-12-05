// Content script on github.com: puts a symbol for the repository and the number in front of the tab title of
// issue and PR pages ("🌀 #417 Title"), so both survive in narrow tab strips. Each part is opt-in. Needs shared.js.
(() => {
  let cfg = { repoIcon: false, titleNumber: false, repoIcons: {} }; // opt-in, see options page
  let applied = null; // title we wrote
  let original = null; // GitHub's title it replaced

  function restore() {
    if (applied !== null && document.title === applied) document.title = original;
    applied = null;
  }

  function update() {
    if (!chrome.runtime?.id) return; // extension was reloaded: this copy is orphaned
    const item = parseItem(location.href);
    const prefix = item ? (cfg.repoIcon ? `${repoSymbol(item.repo, cfg.repoIcons)} ` : '') + (cfg.titleNumber ? `#${item.number} ` : '') : '';
    if (!prefix) return restore();
    let base = document.title;
    if (applied !== null && base === applied) base = original; // our own title: start from GitHub's again
    const m = base.match(/^(.*?)(?: by [^·]+)? · (?:Issue|Pull Request) #\d+ · \S+$/);
    const next = prefix + (m ? m[1] : base);
    if (document.title === next) return;
    original = base;
    applied = next;
    document.title = applied;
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
