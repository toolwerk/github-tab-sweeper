# Store-Eintrag: Texte zum Einfügen

Alles hier wird im [Developer Dashboard](https://chrome.google.com/webstore/devconsole) von Hand eingetragen. Englisch ist die Hauptsprache; Deutsch kommt unter „Store listing“ → Sprache hinzufügen.

## Store listing

### Title

Tab Sweeper for GitHub

(Kommt aus `manifest.json`, im Dashboard nicht änderbar. Bewusst „… for GitHub“ statt „GitHub …“, wie GitHub es in seinen Markenregeln wünscht.)

### Summary (max. 132 Zeichen)

Kommt ebenfalls aus `manifest.json` (`description`):

> Closes tabs of closed issues and merged or closed pull requests.

### Description – English

```
Finished an issue, merged a pull request – and the tab is still open. Multiply that by a busy week and the tab bar is full of work that is already done.

Tab Sweeper for GitHub finds those tabs and closes them in one click.

HOW IT WORKS
• The toolbar icon shows how many tabs are ready to close
• Click it (or press Alt+Shift+W) to see the list: closed issues, issues closed as not planned, merged pull requests and closed pull requests
• Everything is preselected. Uncheck what you want to keep, then press "Close"

ISSUES AND PULL REQUESTS TOGETHER
Linked pull requests appear right under their issue, so you see what belongs together. One checkbox selects the whole group. If one side is still open – say the issue of a merged pull request – it shows up greyed out and stays open.

NOTHING CLOSES BEHIND YOUR BACK
• Open issues, open and draft pull requests and all other GitHub pages are never touched
• Tabs are only closed when you press the button
• "Reload & rescan" refreshes tabs that were loaded before an issue was closed

PRIVATE BY DESIGN
• Works with private repositories out of the box – no token, no sign-in
• Reads only the GitHub issue and pull request pages you already have open
• No requests to GitHub's API, no servers, no analytics, no tracking

ALSO
• Works with issues that are part of GitHub Projects
• Follows your browser's light or dark theme
• Open source: https://github.com/toolwerk/github-tab-sweeper

Not affiliated with GitHub, Inc.
```

### Description – Deutsch

```
Issue erledigt, Pull Request gemergt – und der Tab ist immer noch offen. Nach einer vollen Woche ist die Tab-Leiste voll mit Arbeit, die längst fertig ist.

Tab Sweeper for GitHub findet diese Tabs und schließt sie mit einem Klick.

SO FUNKTIONIERT ES
• Das Icon in der Werkzeugleiste zeigt, wie viele Tabs geschlossen werden können
• Ein Klick darauf (oder Alt+Shift+W) zeigt die Liste: erledigte Issues, als „not planned“ geschlossene Issues, gemergte und geschlossene Pull Requests
• Alles ist vorausgewählt. Abwählen, was bleiben soll, dann „Close“

ISSUES UND PULL REQUESTS ZUSAMMEN
Verknüpfte Pull Requests stehen direkt unter ihrem Issue, so siehst du, was zusammengehört. Ein Häkchen wählt die ganze Gruppe. Ist eine Seite noch offen – etwa das Issue zu einem gemergten Pull Request –, steht sie ausgegraut dabei und bleibt offen.

NICHTS SCHLIESST HINTER DEINEM RÜCKEN
• Offene Issues, offene und Draft-Pull-Requests und alle anderen GitHub-Seiten bleiben unberührt
• Tabs schließen nur, wenn du den Knopf drückst
• „Reload & rescan“ lädt Tabs neu, die noch den Stand von vor dem Schließen zeigen

DATENSCHUTZ EINGEBAUT
• Funktioniert sofort mit privaten Repositories – kein Token, keine Anmeldung
• Liest nur die Issue- und Pull-Request-Seiten auf GitHub, die du ohnehin offen hast
• Keine Anfragen an die GitHub-API, keine Server, keine Statistik, kein Tracking

AUSSERDEM
• Funktioniert auch mit Issues in GitHub Projects
• Folgt dem hellen oder dunklen Design des Browsers
• Open Source: https://github.com/toolwerk/github-tab-sweeper

Kein Angebot von GitHub, Inc.
```

### Category

Developer Tools

### Language

English (dazu Deutsch als weitere Sprache)

### Graphic assets

| Feld | Datei |
|---|---|
| Store icon (128×128) | `extension/icons/icon-128.png` |
| Screenshots (1280×800, bis zu 5, in dieser Reihenfolge) | `store/screenshot-1-hero.png` … `store/screenshot-5-privacy.png` |
| Small promo tile (440×280) | `store/promo-small-440x280.png` |
| Marquee promo tile (1400×560, optional) | `store/promo-marquee-1400x560.png` |

Alle Bilder erzeugt `npm run screenshots` neu.

### Additional fields

- **Official URL:** keine (nur für verifizierte Domains)
- **Homepage URL:** https://github.com/toolwerk/github-tab-sweeper
- **Support URL:** https://github.com/toolwerk/github-tab-sweeper/issues

## Privacy practices

### Single purpose

```
Closes browser tabs that show closed GitHub issues or merged or closed pull requests, after the user confirms them in the popup.
```

### Permission justification

**tabs**
```
Reads the URLs of open tabs to find GitHub issue and pull request pages, shows the number of finished ones on the toolbar icon, and closes the tabs the user confirms in the popup.
```

**scripting**
```
Reads the state badge (open, closed, merged) and the linked issues or pull requests on those GitHub pages. Nothing on the page is changed.
```

**Host permission (https://github.com/*)**
```
The state is read only on GitHub issue and pull request pages. No other site is accessed.
```

**Remote code:** „No, I am not using remote code“

### Data usage

- Keine der Datenkategorien ankreuzen
- Alle drei Bestätigungen ankreuzen (kein Verkauf, keine Nutzung außerhalb des Zwecks, keine Kreditwürdigkeit)
- **Privacy policy URL:** https://github.com/toolwerk/github-tab-sweeper/blob/main/PRIVACY.md

## Distribution

- **Visibility:** „Unlisted“ fürs Team, später bei Bedarf „Public“
- **Regions:** alle
