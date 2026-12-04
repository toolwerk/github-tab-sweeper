const ITEM_URL = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(issues|pull)\/\d+/;

// Read state from the page itself: favicon GitHub sets per state, plus the state badge.
function readPageState() {
  const icon = [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href).join(' ');
  const badge = document.querySelector(
    '[data-testid="header-state"], .gh-header-meta .State, span.State, [class*="StateLabel"]'
  );
  const label = badge ? (badge.getAttribute('title') || badge.textContent || '') : '';
  return { icon, label: label.trim() };
}

function classify(icon, label) {
  const l = label.toLowerCase().replace(/^status:\s*/, '');
  if (/^merged/.test(l)) return 'merged';
  if (/^closed/.test(l)) return 'closed';
  if (/^(open|draft)/.test(l)) return 'open';
  const i = (icon || '').toLowerCase();
  if (/merged/.test(i)) return 'merged';
  if (/(closed|completed|not-planned|skipped)/.test(i)) return 'closed';
  if (/(open|draft)/.test(i)) return 'open';
  return 'unknown';
}

async function inspect(tab) {
  let icon = tab.favIconUrl || '', label = '';
  if (!tab.discarded) {
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPageState });
      if (res?.result) { icon = res.result.icon || icon; label = res.result.label; }
    } catch (_) { /* tab not scriptable, fall back to favIconUrl */ }
  }
  return { tab, state: classify(icon, label), icon, label };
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

function row(r, withBox) {
  const div = document.createElement('label');
  div.className = 'row';
  if (withBox) {
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = true; cb.value = r.tab.id;
    div.append(cb);
  }
  const st = document.createElement('span'); st.className = `state ${r.state}`; st.textContent = r.state;
  const title = document.createElement('span'); title.textContent = r.tab.title || r.tab.url;
  title.title = `${r.tab.url}\nlabel: ${r.label || '–'}\nicon: ${r.icon || '–'}`;
  div.append(st, title);
  return div;
}

async function render() {
  const list = document.getElementById('list');
  const closeBtn = document.getElementById('close');
  list.textContent = 'Scanning…'; closeBtn.disabled = true;
  const results = await scan();
  const done = results.filter(r => r.state === 'closed' || r.state === 'merged');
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
