# Views Drawer

Views Drawer adds a **Views** panel to Obsidian's left sidebar. It lists every Base
(`.base` file) in your vault, so you can jump from one Base to another. It works on
desktop and on mobile, where the panel appears in the left drawer.

## Features

- Lists all `.base` files, sorted by name. When two Bases share a name, each row shows the
  part of its folder path that differs.
- Tap a Base's name to open it in the main area. On mobile, the drawer closes so the Base is
  visible.
- A Base with more than one named view shows a count button on the right. Tap it to open a
  page for that Base, with its views. Tap a view to open it. **All Bases** goes back to the
  list, where the scroll position is kept.
- Hold a Base or view (long press on mobile, right-click on desktop) to open Obsidian's menu:
  **Open in new tab**, **Move to group…**, **Pin to top** or **Unpin**, and **Hide** or
  **Unhide**.
- **Pinned** lists pinned Bases and views at the top, in the order you pinned them. A pinned
  view also stays in its Base, and shows the Base's name on the right. A pinned Base appears
  only under Pinned.
- **Your groups** come after Pinned, in the order you set. Tap a group's heading to open or
  close it. A closed group shows how many items it holds. Hold or right-click its heading to
  **Rename…**, **Move up**, **Move down**, or **Delete group**. Deleting a group never deletes
  files: its Bases and views go back to **Other Bases**. Empty groups stay in the list.
- **Move to group…** lists your groups, with the current one ticked. **New group…** asks for
  a name and moves the item into it. **Remove from group** puts it back in **Other Bases**.
  Group names are trimmed, and a name already in use is refused.
- Items in a group are sorted A to Z. A grouped view shows its Base's name on the right, and
  stays on its Base's page. While an item is pinned or hidden, it is listed under Pinned or
  Hidden instead of its group. When you unpin or unhide it, it returns to its group.
- **Other Bases** holds the Bases that are in no group. Without any groups, the list looks as it
  did before groups existed.
- **Hidden (n)** is collapsed at the end. It lists hidden Bases and hidden views. A hidden
  view leaves its Base's page. A hidden Base leaves the list, and so do its views.
- Each item is pinned, hidden, or neither. Pinning an item unhides it, and hiding it unpins it.
- The open Base is highlighted.
- The list updates when Bases are created, renamed, deleted or edited.
- Pins, hidden items and group membership follow Base and folder renames. They are removed when
  a Base stays deleted for 10 seconds. A file that is deleted and created again, as some sync
  tools do, keeps its pins and its group.
- Changes to `data.json` from sync are picked up without a restart.
- The panel is added to the left sidebar on startup. Use the **Open Views** command to show it again.

Saved data (plugin data, `data.json`) holds two lists of keys, and the groups:

```json
{
  "pinned": ["Projects/Tasks.base", "Projects/Tasks.base#Today"],
  "hidden": ["Old.base"],
  "groups": [{ "name": "Work", "items": ["Projects/Tasks.base", "Notes.base#All"] }]
}
```

A key is a Base path, or a Base path and a view name joined by `#`. An item is in at most one
group. Which groups are open is kept on each device, not in `data.json`.

Update Views Drawer on every device before you create groups.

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
