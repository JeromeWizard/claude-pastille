import { expect, test } from 'claude-code/testing'

import { PALETTE, cwdIn, emojiFor, hslToHex, hueOf, isWaitingFolder, isScratchFolder, isWorktreeFolder, lookFor, mix, normalizeColors, projectName, projectOf, retitlesFor, titleFor, toColor, withEmoji } from './register'

test('projectOf maps folders to projects', () => {
  expect(projectOf('/Users/j/mon-projet')).toBe('/Users/j/mon-projet')
  expect(projectOf('/Users/j/mon-projet/.claude/worktrees/zone-efc86e')).toBe('/Users/j/mon-projet')
  expect(projectOf('/Users/j/Library/Application Support/Claude/scratch-workspaces/a/b')).toBe('Sans dossier')
})

test('projectName keeps the last folder', () => {
  expect(projectName('/Users/j/autre-projet')).toBe('autre-projet')
  expect(projectName('Sans dossier')).toBe('Sans dossier')
})

test('withEmoji adds or replaces one palette mark', () => {
  expect(withEmoji('Ma conversation', '🟢')).toBe('🟢 Ma conversation')
  expect(withEmoji('🔴 Ma conversation', '🟢')).toBe('🟢 Ma conversation')
  expect(withEmoji('🟢 Ma conversation', '🟢')).toBe('🟢 Ma conversation')
  expect(withEmoji('', '🔵')).toBe('🔵 ')
})

test('every palette color gives a look Desktop paints at full tint', () => {
  expect(PALETTE.length).toBe(10)
  for (const hue of PALETTE) expect(/^#[0-9a-f]{6}$/.test(hue)).toBe(true)
  for (const hue of PALETTE) {
    const look = lookFor(hue)
    expect(look.problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
    expect(look.strength).toBe(1)
  }
})

test('mix blends toward a color', () => {
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
  expect(mix('#3f9a4a', '#ffffff', 0)).toBe('#3f9a4a')
})

test('withEmoji replaces a heart mark', () => {
  expect(withEmoji('🩷 Ma conversation', '🩵')).toBe('🩵 Ma conversation')
})

test('cwdIn reads the folder from a transcript head', () => {
  expect(cwdIn('{"type":"user","cwd":"/Users/j/autre-projet","x":1}')).toBe('/Users/j/autre-projet')
  expect(cwdIn('{"type":"summary"}')).toBe(undefined)
})

test('folder filters skip scratch and worktree transcripts', () => {
  expect(isScratchFolder('-Users-j-Library-Application-Support-Claude-scratch-workspaces-a-b')).toBe(true)
  expect(isWorktreeFolder('-Users-j-mon-projet--claude-worktrees-clinic')).toBe(true)
  expect(isWorktreeFolder('-Users-j-autre-projet')).toBe(false)
})

test('isWaitingFolder spots the app spare folders', () => {
  expect(isWaitingFolder('/Users/j/.claude/spares/spare-2uENmY')).toBe(true)
  expect(isWaitingFolder('/Users/j/mon-projet')).toBe(false)
})

test('hslToHex and hueOf agree on pure colors', () => {
  expect(hslToHex(0, 1, 0.5)).toBe('#ff0000')
  expect(hslToHex(120, 1, 0.5)).toBe('#00ff00')
  expect(hslToHex(240, 1, 0.5)).toBe('#0000ff')
  expect(Math.round(hueOf('#00ff00'))).toBe(120)
})

test('emojiFor picks the nearest title mark', () => {
  expect(emojiFor('#ff0000')).toBe('🔴')
  expect(emojiFor('#0000ff')).toBe('🔵')
  expect(emojiFor('#00ff00')).toBe('🟢')
  expect(emojiFor(hslToHex(285, 0.58, 0.5))).toBe('🟣')
  expect(emojiFor('#8b5a3c')).toBe('🟤')
  expect(emojiFor('#7a7d85')).toBe('🩶')
})

test('stored emoji colors become hex colors', () => {
  expect(toColor('🟣')).toBe('#8a4fc9')
  expect(toColor('#1f8a7a')).toBe('#1f8a7a')
  expect(toColor('nope')).toBe(undefined)
  expect(normalizeColors({ a: '🔴', b: '#123456', c: 'nope' })).toEqual({ a: '#d64541', b: '#123456' })
})

test('titleFor removes the mark when there is no color', () => {
  expect(titleFor('🔴 Ma conversation', null)).toBe('Ma conversation')
  expect(titleFor('Ma conversation', null)).toBe('Ma conversation')
  expect(titleFor('🔴 Ma conversation', '🟢')).toBe('🟢 Ma conversation')
})

test('retitlesFor renames only the live conversations of the project that change', () => {
  const sessions = [
    { sessionId: 'a', title: 'Une', cwd: '/Users/j/mon-projet' },
    { sessionId: 'b', title: '🔴 Deux', cwd: '/Users/j/mon-projet/.claude/worktrees/zone-1' },
    { sessionId: 'c', title: '🟢 Trois', cwd: '/Users/j/mon-projet' },
    { sessionId: 'd', title: 'Autre', cwd: '/Users/j/autre-projet' },
    { sessionId: 'e', title: 'Archivée', cwd: '/Users/j/mon-projet', isArchived: true },
    { sessionId: 'f', title: 'Attente', cwd: '/Users/j/.claude/spares/spare-1' },
  ]
  expect(retitlesFor(sessions, '/Users/j/mon-projet', '🟢').map(s => [s.sessionId, s.title])).toEqual([
    ['a', '🟢 Une'],
    ['b', '🟢 Deux'],
  ])
  expect(retitlesFor(sessions, '/Users/j/mon-projet', null).map(s => [s.sessionId, s.title])).toEqual([
    ['b', 'Deux'],
    ['c', 'Trois'],
  ])
})
