# Texte für den Store-Eintrag

## Name

GitHub Tab Sweeper

## Kurzbeschreibung (max. 132 Zeichen)

**en:** Close all tabs of closed GitHub issues and merged or closed pull requests with one click.

**de:** Schließt mit einem Klick alle Tabs von geschlossenen GitHub-Issues und gemergten oder geschlossenen Pull Requests.

## Beschreibung

**en:**

Too many GitHub tabs? GitHub Tab Sweeper finds every open tab that shows a closed issue or a merged or closed pull request and closes them for you.

• The toolbar icon shows how many tabs are ready to close
• One click on the icon (or Alt+Shift+W) lists all finished issues and pull requests
• Uncheck anything you want to keep, then close the rest
• Open issues, open and draft pull requests and all other GitHub pages stay open
• "Reload & rescan" refreshes tabs that were loaded before the item was closed
• Works with issues that belong to GitHub Projects

Privacy: the extension reads nothing but GitHub issue and pull request pages and sends no data anywhere.

**de:**

Zu viele GitHub-Tabs? GitHub Tab Sweeper findet alle offenen Tabs mit geschlossenen Issues oder gemergten bzw. geschlossenen Pull Requests und schließt sie.

• Das Icon zeigt, wie viele Tabs geschlossen werden können
• Ein Klick aufs Icon (oder Alt+Shift+W) listet alle erledigten Issues und Pull Requests
• Was bleiben soll, abwählen, den Rest schließen
• Offene Issues, offene und Draft-PRs und alle anderen GitHub-Seiten bleiben offen
• „Reload & rescan“ lädt Tabs neu, die noch den alten Stand zeigen
• Funktioniert auch mit Issues in GitHub Projects

Datenschutz: Die Erweiterung liest nur Issue- und PR-Seiten auf GitHub und sendet keine Daten.

## Kategorie

Developer Tools

## Zweck (Single purpose)

Closes browser tabs that show closed GitHub issues or merged or closed pull requests.

## Begründung der Berechtigungen

| Berechtigung | Begründung |
|---|---|
| `tabs` | Needed to read the URLs of open tabs to find GitHub issue and pull request pages, and to close the tabs the user confirms. |
| `scripting` | Needed to read the state badge (open, closed, merged) on those GitHub pages, for the count on the toolbar icon and the list in the popup. |
| Host `https://github.com/*` | The state is read only on GitHub issue and pull request pages; no other site is accessed. |

## Datennutzung

Kein Häkchen bei den Datenkategorien. Alle drei Erklärungen bestätigen (keine Weitergabe, kein Verkauf, keine Nutzung für Kreditwürdigkeit).
