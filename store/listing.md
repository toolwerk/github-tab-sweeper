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
Tab Sweeper for GitHub closes the tabs of closed issues and of merged or closed pull requests on github.com.

The number on the toolbar icon shows how many of your open tabs belong to finished issues or pull requests. Clicking the icon (or Alt+Shift+W) lists them, with linked pull requests under their issue. All are selected; uncheck the ones you want to keep and press "Close".

What stays open:
• open issues and open or draft pull requests
• every other page, on GitHub and elsewhere
• the open side of a pair, for example the issue of a merged pull request (shown greyed out)

Tabs are closed only when you press the button. If a tab was loaded before its issue was closed, "Reload & rescan" updates it.

The extension reads the state from the GitHub pages you already have open. It makes no requests to the GitHub API, needs no token or sign-in, and works with private repositories. No data leaves your browser.

The popup follows your browser's light or dark theme. Issues in GitHub Projects are recognised as well.

Source code: https://github.com/toolwerk/github-tab-sweeper
Not affiliated with GitHub, Inc.
```

### Description – Deutsch

```
Tab Sweeper for GitHub schließt die Tabs von geschlossenen Issues und von gemergten oder geschlossenen Pull Requests auf github.com.

Die Zahl am Icon in der Werkzeugleiste zeigt, wie viele deiner offenen Tabs zu erledigten Issues oder Pull Requests gehören. Ein Klick auf das Icon (oder Alt+Shift+W) listet sie auf, verknüpfte Pull Requests unter ihrem Issue. Alle sind ausgewählt; abwählen, was bleiben soll, dann „Close“.

Was offen bleibt:
• offene Issues und offene oder Draft-Pull-Requests
• alle anderen Seiten, auf GitHub und anderswo
• die offene Seite eines Paars, etwa das Issue zu einem gemergten Pull Request (ausgegraut angezeigt)

Tabs werden nur geschlossen, wenn du den Knopf drückst. Wurde ein Tab geladen, bevor sein Issue geschlossen wurde, aktualisiert ihn „Reload & rescan“.

Die Erweiterung liest den Status aus den GitHub-Seiten, die du ohnehin offen hast. Sie stellt keine Anfragen an die GitHub-API, braucht kein Token und keine Anmeldung und funktioniert mit privaten Repositories. Keine Daten verlassen den Browser.

Das Popup folgt dem hellen oder dunklen Design des Browsers. Issues in GitHub Projects werden ebenfalls erkannt.

Quellcode: https://github.com/toolwerk/github-tab-sweeper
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
| Screenshots (1280×800, bis zu 5, in dieser Reihenfolge) | `store/screenshot-1-before.png` … `store/screenshot-5-themes.png` |
| Small promo tile (440×280) | `store/promo-small-440x280.png` |
| Marquee promo tile (1400×560, optional) | `store/promo-marquee-1400x560.png` |

Alle Bilder erzeugt `npm run screenshots` neu. Bild 1 und 2 sowie die große Kachel bauen auf echten Screenshots aus Brave in `store/source/` auf (Tabs aus `cli/cli`, vor und nach dem Schließen).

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

**storage**
```
Remembers the settings: which of the optional tab changes are switched on (state symbol as tab icon, repository symbol and number in the tab title, symbol button on repository pages), what issue and pull request pages show, and the tab icons (an icon or one or two letters with a colour) and symbols the user picks for repositories. Stored in the browser's extension storage, which the browser syncs to the user's other devices when sync is on; never sent anywhere else.
```

**Host permission (https://github.com/*)**
```
The state is read only on GitHub issue and pull request pages, where the tab icon is replaced by the state symbol. No other site is accessed.
```

**Remote code:** „No, I am not using remote code“

### Data usage

- Keine der Datenkategorien ankreuzen
- Alle drei Bestätigungen ankreuzen (kein Verkauf, keine Nutzung außerhalb des Zwecks, keine Kreditwürdigkeit)
- **Privacy policy URL:** https://github.com/toolwerk/github-tab-sweeper/blob/main/PRIVACY.md

## Distribution

- **Visibility:** „Unlisted“ fürs Team, später bei Bedarf „Public“
- **Regions:** alle
