import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blank, dateKey, day, merge, summarize } from '../src/explorer/learning.js'
import { labelPoint } from '../src/explorer/anchors.js'
import { questions, choices, correct, byId, difficulty, pick } from '../src/explorer/questions.js'
import { countryMap } from '../src/explorer/knowledge.js'
import maps from '../src/explorer/maps.json' with { type: 'json' }
const start = new Date(2026, 0, 1, 12).getTime()
function event(rec, at, fields) {
  const id = String(Object.keys(rec.events).length)
  rec.events[id] = { id, at, date: dateKey(at), ...fields }
}
const visit = { kind: 'visit', topic: 'Japan', node: true }
const answer = { kind: 'answer', key: 'Japan/P36', ok: true, topic: 'Japan', category: 'Geography' }
test('reading and bookmarking never grant facts or mastery', () => {
  const rec = blank()
  event(rec, start, visit)
  event(rec, start, { kind: 'bookmark', topic: 'Japan', value: true })
  const stats = summarize(rec, start)
  assert.equal(stats.status('Japan'), 'Explored')
  assert.equal(stats.status('Canada'), 'Unexplored')
  assert.equal(stats.learned.length, 0)
  assert.equal(stats.books.size, 1)
  assert.equal(stats.streak, 1)
})
test('spaced successful reviews on two facts are required for mastery, failure demotes', () => {
  const rec = blank()
  for (const n of [0, 1, 4]) {
    for (const key of [answer.key, 'Japan/P38']) event(rec, start + n * day, { ...answer, key })
    assert.equal(summarize(rec, start + n * day).status('Japan'), n === 4 ? 'Mastered' : 'Learning')
  }
  const missed = start + day * 5
  event(rec, missed, { ...answer, ok: false })
  const stats = summarize(rec, missed + 600000)
  assert.equal(stats.status('Japan'), 'Learning')
  assert.equal(stats.due.length, 1)
  assert.equal(stats.learned.length, 2)
  assert.equal(stats.categories.get('Geography').correct, 6)
  assert.equal(stats.streak, 2)
  assert.equal(pick(questions, stats, []).key, answer.key)
  assert.equal(difficulty(stats), 3)
})
test('fast repeats do not count as scheduled recall or postpone due date', () => {
  const rec = blank()
  for (let i = 0; i < 8; i++) event(rec, start + i * 1000, answer)
  const stats = summarize(rec, start + day)
  assert.equal(stats.due[0].stage, 1)
  assert.equal(stats.learned.length, 1)
  assert.equal(stats.daily, 0)
})
test('merge preserves independent device edits, orders mutable flags and respects resets', () => {
  const a = {
    reset: 0,
    events: { one: { at: 1, id: 'one', kind: 'bookmark', topic: 'Japan', value: true } },
  }
  const b = {
    reset: 0,
    events: { two: { at: 2, id: 'two', kind: 'bookmark', topic: 'Japan', value: false } },
  }
  assert.deepEqual(merge(a, b), merge(b, a))
  assert.deepEqual(merge(a, a), a)
  assert.equal(summarize(merge(b, a)).books.size, 0)
  assert.deepEqual(merge(blank(5), a), blank(5))
})
test('each quiz card has a stable ID, a source and four distinct options with exactly one accepted answer', () => {
  assert.equal(questions.length, byId.size)
  for (const q of questions) {
    assert.match(q.source, /^https:\/\/(en.wikipedia.org|www.wikidata.org)\/wiki\//)
    assert.equal(correct(q, ''), false)
    assert.ok(correct(q, q.answer))
    if (q.pool === 'country') assert.ok(countryMap.has(q.answer))
    const options = choices(q)
    assert.equal(new Set(options).size, 4)
    assert.equal(options.filter((v) => correct(q, v)).length, 1, q.prompt)
  }
  assert.ok(correct(byId.get('Brazil/P36'), 'brasilia'))
  assert.ok(correct(byId.get('Japan/P38'), 'Yen'))
})
test('multipart labels stay on the main polygon and avoid holes', () => {
  const square = (x, y, size) => [
    [x, y],
    [x + size, y],
    [x + size, y + size],
    [x, y + size],
    [x, y],
  ]
  const p = labelPoint({
    type: 'MultiPolygon',
    coordinates: [[square(120, 30, 1)], [square(0, 0, 10), square(4, 4, 2)]],
  })
  assert.ok(p.lng < 10 && p.lng > 0 && p.lat > 0 && p.lat < 10)
  assert.ok(p.lng < 4 || p.lng > 6 || p.lat < 4 || p.lat > 6)
})
test('modern map and bundled historical layers match their indexes', () => {
  const load = (path) =>
    JSON.parse(readFileSync(new URL('../public/atlas/' + path, import.meta.url)))
  const w = load('world.json')
  assert.equal(countryMap.size, w.features.length)
  for (const f of w.features) assert.ok(countryMap.has(f.properties.title))
  for (const m of maps.years.filter((m) => m.local)) {
    const d = load('history/' + m.filename)
    assert.ok(d.features.length > 0)
    assert.ok(m.filename === (m.year < 0 ? 'world_bc' : 'world_') + Math.abs(m.year) + '.geojson')
  }
})

import { gunzipSync } from 'node:zlib'
import { paths } from '../src/explorer/paths.js'
import { atYear, ordinal, calendar, reference, today } from '../src/explorer/chronology.js'
const packed = (name) => JSON.parse(gunzipSync(readFileSync('public/atlas/history/' + name)))
test('calendar skips year zero and separates historical context from dated borders', () => {
  assert.equal(calendar(ordinal(-1) + 1), 1)
  assert.equal(calendar(ordinal(1) - 1), -1)
  assert.equal(reference(1401).year, 1400)
  assert.ok(!reference(-3100))
  assert.equal(reference(2022).year, 2019)
  assert.ok(reference(today).modern)
  for (const m of maps.years.filter((m) => m.year < 1886)) {
    assert.ok(m.local || m.packed)
    if (m.packed) assert.ok(packed(m.filename + '.bin').features.length)
  }
})
test('every CShapes year has year-end coverage, including German reunification', () => {
  const data = packed('states.bin')
  for (let y = 1886; y <= 2019; y++) {
    assert.equal(reference(y).year, y)
    assert.ok(atYear(data, y).length > 60)
  }
  const names = (y) => atYear(data, y).map((f) => f.properties.NAME)
  assert.ok(names(1989).length !== 0)
  assert.notDeepEqual(
    names(1989).filter((n) => n.includes('German')),
    names(1990).filter((n) => n.includes('German')),
  )
})
test('all paths are ordered, sourced or saved, and point to mapped locations', () => {
  const saved = JSON.parse(readFileSync('public/atlas/introductions.json'))
  for (const [name, stops] of Object.entries(paths)) {
    for (const [i, s] of stops.entries()) {
      assert.ok(
        Number.isInteger(s.year) && s.year !== 0 && (!i || s.year >= stops[i - 1].year),
        s.title,
      )
      assert.ok(countryMap.has(s.place || name), name)
      assert.ok(saved[s.title]?.extract || s.body, s.title)
      if (name === 'World') assert.ok(s.answer && s.question && s.links.length >= 2)
    }
  }
})

import {
  tracks,
  germany,
  empire,
  rome,
  canonical,
  trackFor,
  milestone,
} from '../src/explorer/campaigns.js'
import { readable } from '../src/explorer/reading.js'
test('Germany in 1942 resolves through the map alias and the search name', () => {
  for (const name of ['Germany (Prussia)', 'Germany', 'Nazi Germany']) {
    const entry = milestone(trackFor(name, 1942), 1942)
    assert.match(entry.heading, /World War II/)
    assert.match(entry.body, /Stalingrad/)
    assert.equal(entry.person, 'Adolf Hitler')
  }
  assert.equal(canonical('Prussia'), 'Prussia')
  assert.equal(milestone(germany, 1946), undefined)
})
test('campaigns preserve separate imperial identities and ordered dated events', () => {
  assert.equal(trackFor('Germany', 1618), empire)
  assert.equal(trackFor('Roman Republic', -216), rome)
  assert.equal(milestone(rome, -216).person, 'Hannibal')
  assert.equal(milestone(empire, 1648).event, 'Peace of Westphalia')
  assert.equal(milestone(empire, 1807), undefined)
  for (const t of tracks)
    for (const [i, s] of t.stops.entries()) {
      assert.ok(s.year && s.event && s.person && s.body && s.borders)
      assert.ok(!i || s.year > t.stops[i - 1].year)
    }
})
test('reading layout preserves order and source headings', () => {
  const long = 'The Roman army marched across the river. '.repeat(22)
  const result = readable([
    { heading: 'First campaign', text: long },
    { heading: 'Aftermath', text: 'Peace followed.' },
  ])
  assert.equal(result[0].parts.join(''), long.trim())
  assert.ok(result[0].parts.length > 1)
  assert.equal(result[1].title, 'Aftermath')
})

import { datedQuery } from '../src/explorer/campaigns.js'
test('dated search handles BCE and imperial Germany without claiming unrelated titles', () => {
  assert.equal(datedQuery('Germany in 1942').track, germany)
  assert.equal(datedQuery('Rome 216 BCE').year, -216)
  assert.equal(datedQuery('Germany 1648').track, empire)
  assert.equal(datedQuery('Holy Roman Empire 1618').year, 1618)
  assert.equal(datedQuery('Rome 0'), undefined)
  assert.equal(datedQuery('Apollo 11'), undefined)
})

import { annualTitles, localEvent, datedPassage, dateSearch } from '../src/explorer/period.js'
test('search for a country and year or just the year', () => {
  assert.equal(dateSearch('France in 1789').topic, 'France')
  assert.equal(dateSearch('1942').topic, '1942')
  assert.equal(dateSearch('216 BCE').year, -216)
  assert.equal(dateSearch('Germany 1942').track, germany)
  assert.equal(dateSearch('0'), undefined)
})
test('bounded dates, dated sources and local fallback', () => {
  assert.equal(annualTitles('United States', 1942)[0].title, '1942 in the United States')
  assert.equal(annualTitles('Italy', 1)[1].year, -1)
  assert.equal(localEvent('France', 1790).year, 1789)
  assert.equal(localEvent('France', 200), undefined)
  assert.equal(datedPassage([{ text: 'In 1942, the fleet arrived.' }], 1940).year, 1942)
  assert.equal(datedPassage([{ text: 'The city grew in 1942.' }], -1942), undefined)
})
import { activeWar } from '../src/explorer/campaigns.js'
test('intervening years keep the relevant war and exclude distant modern material', () => {
  assert.equal(activeWar(empire, 1625), "Thirty Years' War")
  assert.equal(activeWar(rome, -215), 'Second Punic War')
  assert.equal(localEvent('France', 1942), undefined)
})

import { segments } from '../src/explorer/links.js'
import { branches, ranked, localNetwork } from '../src/explorer/mindmap.js'
import { other } from '../src/explorer/knowledge.js'
test('reader preserves aliases, text and word boundaries', () => {
  const original = 'Roman history and Rome'
  const parts = segments(original, 'Italy', [
    { label: 'Rome', title: 'Ancient Rome' },
    { label: 'Roman', title: 'Roman Empire' },
  ])
  assert.equal(parts.map((p) => p.text).join(''), original)
  assert.deepEqual(
    parts.filter((p) => p.title).map((p) => p.title),
    ['Roman Empire', 'Ancient Rome'],
  )
  assert.equal(
    segments('Romanian', 'Italy', [{ label: 'Roman', title: 'Rome' }])[0].title,
    undefined,
  )
})
test('mind map uses real two-step paths without repeated nodes', () => {
  const t = 'World War II',
    network = (name) => localNetwork(name, 1942)
  const tree = branches(t, ranked(t, network(t)).slice(0, 4), network)
  const names = tree.flatMap((b) => [b.title, ...b.children.map((c) => other(b.title, c))])
  assert.equal(new Set(names).size, names.length)
  assert.ok(names.includes('Battle of Stalingrad') && names.includes('Volgograd'))
  assert.ok(network('Germany').some((e) => e.to === t && e.label === 'fought in'))
})

import { forest, modes, pathTo, reverseFacts } from '../src/explorer/forest.js'
test('real saved relationships reach 180 topics, distinct lanes and cross-links', () => {
  const cache = new Map()
  const lookup = (t) => {
    if (!cache.has(t)) cache.set(t, ranked(t, [...localNetwork(t, 1942), ...reverseFacts(t)]))
    return cache.get(t)
  }
  for (const [name, m] of Object.entries(modes)) {
    const g = forest('Europe', name, lookup('Europe').slice(0, m.widths[0]), lookup)
    assert.equal(g.nodes.size, m.limit)
    assert.equal(new Set(g.ordered.map((n) => n.side * n.depth + ':' + n.lane)).size, g.nodes.size)
    assert.ok(g.cross.length)
    assert.ok(g.ordered.every((n) => pathTo(n).length <= m.widths.length))
  }
})
test('pins keep paths through collapsed branches and page changes', () => {
  const lookup = (t) => ranked(t, localNetwork(t, 1942))
  const g = forest('Japan', 'Expanded', lookup('Japan').slice(0, 6), lookup)
  const pins = new Map([['World War II', pathTo(g.nodes.get('World War II'))]])
  const actions = new Map([
    ['Pacific War', { path: pathTo(g.nodes.get('Pacific War')), closed: true }],
  ])
  const b = forest('Japan', 'Expanded', [], lookup, { pins, actions })
  assert.ok(b.nodes.has('World War II'))
  assert.equal(forest('Japan', 'Expanded', [], lookup, { actions }).nodes.size, 2)
})
