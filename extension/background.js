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
chrome.runtime.onInstalled.addListener(schedule);
chrome.runtime.onMessage.addListener(msg => { if (msg === 'refresh-badge') schedule(); });
schedule();
