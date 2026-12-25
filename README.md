![CLAPPY](docs/banner.png)

**CLAPPY** je klapka a zapisovač timecodu pro natáčení, na **Android** a **Windows**. Zapíše klapku nebo důležitý okamžik s timecodem kamery a na konci dne pošle značky rovnou do DaVinci Resolve. Funguje bez internetu.

*CLAPPY is an offline slate and timecode logger for Android and Windows. It syncs with your camera by reading its timecode display and exports markers to DaVinci Resolve. The app is in Czech and English.*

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
