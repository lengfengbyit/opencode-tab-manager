# opencode-tab-manager

An [OpenCode](https://opencode.ai) TUI plugin that lists the open session tabs
and lets you switch between them or close them without hunting for the tab
strip.

## Features

- Lists every open session tab, with the active one marked `current`.
- Two focus states, so plain letters are always safe:
  - **Search box focused** – typing filters the list.
  - **List focused** – plain letters act on the selection.
- Switch to a tab, close one, close all but one, or close everything.
- Search filters by title; the list refreshes in place after every close.

## Install

Requires OpenCode V2.

Pick one:

```sh
# from npm once the package is published
opencode plugin add opencode-tab-manager
```

```sh
# straight from this repository (no npm publish needed)
opencode plugin add github:lengfengbyit/opencode-tab-manager
```

```sh
# or clone into the global plugin directory
git clone https://github.com/lengfengbyit/opencode-tab-manager \
  ~/.config/opencode/plugins/tab-manager
```

or download the folder and place it at
`~/.config/opencode/plugins/tab-manager`. OpenCode discovers it automatically,
no configuration needed.

## Usage

Open with `shift+t`, `/tabs`, or Ctrl+P → “Tabs”.

| State | Key | Action |
| --- | --- | --- |
| either | `esc` | Close the dialog |
| search | `enter` | Focus the list |
| search | letters | Filter the list |
| list | `↑` / `↓` (or `k` / `j`) | Move selection |
| list | `enter` | Switch to the selected tab |
| list | `i` | Back to the search box |
| list | `x` | Close the selected tab |
| list | `o` | Keep the selected tab, close the rest |
| list | `a` | Close all tabs |

If no tabs remain the dialog closes and shows a toast.

Session tabs must be enabled: set `"tabs": { "mode": "auto" }` (or `"on"`) in
`~/.config/opencode/cli.json`. Otherwise the plugin shows a warning toast.

## Files

- `tui.tsx` – the whole plugin: list, focus handling, keymap.
- `index.ts` – empty server entrypoint, kept so the package follows the standard
  server + TUI plugin layout.

## Change the shortcut

Edit `bind: "shift+t"` in `tui.tsx`; the file reloads automatically when saved.

## License

MIT. See [LICENSE](./LICENSE).
