# Veröffentlichen

Die Erweiterung ist eine Chromium-Erweiterung nach Manifest V3. Sie läuft in Brave, Chrome, Edge, Vivaldi und Arc. Es gibt drei Wege, sie weiterzugeben.

## 1. Ordner oder Repo weitergeben (ohne Store)

Für das Team am einfachsten: Repo klonen und den Ordner `extension/` als entpackte Erweiterung laden (siehe [README](../README.md#installation)). Updates kommen per `git pull` und einem Klick auf „Reload“ unter `brave://extensions`.

Nachteil: Der Browser zeigt beim Start einen Hinweis auf Erweiterungen im Entwicklermodus.

## 2. Chrome Web Store (öffentlich oder nicht gelistet)

Brave installiert Erweiterungen direkt aus dem Chrome Web Store. Ein Eintrag dort reicht also für Brave und Chrome.

### Einmalig

1. Entwicklerkonto im [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) anlegen. Die Registrierung kostet einmalig 5 US-Dollar. Am besten ein Konto von toolwerk statt eines privaten.
2. Optional eine Gruppe als Herausgeber einrichten, damit mehrere Personen veröffentlichen können.

### Je Version

1. Version in `extension/manifest.json` hochzählen. Der Store nimmt keine Version zweimal an.
2. Paket bauen:
   ```bash
   scripts/package.sh
   ```
   Das legt `dist/github-tab-sweeper-<version>.zip` an.
3. Im Dashboard „New item“ (beim ersten Mal) bzw. beim Eintrag „Package“ → „Upload new package“ wählen und die ZIP hochladen.
4. Beim ersten Mal den Eintrag ausfüllen, Texte stehen in [store-eintrag.md](store-eintrag.md):
   - **Store listing:** Beschreibung, Kategorie „Developer Tools“, Sprache, Icon (`extension/icons/icon-128.png`), Screenshot `docs/screenshots/store-1280x800.png`
   - **Privacy:** Zweck in einem Satz, Begründung je Berechtigung, „Does not collect user data“ ankreuzen, Link auf die Datenschutzerklärung (`PRIVACY.md` im öffentlichen Repo, z. B. `https://github.com/toolwerk/github-tab-sweeper/blob/main/PRIVACY.md`)
   - **Distribution:** „Public“ oder „Unlisted“ (nur über den Link auffindbar, gut fürs Team)
5. „Submit for review“. Die Prüfung dauert meist wenige Tage. Die Berechtigungen `tabs` und Host-Zugriff auf github.com führen oft zu einer etwas längeren Prüfung, die Begründungen sollten deshalb klar sein.

Installierte Kopien aktualisieren sich danach von selbst.

## 3. Firefox (optional, später)

Für Firefox bräuchte das Manifest eine `browser_specific_settings.gecko.id`, Upload über [addons.mozilla.org](https://addons.mozilla.org/developers/). Bisher nicht vorbereitet.

## Checkliste vor dem Einreichen

- [ ] Version im Manifest erhöht
- [ ] Erweiterung entpackt in Brave getestet: geschlossene Issues, „not planned“, gemergte und geschlossene PRs werden erkannt, offene und Drafts nicht
- [ ] `scripts/package.sh` gelaufen, ZIP enthält `manifest.json` auf oberster Ebene
- [ ] Repo öffentlich, damit der Link auf `PRIVACY.md` erreichbar ist
- [ ] Screenshot aktuell (`scripts/screenshots.js`)
