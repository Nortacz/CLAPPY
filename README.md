![CLAPPY](docs/banner.png)

**[Česky](#česky)** · **[English](#english)**

# Česky

**CLAPPY** je klapka a zapisovač timecodu pro natáčení, na **Android** a **Windows**. Zapíše klapku nebo důležitý okamžik s timecodem kamery a na konci dne pošle značky rovnou do DaVinci Resolve. Funguje bez internetu. Aplikace je česky i anglicky (Nastavení → Jazyk).


**Verze 1.0.1** · Jakub Linart

![Telefon: úvodní obrazovka, klapka, skenování, synchronizace, point](docs/telefon.png)

## Co umí

- **Klapka:** obraz, postavení, jetí, kamery A–F, hodnocení OK / NG / DNU a poznámka. Jetí se po zápisu zvýší samo.
- **Point:** jedním klepnutím uloží okamžik, třeba „Potlesk“ nebo „Chyba“. Hodí se na divadlo, koncerty a konference.
- **Tři režimy času:** Real (skutečný čas), Sync (timecode kamery) a Zero (stopky od nuly).
- **Frame rate:** 24, 25, 50i, 29.97 DF, 50 a 59.94 DF.
- **Velká klapka** přes celou obrazovku.
- **Export:** markery pro DaVinci Resolve (EDL), CSV, textový report a záloha JSON.

![PC: klapka](docs/pc-klapka.png)

| Point | Export | Velká klapka |
|---|---|---|
| ![Point](docs/pc-point.png) | ![Export](docs/pc-export.png) | ![Velká klapka](docs/pc-velka-klapka.png) |

## Synchronizace s kamerou

1. Na kameře zapni free-run timecode a v CLAPPY zvol stejný frame rate.
2. Přepni čas na **Sync** a klepni na **Skenovat**.
3. Namiř displej kamery do rámečku. Čísla se čtou sama, třikrát po sobě.
4. Po synchronizaci **běží pod rámečkem zelený timecode aplikace**. Porovnej ho s displejem kamery. CLAPPY mezitím sám hlásí, o kolik snímků se liší.
5. Když sedí, dej **Hotovo**. Když ne, dej **Znovu**.

Obraz v rámečku je o zlomek sekundy pozadu, proto porovnávej přímo s displejem kamery. Když čísla přečíst nejdou, použij **Vyfotit a opsat ručně** nebo **Zadat TC**, kde jde čas i doladit po snímcích. Hodiny telefonu a kamery se během dne pomalu rozcházejí, proto synchronizaci po pár hodinách zopakuj.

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

**CLAPPY** is a slate and timecode logger for film and video shoots, for **Android** and **Windows**. It logs a slate or an important moment with your camera's timecode, and at the end of the day it exports markers for DaVinci Resolve. It works offline. The app is in Czech and English (Settings → Language).

## Features

- **Slate:** scene, setup, take, cameras A–F, an OK / NG / DNU rating and a note. The take number goes up by itself after each slate.
- **Point:** one tap saves a moment, such as "Applause" or "Error". Useful for theatre, concerts and conferences.
- **Three time modes:** Real (time of day), Sync (camera timecode) and Zero (stopwatch from zero).
- **Frame rates:** 24, 25, 50i, 29.97 DF, 50 and 59.94 DF.
- **Full-screen slate.**
- **Export:** DaVinci Resolve markers (EDL), CSV, text report and JSON backup.

## Syncing with the camera

1. Turn on free-run timecode on the camera and pick the same frame rate in CLAPPY.
2. Switch the time to **Sync** and tap **Scan**.
3. Aim the camera's display into the frame. The digits are read automatically, three times in a row.
4. After the sync, **the app's timecode runs in green under the frame**. Compare it with the camera's display. CLAPPY also reports the difference in frames.
5. If it matches, tap **Done**. If not, tap **Scan again**.

The picture in the frame is a fraction of a second late, so compare with the camera's display itself. If the digits can't be read, take a photo and type them, or use **Enter TC**, where you can also fine-tune by frames. Phone and camera clocks slowly drift apart during the day, so sync again every few hours.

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
