# Veröffentlichen

Die Erweiterung ist eine Chromium-Erweiterung nach Manifest V3. Sie läuft in Brave, Chrome, Edge, Vivaldi und Arc. Brave installiert direkt aus dem Chrome Web Store, ein Eintrag dort reicht also für alle.

## Ohne Store

Repo klonen und den Ordner `extension/` als entpackte Erweiterung laden (siehe [README](../README.md#installation)). Updates per `git pull` und „Reload“ unter `brave://extensions`. Der Browser zeigt dann beim Start einen Hinweis auf Erweiterungen im Entwicklermodus.

## Chrome Web Store

### Einmalig

1. Entwicklerkonto im [Developer Dashboard](https://chrome.google.com/webstore/devconsole) anlegen, einmalig 5 US-Dollar. Am besten mit einem Konto von toolwerk statt eines privaten.
2. Unter „Account“ den Namen des Herausgebers (z. B. „toolwerk“) und eine Kontakt-E-Mail eintragen und die E-Mail bestätigen. Ohne bestätigte E-Mail lässt sich nichts einreichen.
3. Optional eine Gruppe als Herausgeber anlegen, damit mehrere Personen veröffentlichen können.

### Erste Veröffentlichung

1. Bilder und Paket bauen:
   ```bash
   npm install && npx playwright install chromium   # einmalig
   npm run screenshots
   npm run package
   ```
   Das Paket liegt danach in `dist/github-tab-sweeper-<version>.zip`.
2. Im Dashboard „New item“ → ZIP hochladen.
3. `npm run store-fields` baut `dist/store-fields.html`, eine Seite mit allen Feldern und Kopier-Knöpfen. Damit die Reiter der Reihe nach ausfüllen (Quelle der Texte: [store/listing.md](../store/listing.md)): „Store listing“, „Privacy practices“, „Distribution“.
4. „Submit for review“. Die Prüfung dauert meist wenige Tage, mit `tabs` und Host-Zugriff manchmal etwas länger.

### Neue Version

1. Version in `extension/manifest.json` hochzählen. Der Store nimmt keine Version zweimal an.
2. Falls sich das Popup sichtbar geändert hat: `npm run screenshots`, neue Bilder im Dashboard ersetzen.
3. `npm run package`, im Dashboard unter „Package“ → „Upload new package“, dann „Submit for review“.

Installierte Kopien aktualisieren sich nach der Freigabe von selbst.

### Checkliste vor dem Einreichen

- [ ] Version im Manifest erhöht
- [ ] Entpackt in Brave getestet, hell und dunkel: geschlossene Issues, „not planned“, gemergte und geschlossene PRs werden erkannt, offene und Drafts nicht; Zahl am Icon stimmt
- [ ] `npm run package` gelaufen, ZIP enthält `manifest.json` auf oberster Ebene
- [ ] Screenshots aktuell

## Firefox (später)

Bräuchte im Manifest `browser_specific_settings.gecko.id` und einen Upload über [addons.mozilla.org](https://addons.mozilla.org/developers/). Bisher nicht vorbereitet.
