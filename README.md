![CLAPPY](docs/banner.png)

**[Česky](#česky)** · **[English](#english)**

# Česky

**CLAPPY** je klapka a zapisovač timecodu pro natáčení, na **Android** a **Windows**. Zapisuje klapky a důležité okamžiky s timecodem kamery a na konci dne z nich udělá markery pro DaVinci Resolve, tabulku nebo report. Funguje bez internetu. Aplikace je česky i anglicky.

**Verze 1.0.1** · by Jakub Linart

![Telefon: úvodní obrazovka, klapka, skenování, synchronizace, point](docs/telefon.png)

**Obsah:** [Rychlý start](#rychlý-start) · [Režim Klapka](#režim-klapka) · [Režim Point](#režim-point) · [Čas a frame rate](#čas-a-frame-rate) · [Synchronizace](#synchronizace-s-kamerou) · [Záznam dne](#záznam-dne) · [Export](#export) · [Nastavení](#nastavení) · [Instalace](#instalace)

## Rychlý start

1. Zvol **frame rate** podle kamery.
2. Vyber čas: **Real**, **Sync** (timecode kamery), nebo **Zero** (stopky).
3. Přepni nahoře režim **Klapka**, nebo **Point**.
4. Při každém jetí nebo důležitém okamžiku klepni na velké tlačítko.
5. Na konci dne dej **Export**.

## Režim Klapka

Zelený režim pro natáčení po obrazech a jetích.

![Režim Klapka na PC](docs/pc-klapka.png)

- **Obraz, postavení, jetí:** čísla měníš tlačítky + a −, nebo je přepíšeš.
- **Velké tlačítko Klapka** uloží aktuální timecode s označením, třeba `14/2/3` (obraz / postavení / jetí). Jetí se potom samo zvýší o jedno.
- **Další postavení** zvýší postavení a jetí vrátí na 1.
- **Nový obraz** zvýší obraz a postavení i jetí vrátí na 1.
- **Rychlé poznámky** (Hluk, Focus, Chyba herce, Chyba kamery, Dobré) se jedním klepnutím připíšou k poslední klapce. Přes **+ Vlastní** si přidáš svoje.
- **Velká klapka** ukáže přes celou obrazovku timecode, obraz, postavení, jetí a údaje o projektu. Otevřeš ji klepnutím na velký čas, zavřeš klepnutím kamkoli.

![Velká klapka](docs/pc-velka-klapka.png)

## Režim Point

Oranžový režim pro okamžiky, které nejsou klapka. Hodí se na divadlo, koncerty, konference a dlouhé záznamy, kde se nestříhá po jetích.

![Režim Point na PC](docs/pc-point.png)

- **Tlačítka s popisem** zapíšou point jedním klepnutím: Začátek, Konec show, Potlesk, Chyba, Střih, Dobrý take, Přestávka, Tma, Opona.
- **Vlastní text:** napiš poznámku a klepni na velké tlačítko **Point**.
- **Bez poznámky** se point uloží také, jako popis dostane svůj čas.
- **Vlastní poznámky** z Nastavení se ukážou i tady jako další tlačítka.

Mezi režimy můžeš přepínat kdykoli. Klapky i pointy jsou ve společném seznamu.

## Čas a frame rate

| Režim času | Co ukazuje | Kdy ho použít |
|---|---|---|
| **Real** | skutečný čas zařízení | kamera má timecode podle skutečného času |
| **Sync** | timecode kamery | kamera má vlastní free-run timecode |
| **Zero** | stopky od nuly, jde je spustit, pozastavit a vynulovat | délka představení nebo záznamu |

**Frame rate:** 24, 25, 50i, 29.97 DF, 50 a 59.94 DF. Přepínač je hned pod časem. Když ho změníš, synchronizovaný čas zůstane. U 50i běží timecode po 25 snímcích.

## Synchronizace s kamerou

1. Na kameře zapni free-run timecode a v CLAPPY zvol stejný frame rate.
2. Přepni čas na **Sync** a klepni na **Skenovat**.
3. Namiř displej kamery do rámečku. Čísla se čtou sama, třikrát po sobě.
4. Po synchronizaci **běží pod rámečkem zelený timecode aplikace**. Porovnej ho s displejem kamery. CLAPPY mezitím sám hlásí, o kolik snímků se liší.
5. Když sedí, dej **Hotovo**. Když ne, dej **Znovu**.

Obraz v rámečku je o zlomek sekundy pozadu, proto porovnávej přímo s displejem kamery. Když čísla přečíst nejdou, použij **Vyfotit a opsat ručně** nebo **Zadat TC**, kde jde čas i doladit po snímcích. Hodiny telefonu a kamery se během dne pomalu rozcházejí, proto synchronizaci po pár hodinách zopakuj.

Štítek **Sync před…** hlídá stáří synchronizace: zelený do 2 hodin, oranžový do 4 hodin, potom červený s výzvou k nové synchronizaci.

## Záznam dne

Všechny klapky a pointy jsou v jednom seznamu, nejnovější nahoře a klapky seskupené podle obrazu.

- **Filtr:** Vše, Klapky, Pointy, Dobré. **Hledání** prochází označení, poznámky i timecode.
- **Přehled:** počet klapek, pointů, dobrých jetí a doba natáčení posledního dne.
- **✓ a ✕** u řádku rychle označí OK nebo NG.
- **Klepnutím na záznam** otevřeš detail: poznámku, u klapky kamery A–F, hodnocení a smazání. Nová klapka má předvybrané kamery A a B.
- **Smazaný záznam** jde pár sekund vrátit tlačítkem **Vrátit**.

| Hodnocení | Význam |
|---|---|
| **OK** | dobré jetí |
| **NG** | špatné jetí (no good) |
| **DNU** | nepoužívat (do not use) |

![Detail záznamu](docs/pc-detail.png)

## Export

![Export](docs/pc-export.png)

| Export | Soubor | K čemu je |
|---|---|---|
| **DaVinci Resolve markery** | `.edl` | barevné markery přímo na timeline |
| **DaVinci markery jako text** | `.txt` | čitelný seznam pro ruční přepis |
| **CSV tabulka** | `.csv` | Excel, Google Sheets, Numbers, se všemi údaji |
| **TXT report** | `.txt` | přehled klapek podle obrazů a seznam pointů pro produkci a střih |
| **Záloha JSON** | `.json` | kompletní data, která jde načíst zpátky |

Exportují se vždy všechny záznamy.

**Markery do DaVinci Resolve**

1. V CLAPPY dej **Export → DaVinci Resolve markery (EDL)**.
2. V Resolve měj timeline se stejným frame rate a stejným timecodem, jaký měla kamera.
3. Zvol **Timeline › Import › Timeline Markers from EDL** a vyber soubor.

Barva markeru odpovídá záznamu: **zelená** = OK, **červená** = NG, **žlutá** = DNU, **modrá** = klapka bez hodnocení, **fialová** = point bez hodnocení. V názvu je obraz, označení, kamery a poznámka, bez háčků a čárek.

## Nastavení

![Nastavení](docs/pc-nastaveni.png)

- **Projekt:** název, natáčecí den, režie, kamera (DoP) a datum. Údaje se používají na velké klapce a v exportech.
- **Jazyk:** čeština nebo angličtina.
- **Zvuk při zápisu:** krátké pípnutí, jiné pro klapku a jiné pro point.
- **Reálný čas v exportech:** přidá skutečný čas do textových exportů. V CSV je vždy.
- **Vlastní poznámky:** tlačítka navíc pro klapky i pointy.
- **Data:** načtení zálohy, smazání pointů, klapek nebo všeho.

## Instalace

Soubory stáhneš v [Releases](https://github.com/Nortacz/CLAPPY/releases/latest).

| Zařízení | Soubor |
|---|---|
| Android 10 a novější | `CLAPPY-1.0.1.apk` |
| Windows, instalátor | `CLAPPY-Setup-1.0.1.exe` |
| Windows, bez instalace | `CLAPPY-Portable-1.0.1.exe` |

- **Android:** otevři APK v telefonu a povol instalaci z neznámých zdrojů. Aplikace chce jen kameru a vibrace.
- **Windows:** EXE není digitálně podepsaný, takže Windows při prvním spuštění zobrazí varování.
- **Přechod z Clapperboard Loggeru:** CLAPPY je samostatná aplikace. Ve staré udělej Export → Záloha JSON a v CLAPPY ji načti přes Nastavení → Načíst zálohu.

## Kde jsou data

Záznamy zůstávají jen v zařízení. Na Androidu se exporty ukládají do *Stažené soubory / CLAPPY*. Na PC se navíc průběžně ukládá záloha do *Dokumenty\CLAPPY*.

## Ovládání na PC

| Klávesa | Akce |
|---|---|
| Mezerník | zapsat klapku |
| Enter | zapsat point |
| F1 / F2 | režim Klapka / Point |
| Esc | zavřít okno nebo velkou klapku |

## Sestavení ze zdrojů

Potřebuješ [Node.js LTS](https://nodejs.org), pro APK i Android Studio s platformou Android 15 (API 35).

```
npm ci
npm start        # spustí aplikaci
npm test         # testy aplikace i skeneru
npm run dist     # EXE do složky dist
npm run apk      # APK do složky dist
```

Na Windows stačí dvojklik na `BUILD.bat`.

| Cesta | Obsah |
|---|---|
| `src/` | aplikace, společná pro PC i Android |
| `android/` | obal pro Android |
| `main.js`, `preload.js` | obal pro Windows (Electron) |
| `vendor/` | písma a offline čtení čísel |
| `test/` | automatické testy |

**Podpisový klíč** pro Android je v `android/keystore/` a do repozitáře nepatří. Bez něj nejde vydat aktualizaci, proto ho zálohuj. Když složka chybí, `npm run apk` vytvoří nový klíč.

## Práva

© 2026 Jakub Linart. Všechna práva vyhrazena. Použité knihovny a písma mají vlastní licence, viz [THIRD-PARTY.md](THIRD-PARTY.md).

---

# English

**CLAPPY** is a slate and timecode logger for film and video shoots, for **Android** and **Windows**. It logs slates and important moments with your camera's timecode, and at the end of the day turns them into DaVinci Resolve markers, a spreadsheet or a report. It works offline. The app is in Czech and English.

**Version 1.0.1** · by Jakub Linart

**Contents:** [Quick start](#quick-start) · [Slate mode](#slate-mode) · [Point mode](#point-mode) · [Time and frame rate](#time-and-frame-rate) · [Syncing](#syncing-with-the-camera) · [Today's log](#todays-log) · [Exporting](#exporting) · [Settings](#settings) · [Installation](#installation)

## Quick start

1. Pick the **frame rate** your camera uses.
2. Choose the time: **Real**, **Sync** (camera timecode) or **Zero** (stopwatch).
3. Switch to **Slate** or **Point** mode at the top.
4. Tap the big button for every take or important moment.
5. At the end of the day, tap **Export**.

## Slate mode

The green mode, for shooting by scenes and takes.

![Slate mode on a PC](docs/pc-slate-en.png)

- **Scene, setup, take:** change the numbers with + and −, or type over them.
- **The big Slate button** saves the current timecode with a label such as `14/2/3` (scene / setup / take). The take then goes up by one.
- **Next setup** raises the setup and resets the take to 1.
- **New scene** raises the scene and resets both setup and take to 1.
- **Quick notes** (Sound, Focus, Actor error, Camera error, Good) are added to the last slate with one tap. Use **+ Custom** to add your own.
- **Full-screen slate** shows the timecode, scene, setup, take and project details. Tap the big timecode to open it and tap anywhere to close it.

## Point mode

The orange mode, for moments that are not slates. Useful for theatre, concerts, conferences and long recordings that are not shot in takes.

![Point mode on a PC](docs/pc-point-en.png)

- **Labelled buttons** log a point with one tap: Start, End of show, Applause, Error, Cut, Good take, Intermezzo, Blackout, Curtain.
- **Your own text:** type a note and tap the big **Point** button.
- **Without a note** the point is still saved, with its time as the description.
- **Custom notes** from Settings appear here as extra buttons too.

You can switch modes at any time. Slates and points share one list.

## Time and frame rate

| Time mode | What it shows | When to use it |
|---|---|---|
| **Real** | the device's time of day | the camera uses time-of-day timecode |
| **Sync** | the camera's timecode | the camera has its own free-run timecode |
| **Zero** | a stopwatch you can start, pause and reset | length of a show or recording |

**Frame rates:** 24, 25, 50i, 29.97 DF, 50 and 59.94 DF. The switch is right under the timecode. Changing it keeps the synced time. With 50i, the timecode counts 25 frames per second.

## Syncing with the camera

1. Turn on free-run timecode on the camera and pick the same frame rate in CLAPPY.
2. Switch the time to **Sync** and tap **Scan**.
3. Aim the camera's display into the frame. The digits are read automatically, three times in a row.
4. After the sync, **the app's timecode runs in green under the frame**. Compare it with the camera's display. CLAPPY also reports the difference in frames.
5. If it matches, tap **Done**. If not, tap **Scan again**.

The picture in the frame is a fraction of a second late, so compare with the camera's display itself. If the digits can't be read, take a photo and type them, or use **Enter TC**, where you can also fine-tune by frames. Phone and camera clocks slowly drift apart during the day, so sync again every few hours.

The **Synced … ago** label tracks the age of the sync: green up to 2 hours, orange up to 4 hours, then red with a reminder to sync again.

## Today's log

All slates and points are in one list, newest first, with slates grouped by scene.

- **Filter:** All, Slates, Points, Good. **Search** covers labels, notes and timecode.
- **Summary:** number of slates, points and good takes, and the shooting time of the last day.
- **✓ and ✕** on a row quickly mark it OK or NG.
- **Tap a record** to open its details: note, cameras A–F for slates, rating and delete. A new slate has cameras A and B preselected.
- **A deleted record** can be brought back for a few seconds with **Undo**.

| Rating | Meaning |
|---|---|
| **OK** | good take |
| **NG** | no good |
| **DNU** | do not use |

![Record details](docs/pc-detail-en.png)

## Exporting

![Export](docs/pc-export-en.png)

| Export | File | What it is for |
|---|---|---|
| **DaVinci Resolve markers** | `.edl` | coloured markers right on the timeline |
| **DaVinci markers as text** | `.txt` | readable list for manual entry |
| **CSV spreadsheet** | `.csv` | Excel, Google Sheets, Numbers, with every field |
| **TXT report** | `.txt` | slates by scene and a list of points, for production and editing |
| **JSON backup** | `.json` | complete data that can be loaded back |

An export always contains all records.

**Markers in DaVinci Resolve**

1. In CLAPPY, choose **Export → DaVinci Resolve markers (EDL)**.
2. In Resolve, use a timeline with the same frame rate and timecode as the camera.
3. Choose **Timeline › Import › Timeline Markers from EDL** and pick the file.

Marker colours follow the record: **green** = OK, **red** = NG, **yellow** = DNU, **blue** = unrated slate, **purple** = unrated point. The marker name has the scene, label, cameras and note, without accents.

## Settings

![Settings](docs/pc-settings-en.png)

- **Project:** name, shooting day, director, camera (DoP) and date. Used on the full-screen slate and in exports.
- **Language:** Czech or English.
- **Sound on log:** a short beep, different for slates and points.
- **Real time in exports:** adds the time of day to the text exports. The CSV always has it.
- **Custom notes:** extra buttons for slates and points.
- **Data:** load a backup, delete points, slates or everything.

## Installation

Download the files from [Releases](https://github.com/Nortacz/CLAPPY/releases/latest).

| Device | File |
|---|---|
| Android 10 or newer | `CLAPPY-1.0.1.apk` |
| Windows, installer | `CLAPPY-Setup-1.0.1.exe` |
| Windows, no installation | `CLAPPY-Portable-1.0.1.exe` |

- **Android:** open the APK on the phone and allow installing from unknown sources. The app only asks for the camera and vibration.
- **Windows:** the EXE is not digitally signed, so Windows shows a warning on first launch.
- **Moving from Clapperboard Logger:** CLAPPY is a separate app. In the old app use Export → JSON backup, then in CLAPPY use Settings → Load backup.

## Where the data is

Records stay on the device only. On Android, exports are saved to *Downloads / CLAPPY*. On a PC, a backup is also saved regularly to *Documents\CLAPPY*.

## Keyboard shortcuts (PC)

| Key | Action |
|---|---|
| Space | log a slate |
| Enter | log a point |
| F1 / F2 | Slate / Point mode |
| Esc | close a window or the full-screen slate |

## Building from source

You need [Node.js LTS](https://nodejs.org), and for the APK also Android Studio with the Android 15 platform (API 35).

```
npm ci
npm start        # run the app
npm test         # app and scanner tests
npm run dist     # EXE into dist
npm run apk      # APK into dist
```

The Android signing key belongs in `android/keystore/` and is not part of the repository. If the folder is missing, `npm run apk` creates a new key.

## Rights

© 2026 Jakub Linart. All rights reserved. Bundled libraries and fonts have their own licenses, see [THIRD-PARTY.md](THIRD-PARTY.md).
