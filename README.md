# GitHub Tab Sweeper

Browser extension (Chromium, Manifest V3) that closes the tabs of closed issues and of merged or closed pull requests.

## How it works

The popup scans every tab whose URL is a GitHub issue or pull request. For each tab it reads the octicon in the state badge on the page and, as a fallback, the colour of the favicon GitHub sets per state. Closed and merged items appear in a list with checkboxes. "Close" closes the checked tabs. Tabs whose state it cannot detect stay open and appear under "Undetected".

A tab shows the state from when it was loaded. "Reload & rescan" reloads all issue and PR tabs first.

## Install (unpacked)

1. Open `brave://extensions` (or `chrome://extensions`)
2. Turn on "Developer mode"
3. "Load unpacked" → choose the `extension/` folder
4. Pin the icon; shortcut: Alt+Shift+W (change it under `brave://extensions/shortcuts`)
