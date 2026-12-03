# Karten-Interaktion: Zoom-Öffnen, Zurück-Pfeil, Foto-Großansicht

Stand: 2026-12-03 · Status: vom Besitzer freigegeben · ergänzt `2026-11-22-personen-parteien-design.md`

## Anliegen des Besitzers (Wortlaut sinngemäß)

Die bestehende Partei-/Personenkarte soll sich beim Öffnen stärker so anfühlen wie eine echte
App: Das angeklickte Element soll sichtbar größer werden, es soll einen Zurück-Pfeil oben links
geben (statt eines Text-Buttons), und Fotos (bei den Hauptkandidaten mit echtem Foto) sollen sich
in einer Großansicht anschauen lassen. Ausdrücklich **kein** Weiterklicken zwischen verschiedenen
Personen — nur die Fotos selbst sollen groß anzeigbar sein.

## Ziele

- Öffnen-Animation wächst sichtbar aus der tatsächlich angeklickten Stelle heraus (Klickpunkt als
  Transform-Origin), statt wie bisher nur sanft einzublenden.
- Ein Pfeil-Symbol (←) oben links ersetzt den bisherigen „Schließen“-Text-Button oben rechts,
  funktional identisch (schließt die Karte; Escape und Backdrop-Klick bleiben zusätzlich möglich).
- Klick auf ein echtes Foto (nur dort, wo `photo` gesetzt ist) öffnet es in einer Großansicht
  (eigenes kleines Overlay über der Karte, mit Foto-Credit-Zeile darunter); schließt per X,
  Escape oder Backdrop-Klick zurück zur Karte.

## Nicht-Ziele / Anti-Ziele

- Kein Weiterklicken/Wischen zwischen verschiedenen Personen oder Parteien (keine Karussell-/
  Story-Navigation).
- Keine neuen Fotos für die Länder-Kandidaten (unverändert: nur die 7 Bund-Kandidaten haben eins).
- Keine URL-/Hash-Änderung für die Foto-Großansicht — rein visueller, nicht deep-linkbarer
  Zustand; `nav.ts`/`parseHash`/`formatHash` bleiben unberührt.
- Initialen-Kreise (keine Fotos) bleiben nicht klickbar — nichts zum Vergrößern vorhanden.

## Umsetzung (dem Umsetzer überlassen, Richtung vorgegeben)

- **Öffnen-Animation:** In `src/cards.ts` wird beim Öffnen (`buildDialog`/`renderCard`) die
  Bounding-Box des Auslösers (`trigger`, bereits im `CardMemo` vorhanden) ausgelesen und als
  CSS-Variable (z. B. `--card-origin-x/y`) auf die Karte gesetzt; `.card-enter .card` in
  `src/styles.css` nutzt das als `transform-origin` und vergrößert die Skalierungs-Amplitude
  gegenüber heute (`scale(0.97)`) spürbar, damit der Effekt als „wird größer“ wahrgenommen wird.
  `prefers-reduced-motion` deaktiviert die Animation weiterhin vollständig (bestehendes Verhalten).
- **Zurück-Pfeil:** `closeBtn` in `buildDialog` bekommt ein Pfeil-Icon/-Zeichen statt „Schließen“
  als sichtbaren Inhalt, behält aber eine erreichbare Beschriftung für Screenreader (z. B.
  `aria-label="Zurück"`), und wandert per CSS in die obere linke Ecke des Karten-Kopfs
  (`.card-head`/`.card-close`). Gleiche Klick-Logik (`close()`), gleiche Tastatur-/Fokus-Regeln.
- **Foto-Großansicht:** Neue kleine Funktion in `src/cards.ts` (z. B. `photoLightbox`), die nur
  gerendert wird, wenn `info.photo` gesetzt ist; das Avatar-`<img>` aus `renderAvatar` (in
  `src/ui/people.ts`) bekommt dafür einen Klick-Handler, der ein zweites, einfacheres Overlay
  (gleiche `.card-overlay`/`.card-backdrop`-Bausteine wie die Karte selbst, aber ohne die
  restlichen Kartenabschnitte) mit dem großen Bild plus der vorhandenen Credit-Zeile
  („Foto: …, Lizenz …“) einblendet. Kein neuer Navigate-Aufruf, keine Hash-Änderung — rein lokaler
  Open/Close-Zustand im DOM, analog zum bestehenden Fokus-/Escape-/Backdrop-Verhalten der Karte.
  `tests/no-external-links.test.ts` bleibt unberührt, da weiterhin keine `<a>`-Elemente und kein
  Hotlinking entstehen (lokales Bild wie bisher über `photoUrl()`).

## Betroffene Dateien (voraussichtlich)

`src/cards.ts`, `src/ui/people.ts`, `src/styles.css`, zugehörige Tests (`tests/cards.test.ts`,
ggf. `tests/no-external-links.test.ts` zur Bestätigung, dass das neue Overlay keine Links einführt).
