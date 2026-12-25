import index from './maps.json' with { type: 'json' }
export const today = new Date().getFullYear()
export const ordinal = (y) => (y < 0 ? y + 1 : y)
export const calendar = (i) => (i <= 0 ? i - 1 : i)
export const yearTitle = (y) => (y < 0 ? -y + ' BC' : y < 100 ? 'AD ' + y : String(y))
export function reference(y) {
  if (y === today) return { year: y, modern: true }
  if (y >= 1886 && y <= 2019) return { year: y, annual: true }
  if (y > 2019) return { year: 2019, annual: true }
  return index.years.findLast((s) => s.year <= y)
}
export function atYear(features, y) {
  const date = y * 10000 + 1231
  return features.filter(({ properties: p }) => p.start <= date && date <= p.end)
}
