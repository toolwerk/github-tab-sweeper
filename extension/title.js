// Content script on github.com: puts a symbol for the repository and the number in front of the tab title of
// issue and PR pages ("🌀 #417 Title"), so both survive in narrow tab strips. Needs shared.js.
(() => {
  let cfg = { titlePrefix: true, repoIcons: {} };
  let applied = null; // title we wrote
  let original = null; // GitHub's title it replaced

  function restore() {
    if (applied !== null && document.title === applied) document.title = original;
    applied = null;
  }

  function update() {
    const item = parseItem(location.href);
    if (!item || !cfg.titlePrefix) return restore();
    const prefix = `${repoSymbol(item.repo, cfg.repoIcons)} #${item.number} `;
    if (document.title.startsWith(prefix)) return;
    let base = document.title;
    if (applied !== null && base === applied) base = original; // symbol changed: start from GitHub's title again
    original = base;
    const m = base.match(/^(.*?)(?: by [^·]+)? · (?:Issue|Pull Request) #\d+ · \S+$/);
    applied = prefix + (m ? m[1] : base);
    document.title = applied;
  }

  let timer = null;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 100); };
  new MutationObserver(schedule).observe(document.head, { childList: true, subtree: true });

  chrome.storage.sync.get({ titlePrefix: true, repoIcons: {} }).then(v => { cfg = v; update(); });
  chrome.storage.onChanged.addListener(c => {
    if (c.titlePrefix) cfg.titlePrefix = c.titlePrefix.newValue !== false;
    if (c.repoIcons) cfg.repoIcons = c.repoIcons.newValue || {};
    update();
  });
})();
