export type Colors = Record<string, string>

declare module 'claude-code' {
  interface PluginState {
    'couleurs-projet': {
      colors: Shaped<Colors>
      project: string | null
      isPickerOpen: boolean
      openProject: string | null
      projects: string[]
    }
  }
}
