# Views Drawer

Views Drawer adds a **Views** panel to Obsidian's left sidebar. It lists every Base
(`.base` file) in your vault, so you can jump from one Base to another. It works on
desktop and on mobile, where the panel appears in the left drawer.

## Features

- Lists all `.base` files, sorted by name. The parent folder shows beside each name.
- Tap a Base to open it in the main area. On mobile, the drawer closes so the Base is visible.
- Bases with more than one named view can be expanded (use the arrow). Tap a view to open it.
- The open Base is highlighted. Expanded state is remembered.
- The list updates when Bases are created, renamed, deleted or edited.
- The panel is added to the left sidebar on startup. Use the **Open Views** command to show it again.

## Install with BRAT

This plugin is not in Obsidian's community plugin list. Install it with
[BRAT](https://github.com/TfTHacker/obsidian42-brat):

1. Install and enable **BRAT** from Community plugins.
2. Open BRAT's settings and choose **Add beta plugin**.
3. Enter `ABWalters/obsidian-views-drawer` and confirm.
4. Turn on **Views Drawer** in Community plugins.

To update, BRAT checks the latest GitHub release. You can also use **Check for updates**
in BRAT.

## Development

```bash
npm install
npm run dev      # rebuild main.js on change
npm run build    # typecheck and production build
npm test         # unit tests for parsing and sorting
```

Releases: bump the version with `npm version <x.y.z>`, push the commit and the tag. The
GitHub Actions workflow builds the plugin and attaches `main.js`, `manifest.json` and
`styles.css` to a release named after the tag.

## License

MIT. See [LICENSE](LICENSE).
