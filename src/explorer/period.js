import { ordinal, calendar, today, yearTitle } from './chronology.js'
import { countryMap, normalize, pretty } from './knowledge.js'
import { datedQuery } from './campaigns.js'
import { paths } from './paths.js'

export function dateSearch(term) {
  const known = datedQuery(term)
  if (known) return known
  const m = term.trim().match(/^(?:(.+?)(?:\s+in)?[,\s]+)?(\d{1,6})\s*(BC(?:E)?|CE|AD)?$/i)
  if (!m) return
  const year = Number(m[2]) * (/^BC/i.test(m[3] || '') ? -1 : 1)
  if (!year || year > today) return
  if (!m[1]) return { year, topic: yearTitle(year) }
  const name = normalize(m[1])
  const topic = [...countryMap.keys()].find(
    (t) => normalize(t) === name || normalize(pretty(t)) === name,
  )
  if (topic) return { topic, year, country: true }
}

export function annualTitles(topic, year) {
  const name =
    /^(United States|United Kingdom|Philippines|Netherlands|Soviet Union|Ottoman Empire|Roman Empire|Roman Republic|Holy Roman Empire|United Arab Emirates|Dominican Republic|Republic of the Congo|Democratic Republic of the Congo)$/.test(
      topic,
    )
      ? 'the ' + topic
      : topic
  return [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]
    .map((offset) => calendar(ordinal(year) + offset))
    .filter((y) => y <= today)
    .map((y) => ({ year: y, title: (y < 0 ? -y + ' BC' : y) + ' in ' + name }))
}

export const distanceLimit = (year) => (year >= 1900 ? 5 : year >= 1500 ? 20 : 50)
export function localEvent(topic, year) {
  const candidates = [
    ...paths.World.filter((e) => e.place === topic),
    ...(Object.hasOwn(paths, topic) ? paths[topic] : []),
  ]
  const distance = (e) => Math.abs(ordinal(e.year) - ordinal(year))
  return candidates
    .filter((e) => distance(e) <= distanceLimit(year))
    .sort((a, b) => distance(a) - distance(b))[0]
}

// Require an explicit year in the sentence, including an explicit era for ancient dates.
export function datedPassage(rows, year) {
  const segments = new Intl.Segmenter('en', { granularity: 'sentence' })
  let best
  for (const row of rows) {
    for (const { segment } of segments.segment(row.text)) {
      const match = segment.match(
        /\b(\d{1,4})\s*(BCE?|CE|AD)\b|\b(?:in|by|during|from|until|of|since|after|before|between|around|circa)\s+(1\d{3}|20\d\d)\b/i,
      )
      if (!match) continue
      const y = Number(match[1] || match[3]) * (/^BC/i.test(match[2] || '') ? -1 : 1)
      const delta = Math.abs(ordinal(year) - ordinal(y))
      if (!y || delta > distanceLimit(year) || delta >= (best?.delta ?? Infinity)) continue
      best = {
        year: y,
        delta,
        body: segment.trim(),
        heading: row.heading || 'Historical background',
      }
    }
  }
  return best
}
