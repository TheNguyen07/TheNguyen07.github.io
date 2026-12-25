export const day = 86400000
export function dateKey(at) {
  const d = new Date(at)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}
export function blank(reset = 0) {
  return { reset, events: {} }
}
// Each device appends unique attempts. For mutable flags use the latest event.
// A reset is a tombstone so an offline client cannot restore deleted history.
export function merge(a, b) {
  if (a.reset !== b.reset) return a.reset > b.reset ? a : b
  return { reset: a.reset, events: { ...a.events, ...b.events } }
}
export function summarize(record, now = Date.now()) {
  const log = Object.values(record.events).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  const visits = new Map(),
    nodes = new Set(),
    books = new Set(),
    days = new Set(),
    facts = new Map(),
    categories = new Map(),
    attempts = [],
    prefs = { theme: 'dark', goal: 5 }
  const today = dateKey(now)
  let daily = 0,
    correct = 0
  for (const e of log) {
    if (e.kind === 'pref') {
      prefs[e.key] = e.value
      continue
    }
    if (e.kind === 'bookmark') {
      if (e.value) books.add(e.topic)
      else books.delete(e.topic)
      continue
    }
    days.add(e.date)
    if (e.kind === 'visit') {
      visits.set(e.topic, e)
      if (e.node) nodes.add(e.topic)
      continue
    }
    if (e.kind !== 'answer') continue
    attempts.push(e)
    if (e.date === today) daily++
    const cat = categories.get(e.category) || { total: 0, correct: 0, mastered: 0, seen: 0 }
    cat.total++
    if (e.ok) {
      cat.correct++
      correct++
    }
    categories.set(e.category, cat)
    const last = facts.get(e.key)
    // Repeating a card before it falls due never advances its review interval.
    const stage = !e.ok ? 0 : !last ? 1 : last.due > e.at ? last.stage : Math.min(last.stage + 1, 6)
    const due =
      e.ok && last && last.due > e.at
        ? last.due
        : e.at + [600000, day, 3 * day, 7 * day, 14 * day, 30 * day, 60 * day][stage]
    facts.set(e.key, { ...e, stage, due, learned: e.ok || last?.learned || false })
  }
  const mastery = new Map(),
    due = [],
    learned = []
  for (const f of facts.values()) {
    const stats = categories.get(f.category)
    stats.seen++
    if (f.stage >= 3) stats.mastered++
    if (f.due <= now) due.push(f)
    if (f.learned) learned.push(f)
    for (const topic of new Set([f.topic, f.country].filter(Boolean))) {
      const m = mastery.get(topic) || { passed: 0, total: 0 }
      m.total++
      if (f.stage >= 3) m.passed++
      mastery.set(topic, m)
    }
  }
  let streak = 0,
    d = new Date(now)
  if (!days.has(today)) d.setDate(d.getDate() - 1)
  while (days.has(dateKey(d))) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  function status(topic) {
    const m = mastery.get(topic)
    if (m) return m.passed >= 2 && m.total === m.passed ? 'Mastered' : 'Learning'
    return visits.has(topic) ? 'Explored' : 'Unexplored'
  }
  return {
    visits,
    nodes,
    books,
    streak,
    daily,
    prefs,
    attempts,
    correct,
    categories,
    learned,
    due: due.sort((a, b) => a.due - b.due),
    facts,
    status,
  }
}
// PostgREST compare-and-swap. A conflicting write is re-read, merged and retried.
export async function reconcile(db, uid, local) {
  for (let i = 0; i < 5; i++) {
    const { data, error } = await db
      .from('atlas_progress')
      .select('revision,record')
      .eq('user_id', uid)
      .maybeSingle()
    if (error) throw error
    const record = merge(data?.record || blank(), local)
    if (
      data &&
      data.record.reset === record.reset &&
      Object.keys(data.record.events).length === Object.keys(record.events).length
    )
      return record
    const result = data
      ? await db
          .from('atlas_progress')
          .update({ revision: data.revision + 1, record })
          .eq('user_id', uid)
          .eq('revision', data.revision)
          .select('revision')
      : await db.from('atlas_progress').insert({ user_id: uid, record }).select('revision')
    if (result.error && result.error.code !== '23505') throw result.error
    if (result.data?.length) return record
  }
  throw Error('Another device is updating. Retry in a moment.')
}
