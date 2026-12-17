<p align="center"><img src="branding/logo.svg" width="96" alt=""></p>

<h1 align="center">Wraither</h1>

<p align="center">A quiet place to write, for Windows. Free, open source, and offline.</p>

<p align="center"><a href="https://github.com/NirDine/Wraither/releases/latest"><b>Download the latest version</b></a></p>

![Wraither's editor](docs/screenshots/editor.png)

## What it does

- **Write without distractions.** Focus mode fades everything but the paragraph or sentence you're on. Typewriter scrolling keeps your line in the middle of the screen. Page view shows where each page ends.
- **Comments and notes.** Leave comments with replies on any passage. Keep loose ideas on a wall of notes and link them to the text they belong to.
- **Versions.** Wraither saves as you type and keeps automatic versions, so you can go back to any earlier draft. Name the ones you want to keep for good.
- **Goals and stats.** Set word goals per file and a daily goal, see your streak, and run timed writing sprints.
- **Spelling and synonyms** in English (US, UK, Canada, Australia), Spanish (every Spanish-speaking country), French, Portuguese (Portugal and Brazil) and German. Right-click a word for suggestions and synonyms.
- **Citations.** Keep your sources in one place and cite them in Chicago, MLA or APA, with a bibliography built for you.
- **Export** to PDF, Word, OpenDocument, Rich Text, EPUB, a web page, Markdown or plain text.
- **Import** Word, OpenDocument, Markdown, plain text and web pages. Comments in Word and OpenDocument files come along, replies included.

![The project gallery](docs/screenshots/gallery.png)

## Your files stay yours

Each project is a single `.wrth` file in a folder you choose, by default `Documents\Wraither`. Double-click one in File Explorer to open it.

- **No account, no servers.** Wraither never uploads your writing anywhere. To have your projects on other computers or backed up, keep the folder in OneDrive, Dropbox or Google Drive. Settings › Files & saving can move it there.
- **A second backup,** if you want one: a daily copy of every project to another drive or folder, kept for 30 days.
- **Online only when needed.** Wraither goes online to check GitHub for a newer version, once a day, which you can turn off in Settings › About. It also does when you import a Google Docs link. Nothing about you or your writing is sent.

## Installing

1. Download `Wraither_x.y.z_x64-setup.exe` from the [latest release](https://github.com/NirDine/Wraither/releases/latest).
2. Run it. It installs for your user account only and doesn't need administrator rights.
3. Choose your spelling languages. Open a language to pick its variants. You can run the installer again later to change them.

The installer isn't code-signed yet, so Windows may show "Windows protected your PC" the first time. Click **More info**, then **Run anyway**.

Wraither updates itself. When a new version is ready, a small notice appears in the corner. Updates keep your spelling languages and settings.

Wraither needs Windows 10 or 11, 64-bit.

## Building from source

You need [Node.js](https://nodejs.org) 22 or later and [Rust](https://rustup.rs) (stable).

```powershell
npm ci
npx tauri dev        # run it while you work on it
npx tauri build      # build the installer, into src-tauri\target\release\bundle\nsis
```

- `public/legacy/` is the app's page. `src-tauri/src/` is the Windows side: files, spelling, export, updates.
- `src-tauri/installer/` holds the installer's script and pictures.
- `src-tauri/dicts/` holds the spelling dictionaries, with their sources and licenses in its README.

## License

Wraither is free software under the [GNU General Public License, version 3 or later](LICENSE).

The logo is a public-domain rose from [SVG Repo](https://www.svgrepo.com). The spelling dictionaries and thesauruses come from LibreOffice's language projects and keep their own licenses; see [src-tauri/dicts](src-tauri/dicts/README.md).
