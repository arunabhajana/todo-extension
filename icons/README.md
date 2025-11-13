# Extension Icons

Provide the following PNGs in this folder (sizes in pixels):

- icon16.png — toolbar/favicon-sized
- icon32.png — toolbar high-DPI
- icon48.png — extensions page/app icon
- icon128.png — Chrome Web Store listing, notifications

You can use `icon.svg` (vector source) and export PNGs at 16/32/48/128:

- In Figma/Sketch/Illustrator: import `icon.svg` and export at the target sizes.
- Or use any online SVG → PNG converter; be sure to export exact pixel sizes.

After adding PNGs:
- `manifest.json` already references these files under `icons` and `action.default_icon`.
- Notifications use `icons/icon128.png`.

Optional larger sizes for store assets (not referenced by manifest):
- 256x256, 440x280 (promo tiles), screenshots.
