export type Entry = { t: number; who: string; text: string }
export type ActiveEvent = { id: string; start: number }

declare module 'claude-code' {
  interface PluginState {
    'context-town': {
      story: number
      log: Entry[]
      event: ActiveEvent | null
    }
  }
}
