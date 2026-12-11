// Keeps the toolbar badge at the number of tabs the popup would close.
importScripts('shared.js');

const BADGE_COLOR = '#8250df';
let timer = null;

async function updateBadge() {
  const results = await Promise.all((await itemTabs()).map(detect));
  const n = results.filter(r => DONE.has(r.state)).length;
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setBadgeText({ text: n ? String(n) : '' });
  await chrome.action.setTitle({ title: n ? `Tab Sweeper for GitHub: ${n} tab${n === 1 ? '' : 's'} to close` : 'Tab Sweeper for GitHub' });
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => updateBadge().catch(() => {}), 600);
}

chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if (info.status === 'complete' || info.favIconUrl || info.url || info.title || info.discarded !== undefined) schedule();
});
chrome.tabs.onRemoved.addListener(schedule);
chrome.tabs.onReplaced.addListener(schedule);
chrome.runtime.onStartup.addListener(schedule);
// Tabs that were open before the extension was installed or reloaded have no content scripts yet. Inject them,
// so the settings take effect without reloading every tab. The old scripts of a reload are dead and stop themselves.
async function injectIntoOpenTabs() {
  for (const tab of await chrome.tabs.query({ url: 'https://github.com/*' })) {
    if (tab.discarded) continue; // content scripts run when it is loaded again
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['shared.js', 'lucide.js', 'picker.js', 'favicon.js', 'title.js', 'badge.js'] });
    } catch (_) { /* not scriptable */ }
  }
}

async function dropTextSymbols() {
  const { repoIcons = {} } = await chrome.storage.sync.get('repoIcons');
  const clean = cleanIcons(repoIcons);
  if (Object.keys(clean).length !== Object.keys(repoIcons).length) await chrome.storage.sync.set({ repoIcons: clean });
}

chrome.runtime.onInstalled.addListener(() => { schedule(); injectIntoOpenTabs(); dropTextSymbols(); });
chrome.runtime.onMessage.addListener(msg => { if (msg === 'refresh-badge') schedule(); });
schedule();
