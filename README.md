# Tab Sweeper for GitHub

<img src="extension/icons/icon-128.png" width="64" align="right" alt="">

Browser-Erweiterung für Brave, Chrome und andere Chromium-Browser: schließt mit einem Klick alle Tabs von geschlossenen Issues und von gemergten oder geschlossenen Pull Requests auf GitHub.

![Icon mit Zahl in der Werkzeugleiste und Popup mit erledigten Issues und PRs](docs/screenshots/overview.png)

## Funktionen

- Das Icon in der Werkzeugleiste zeigt als Zahl, wie viele Tabs geschlossen werden können, und aktualisiert sich, sobald sich Tabs ändern
- Klick aufs Icon oder **Alt+Shift+W** öffnet eine Liste aller erledigten Issues und PRs in deinen offenen Tabs
- Oben steht, wie viele der offenen Issue- und PR-Tabs erledigt sind, aufgeteilt nach closed, not planned, merged und PR closed. Die Kapseln lassen sich anklicken: Ein Klick auf „merged“ wählt alle gemergten PRs ab (oder wieder an), so schließt du zum Beispiel nur die gemergten
- Alles ist vorausgewählt; abwählen, was bleiben soll, dann „Close N tabs“
- Issues und ihre PRs stehen zusammen: das Issue oben, verknüpfte PRs eingerückt darunter. Das Häkchen am Issue wählt die ganze Gruppe an oder ab
- Ist ein Teil der Gruppe noch offen (etwa das Issue zu einem gemergten PR), steht er ausgegraut mit „stays open“ dabei und bleibt offen
- Titel auf bis zu zwei Zeilen, Status als GitHub-Symbol; ein Emoji vorne im Tab-Titel wird im Popup weggelassen
- Fünf Dinge sind **optional und standardmäßig aus**, einzeln einschaltbar auf der Einstellungsseite (Popup → „Settings“): das Status-Symbol als Tab-Icon (grün offen, lila erledigt oder gemergt, rot PR geschlossen, grau Draft oder not planned), bei offenen Issues in einem Projekt auf Wunsch stattdessen der Projekt-Status (Todo, In progress, In review …), ein Symbol für das Repository vor dem Tab-Titel, die Issue- oder PR-Nummer vor dem Tab-Titel (`🌀 #417 Titel`) und ein kleiner Knopf in der Ecke von Repo-Seiten, mit dem du das Symbol direkt auf GitHub wählst oder entfernst. So bleibt in schmalen Tab-Leisten alles sichtbar. Das Symbol je Repo wählst du ebenfalls dort, per Auswahlfeld mit Textsuche (zum Beispiel „besen“ oder „mail“) oder mit einem eigenen Emoji, das du in die Suche einfügst; beim Hinzufügen schlägt die Erweiterung eines nach dem Repo-Namen vor (`api` 🔌, `alarm` 🔔, …). Das Symbol steht auf allen Seiten des Repos (Code, Actions, Pull-Request-Liste …), die Nummer nur bei Issues und PRs. Nur Repos mit eigenem Symbol bekommen eines, alle anderen behalten ihren Titel; die Liste in den Einstellungen folgt den offenen Tabs, und die Zeile des Repos, in dem du gerade bist, ist markiert und wechselt mit dem Tab; ein Eintrag lässt sich wieder entfernen
- Je Repo lässt sich außerdem ein **Tab-Icon** wählen: eines von rund 140 [Lucide](https://lucide.dev)-Icons oder ein Monogramm aus ein bis zwei Zeichen, jeweils in einer von 12 Farben, die in heller wie dunkler Tab-Leiste lesbar sind. Es ersetzt das GitHub-Logo auf allen Seiten des Repos und braucht keinen eigenen Schalter: Wählen schaltet es ein, Entfernen aus. Die Auswahl hat die Reiter Icons (mit Suche über Namen und englische Stichwörter), Emoji und Monogram; das Emoji im Titel bleibt davon getrennt und lässt sich mit dem Tab-Icon kombinieren
- Ist das Status-Symbol an, legt die Auswahl „Tab icon on issue and PR pages“ fest, was Issue- und PR-Seiten eines Repos mit Tab-Icon zeigen: das Status-Symbol wie bisher (Standard) oder das Tab-Icon mit dem Status-Symbol als kleinem Abzeichen in der Ecke
- Im Popup steht oben das Repo des aktiven Tabs mit einem Knopf, um sein Tab-Icon oder Symbol zu setzen, ohne die Einstellungen zu öffnen; bei mehreren Repos steht das Tab-Icon auch vor dem Repo-Namen in der Liste
- Helles und dunkles Design, je nach Einstellung des Browsers
- Offene Issues, offene und Draft-PRs und alle anderen GitHub-Seiten (Listen, Settings, Projects) bleiben offen
- **Reload & rescan** lädt alle Issue- und PR-Tabs neu, wenn sie noch den Stand von vor dem Schließen zeigen
- Tabs, deren Status nicht erkannt wird, bleiben offen und stehen unter „Undetected“

## Installation

### Aus dem Chrome Web Store

Noch nicht veröffentlicht. Wie es geht, steht in [docs/veroeffentlichen.md](docs/veroeffentlichen.md), die Texte und Bilder liegen in [store/](store/).

### Entpackt aus dem Repo

1. Repo klonen
2. `brave://extensions` (bzw. `chrome://extensions`) öffnen
3. Oben rechts **Developer mode** einschalten
4. **Load unpacked** → den Ordner `extension/` wählen
5. Icon in der Werkzeugleiste anpinnen

Updates: `git pull`, dann unter `brave://extensions` bei der Erweiterung auf den Pfeil zum Neuladen klicken. Das Tastenkürzel lässt sich unter `brave://extensions/shortcuts` ändern.

## So erkennt die Erweiterung den Status

Die Erweiterung prüft nur Tabs mit Adressen wie `github.com/<owner>/<repo>/issues/<nr>` oder `/pull/<nr>`. Auf diesen Seiten liest sie das Symbol im Status-Badge:

| Symbol | Status | Ergebnis |
|---|---|---|
| `issue-closed` | Issue erledigt | schließen |
| `skip` | Issue „not planned“ | schließen |
| `git-merge` | PR gemergt | schließen |
| `git-pull-request-closed` | PR geschlossen | schließen |
| `issue-opened`, `git-pull-request`, `git-pull-request-draft` | offen | bleibt |

Den Text im Badge wertet sie bewusst nicht aus: Bei Issues in einem GitHub-Projekt steht dort der Projektstatus („Done“, „Backlog“).

Kann sie eine Seite nicht auslesen, etwa weil der Browser den Tab zum Speichersparen entladen hat, nimmt sie die Farbe des Tab-Icons, das GitHub je Status setzt: lila (erledigt oder gemergt), rot (PR geschlossen), grün (offen), grau (bei Issues „not planned“, bei PRs Draft).

### Verknüpfungen

Welche PRs zu einem Issue gehören, liest die Erweiterung ebenfalls von der Seite: auf der Issue-Seite aus dem Bereich „Development“, auf der PR-Seite aus der Seitenleiste mit den Issues, die der PR schließt. Beide Richtungen zählen. Gruppiert wird nur, was als Tab offen ist.

## Datenschutz

Keine Daten verlassen den Browser, es gibt keinen Server und kein Tracking. Details: [PRIVACY.md](PRIVACY.md).

## Entwicklung

```
extension/              die Erweiterung, ohne Abhängigkeiten und ohne Build-Schritt
  shared.js             Erkennung von Status und Verknüpfungen, Farben und Zeichnen der Tab-Icons
  lucide.js             die mitgelieferten Lucide-Icons (erzeugt, nicht von Hand ändern)
  THIRD_PARTY_LICENSES.txt  Lizenztexte von Lucide und Octicons
  background.js         Zahl am Icon
  picker.js             Symbolauswahl mit Suche (Popup, Einstellungen, Seite)
  favicon.js            Status-Symbol und Repo-Icon als Tab-Icon (Content-Script)
  badge.js              Knopf auf GitHub-Seiten zum Wählen des Symbols (Content-Script)
  title.js              Repo-Symbol und Nummer vor dem Tab-Titel (Content-Script)
  options.html, options.js  Einstellungsseite
  popup.html, popup.js  Liste und Schließen
assets/icon.svg         Icon als Vektor
scripts/make-icons.js   rendert die PNG-Icons aus assets/icon.svg (braucht Playwright)
scripts/lucide-icons.js schreibt extension/lucide.js aus lucide-static (Auswahl in NAMES)
scripts/screenshots.js  Screenshots fürs README und Bilder für den Store (braucht Playwright)
scripts/package.sh      baut dist/github-tab-sweeper-<version>.zip für den Store
store/                  Bilder und Texte für den Chrome Web Store
docs/                   Veröffentlichung, README-Screenshots
```

```bash
npm install && npx playwright install chromium   # einmalig, nur für die Screenshots
npm run screenshots
npm run package
npm run lucide        # nach einer Änderung an der Icon-Auswahl oder der Version von lucide-static
```

Nach einem Wechsel der Version von `lucide-static` die Versionsangabe und gegebenenfalls den Lizenztext in `extension/THIRD_PARTY_LICENSES.txt` von Hand nachziehen; `npm run lucide` schreibt nur `extension/lucide.js`.

Die Icons liegen fest im Paket, die Erweiterung lädt nichts aus dem Netz.

Nach einer Änderung an `extension/` die Erweiterung unter `brave://extensions` neu laden.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Die Status-Symbole sind [Octicons](https://github.com/primer/octicons) von GitHub (MIT), die Repo-Icons stammen von [Lucide](https://lucide.dev) (ISC, ein Teil davon aus Feather, MIT). Die Lizenztexte liegen in [extension/THIRD_PARTY_LICENSES.txt](extension/THIRD_PARTY_LICENSES.txt) und gehen mit der Erweiterung aus.
