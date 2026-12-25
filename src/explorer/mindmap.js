import { other, category, distinct, localEdges, wiki } from './knowledge.js'
import { tracks, activeWar, milestone } from './campaigns.js'
import { yearTitle } from './chronology.js'

// The fourth field identifies the source when it differs from the subject.
const facts = [
  ['Tiglath-Pileser III', 'ruled', 'Neo-Assyrian Empire'],
  ['Tiglath-Pileser III', 'campaigned in', 'Kingdom of Israel (Samaria)'],
  ['Tiglath-Pileser III', 'captured', 'Damascus'],
  ['Neo-Assyrian Empire', 'was a phase of', 'Assyria'],
  ['Neo-Assyrian Empire', 'had a capital at', 'Nineveh'],
  ['Kingdom of Israel (Samaria)', 'had its capital at', 'Samaria (ancient city)'],
  ['Germany', 'has capital', 'Berlin'],
  ['Germany', 'was ruled by', 'Adolf Hitler', 'Nazi Germany'],
  ['Nazi Germany', 'invaded', 'Poland', 'Invasion of Poland'],
  ['Nazi Germany', 'launched', 'Operation Barbarossa'],
  ['Adolf Hitler', 'led', 'Nazi Germany'],
  ['World War II', 'included', 'Battle of Stalingrad'],
  ['World War II', 'included', 'Normandy landings'],
  ['World War II', 'included', 'Operation Barbarossa'],
  ['World War II', 'included', 'Pacific War'],
  ['Operation Barbarossa', 'targeted', 'Soviet Union'],
  ['Battle of Stalingrad', 'was fought in', 'Volgograd'],
  ['Friedrich Paulus', 'commanded', '6th Army (Wehrmacht)'],
  ['6th Army (Wehrmacht)', 'fought at', 'Battle of Stalingrad'],
  ['Dwight D. Eisenhower', 'oversaw', 'Normandy landings'],
  ['Normandy landings', 'took place in', 'France'],
  ['Japan', 'fought in', 'Pacific War'],
  ['Japan', 'is an archipelago in', 'East Asia'],
  ['China', 'is in', 'East Asia'],
  ['South Korea', 'is in', 'East Asia'],
  ['Hokusai', 'was an artist in', 'Japan'],
  ['Murasaki Shikibu', 'was a court writer in', 'Japan'],
  ['Mount Fuji', 'is on', 'Honshu'],
  ['Kyoto', 'is on', 'Honshu'],
  ['Tokyo', 'is on', 'Honshu'],
  ['Shinto', 'centers on', 'Kami'],
  ['Augustus', 'was first emperor of', 'Roman Empire'],
  ['Roman Empire', 'had its capital at', 'Rome'],
  ['Roman Empire', 'built', "Hadrian's Wall", "Hadrian's Wall"],
  ['Roman Republic', 'fought', 'Punic Wars'],
  ['Punic Wars', 'pitted Rome against', 'Ancient Carthage'],
  ['Second Punic War', 'included', 'Battle of Cannae'],
  ['Hannibal', 'won', 'Battle of Cannae'],
  ['Julius Caesar', 'commanded in', 'Gallic Wars'],
  ['Augustus', 'defeated', 'Mark Antony', 'Battle of Actium'],
  ['Otto I, Holy Roman Emperor', 'was crowned emperor of', 'Holy Roman Empire'],
  ['Holy Roman Empire', 'was a theater of', "Thirty Years' War"],
  ["Thirty Years' War", 'began with', 'Bohemian Revolt'],
  ["Thirty Years' War", 'ended with', 'Peace of Westphalia'],
  ['Peace of Westphalia', 'was negotiated in', 'Münster'],
  ['Peace of Westphalia', 'was negotiated in', 'Osnabrück'],
  ['France', 'underwent', 'French Revolution'],
  ['French Revolution', 'included', 'Storming of the Bastille'],
  ['Storming of the Bastille', 'took place in', 'Paris'],
]
const people = new Set(tracks.flatMap((t) => t.stops.map((s) => s.person)))
export function nodeType(t) {
  if (
    people.has(t) ||
    ['Tiglath-Pileser III', 'Hokusai', 'Murasaki Shikibu', 'Mark Antony'].includes(t)
  )
    return 'People'
  return category(t)
}
function datedEdges(t, year) {
  const out = []
  const add = (from, label, to, source) => {
    if (from === t || to === t)
      out.push({ from, to, label, source: wiki(source), cat: nodeType(from === t ? to : from) })
  }
  for (const track of tracks) {
    const stop = milestone(track, year)
    const place = t === yearTitle(year) ? t : track.topic
    if (
      stop &&
      (t === place || t === stop.event) &&
      (stop.year === year || activeWar(track, year))
    ) {
      const war = activeWar(track, year)
      if (war && yearTitle(year) !== place)
        add(place, track === tracks[2] ? 'was a theater of' : 'fought in', war, war)
      if (stop.year === year) add(place, 'in ' + yearTitle(year), stop.event, stop.event)
    }
    for (const s of track.stops) {
      if (s.person !== s.event) add(s.person, 'was a key figure in', s.event, s.event)
      const w = activeWar(track, s.year)
      if (w && s.event !== w && s.heading.startsWith(w + ' · '))
        add(w, 'included', s.event, s.event)
    }
  }
  return out
}
export function localNetwork(t, year) {
  const detailed = facts
    .filter(([a, , b]) => t === a || t === b)
    .map(([from, label, to, source]) => ({
      from,
      to,
      label,
      source: wiki(source || from),
      cat: nodeType(from === t ? to : from),
    }))
  const saved = localEdges(t).filter((e) => e.label !== 'associated with')
  const priority = saved.filter(
    (e) => !['historical context', 'associated territory'].includes(e.label),
  )
  const chronology = datedEdges(t, year)
  return distinct(t, [
    ...chronology.filter((e) => e.label.startsWith('in ') || e.label === 'fought in'),
    ...detailed,
    ...priority,
    ...chronology,
    ...saved,
  ])
}
export function ranked(t, edges, previous) {
  const score = (e) =>
    other(t, e) === previous
      ? -10
      : /^(instance of|subclass of|subdivision|associated territory|member of)/.test(e.label)
        ? 6
        : e.label.startsWith('mentions')
          ? 5
          : e.label === 'historical context'
            ? 4
            : e.label === 'was a key figure in'
              ? 3
              : 0
  const list = distinct(t, edges).sort((a, b) => score(a) - score(b))
  // Prefer different kinds of connections before listing more of the same.
  const first = [],
    rest = [],
    seen = new Set()
  for (const e of list) {
    const key = e.label
    if (seen.has(key) || score(e) >= 4) rest.push(e)
    else {
      first.push(e)
      seen.add(key)
    }
  }
  return [...first, ...rest]
}
export function branches(t, lines, lookup) {
  const used = new Set([t, ...lines.map((e) => other(t, e))])
  return lines.map((edge) => {
    const title = other(t, edge)
    const children = []
    for (const e of ranked(title, lookup(title))) {
      const child = other(title, e)
      if (used.has(child)) continue
      used.add(child)
      children.push(e)
      if (children.length === 2) break
    }
    return { title, edge, children }
  })
}
