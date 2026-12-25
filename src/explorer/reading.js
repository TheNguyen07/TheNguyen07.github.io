// Preserve sentence order and the author's headings. Generated labels are navigation cues only.
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' })
const themes = [
  [
    'Wars and conflict',
    /\b(wars?|battles?|army|armies|siege|troops|military|invasion|conquered|forces)\b/i,
  ],
  [
    'Government and power',
    /\b(kings?|emperors?|constitution|monarchy|president|parliament|government|governmental|republic|dynasty|political)\b/i,
  ],
  [
    'Land and borders',
    /\b(borders?|territor(?:y|ies)|rivers?|coast|mountains?|islands?|climate|land area|located|ocean)\b/i,
  ],
  ['Economy and trade', /\b(industries|industry|trade|economic|economy|GDP|exports?|market)\b/i],
  [
    'People and culture',
    /\b(population|languages?|religions?|religious|culture|cultural|literature|art|music)\b/i,
  ],
  [
    'Historical background',
    /\b(century|centuries|historical|established|founded|ancient|medieval|independence)\b/i,
  ],
]
export function readable(input) {
  const paragraphs =
    typeof input === 'string' ? input.split(/\n+/).map((text) => ({ text })) : input
  const blocks = []
  for (const row of paragraphs) {
    if (!row.text?.trim()) continue
    let chunk = ''
    function append() {
      const last = blocks.at(-1)
      const title =
        row.heading ||
        (!last
          ? 'At a glance'
          : themes.find(([, pattern]) => pattern.test(chunk))?.[0] || 'Further detail')
      if (last?.title === title) {
        last.parts.push(chunk)
        last.anchors.push(row.links)
      } else blocks.push({ title, parts: [chunk], anchors: [row.links] })
      chunk = ''
    }
    for (const { segment } of segmenter.segment(row.text.trim())) {
      if (chunk && chunk.length + segment.length > 330) append()
      chunk += segment
    }
    if (chunk) append()
  }
  return blocks
}
