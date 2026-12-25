import { allTopics, other, category, wiki } from './knowledge.js'
import { tracks } from './campaigns.js'

// Keep visible labels such as "Assyria" separate from the canonical target.
export function articleLinks(element) {
  const links = []
  for (const a of element.querySelectorAll('a[href]')) {
    if (a.classList.contains('new')) continue
    const href = a.getAttribute('href')
    const path = href.match(/^(?:\.\/|(?:https:\/\/en\.wikipedia\.org)?\/wiki\/)([^?#]+)/)
    if (!path) continue
    let title
    try {
      title = decodeURIComponent(path[1]).replaceAll('_', ' ')
    } catch {
      continue
    }
    const label = a.textContent.trim()
    if (
      !label ||
      !title ||
      /^(File|Category|Help|Template|Talk|Special|Wikipedia|Portal|User|Module|MediaWiki|Draft):/i.test(
        title,
      )
    )
      continue
    links.push({ label, title })
  }
  return links
}
const glossary = [
  ...new Set([...allTopics, ...tracks.flatMap((t) => t.stops.flatMap((s) => [s.person, s.event]))]),
]
const word = (c) => !!c && /[\p{L}\p{N}_]/u.test(c)
export function segments(value, subject, anchors = [], edges = [], fallback = true) {
  if (!value) return []
  const candidates = []
  const add = (label, title, rank) => {
    if (!label || !title || subject === title || label.length < 2 || /^\d+$/.test(label)) return
    let start = value.indexOf(label)
    while (start !== -1) {
      const end = start + label.length
      if (!word(value[start - 1]) && !word(value[end])) {
        candidates.push({ start, end, title, rank })
        break
      }
      start = value.indexOf(label, end)
    }
  }
  for (const a of anchors) add(a.label, a.title, 0)
  if (fallback) {
    for (const e of edges) {
      const t = other(subject, e)
      add(t, t, 1)
    }
    for (const t of glossary) if (t.length >= 4) add(t, t, 2)
  }
  const chosen = []
  for (const c of candidates.sort(
    (a, b) => a.rank - b.rank || b.end - b.start - (a.end - a.start),
  )) {
    if (chosen.some((d) => d.title === c.title || (d.start < c.end && c.start < d.end))) continue
    chosen.push(c)
  }
  const pieces = []
  let pos = 0
  for (const c of chosen.sort((a, b) => a.start - b.start)) {
    if (c.start > pos) pieces.push({ text: value.slice(pos, c.start) })
    pieces.push({ text: value.slice(c.start, c.end), title: c.title, explicit: c.rank === 0 })
    pos = c.end
  }
  if (pos < value.length) pieces.push({ text: value.slice(pos) })
  return pieces
}
export function mention(from, to, source, section) {
  return {
    from,
    to,
    label: section ? 'mentions in ' + section : 'mentions',
    cat: category(to),
    source: source || wiki(from),
  }
}
