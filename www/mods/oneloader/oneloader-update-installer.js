let GH_AUTH = "";
const fs = require('fs');
const path = require('path');
const StreamZip = require('./modloader/lib/node_stream_zip.js');
if ($modLoader.isInTestMode) return;

if ($modLoader.config && $modLoader.config._autoUpdater && $modLoader.config._autoUpdater.check === "allow" && $modLoader.config._autoUpdater.performUpdate && $modLoader.config._autoUpdater.updateBundleURL) {
    try {
        let headers = {};
        if (GH_AUTH.length > 0) {
            headers["Authorization"] = GH_AUTH;
        }
        window._logLine("Downloading update");
        let bundle = await fetch($modLoader.config._autoUpdater.updateBundleURL, { headers }).then(res => res.arrayBuffer());
        fs.writeFileSync("_oneloader_update.zip", Buffer.from(bundle));
        let zip = new StreamZip.async({ file: "_oneloader_update.zip" });
        let entries = await zip.entries();
        // Release zips contain a top-level "www/" folder. Write its contents into the folder
        // index.html lives in: "<game>/www" on Windows, "OMORI.app/Contents/Resources/app.nw" on macOS
        // (on macOS the working directory is app.nw itself, so writing "www/..." as-is would miss).
        const gameWebRoot = path.dirname(process.mainModule.filename);
        // mkdirSync's { recursive } option needs Node 10.12; the macOS build ships an older Node.
        const mkdirp = (dir) => {
            if (fs.existsSync(dir)) return;
            mkdirp(path.dirname(dir));
            fs.mkdirSync(dir);
        };
        for (let el in entries) {
            const rel = el.replace(/^www(\/|\\|$)/, "");
            if (!rel) continue;
            const target = path.join(gameWebRoot, rel);
            if (entries[el].isDirectory) { mkdirp(target); continue; }
            mkdirp(path.dirname(target));
            fs.writeFileSync(target, await zip.entryData(el));
        }
        $modLoader.config._autoUpdater.performUpdate = false;
        $modLoader.config._autoUpdater.updateBundleURL = undefined;
        $modLoader.config._autoUpdater.lastCheck = Date.now();
        $modLoader.syncConfig();

        fs.unlinkSync("_oneloader_update.zip");
        await zip.close();

        setTimeout(function () {
            $modLoader.syncConfig();
        }, 500);
        setTimeout(function () {
            window.location.reload();
        }, 1000);
    } catch (E) {
        console.log(E);
        window._logLine("Failed to fetch or install update");
    }
}