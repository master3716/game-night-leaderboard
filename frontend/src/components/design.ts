// Design helpers shared by the components: animation timings and avatar colours.

/** Short, restrained transitions. */
export const motionPresets = {
  fade: { duration: 0.18, ease: [0.2, 0, 0, 1] },
  pop: { duration: 0.2, ease: [0.2, 0, 0, 1] },
  spring: { type: 'spring', duration: 0.35, bounce: 0 },
} as const

const avatarColors = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6']

/** A stable colour for a name, so the same player always gets the same colour. */
export function colorFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return avatarColors[hash % avatarColors.length]
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().charAt(0)
  return letters.toUpperCase()
}
