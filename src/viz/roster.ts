import type { CharacterDef, VizSlot } from './types'

const A = `${import.meta.env.BASE_URL}assets/sprites`

function strip(src: string, frameW: number, frameH: number, loop: boolean, count?: number) {
  return { src, layout: 'strip' as const, frameW, frameH, count, loop }
}

function grid(src: string, frameW: number, frameH: number, cols: number, frames: number[], loop: boolean) {
  return { src, layout: 'grid' as const, frameW, frameH, cols, frames, loop }
}

function still(src: string, frameW: number, frameH: number) {
  return { src, layout: 'still' as const, frameW, frameH, count: 1, loop: true }
}

const bounceBeat = {
  bounce: 'beat' as const,
  rate: 'bpm' as const,
  reaction: 'snare' as const,
}

/**
 * Drop-in character pool. To add a pack: put sheets under public/assets/sprites
 * and append a CharacterDef. Do not author new pixel frames.
 */
export const ROSTER: CharacterDef[] = [
  {
    id: 'ginger',
    name: 'Ginger',
    type: 'cat',
    thumb: `${A}/thumbs/ginger.png`,
    scale: 1.15,
    animations: {
      idle: strip(`${A}/cats/ginger/idle.png`, 86, 86, true, 8),
      dance: strip(`${A}/cats/ginger/walk.png`, 86, 86, true, 8),
      jump: strip(`${A}/cats/ginger/jump.png`, 86, 86, false, 8),
      reaction: strip(`${A}/cats/ginger/run.png`, 86, 86, false, 8),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'warrior',
    name: 'Warrior Cat',
    type: 'cat',
    thumb: `${A}/thumbs/warrior.png`,
    scale: 1.2,
    animations: {
      idle: strip(`${A}/cats/warrior/idle.png`, 84, 84, true, 8),
      dance: strip(`${A}/cats/warrior/walk.png`, 84, 84, true, 8),
      jump: strip(`${A}/cats/warrior/jump.png`, 84, 84, false, 8),
      reaction: strip(`${A}/cats/warrior/jump.png`, 84, 84, false, 8),
    },
    reactivityBindings: { bounce: 'kick', rate: 'bpm', reaction: 'kick' },
  },
  {
    id: 'tiny',
    name: 'Tiny Kitten',
    type: 'cat',
    thumb: `${A}/thumbs/tiny.png`,
    scale: 0.95,
    animations: {
      idle: strip(`${A}/cats/tiny/idle.png`, 122, 115, true, 12),
      dance: strip(`${A}/cats/tiny/run.png`, 122, 115, true, 10),
      jump: strip(`${A}/cats/tiny/jump.png`, 122, 115, false, 10),
      reaction: strip(`${A}/cats/tiny/jump.png`, 122, 115, false, 10),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'fighter',
    name: 'Headband Cat',
    type: 'cat',
    thumb: `${A}/thumbs/fighter.png`,
    scale: 1.35,
    animations: {
      idle: grid(`${A}/cats/fighter/sheet.png`, 64, 64, 16, [0, 1, 2, 3], true),
      dance: grid(`${A}/cats/fighter/sheet.png`, 64, 64, 16, [16, 17, 18, 19, 20, 21, 22, 23], true),
      jump: grid(`${A}/cats/fighter/sheet.png`, 64, 64, 16, [48, 49, 50, 51, 52, 53, 54, 55], false),
      reaction: grid(`${A}/cats/fighter/sheet.png`, 64, 64, 16, [64, 65, 66, 67, 68, 69, 70, 71], false),
    },
    reactivityBindings: { bounce: 'kick', rate: 'energy', reaction: 'snare' },
  },
  {
    id: 'samurai',
    name: 'Samurai Cat',
    type: 'cat',
    thumb: `${A}/thumbs/samurai.png`,
    scale: 1.1,
    animations: {
      idle: still(`${A}/cats/samurai/idle.png`, 256, 256),
      dance: still(`${A}/cats/samurai/idle.png`, 256, 256),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'paladin',
    name: 'Paladin',
    type: 'anime',
    thumb: `${A}/thumbs/paladin.png`,
    scale: 1.15,
    animations: {
      idle: strip(`${A}/chars/paladin/idle.png`, 88, 88, true, 8),
      dance: strip(`${A}/chars/paladin/walk.png`, 88, 88, true, 8),
      reaction: strip(`${A}/chars/paladin/attack.png`, 88, 88, false, 8),
      jump: strip(`${A}/chars/paladin/walk.png`, 88, 88, false, 8),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'gilded',
    name: 'Gilded Knight',
    type: 'anime',
    thumb: `${A}/thumbs/gilded.png`,
    scale: 0.72,
    animations: {
      idle: strip(`${A}/chars/gilded/idle.png`, 202, 202, true, 8),
      dance: strip(`${A}/chars/gilded/walk.png`, 202, 202, true, 8),
      jump: strip(`${A}/chars/gilded/jump.png`, 202, 202, false, 8),
      reaction: strip(`${A}/chars/gilded/attack.png`, 202, 202, false, 8),
    },
    reactivityBindings: { bounce: 'kick', rate: 'bpm', reaction: 'snare' },
  },
  {
    id: 'adventurer',
    name: 'Adventurer',
    type: 'anime',
    thumb: `${A}/thumbs/adventurer.png`,
    scale: 1.05,
    animations: {
      idle: grid(`${A}/chars/kenney/adventurer.png`, 80, 110, 9, [0], true),
      dance: grid(`${A}/chars/kenney/adventurer.png`, 80, 110, 9, [16, 17, 15, 9, 10, 1], true),
      jump: grid(`${A}/chars/kenney/adventurer.png`, 80, 110, 9, [7, 8, 20], false),
      reaction: grid(`${A}/chars/kenney/adventurer.png`, 80, 110, 9, [13, 19, 3], false),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'heroine',
    name: 'Heroine',
    type: 'anime',
    thumb: `${A}/thumbs/heroine.png`,
    scale: 1.05,
    animations: {
      idle: grid(`${A}/chars/kenney/heroine.png`, 80, 110, 9, [0], true),
      dance: grid(`${A}/chars/kenney/heroine.png`, 80, 110, 9, [16, 17, 15, 9, 10, 1], true),
      jump: grid(`${A}/chars/kenney/heroine.png`, 80, 110, 9, [7, 8, 20], false),
      reaction: grid(`${A}/chars/kenney/heroine.png`, 80, 110, 9, [13, 19, 3], false),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'archer',
    name: 'Forest Archer',
    type: 'anime',
    thumb: `${A}/thumbs/archer.png`,
    scale: 1.1,
    animations: {
      idle: still(`${A}/chars/archer/idle.png`, 256, 256),
      dance: still(`${A}/chars/archer/idle.png`, 256, 256),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'vampire',
    name: 'Noble Vampire',
    type: 'anime',
    thumb: `${A}/thumbs/vampire.png`,
    scale: 1.1,
    animations: {
      idle: still(`${A}/chars/vampire/idle.png`, 256, 256),
      dance: still(`${A}/chars/vampire/idle.png`, 256, 256),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'penguin',
    name: 'Penguin',
    type: 'fun',
    thumb: `${A}/thumbs/penguin.png`,
    scale: 1.25,
    animations: {
      idle: strip(`${A}/fun/penguin/idle.png`, 76, 76, true, 8),
      dance: strip(`${A}/fun/penguin/walk.png`, 76, 76, true, 8),
      jump: strip(`${A}/fun/penguin/jump.png`, 76, 76, false, 8),
      reaction: strip(`${A}/fun/penguin/attack.png`, 76, 76, false, 8),
    },
    reactivityBindings: bounceBeat,
  },
  {
    id: 'squirrel',
    name: 'Astro Squirrel',
    type: 'fun',
    thumb: `${A}/thumbs/squirrel.png`,
    scale: 1.25,
    animations: {
      idle: strip(`${A}/fun/squirrel/idle.png`, 76, 76, true, 8),
      dance: strip(`${A}/fun/squirrel/walk.png`, 76, 76, true, 8),
      jump: strip(`${A}/fun/squirrel/jump.png`, 76, 76, false, 8),
      reaction: strip(`${A}/fun/squirrel/walk.png`, 76, 76, false, 8),
    },
    reactivityBindings: { bounce: 'energy', rate: 'bpm', reaction: 'onset' },
  },
]

export const ROSTER_BY_ID = new Map(ROSTER.map((c) => [c.id, c]))

const DEFAULT_VISIBLE = new Set(['ginger', 'penguin', 'paladin'])

export function defaultSlot(id: string, index = 0): VizSlot {
  const spread = [0.22, 0.5, 0.78, 0.34, 0.66]
  return {
    id,
    visible: DEFAULT_VISIBLE.has(id),
    scale: 1,
    x: spread[index % spread.length],
    y: 0.7,
    z: index,
  }
}

export function defaultSlots(): VizSlot[] {
  return ROSTER.map((c, i) => defaultSlot(c.id, i))
}
