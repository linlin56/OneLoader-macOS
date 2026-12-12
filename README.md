# OneLoader for macOS
Fork of [rphsoftware/oneloader](https://github.com/rphsoftware/oneloader) patched to run on the **macOS Steam version** of OMORI.

Upstream OneLoader targets the Windows build. The macOS build ships a much older engine (NW.js 0.29 / Chromium 65, x86-64 running under Rosetta on Apple Silicon), on which upstream OneLoader hangs on a black screen and then crashes.

## What this fork changes
- **No more hang at startup** (`modloader/early_loader.js`): Rollup used to be loaded at startup through a dynamic `import()` of a blob URL, which never resolves on Chromium 65. It is now loaded lazily, only if a mod actually ships an ES-module (`.mjs`) plugin. Such mods may still not work on macOS; regular mods (text, data, plugins, images) are not affected.
- **Mod assets are actually served** (`modloader/vfs_web.js`): files requested over the web layer (images, fonts, videos…) were only intercepted under `/www/`. On macOS the web root is the `app.nw` folder itself (`/`), so modded assets were silently ignored. The web root is now derived from the location of `index.html` (`/www/` on Windows, `/` on macOS).
- **Language detection** (`modloader/_oneloader_configuration.js`): `js/plugins.js` is read relative to the game folder instead of a hard-coded `www/` path.
- **Auto-updates come from this fork** (`mods/oneloader/oneloader-updater.js`, `oneloader-update-installer.js`): the updater checks this repository's releases instead of upstream's, and installs the update into the right folder on macOS (`app.nw`, not `app.nw/www`).

## Installation (macOS)
The [mods.one wiki instructions](https://omori.wiki.mods.one/installing_oneloader) are written for Windows; on macOS, do this instead:

1. **Disable the Steam overlay for OMORI** (required, see below): in Steam, right-click OMORI → *Properties…* → *General* → untick *Enable the Steam Overlay while in-game*.
2. Locate the game files: right-click OMORI → *Manage* → *Browse local files*. Right-click `OMORI` (the app) → *Show Package Contents*, then open `Contents/Resources/app.nw`.
   This `app.nw` folder is the macOS equivalent of the `www` folder on Windows.
3. Optional but recommended: make a copy of `app.nw/index.html` (and of your `save` folder, if you have one) somewhere safe.
4. Copy **the contents of this repository's `www` folder** (`index.html`, `modloader/`, `mods/`) into `app.nw`, replacing existing files when asked.
5. Put your mods in `app.nw/mods/` (folders or `.zip` files).
6. Launch OMORI **from Steam**. You should see the OneLoader loading screen, then the title screen.

When the game asks about **auto-updates**, you can enable them: updates are downloaded from this fork's releases, so the macOS fixes are kept. (Do not install upstream OneLoader over this fork: it would bring back the startup hang.)

To uninstall, restore your copy of `index.html` (or use *Verify integrity of game files* in Steam) and delete `app.nw/modloader` and `app.nw/mods`.

### Why the Steam overlay must be disabled
With the overlay enabled, the game crashes (`EXC_BAD_ACCESS` / `SIGSEGV`) a few seconds after the loading screen. The crashing thread is Chromium's `StackSamplingProfiler`: it periodically unwinds the main thread's stack, which contains frames injected by Steam's `gameoverlayrenderer.dylib`; under Rosetta, unwinding through those frames dereferences a null pointer in `libunwind`. OneLoader's longer startup gives the profiler more chances to hit this, so the crash shows up reliably with OneLoader. With the overlay disabled, those frames are gone and the game runs normally.

## Making a release (maintainers)
1. Bump `"version"` in `www/mods/oneloader/mod.json` (e.g. `1.5.1`) and commit.
2. Zip the `www` folder so that `www/` is at the root of the archive: `zip -r OneLoader-<version>.zip www -x '*.DS_Store'`.
3. Create a GitHub release tagged `v<version>`, with the zip as its **first** asset. The release notes **must end with** `auid=<version>` (same value as in `mod.json`): the auto-updater compares it with the installed version and downloads the first asset of the latest release.

## macOS notes
- The log file is `OMORI.app/Contents/Resources/app.nw/latest.log`.
- For problems specific to macOS, open an issue on this fork; for anything else, use the [upstream repository](https://github.com/rphsoftware/oneloader).

---

## Original README

High performance mod loader for OMORI

![](https://img.colon-three.com/onebanner-2.png)

<sup>OneLoader mascot art by [bajamaid](https://twitter.com/bajamaid)</sup>

### Credits/Licensing
This project contains in part or in full the following projects:

- [GOMORI](https://github.com/gilbert142/gomori) | License: **MIT** | Degree of use: Certain encryption primitives, the index.html used for backwards compatibility
- [node-stream-zip](https://github.com/antelle/node-stream-zip) | License: **MIT** | Degree of use: Library used in full to process mods bundled in zip files
- [JSON-Patch](https://github.com/Starcounter-Jack/JSON-Patch) | License: **MIT** | Degree of use: Library used in full to apply patches to game data
- [Rollup](https://github.com/rollup/rollup) | License: [Multiple](https://github.com/rollup/rollup/blob/master/LICENSE.md) | Degree of use: Building plugins shipped as ES modules

Additionally, I'd like to thank the developers of GOMORI for kick-starting the modding community and laying the necessary ground work for modloader development.

### Installation:
Please reference the [mods.one modding wiki](https://omori.wiki.mods.one/installing_oneloader) for instructions on how to install

### Making mods
Because this modloader aims to be a drop-in GOMORI replacement, you can follow mod making instructions from the [GOMORI repository](https://github.com/gilbert142/gomori). As more features are added to OneLoader that GOMORI doesn't implement, they will be implemented here.

### Usage
- **Logging:** OneLoader writes a text file into the game's main folder called `latest.log`. It contains a timestamped list of everything that has happened since the game started that has relevance to the debugging of OneLoader.
- **Command line parameters:** While OMORI by default doesn't accept any command line parameters, and worse, breaks, OneLoader allows you to specify command line options and itself accepts two:
  - `--no-mods`: Start the game in safe mode, skip loading and injection of any mods
  - `--dump-overlay`: Dumps all "built" files to a directory on disk for debugging purposes. Can be used to create modloader-less mods that simply replace game files
- **Conflict resolution:** When you add any mods that conflict with each other, please be prepared to use a mouse to select which mod to prefer during the conflict resolution step.

### Advantages and Disadvantages vs GOMORI
#### Advantages
- OneLoader is capable of loading large mods in a short amount of time
- OneLoader has a significantly smaller memory footprint (Tested on the [OMOCORD MOD](https://mods.one/mod/omocord), GOMORI used 1.6 GB on game main menu, OneLoader used 200 MB). This means that you can actually run larger amounts of mods on weaker machines (or powerful machines hindered by high idle memory usage or a low amount of memory available in the first place)
- OneLoader has a semi-graceful system for handling file conflicts: When 2 mods attempt to modify the same file, OneLoader will prompt the user asking which mod they would like to prioritize. GOMORI on the other falls back to undefined/undocumented behaviour and throws an error.
- OneLoader produces a human-readable and fairly precise log file which can significantly aid in mod and modloader debugging.
- On SSD systems, OneLoader is much gentler when it comes to write cycles: The only writes it does are when creating logs, meaning around 50 KB per game session. GOMORI on the other hand has to patch all game files on disk every time it starts, causing significant wear with large mods or mod packs.
- OneLoader doesn't leave any residue in main game files and assets (Unlike GOMORI's .BASIL files mandatory for restoring removed mods)
- OneLoader doesn't require that your zips and mod folders be named precisely following the mod id, they can have any name.
- OneLoader will run even without a `mods` folder or a `save` folder present. It will simply create them.

#### Disadvantages
- GOMORI has theoretically marginally higher runtime performance than OneLoader, although the difference is small enough that on most machines it doesn't matter.
- GOMORI doesn't lock the mods folder, allowing you to edit it while the game is running
- OneLoader cannot load mods that utilize the `exec` field in the `mod.json`. (According to internal analysis, no mod on mods.one makes use of that field)

### Reporting issues
If you encounter any issue or bug, please open a github issue in this repository and attach the following:
- List of all mods you have installed (download links or files)
- A copy of the `latest.log` file from the game session where the bug/error occured

### Get in touch with the developer
You can reach me via Discord through DMs ( Rph#9999 is my tag ), via the [OMORI discord](https://discord.gg/omori) (Simply tag me in modding-discussion) or via the [mods.one discord](https://discord.gg/EDTMF85Hnp)
