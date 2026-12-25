import countries from './countries.json' with { type: 'json' }
import { triples, events, histories } from './subjects.js'
export const asset = (path) => import.meta.env.BASE_URL + 'atlas/' + path
export const wiki = (t) =>
  'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replaceAll(' ', '_'))
export const wd = (id) => 'https://www.wikidata.org/wiki/' + id
export const countryMap = new Map(countries.map((c) => [c.title, c]))
export const allTopics = [
  ...new Set([
    ...countryMap.keys(),
    ...triples.flatMap(([a, , b]) => [a, b]),
    ...events.map((e) => e[1]),
    ...Object.values(histories).flat(),
  ]),
]
export const clean = (t) => t?.replace(/ \(.*?\)$/, '').replace(/ language$/, '')
export const pretty = (t) =>
  countryMap.has(t)
    ? { 'United States': 'United States', China: 'China' }[t] || countryMap.get(t).name
    : clean(t)
export const normalize = (t) =>
  t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, '')
export const colors = {
  Countries: '#edbb6c',
  Geography: '#55cbb3',
  History: '#f29176',
  People: '#a69aef',
  Inventions: '#f5a8d9',
  Wars: '#ed737f',
  Religion: '#e1aa8d',
  Civilizations: '#c6d77e',
  Science: '#71badc',
  Literature: '#a5bbf1',
  Culture: '#f298b9',
  Other: '#93acbf',
}
export const propNames = {
  P36: 'capital',
  P37: 'official language',
  P38: 'currency',
  P170: 'created by',
  P50: 'author',
  P61: 'discovered by',
  P178: 'developer',
  P800: 'notable work',
  P19: 'born in',
  P27: 'citizenship',
  P101: 'field',
  P106: 'occupation',
  P140: 'religion',
  P112: 'founded by',
  P138: 'named after',
  P276: 'located at',
  P17: 'country',
  P131: 'located in',
  P495: 'origin',
  P1365: 'replaced',
  P1366: 'replaced by',
  P155: 'follows',
  P156: 'followed by',
  P361: 'part of',
  P47: 'shares a border with',
  P30: 'continent',
  P122: 'government',
  P710: 'had participant',
  P1346: 'won by',
  P607: 'participated in',
  P241: 'military branch',
  P39: 'held position',
  P1344: 'took part in',
  P737: 'influenced by',
  P2579: 'studied by',
  P31: 'instance of',
  P279: 'subclass of',
  P527: 'has part',
  P150: 'subdivision',
  P463: 'member of',
}
export function category(title, desc = '') {
  if (countryMap.has(title)) return 'Countries'
  if (/\b(war|battle|conflict|invasion)\b/i.test(title + ' ' + desc)) return 'Wars'
  if (/\b(empire|civilization|dynasty|kingdom|ancient)\b/i.test(title + ' ' + desc))
    return 'Civilizations'
  if (
    /\b(writer|politician|physicist|chemist|artist|actor|author|president|scientist|footballer|singer|painter|poet|mathematician|philosopher|monarch|composer)\b/i.test(
      desc,
    )
  )
    return 'People'
  if (
    /\b(mountain|sea|city|river|ocean|island|capital|geography|town|province|region|lake)\b/i.test(
      desc + ' ' + title,
    )
  )
    return 'Geography'
  const context = title + ' ' + desc
  if (
    /astronom|gravity|black hole|singularity|astrophys|physics|relativity|atomic|chemical|biology|mathematics|scientific|quantum|gravitational|compact object|event horizon/i.test(
      context,
    )
  )
    return 'Science'
  if (/religion|religious|theology|buddhis|hinduism|shinto|christianity|islam/i.test(context))
    return 'Religion'
  if (/novel|playwright|poem|poetry|literature|literary|book series/i.test(context))
    return 'Literature'
  if (/painting|artwork|museum|film|language|sculpture|woodblock|temple|monument/i.test(context))
    return 'Culture'
  if (/invented|invention|technology|engineering|machine|device/i.test(context)) return 'Inventions'
  if (/revolution|historical|treaty|independence|former state|presidency/i.test(context))
    return 'History'
  if (events.some((e) => e[1] === title)) return 'History'
  if (
    triples.some(
      (t) =>
        t[0] === title &&
        /painted|wrote|discovered|created|proposed|formulated|invented|flew|commanded|taught|composed/.test(
          t[1],
        ),
    )
  )
    return 'People'
  return triples.find((t) => t[2] === title || t[0] === title)?.[3] || 'Other'
}
export function localEdges(title) {
  const edges = []
  for (const [a, label, b, cat, c] of triples) {
    if (a === title || b === title)
      edges.push({
        from: a,
        to: b,
        label,
        cat: category(a === title ? b : a) === 'Other' ? cat : category(a === title ? b : a),
        source: wiki(a),
      })
    else if (c === title && /painted|wrote|created|composed|invented/.test(label))
      edges.push({ from: c, to: a, label: 'associated with', cat: 'People', source: wiki(a) })
  }
  for (const [country, path] of Object.entries(histories)) {
    if (country === title || path.includes(title)) {
      for (const era of country === title ? path : [title]) {
        edges.push({
          from: country,
          to: era,
          label: 'historical context',
          cat: country === title ? 'History' : 'Countries',
          source: wiki(era),
        })
      }
    }
  }
  const c = countryMap.get(title)
  if (c) {
    for (const [key, values] of Object.entries(c.claims)) {
      if (key === 'P463') continue
      for (const to of new Set(values))
        edges.push({
          from: title,
          to,
          label: propNames[key],
          cat: category(to) === 'Other' && key === 'P36' ? 'Geography' : category(to),
          source: wd(c.id) + '#' + key,
        })
    }
    for (const other of countries)
      if (
        other.type !== 'Indeterminate' &&
        other.sovereign === c.name &&
        other.title !== title &&
        c.type !== 'Dependency' &&
        c.name === c.sovereign
      )
        edges.push({
          from: title,
          to: other.title,
          label: 'associated territory',
          cat: 'Countries',
          source: 'https://www.naturalearthdata.com/',
        })
  }
  return distinct(title, edges)
}
export function distinct(title, edges) {
  const seen = new Set([title])
  return edges.filter((e) => {
    const t = other(title, e)
    if (!t || seen.has(t)) return false
    seen.add(t)
    return true
  })
}
export const other = (title, e) => (e.from === title ? e.to : e.from)
export const yearLabel = (y) => (y < 0 ? -y + ' BCE' : y === 0 ? 'Present' : y + ' CE')
export function summary(extract, n = 2) {
  if (!extract) return ''
  let p = extract.split('\n')[0]
  return Array.from(
    new Intl.Segmenter('en', { granularity: 'sentence' }).segment(p),
    (i) => i.segment,
  )
    .slice(0, n)
    .join('')
    .trim()
}
