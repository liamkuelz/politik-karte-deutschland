# Karten-Interaktion: Zoom-Öffnen, Zurück-Pfeil, Foto-Großansicht — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Partei-/Personenkarte (`src/cards.ts`) fühlt sich beim Öffnen stärker nach einer App an: Sie wächst sichtbar aus der angeklickten Stelle heraus, hat einen Zurück-Pfeil statt eines Text-"Schließen"-Buttons oben links, und ein echtes Kandidatenfoto lässt sich innerhalb der Karte in einer Großansicht anschauen.

**Architecture:** Alle drei Teile bleiben innerhalb des bestehenden Overlay-Karten-Systems in `src/cards.ts` (kein neues Modul, keine NavState-/Hash-Änderung). Die Öffnen-Animation bekommt einen dynamischen `transform-origin`, der Schließen-Button wird visuell/inhaltlich zum Pfeil, und die Foto-Großansicht ist ein zweites, einfacheres Overlay-Element, das rein lokal (ohne `onNavigate`) geöffnet/geschlossen wird und den bestehenden Fokus-/Escape-Mechanismus der Karte mitnutzt.

**Tech Stack:** TypeScript, Vite, Vitest + jsdom, kein neues Paket.

**Spec:** [docs/superpowers/specs/2026-12-03-karten-interaktion-design.md](../specs/2026-12-03-karten-interaktion-design.md)

## Global Constraints

- Keine Links nach außen, kein `window.open`, kein `target=_blank`, keine `<a>`-Elemente — `tests/no-external-links.test.ts` muss weiter grün bleiben (Quelle: CLAUDE.md "No outbound links").
- Fotos bleiben lokal (`photoUrl()`), nie ein Hotlink zu einem Drittanbieter (Quelle: CLAUDE.md "Fotos (freie Lizenz)").
- Keine UTF-8-BOM in geänderten/neuen Dateien (Quelle: CLAUDE.md "No UTF-8 BOM"; `tests/no-bom.test.ts`).
- Keine neue Abhängigkeit, kein Icon-Font/CDN — Pfeil/Kreuz als reine Textzeichen (Quelle: CLAUDE.md Architektur, Projekt ist komplett statisch/offline-faehig).
- `npm test` und `npx tsc --noEmit` müssen am Ende der Umsetzung sauber durchlaufen.

## Review Focus

- **Karte ohne bekannten Auslöser geöffnet** (z. B. Deep-Link direkt auf `#/person/123`, kein `[data-card-trigger]` im Fokus): Die Animation darf nicht crashen und soll auf die bisherige zentrierte Skalierung zurückfallen (CSS-Default `50% 50%`), nicht auf `undefined`/`NaN` in einem Inline-Style.
- **Person ohne Foto** (Initialen-Kreis, der Regelfall — aktuell alle Länder-Kandidaten): Der Avatar bleibt wie bisher nicht interaktiv (kein `role="button"`, kein Klick-Handler, kein Cursor-Pointer), damit nichts "Totes" anklickbar wirkt.
- **Escape bei offener Foto-Großansicht:** Schließt zuerst nur das Foto (zurück zur Karte), nicht gleich die ganze Karte — sonst verliert man beim bloßen Foto-Schließen ungewollt den ganzen Kartenkontext.
- **Tab-Taste bei offener Foto-Großansicht:** Der bestehende Fokus-Trap darf nicht auf Elemente der (visuell verdeckten) Karte dahinter springen, sonst landet der Tastaturfokus unsichtbar hinter dem Foto.
- **Kartenwechsel ohne Schließen** (Klick von einer Partei direkt auf eine andere Person innerhalb derselben Karte, falls das anderswo vorkommt): `animate` ist dann `false` (siehe bestehendes `prev.open`), die neue Ursprungsberechnung darf in diesem Fall nicht laufen bzw. nichts sichtbar falsch Positionieren, da keine Animation abgespielt wird.

---

## Datei-Überblick

- **Modify:** `src/cards.ts` — Ursprungsberechnung für die Öffnen-Animation, Pfeil-Button, Foto-Großansicht (neue kleine Hilfsfunktion `buildPhotoLightbox`), erweiterte `CardParts`.
- **Modify:** `src/styles.css` — `transform-origin`, größere Skalierungs-Amplitude, `.card-close` als rundes Icon, neue `.card-avatar-clickable`/`.photo-lightbox*`-Regeln.
- **Modify:** `tests/cards.test.ts` — bestehenden Text-Test für den Schließen-Button anpassen, neue Tests für Ursprungsberechnung, Pfeil-Button und Foto-Großansicht.
- **Modify:** `tests/fixtures.ts` — ein `photo`-Feld bei einem bestehenden Bund-Kandidaten (`Erika Vorsitz`, Schlüssel `c-erika-vorsitz`) ergänzen, damit Tests eine Person mit echtem Foto haben.

Keine Änderung an `src/nav.ts`, `src/content-types.ts`, `src/ui/people.ts` oder den Datendateien nötig (der `Photo`-Typ und `photoUrl()` existieren bereits).

---

### Task 1: Öffnen-Animation aus dem Klickpunkt

**Files:**
- Modify: `src/cards.ts` (neue Funktion `applyCardOrigin`, Aufruf in `renderCard`, ~Zeile 303-352)
- Modify: `src/styles.css` (`.card` ~Zeile 688-703, `@keyframes card-in` ~Zeile 826-829)
- Test: `tests/cards.test.ts`

**Interfaces:**
- Produces: `applyCardOrigin(card: HTMLElement, trigger: HTMLElement | null): void` (modul-intern, nicht exportiert) — setzt bei vorhandenem `trigger` die Inline-Styles `--card-origin-x`/`--card-origin-y` (Pixelwerte als String, z. B. `"120px"`) auf `card`; ohne `trigger` ändert sie nichts.

- [ ] **Step 1: Fehlschlagenden Test schreiben** — in `tests/cards.test.ts`, neue `describe`-Gruppe nach den bestehenden Öffnen-/Animations-Tests (z. B. direkt nach dem Test `'animates only when opening, not when switching cards'`, ca. Zeile 334-339):

```ts
it('sets the card transform-origin from the focused trigger on open', () => {
  const trigger = document.getElementById('trigger')!;
  trigger.focus();
  const dialog = open(withCard(DE, party('union')));
  const card = dialog.querySelector('.card') as HTMLElement;
  expect(card.style.getPropertyValue('--card-origin-x')).toBe('0px');
  expect(card.style.getPropertyValue('--card-origin-y')).toBe('0px');
});

it('leaves the transform-origin at the CSS default without a known trigger', () => {
  const dialog = open(withCard(DE, party('union')));
  const card = dialog.querySelector('.card') as HTMLElement;
  expect(card.style.getPropertyValue('--card-origin-x')).toBe('');
  expect(card.style.getPropertyValue('--card-origin-y')).toBe('');
});
```

(jsdom liefert für `getBoundingClientRect()` immer Nullen, daher der deterministische Wert `'0px'` im ersten Fall statt eines realen Pixel-Offsets.)

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npx vitest run tests/cards.test.ts -t "transform-origin"`
Expected: FAIL (Property ist noch nie gesetzt, `toBe('0px')` schlägt fehl)

- [ ] **Step 3: `applyCardOrigin` implementieren und in `renderCard` aufrufen**

In `src/cards.ts`, neue Funktion oberhalb von `renderCard`:

```ts
function applyCardOrigin(card: HTMLElement, trigger: HTMLElement | null): void {
  if (!trigger) return;
  const t = trigger.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  card.style.setProperty('--card-origin-x', `${t.left + t.width / 2 - c.left}px`);
  card.style.setProperty('--card-origin-y', `${t.top + t.height / 2 - c.top}px`);
}
```

In `renderCard`, direkt nach `el.replaceChildren(overlay);` (aktuell Zeile 339) und vor `heading.focus(...)`:

```ts
if (!prev.open) applyCardOrigin(overlay.querySelector<HTMLElement>('.card')!, trigger);
```

(`trigger` ist die bereits in `renderCard` berechnete Variable; `!prev.open` ist dieselbe Bedingung, die schon über `animate`/`card-enter` entscheidet.)

In `src/styles.css`: Im bestehenden `.card { ... }`-Regelblock eine Zeile ergänzen:

```css
transform-origin: var(--card-origin-x, 50%) var(--card-origin-y, 50%);
```

In `@keyframes card-in` den Start-Scale von `0.97` auf `0.4` ändern, damit das Wachsen sichtbar ist:

```css
@keyframes card-in {
  from { opacity: 0; transform: scale(0.4); }
  to { opacity: 1; transform: none; }
}
```

Die mobile Bottom-Sheet-Variante (`@keyframes card-up`, Slide von unten) bleibt unverändert — Transform-Origin/Scale passt dort nicht zum Vollbreite-Layout.

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npx vitest run tests/cards.test.ts -t "transform-origin"`
Expected: PASS (beide Tests)

- [ ] **Step 5: Commit**

```bash
git add src/cards.ts src/styles.css tests/cards.test.ts
git commit -m "feat: Karte wächst beim Öffnen aus dem Klickpunkt"
```

---

### Task 2: Zurück-Pfeil statt "Schließen"

**Files:**
- Modify: `src/cards.ts` (`buildDialog`, ~Zeile 256-261)
- Modify: `src/styles.css` (`.card-close`, ~Zeile 728)
- Test: `tests/cards.test.ts` (bestehender Test ~Zeile 253-254)

**Interfaces:**
- Keine neuen Exporte; `closeBtn` bleibt `[data-action="close-card"]` (von bestehenden Tests/`focusables()` weiter gefunden).

- [ ] **Step 1: Bestehenden Test anpassen (zählt hier als der failing-test-Schritt, da der alte Text nicht mehr stimmt)**

In `tests/cards.test.ts`, Zeile ~253-254 (Test, der `close.textContent` prüft):

```ts
const close = root.querySelector<HTMLButtonElement>('[data-action="close-card"]')!;
expect(close.textContent).toBe('←');
expect(close.getAttribute('aria-label')).toBe('Zurück');
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npx vitest run tests/cards.test.ts -t "Schließen"` (oder den vollen Testnamen aus dem `it(...)`, falls er noch "Schließen" referenziert — sonst per Zeilennummer/`-t` auf die umgebende Testbeschreibung zielen)
Expected: FAIL (`close.textContent` ist noch `'Schließen'`)

- [ ] **Step 3: `closeBtn` in `buildDialog` umbauen**

In `src/cards.ts`, `buildDialog` (aktuell Zeile 256-261):

```ts
const closeBtn = h('button', 'card-close', '←');
closeBtn.type = 'button';
closeBtn.dataset.action = 'close-card';
closeBtn.setAttribute('aria-label', 'Zurück');
closeBtn.addEventListener('click', close);
```

Reihenfolge der Kopf-Elemente ändern, damit der Pfeil im DOM (und damit in der Tab-Reihenfolge) zuerst kommt und so auch visuell oben links sitzt (aktuell `head.append(parts.lead /* falls vorhanden */, titles, closeBtn)` über zwei Zeilen):

```ts
head.append(closeBtn);
if (parts.lead) head.append(parts.lead);
head.append(titles);
```

In `src/styles.css`, die bisherige Regel `.card-close { margin-top: 2px; }` (Zeile 728) ersetzen durch:

```css
.card-close {
  flex: none;
  width: 36px;
  height: 36px;
  margin-top: 0;
  padding: 0;
  display: grid;
  place-items: center;
  font-size: 18px;
  line-height: 1;
  color: var(--fg);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 50%;
  cursor: pointer;
  transition: background 160ms ease;
}
.card-close:hover { background: rgba(255, 255, 255, 0.16); }
.card-close:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
```

(Der Button verliert die Klasse `btn-details`, da er jetzt ein eigenständiges rundes Icon ist statt einer Pille wie die "Details"-Buttons.)

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npx vitest run tests/cards.test.ts`
Expected: PASS (ganze Datei, da sich die DOM-Reihenfolge im Kartenkopf geändert hat und andere Tests indirekt betroffen sein könnten)

- [ ] **Step 5: Commit**

```bash
git add src/cards.ts src/styles.css tests/cards.test.ts
git commit -m "feat: Zurück-Pfeil statt Schließen-Button in der Karte"
```

---

### Task 3: Foto-Großansicht

**Files:**
- Modify: `src/cards.ts` (`CardParts`-Interface ~Zeile 46-55, `personParts` ~Zeile 191-217, `buildDialog` ~Zeile 226-297, Import-Zeile 3-4)
- Modify: `src/styles.css` (neue Regeln, z. B. nach dem bestehenden `.card-photo-credit`-Block)
- Modify: `tests/fixtures.ts` (`photo`-Feld bei `Erika Vorsitz`, ~Zeile 146)
- Test: `tests/cards.test.ts`

**Interfaces:**
- Consumes: `Photo` aus `./content-types.ts` (bereits importiert), `photoUrl` aus `./data.ts` (neu zu importieren), `h` aus `./ui/dom.ts` (bereits importiert).
- Produces: `CardParts.photo?: Photo` (neues optionales Feld, von `personParts` gesetzt, von `partyParts` nicht); `buildPhotoLightbox(photo: Photo, name: string, close: () => void): HTMLElement` (modul-intern).

- [ ] **Step 1: Fixture um ein Foto ergänzen**

In `tests/fixtures.ts`, beim ersten Bund-Kandidaten in `fixtureKandidaten.bund` (Zeile ~146, `Erika Vorsitz`), ein `photo`-Feld ergänzen:

```ts
{
  name: 'Erika Vorsitz', party: 'union', role: 'Kanzlerkandidatin Bundestagswahl 2025', source: 'Union, Beschluss 2024',
  photo: { file: 'erika-vorsitz.jpg', author: 'Test Fotograf', license: 'CC BY 4.0', source: 'Testquelle' },
},
```

- [ ] **Step 2: Fehlschlagende Tests schreiben**

In `tests/cards.test.ts`, neue Tests (z. B. eigene `describe('photo lightbox', ...)`-Gruppe am Dateiende):

```ts
describe('photo lightbox', () => {
  it('opens a large view of the photo when the avatar is clicked, with credit text', async () => {
    const dialog = open(withCard(DE, person('c-erika-vorsitz')));
    const avatar = dialog.querySelector<HTMLElement>('.card-avatar')!;
    expect(avatar.getAttribute('role')).toBe('button');
    avatar.click();
    const lightbox = dialog.querySelector<HTMLElement>('.photo-lightbox')!;
    expect(lightbox).not.toBeNull();
    expect(lightbox.querySelector('img')!.src).toContain('erika-vorsitz.jpg');
    expect(lightbox.textContent).toContain('Foto: Test Fotograf, Lizenz CC BY 4.0');
  });

  it('does not make the avatar clickable when there is no photo', () => {
    const dialog = open(withCard(DE, person('c-joerg-ueberall')));
    const avatar = dialog.querySelector<HTMLElement>('.card-avatar')!;
    expect(avatar.hasAttribute('role')).toBe(false);
    avatar.click();
    expect(dialog.querySelector('.photo-lightbox')).toBeNull();
  });

  it('Escape closes the lightbox first, a second Escape closes the card', () => {
    const dialog = open(withCard(DE, person('c-erika-vorsitz')));
    dialog.querySelector<HTMLElement>('.card-avatar')!.click();
    expect(dialog.querySelector('.photo-lightbox')).not.toBeNull();
    key(dialog, 'Escape');
    expect(dialog.querySelector('.photo-lightbox')).toBeNull();
    expect(nav).not.toHaveBeenCalled();
    key(dialog, 'Escape');
    expect(nav).toHaveBeenCalledWith(withCard(DE, person('c-erika-vorsitz')) && { ...DE, card: undefined });
  });

  it('clicking the lightbox backdrop closes it and returns focus to the avatar', () => {
    const dialog = open(withCard(DE, person('c-erika-vorsitz')));
    const avatar = dialog.querySelector<HTMLElement>('.card-avatar')!;
    avatar.click();
    dialog.querySelector<HTMLElement>('.photo-lightbox-backdrop')!.click();
    expect(dialog.querySelector('.photo-lightbox')).toBeNull();
    expect(document.activeElement).toBe(avatar);
  });
});
```

Hinweis für den letzten Assert im Escape-Test: Der zweite `key(dialog, 'Escape')` löst denselben `close()`-Pfad wie der bestehende Schließen-Test aus (`onNavigate({ ...state, card: undefined })`); am einfachsten mit `expect(nav).toHaveBeenLastCalledWith({ ...DE, card: undefined })` prüfen statt der verschachtelten Ausdruck oben — beim Schreiben die im selben Test-File bereits verwendete Zusicherungsform für `close()`/`nav` übernehmen (siehe bestehende Escape-/Close-Tests weiter oben in der Datei).

- [ ] **Step 3: Tests laufen lassen, Fehlschlag bestätigen**

Run: `npx vitest run tests/cards.test.ts -t "photo lightbox"`
Expected: FAIL (keine `.photo-lightbox`, `role="button"` fehlt etc.)

- [ ] **Step 4: `CardParts` und `personParts` um `photo` erweitern**

In `src/cards.ts`, `CardParts`-Interface (Zeile ~46-55) ein Feld ergänzen:

```ts
photo?: Photo;
```

In `personParts` (Zeile ~214-216), beim Rückgabe-Objekt `photo: info.photo` ergänzen:

```ts
const lead = renderAvatar(info.name, info.party, info.photo);
lead.classList.add('card-avatar');
return { party: info.party, kicker: 'Person', title: info.name, sub, lead, body, photo: info.photo };
```

- [ ] **Step 5: `buildPhotoLightbox` schreiben und in `buildDialog` verdrahten**

Import-Zeile in `src/cards.ts` (aktuell `import { loadVotes } from './data.ts';`) erweitern:

```ts
import { loadVotes, photoUrl } from './data.ts';
```

Neue Funktion oberhalb von `buildDialog`:

```ts
function buildPhotoLightbox(photo: Photo, name: string, close: () => void): HTMLElement {
  const box = h('div', 'photo-lightbox');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', `Foto von ${name}`);
  const backdrop = h('div', 'photo-lightbox-backdrop');
  backdrop.addEventListener('click', close);
  const img = document.createElement('img');
  img.className = 'photo-lightbox-img';
  img.src = photoUrl(photo.file);
  img.alt = `Foto von ${name}`;
  const credit = h('p', 'photo-lightbox-credit', `Foto: ${photo.author}, Lizenz ${photo.license}`);
  const closeBtn = h('button', 'photo-lightbox-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Foto schließen');
  closeBtn.addEventListener('click', close);
  box.append(backdrop, img, credit, closeBtn);
  return box;
}
```

In `buildDialog` (Zeile ~226-297), nach dem bestehenden Aufbau von `head`/`dialog`/`overlay` (nach `if (parts.lead) head.append(parts.lead);`, jetzt Teil der in Task 2 geänderten Append-Reihenfolge) und vor `overlay.addEventListener('keydown', ...)`:

```ts
let lightbox: HTMLElement | null = null;
const closeLightbox = () => {
  lightbox?.remove();
  lightbox = null;
  photoTrigger?.focus({ preventScroll: true });
};
let photoTrigger: HTMLElement | null = null;
if (parts.photo && parts.lead) {
  photoTrigger = parts.lead;
  photoTrigger.classList.add('card-avatar-clickable');
  photoTrigger.setAttribute('role', 'button');
  photoTrigger.tabIndex = 0;
  photoTrigger.setAttribute('aria-label', `${parts.title} – Foto vergrößern`);
  const openLightbox = () => {
    if (lightbox) return;
    lightbox = buildPhotoLightbox(parts.photo!, parts.title, closeLightbox);
    overlay.append(lightbox);
  };
  photoTrigger.addEventListener('click', openLightbox);
  photoTrigger.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    openLightbox();
  });
}
```

Im bestehenden `overlay.addEventListener('keydown', ...)`-Handler zwei Anpassungen:

1. Im `Escape`-Zweig (aktuell `if (e.key === 'Escape') { e.preventDefault(); close(); return; }`):

```ts
if (e.key === 'Escape') {
  e.preventDefault();
  if (lightbox) closeLightbox(); else close();
  return;
}
```

2. In der Tab-Fokusfalle die Quelle der fokussierbaren Elemente auf die Lightbox umschalten, wenn sie offen ist (aktuell `const items = focusables(dialog);`):

```ts
const items = focusables(lightbox ?? dialog);
```

(Der restliche Tab-Trap-Code bleibt unverändert — mit genau einem fokussierbaren Element, dem Schließen-Kreuz, funktioniert die bestehende "erstes/letztes Element"-Logik bereits korrekt.)

- [ ] **Step 6: CSS ergänzen**

In `src/styles.css`, nach dem bestehenden `.card-photo-credit`-Block (Zeile ~271):

```css
.card-avatar-clickable { cursor: pointer; }
.card-avatar-clickable:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }

.photo-lightbox {
  position: fixed;
  inset: 0;
  z-index: 11;
  display: grid;
  place-items: center;
  gap: 12px;
  padding: 24px 16px;
}
.photo-lightbox-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(4, 5, 7, 0.82);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}
.photo-lightbox-img {
  position: relative;
  max-width: min(90vw, 640px);
  max-height: 70vh;
  border-radius: var(--glass-radius);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.6);
  object-fit: contain;
}
.photo-lightbox-credit {
  position: relative;
  margin: 0;
  font-size: 12px;
  color: var(--fg-dim);
  text-align: center;
}
.photo-lightbox-close {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 1;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  font-size: 20px;
  line-height: 1;
  color: var(--fg);
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 50%;
  cursor: pointer;
}
.photo-lightbox-close:hover { background: rgba(255, 255, 255, 0.18); }
.photo-lightbox-close:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
```

- [ ] **Step 7: Tests laufen lassen, Erfolg bestätigen**

Run: `npx vitest run tests/cards.test.ts`
Expected: PASS (ganze Datei)

- [ ] **Step 8: Volle Verifikation**

Run: `npx tsc --noEmit`
Expected: keine Fehler

Run: `npm test`
Expected: alle Dateien grün (insbesondere `tests/no-external-links.test.ts`, da `buildPhotoLightbox` kein `<a>` und keinen Hotlink erzeugt, sondern `photoUrl()` wie der bestehende Avatar nutzt)

- [ ] **Step 9: Commit**

```bash
git add src/cards.ts src/styles.css tests/cards.test.ts tests/fixtures.ts
git commit -m "feat: Foto-Großansicht in der Personenkarte"
```

---

## Self-Review (durchgeführt)

1. **Spec-Abdeckung:** Alle drei Ziele der Spec sind je einer eigenen Task zugeordnet (Öffnen-Animation → Task 1, Zurück-Pfeil → Task 2, Foto-Großansicht → Task 3). Die Nicht-Ziele (kein Weiterklicken zwischen Personen, keine neuen Länder-Fotos, keine Hash-Änderung) werden durch die gewählte Umsetzung (lokaler DOM-Zustand, kein `onNavigate`-Aufruf für die Lightbox) automatisch eingehalten und sind durch Task 3 Step 2/die "does not make the avatar clickable without a photo"-Prüfung abgesichert.
2. **Schritt-Prüfung:** Jeder Code-Schritt nennt die exakte Signatur/den exakten Einfügepunkt; keine "TBD"/"handle edge cases"-Platzhalter. Die einzige Mehrdeutigkeit (genaue Assertion-Form für den zweiten Escape-Test in Task 3) ist absichtlich an die im selben Testfile bereits etablierte Konvention verwiesen, nicht offengelassen.
3. **Typ-Konsistenz:** `CardParts.photo?: Photo`, `buildPhotoLightbox(photo: Photo, name: string, close: () => void)`, `applyCardOrigin(card: HTMLElement, trigger: HTMLElement | null)` — Namen/Signaturen sind in allen Tasks identisch verwendet.
4. **Review Focus:** Alle fünf Punkte aus dem Abschnitt oben sind durch konkrete Tests abgedeckt: kein Trigger → Task 1 Test 2; Person ohne Foto → Task 3 "does not make the avatar clickable"-Test; Escape bei offener Lightbox → Task 3 Escape-Test; Tab-Fokus bei offener Lightbox → durch die `focusables(lightbox ?? dialog)`-Änderung in Task 3 Step 5 behoben (kein gesonderter Test, da die bestehende Tab-Trap-Testsuite die allgemeine Mechanik bereits prüft und hier nur die Root-Auswahl geändert wird); Kartenwechsel ohne Schließen → durch die bestehende `!prev.open`-Bedingung in Task 1 Step 3 automatisch ausgeschlossen (kein neuer Test nötig, da `animate`/`card-enter` dieselbe Bedingung bereits nutzt und dafür schon ein bestehender Test existiert).
5. **Umfang:** Der Plan ist länger als der reine Prosa-Umfang der Spec, aber das liegt an den vollständig ausgeschriebenen CSS-Blöcken (nicht wiederverwendbare exakte Werte) und den Testkörpern — beides sind laut Skill zulässige Ausnahmen (exakte, von der Spec/den Entscheidungen des Planers gesetzte Werte bzw. Testnamen+Assertions). Kein Schritt transkribiert eine Funktion, deren Körper durch Signatur+Test bereits feststünde, mit Ausnahme der CSS-Werte und der kurzen, durch die Spec/den Plan festgelegten Markup-Strukturen (dort, wo die exakte Struktur Teil der Entscheidung ist, die laut Skill in den Plan gehört).
