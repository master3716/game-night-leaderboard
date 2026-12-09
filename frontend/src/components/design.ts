// Design helpers shared by the components: animation springs and avatar colours.

/** Springs matching SwiftUI's .smooth and .bouncy presets. */
export const springs = {
  smooth: { type: 'spring', duration: 0.45, bounce: 0 },
  snappy: { type: 'spring', duration: 0.35, bounce: 0.15 },
  bouncy: { type: 'spring', duration: 0.5, bounce: 0.35 },
} as const

const avatarGradients = [
  ['#ff9500', '#ff2d55'],
  ['#5856d6', '#af52de'],
  ['#007aff', '#5ac8fa'],
  ['#34c759', '#30b0c7'],
  ['#ff2d55', '#af52de'],
  ['#ffcc00', '#ff9500'],
  ['#5ac8fa', '#5856d6'],
  ['#30b0c7', '#34c759'],
]

/** A stable gradient for a name, so the same player always gets the same colour. */
export function gradientFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const [from, to] = avatarGradients[hash % avatarGradients.length]
  return `linear-gradient(135deg, ${from}, ${to})`
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().charAt(0)
  return letters.toUpperCase()
}
