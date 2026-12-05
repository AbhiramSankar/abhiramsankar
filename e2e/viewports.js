// Target screens as [width, height]; phone and tablet sizes are portrait
const BASE_SIZES = {
  desktop: [
    [1920, 1080],
    [1524, 864],
    [1366, 1366],
  ],
  mobile: [
    [360, 800],
    [390, 844],
    [393, 873],
  ],
  tablet: [
    [768, 1024],
    [810, 1080],
    [820, 1180],
  ],
}

// Builds a named viewport entry, e.g. { name: 'mobile1-portrait', type: 'mobile', width, height }
const entry = (name, type, width, height) => ({ name, type, width, height })

// Expands one base size into its viewports: desktops once, phones and tablets in both orientations
const expand = (type, [width, height], index) => {
  const id = `${type}${index + 1}`
  if (type === 'desktop') return [entry(id, type, width, height)]
  return [
    entry(`${id}-portrait`, type, width, height),
    entry(`${id}-landscape`, type, height, width),
  ]
}

// All 15 target viewports, in desktop, mobile, tablet order
export const VIEWPORTS = Object.entries(BASE_SIZES).flatMap(([type, sizes]) =>
  sizes.flatMap((size, index) => expand(type, size, index))
)

// Returns the { width, height } of a named viewport, e.g. 'tablet1-landscape'
export const viewportByName = (name) => {
  const match = VIEWPORTS.find((vp) => vp.name === name)
  if (!match) throw new Error(`Unknown viewport: ${name}`)
  return { width: match.width, height: match.height }
}
