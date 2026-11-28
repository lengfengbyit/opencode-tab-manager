import { Plugin } from "@opencode/plugin/tui"
import { For, Show, createMemo, createSignal } from "solid-js"

const NEW_TAB_ID = "new"
const MAX_TITLE = 60

type Row = { sessionID: string; title: string; active: boolean; index: number }

export default Plugin.define({
  id: "tab-manager",
  setup(context) {
    const theme = context.theme
    const tabs = context.ui.tabs
    const dialog = context.ui.dialog

    let inputRef

    const [open, setOpen] = createSignal(false)
    const [mode, setMode] = createSignal("input")
    const [rows, setRows] = createSignal([])
    const [selected, setSelected] = createSignal(0)
    const [filter, setFilter] = createSignal("")

    const visible = createMemo(() => {
      const query = filter().trim().toLowerCase()
      const list = rows()
      if (!query) return list
      return list.filter((row) => row.title.toLowerCase().includes(query))
    })

    const titleOf = (tab) => {
      const session = context.data.session.get(tab.sessionID)
      const raw = session?.title ?? tab.title ?? "Untitled session"
      const text = String(raw).replace(/\s+/g, " ").trim() || "Untitled session"
      return text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE - 1)}…` : text
    }

    const load = () => {
      const list = tabs
        .list()
        .filter((tab) => tab.sessionID && tab.sessionID !== NEW_TAB_ID)
        .map((tab) => ({
          sessionID: tab.sessionID,
          title: titleOf(tab),
          active: Boolean(tab.active),
          index: tab.index ?? 0,
        }))
        .sort((a, b) => a.index - b.index)
      setRows(list)
      setSelected((prev) => Math.max(0, Math.min(prev, list.length - 1)))
      return list
    }

    const clamp = () => {
      const count = visible().length
      if (count === 0) {
        setSelected(0)
        return
      }
      setSelected((prev) => Math.max(0, Math.min(prev, count - 1)))
    }

    const move = (delta) => {
      const count = visible().length
      if (count === 0) return
      setSelected((prev) => (prev + delta + count) % count)
    }

    const selectedRow = () => visible()[selected()]

    const toast = (message, variant = "info") => {
      context.ui.toast.show({ message, variant })
    }

    const closeDialog = () => {
      dialog.clear()
      setOpen(false)
    }

    const toInput = () => {
      setMode("input")
      setTimeout(() => {
        try {
          inputRef?.focus()
        } catch {
          /* ignore */
        }
      }, 10)
    }

    const toList = () => {
      setMode("list")
      setTimeout(() => {
        try {
          inputRef?.blur()
        } catch {
          /* ignore */
        }
      }, 10)
    }

    // Closed tabs linger in the tab store for a frame or two; wait for the
    // store to drop them before rebuilding the list.
    const reloadAfterClose = (closed) => {
      const started = Date.now()
      const wait = () => {
        const present = new Set(tabs.list().map((tab) => tab.sessionID))
        if (closed.some((id) => present.has(id)) && Date.now() - started < 600) {
          setTimeout(wait, 50)
          return
        }
        load()
        clamp()
        if (rows().length === 0) {
          closeDialog()
          toast("No open tabs", "info")
          return
        }
        if (visible().length === 0) setFilter("")
      }
      setTimeout(wait, 50)
    }

    const switchSelected = () => {
      const row = selectedRow()
      if (!row) return
      tabs.focus(row.sessionID)
      closeDialog()
    }

    const closeOne = () => {
      const row = selectedRow()
      if (!row) return
      tabs.close(row.sessionID)
      reloadAfterClose([row.sessionID])
    }

    const closeOthers = () => {
      const row = selectedRow()
      if (!row) return
      const closed = []
      for (const item of rows()) {
        if (item.sessionID === row.sessionID) continue
        if (tabs.close(item.sessionID)) closed.push(item.sessionID)
      }
      tabs.focus(row.sessionID)
      if (closed.length) reloadAfterClose(closed)
    }

    const closeAll = () => {
      const closed = []
      for (const item of rows()) {
        if (tabs.close(item.sessionID)) closed.push(item.sessionID)
      }
      if (closed.length) reloadAfterClose(closed)
    }

    const showList = () => {
      if (!tabs.enabled()) {
        toast('Session tabs are disabled. Set "tabs.mode" to "on" in cli.json.', "warning")
        return
      }
      const list = load()
      if (list.length === 0) {
        toast("No open tabs", "info")
        return
      }
      const current = list.find((row) => row.active)
      setSelected(current ? list.indexOf(current) : 0)
      setFilter("")
      setMode("input")
      setOpen(true)
      dialog.set({ size: "medium", centered: true })
      dialog.show(
        () => (
          <box
            flexDirection="column"
            paddingTop={1}
            paddingBottom={1}
            paddingLeft={2}
            paddingRight={2}
            gap={1}
          >
            <text fg={theme.text.base}>Tabs</text>
            <Show
              when={mode() === "input"}
              fallback={
                <text fg={theme.text.muted}>
                  {filter() ? filter() : "Press i to search"}
                </text>
              }
            >
              <input
                ref={(el) => {
                  inputRef = el
                  if (el) {
                    try {
                      el.focus()
                    } catch {
                      /* ignore */
                    }
                  }
                }}
                value={filter()}
                placeholder="Search tabs…"
                onInput={(value) => {
                  setFilter(typeof value === "string" ? value : "")
                  clamp()
                }}
              />
            </Show>
            <box flexDirection="column">
              <For each={visible()}>
                {(row, index) => (
                  <box
                    paddingLeft={2}
                    backgroundColor={
                      index() === selected() && mode() === "list"
                        ? theme.background.action.primary.selected
                        : undefined
                    }
                  >
                    <text fg={theme.text.base}>
                      {index() === selected() ? "▸ " : "  "}
                      {row.title}
                      {row.active ? "  · current" : ""}
                    </text>
                  </box>
                )}
              </For>
              <Show when={visible().length === 0}>
                <text fg={theme.text.muted}>No matching tabs</text>
              </Show>
            </box>
            <text fg={theme.text.muted}>
              ↑↓ move · enter switch · i search · x close · o others · a all
            </text>
          </box>
        ),
        () => {
          setOpen(false)
        },
      )
    }

    context.keymap.layer(() => ({
      mode: "modal",
      priority: 20,
      enabled: () => open(),
      commands: [
        {
          id: "tab-manager.enter",
          title: "Use selection",
          group: "Tabs",
          bind: "enter",
          run: () => (mode() === "input" ? toList() : switchSelected()),
        },
        {
          id: "tab-manager.up",
          title: "Previous tab",
          group: "Tabs",
          bind: "up,k",
          enabled: () => mode() === "list",
          run: () => move(-1),
        },
        {
          id: "tab-manager.down",
          title: "Next tab",
          group: "Tabs",
          bind: "down,j",
          enabled: () => mode() === "list",
          run: () => move(1),
        },
        {
          id: "tab-manager.close",
          title: "Close tab",
          group: "Tabs",
          bind: "x",
          enabled: () => mode() === "list",
          run: closeOne,
        },
        {
          id: "tab-manager.others",
          title: "Close other tabs",
          group: "Tabs",
          bind: "o",
          enabled: () => mode() === "list",
          run: closeOthers,
        },
        {
          id: "tab-manager.all",
          title: "Close all tabs",
          group: "Tabs",
          bind: "a",
          enabled: () => mode() === "list",
          run: closeAll,
        },
        {
          id: "tab-manager.search",
          title: "Search tabs",
          group: "Tabs",
          bind: "i",
          enabled: () => mode() === "list",
          run: toInput,
        },
        {
          id: "tab-manager.dismiss",
          title: "Close tabs",
          group: "Tabs",
          bind: "escape",
          run: closeDialog,
        },
      ],
    }))

    context.keymap.layer(() => ({
      mode: "global",
      priority: 5,
      commands: [
        {
          id: "tab-manager.list",
          title: "Tabs",
          group: "Session",
          bind: "shift+t",
          palette: true,
          slash: { name: "tabs" },
          run: () => showList(),
        },
      ],
      bindings: ["tab-manager.list"],
    }))
  },
})
