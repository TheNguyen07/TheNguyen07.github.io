// Find a readable label point *inside* a polygon. A bounding-box midpoint
// often falls in the ocean for multipart colonial possessions and island chains.
// Scan through the widest component, alternating land and hole crossings.
export function labelPoint(geometry) {
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) return
  const parts = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let best,
    largest = 0
  for (const polygon of parts) {
    const outer = polygon[0]
    if (!outer?.length) continue
    let area = 0,
      low = 90,
      high = -90
    for (let i = 1; i < outer.length; i++) {
      const [x, y] = outer[i],
        [a, b] = outer[i - 1]
      area += x * b - a * y
      low = Math.min(low, y)
      high = Math.max(high, y)
    }
    if (Math.abs(area) < largest) continue
    let winner = null,
      score = 0
    for (const offset of [0.50001, 0.40001, 0.60001, 0.30001, 0.70001, 0.20001, 0.80001]) {
      const lat = low + (high - low) * offset,
        xs = []
      for (const ring of polygon)
        for (let i = 1; i < ring.length; i++) {
          const [x, y] = ring[i],
            [a, b] = ring[i - 1]
          if (y > lat !== b > lat) xs.push(x + ((a - x) * (lat - y)) / (b - y))
        }
      xs.sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i += 2) {
        const width = xs[i] - xs[i - 1],
          value = width * (1 - Math.abs(0.5 - offset))
        if (value > score) {
          score = value
          winner = { lat, lng: (xs[i] + xs[i - 1]) / 2, width }
        }
      }
    }
    if (winner) {
      largest = Math.abs(area)
      best = winner
    }
  }
  return best
}
