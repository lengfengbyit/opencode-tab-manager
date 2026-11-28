import { Plugin } from "@opencode/plugin"

// TUI-only plugin: the terminal side lives in tui.ts. This entrypoint exists so
// the plugin uses the standard server + TUI discovery layout.
export default Plugin.define({
  id: "tab-manager",
  setup() {},
})
