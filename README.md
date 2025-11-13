# Simple To‑Do Chrome Extension

This is a minimal Google Chrome extension that provides a small to‑do list in the toolbar popup. Tasks are stored using `chrome.storage.local` and persist between browser restarts.

Files:
- `manifest.json` — extension manifest (Manifest V3)
- `popup.html` — the popup page
- `popup.css` — styles
- `popup.js` — UI + storage logic
This is a minimal Google Chrome extension that provides a small to‑do list in the toolbar popup.

Key features added in this version:
- Persistence via `chrome.storage.local`.
- Due dates and reminders (schedules alarms and shows notifications).
- Chrome integrations: toolbar badge (pending count), context menu to add selected text, omnibox keyword `todo` to add tasks, and a keyboard shortcut to open the popup.
- UI improvements (now built with React + Tailwind): animated search icon → search bar, filters (All / Active / Completed), inline edit, priority levels, export/import JSON.

Files:
- `manifest.json` — extension manifest (Manifest V3)
- `background.js` — background service worker for alarms, notifications, context menu and badge updates
- `src/` — React + Tailwind source for the popup
	- `src/index.html`, `src/main.jsx`, `src/popup/App.jsx`, `src/index.css`
- `dist/` — built popup assets; `manifest.json` points `action.default_popup` to `dist/index.html`
- Legacy (kept for reference): `popup.html`, `popup.css`, `popup.js`
- `icons/` — icon assets
	- `icon.svg` — vector source
	- Provide these PNGs: `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`

Build once, then load locally (Developer mode):
1) Build the popup (first time and whenever you change React/Tailwind files)

```powershell
Set-Location -Path 'e:\Projects\to-do-extension'
npm install
npm run build
```

2) Load the extension
- Open Chrome and go to `chrome://extensions`.
- Turn on Developer mode (toggle in the top-right).
- Click Load unpacked and select the folder `e:/Projects/to-do-extension` (the folder that contains `manifest.json`).
- The popup is served from `dist/index.html`. The omnibox keyword is `todo` — type `todo` in the address bar and press Space to add a quick task. You can also select text on a page, right-click and choose "Add to To-Do".

## Publish on GitHub

What to commit (recommended)
- Source code: `manifest.json`, `background.js`, `src/**`, `icons/icon.svg`, build configs (`package.json`, `vite.config.js`, `tailwind.config.cjs`, `postcss.config.cjs`), and `README.md`.
- Do not commit `node_modules` or `dist` (already covered by `.gitignore`).

Create a release zip (locally)
- Optional helper script provided:

```powershell
Set-Location -Path 'e:\Projects\to-do-extension'
scripts\package-extension.ps1
```

This produces `to-do-extension-v<version>.zip` at the project root with only the files needed by users to load the extension (manifest, background.js, dist/, icons/*.png).

Manual GitHub steps
1. Create a new empty repo on GitHub.
2. Initialize git locally and push:

```powershell
Set-Location -Path 'e:\Projects\to-do-extension'
git init
git add .
git commit -m "feat: initial release"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

3. Create a tag and GitHub Release so people can download the zip:

```powershell
# Align the tag with manifest.json version, e.g., v1.1
git tag v1.1
git push origin v1.1
```

- Go to your repo → Releases → Draft a new release → choose tag `v1.1`, add notes, and upload the `to-do-extension-v1.1.zip` file.

Optional: GitHub Actions to build and attach zip on tag
- You can automate packaging and uploading to a release with an action. If you want, I can add a workflow that builds on `push: tags: [ "v*" ]` and uploads the zip automatically.

Permissions used and why:
- `storage`: persist tasks locally.
- `alarms`: schedule reminders for due dates.
- `notifications`: display reminder notifications.
- `contextMenus`: add the "Add to To-Do" context menu.

Testing checklist:
- Load the unpacked extension per steps above.
- Add tasks via the popup (include due date to test reminders).
- Use the omnibox: type `todo buy milk` and press Enter — a new task is added.
- Select text on any page, right-click -> Add to To-Do — the selection is added as a task.
- Verify the badge shows the number of pending tasks.
- For tasks with a due date, wait until the alarm time (or set a near-future due date) and confirm a notification appears. Use the notification buttons to snooze or mark done.
- Export and import tasks via the buttons in the popup.

Notes and next steps:
- The background service worker sets the toolbar badge when tasks change. The popup also syncs with storage changes.
- To publish to the Chrome Web Store you'll need to create icons (`icon128.png` etc.) and follow the publishing flow.
- Icons: add PNGs into `icons/` as listed above. The manifest already references them; notifications use `icons/icon128.png`.

If you'd like, I can now:
- Add icons and wire them into `manifest.json`.
- Add snooze duration choices or richer notification actions.
- Switch to `chrome.storage.sync` (beware quota limits) or implement cloud sync.

