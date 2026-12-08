import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { makeColors } from './make-colors.js'

import type { Colors } from '../types'

const EMOJI_HUES: Record<string, string> = {
  '🔴': '#d63b2f',
  '🩷': '#e0559a',
  '🟠': '#e07b1f',
  '🟡': '#c9a400',
  '🟢': '#3f9a4a',
  '🩵': '#2fa8c9',
  '🔵': '#2f6fd1',
  '🟣': '#8a4fc9',
  '🟤': '#8b5a3c',
  '🩶': '#7a7d85',
  '⚫': '#3a3a38',
  '⚪': '#9a9890',
}
const TITLE_MARKS = ['🔴', '🩷', '🟠', '🟡', '🟢', '🩵', '🔵', '🟣']
const NO_FOLDER = 'Sans dossier'
const PANE = 'couleurs-projet'
const STORE_KEY = 'colors'
const SESSIONS = 'ccd_session_mgmt'

const colors = atom({ plugin: 'couleurs-projet', key: 'colors' } as const, {}, { shape: 'colors-hex-1' })
const project = atom({ plugin: 'couleurs-projet', key: 'project' } as const, null)
const isPickerOpen = atom({ plugin: 'couleurs-projet', key: 'isPickerOpen' } as const, false)
const openProject = atom({ plugin: 'couleurs-projet', key: 'openProject' } as const, null)
const projects = atom({ plugin: 'couleurs-projet', key: 'projects' } as const, [])

type Session = { sessionId: string; title: string; cwd: string; isArchived?: boolean }

export const projectOf = (cwd: string): string => {
  if (cwd.includes('/scratch-workspaces/')) return NO_FOLDER
  return cwd.replace(/\/\.claude\/worktrees\/.*$/, '')
}

export const projectName = (key: string): string =>
  key === NO_FOLDER ? key : key.split('/').pop() || key

export const withoutEmoji = (title: string): string =>
  Object.keys(EMOJI_HUES).reduce(
    (rest, mark) => (rest.startsWith(mark + ' ') ? rest.slice(mark.length + 1) : rest),
    title,
  )

export const withEmoji = (title: string, emoji: string): string => `${emoji} ${withoutEmoji(title)}`

export const titleFor = (title: string, emoji: string | null): string =>
  emoji === null ? withoutEmoji(title) : withEmoji(title, emoji)

export const retitlesFor = (sessions: Session[], key: string, emoji: string | null): Session[] =>
  sessions
    .filter(session => !session.isArchived && !isWaitingFolder(session.cwd) && projectOf(session.cwd) === key)
    .map(session => ({ ...session, title: titleFor(session.title, emoji) }))
    .filter(session => session.title !== sessions.find(was => was.sessionId === session.sessionId)?.title)

const toRgb = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const toHex = (rgb: number[]): string => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

export const mix = (hex: string, toward: string, amount: number): string => {
  const from = toRgb(hex)
  const to = toRgb(toward)
  return toHex(from.map((v, i) => v + ((to[i] ?? v) - v) * amount))
}

export const hslToHex = (hue: number, saturation: number, lightness: number): string => {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const part = (n: number) => {
    const k = (n + hue / 30) % 12
    return lightness - chroma / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return toHex([part(0), part(8), part(4)].map(v => v * 255))
}

export const hueOf = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = toRgb(hex).map(v => v / 255)
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta === 0) return 0
  const sector = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return (sector * 60 + 360) % 360
}

const SWATCHES: [string, string][] = [
  ['#d64541', '🔴'],
  ['#e8833a', '🟠'],
  ['#e2b71f', '🟡'],
  ['#3f9a4a', '🟢'],
  ['#1fa3a3', '🩵'],
  ['#2f6fd1', '🔵'],
  ['#8a4fc9', '🟣'],
  ['#d6458f', '🩷'],
  ['#8b5a3c', '🟤'],
  ['#7a7d85', '🩶'],
]

export const PALETTE: string[] = SWATCHES.map(([hex]) => hex)
const SWATCH_EMOJI = new Map(SWATCHES)

const hueGap = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

export const emojiFor = (hex: string): string =>
  SWATCH_EMOJI.get(hex) ??
  TITLE_MARKS.reduce((best, mark) =>
    hueGap(hueOf(EMOJI_HUES[mark] ?? hex), hueOf(hex)) < hueGap(hueOf(EMOJI_HUES[best] ?? hex), hueOf(hex)) ? mark : best,
  )

export const toColor = (stored: string): string | undefined =>
  /^#[0-9a-f]{6}$/i.test(stored) ? stored : (SWATCHES.find(([, mark]) => mark === stored)?.[0] ?? EMOJI_HUES[stored])

const STRENGTHS = [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0]

const blocksPaint = (problems: string[]) => problems.some(line => line.startsWith("Desktop won't paint"))

const lookAt = (hue: string, strength: number) => {
  const light = (amount: number) => mix(hue, '#ffffff', amount + (1 - amount) * 0.6 * (1 - strength))
  const dark = (amount: number) => mix(hue, '#121211', amount + (1 - amount) * 0.6 * (1 - strength))
  return makeColors({
    label: `Projet ${hue}`,
    roles: { accent: hue },
    light: {
      gray: {
        anchors: {
          'surface-0': light(0.8),
          'surface-1': light(0.86),
          'surface-2': light(0.92),
          'text-primary': mix(hue, '#141413', 0.88),
          'text-secondary': mix(hue, '#141413', 0.72),
          'text-muted': mix(hue, '#141413', 0.6),
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': dark(0.9),
          'surface-1': dark(0.88),
          'surface-2': dark(0.86),
          'surface-3': dark(0.86),
          'text-primary': mix(hue, '#f4f3ef', 0.9),
          'text-secondary': mix(hue, '#f4f3ef', 0.75),
          'text-muted': mix(hue, '#f4f3ef', 0.6),
        },
      },
    },
  })
}

export const lookFor = (hue: string) => {
  for (const strength of STRENGTHS) {
    const look = lookAt(hue, strength)
    if (!blocksPaint(look.problems)) return { ...look, strength }
  }
  return { ...lookAt(hue, 0), strength: 0 }
}

async function paint($: EngineInterface, key: string) {
  const hue = (await read($, colors))[key]
  if (hue === undefined) return
  const { theme, problems } = lookFor(hue)
  const unpainted = problems.find(line => blocksPaint([line]))
  if (unpainted !== undefined) $.ui.toast(`couleurs-projet : ${unpainted}`)
  const set = await $.theme.set({
    colors: theme,
    backdrop: { gradient: { stops: ['surface-0', 'surface-2'] } },
  })
  if (!set.isDrawn) $.ui.toast(`couleurs-projet : fond non affiché (${set.reason})`)
}

export const isScratchFolder = (name: string): boolean => name.includes('-scratch-workspaces-')
export const isWorktreeFolder = (name: string): boolean => name.includes('--claude-worktrees-')
export const cwdIn = (head: string): string | undefined => /"cwd":"((?:[^"\\]|\\.)*)"/.exec(head)?.[1]

async function cwdOfFolder($: EngineInterface, folder: string): Promise<string | undefined> {
  const transcripts = (await $.fs.list(folder)).filter(entry => entry.kind === 'file' && entry.name.endsWith('.jsonl'))
  for (const transcript of transcripts.slice(0, 3)) {
    const head = await $.fs.read(`${folder}/${transcript.name}`, { length: 65536 })
    const cwd = cwdIn(head)
    if (cwd !== undefined) return cwd
  }
  return undefined
}

async function loadProjects($: EngineInterface) {
  const root = $.plugin.root
  const claudeDir = root.slice(0, root.indexOf('/.claude/') + '/.claude'.length)
  const projectsDir = `${claudeDir}/projects`
  const folders = (await $.fs.list(projectsDir)).filter(
    entry => entry.kind === 'dir' && !isScratchFolder(entry.name) && !isWorktreeFolder(entry.name),
  )
  const found = new Set<string>([NO_FOLDER])
  for (const folder of folders) {
    const cwd = await cwdOfFolder($, `${projectsDir}/${folder.name}`)
    if (cwd !== undefined) found.add(projectOf(cwd))
  }
  const sorted = [...found].sort((a, b) => projectName(a).localeCompare(projectName(b)))
  await update($, projects, () => sorted)
}

export const isWaitingFolder = (cwd: string): boolean => cwd.includes('/.claude/spares/')

async function refreshProject($: EngineInterface) {
  const root = await $.session.root()
  if (isWaitingFolder(root)) return
  const key = projectOf(root)
  const before = (await read($, colors))[key]
  await loadColors($)
  const after = (await read($, colors))[key]
  if (key === (await read($, project)) && after === before) return
  await update($, project, () => key)
  if (after === undefined && before !== undefined) await $.theme.clear()
  await paint($, key)
}

async function callJson<T>($: EngineInterface, tool: string, args: Record<string, unknown>): Promise<T> {
  const result = await $.mcp.call(SESSIONS, tool, args)
  const text = result.content.map(block => (block.type === 'text' ? block.text : '')).join('')
  if (result.isError || !/^[[{]/.test(text.trim())) throw new Error(`${tool}: ${text.slice(0, 200)}`)
  return JSON.parse(text) as T
}

async function retitle($: EngineInterface, session: Session, emoji: string | null) {
  const title = titleFor(session.title, emoji)
  if (title === session.title) return
  await $.mcp.call(SESSIONS, 'set_session_title', { session_id: session.sessionId, title })
}

async function retitleProject($: EngineInterface, key: string, emoji: string | null) {
  const others = await callJson<Session[]>($, 'list_sessions', { limit: 20 })
  for (const session of retitlesFor(others, key, emoji)) {
    await $.mcp.call(SESSIONS, 'set_session_title', { session_id: session.sessionId, title: session.title })
  }
}

export const normalizeColors = (stored: Record<string, string>): Colors =>
  Object.fromEntries(
    Object.entries(stored).flatMap(([key, value]) => {
      const color = toColor(value)
      return color === undefined ? [] : [[key, color]]
    }),
  )

async function loadColors($: EngineInterface) {
  const stored = (await $.store.get(STORE_KEY)) as Record<string, string> | undefined
  await update($, colors, () => normalizeColors(stored ?? {}))
}

async function setColor($: EngineInterface, key: string, hue: string | null) {
  const rest = Object.fromEntries(Object.entries(await read($, colors)).filter(([name]) => name !== key))
  const next = hue === null ? rest : { ...rest, [key]: hue }
  await $.store.set(STORE_KEY, next)
  await update($, colors, () => next)
  const emoji = hue === null ? null : emojiFor(hue)
  if (key === (await read($, project))) {
    if (hue === null) await $.theme.clear()
    else await paint($, key)
    await retitle($, await callJson<Session>($, 'get_session', { session_id: 'self' }), emoji)
  }
  await retitleProject($, key, emoji).catch(error =>
    $.ui.toast(`couleurs-projet : anciennes conversations non renommées (${String(error)})`),
  )
}

async function applyToSelf($: EngineInterface) {
  const key = await read($, project)
  if (key === null) return
  const hue = (await read($, colors))[key]
  if (hue === undefined) return
  const self = await callJson<Session>($, 'get_session', { session_id: 'self' })
  await retitle($, self, emojiFor(hue))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'couleurs', description: 'Choisir la couleur de chaque projet' })
    await loadColors($)
    await refreshProject($)
    $.clock.every(5000, () => refreshProject($).catch(error => $.ui.toast(`couleurs-projet : ${String(error)}`)))
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await refreshProject($).catch(error => $.ui.toast(`couleurs-projet : ${String(error)}`))
    await applyToSelf($).catch(error => $.ui.toast(`couleurs-projet : ${String(error)}`))
    return next(e)
  })

  on('command.run', { command: 'couleurs' }, async $ => {
    await loadColors($)
    await $.ui.open({ id: PANE, title: 'Couleurs par projet' })
    await loadProjects($).catch(error => $.ui.toast(`couleurs-projet : liste des projets illisible (${String(error)})`))
    return { text: 'Panneau des couleurs ouvert.' }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refreshProject($).catch(error => $.ui.toast(`couleurs-projet : ${String(error)}`))
    await applyToSelf($).catch(error => $.ui.toast(`couleurs-projet : ${String(error)}`))
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const key = await read($, project)
    if (key === null || e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const hue = (await read($, colors))[key]
    const isOpen = await read($, isPickerOpen)
    return (
      <Box flexDirection="row" gap={1}>
        <Button key="pastille" label="Couleur du projet" onPress={() => update($, isPickerOpen, open => !open)}>
          {hue === undefined ? <Text dimColor>◯</Text> : <Text color={hue}>●</Text>}
        </Button>
        <Text>{projectName(key)}</Text>
        {isOpen && (
          <Button
            key="pick-none"
            label="Aucune couleur"
            onPress={async () => {
              await update($, isPickerOpen, () => false)
              await setColor($, key, null)
            }}
          >
            <Text dimColor>◯</Text>
          </Button>
        )}
        {isOpen &&
          PALETTE.map(swatch => (
            <Button
              key={`pick-${swatch}`}
              label={swatch}
              onPress={async () => {
                await update($, isPickerOpen, () => false)
                await setColor($, key, swatch)
              }}
            >
              <Text color={swatch}>●</Text>
            </Button>
          ))}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const map = await read($, colors)
    const current = await read($, project)
    const opened = await read($, openProject)
    const known = await read($, projects)
    const keys = [...new Set([...(current ? [current] : []), ...known, ...Object.keys(map)])]
    return (
      <Box flexDirection="column" gap={1}>
        <Text dimColor>Clique une pastille pour changer la couleur du projet. Le mode clair et le mode sombre s'adaptent seuls.</Text>
        {keys.map(key => (
          <Box key={`row-${key}`} flexDirection="column">
            <Box flexDirection="row" gap={1}>
              <Button
                key={`open-${key}`}
                label={`Couleur de ${projectName(key)}`}
                onPress={() => update($, openProject, was => (was === key ? null : key))}
              >
                {map[key] === undefined ? <Text dimColor>◯</Text> : <Text color={map[key]}>●</Text>}
              </Button>
              <Text>{projectName(key)}</Text>
            </Box>
            {opened === key && (
              <Box flexDirection="row" gap={1} flexWrap="wrap">
                <Button
                  key={`set-${key}-none`}
                  label="Aucune couleur"
                  onPress={async () => {
                    await update($, openProject, () => null)
                    await setColor($, key, null)
                  }}
                >
                  <Text dimColor>◯</Text>
                </Button>
                {PALETTE.map(swatch => (
                  <Button
                    key={`set-${key}-${swatch}`}
                    label={swatch}
                    onPress={async () => {
                      await update($, openProject, () => null)
                      await setColor($, key, swatch)
                    }}
                  >
                    <Text color={swatch}>●</Text>
                  </Button>
                ))}
              </Box>
            )}
          </Box>
        ))}
      </Box>
    )
  })
}
