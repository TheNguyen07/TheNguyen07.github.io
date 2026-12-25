import { articleLinks } from './links'
import { asset, wd, category, propNames } from './knowledge'
const requests = new Map(),
  memory = new Map()
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const client = 'AtlasExplorer/1.0 (https://thenguyen07.github.io/)'
let active = 0,
  queue = [],
  next = 0
async function pump() {
  if (active >= 2 || !queue.length) return
  active++
  const go = queue.shift(),
    wait = Math.max(0, next - Date.now())
  next = Date.now() + wait + 380
  await delay(wait)
  try {
    await go()
  } finally {
    active--
    pump()
  }
}
function scheduled(job) {
  return new Promise((resolve, reject) => {
    queue.push(() => job().then(resolve, reject))
    pump()
  })
}
async function cached(url, ttl = 86400000) {
  const prev = memory.get(url)
  if (prev && Date.now() - prev.time < ttl) return prev.data
  if (requests.has(url)) return requests.get(url)
  const pending = scheduled(async () => {
    for (let i = 0; i < 2; i++) {
      const response = await fetch(url, {
        headers: { 'Api-User-Agent': client },
        signal: AbortSignal.timeout(12000),
        credentials: 'omit',
      })
      if ([429, 503].includes(response.status) && i === 0) {
        const retry = Number(response.headers.get('Retry-After')) || 3
        if (retry > 15) throw Error('Wikimedia is busy. Please try later.')
        next = Math.max(next, Date.now() + retry * 1000)
        await delay(retry * 1000)
        continue
      }
      if (!response.ok) throw Error('Wikimedia request failed (' + response.status + ').')
      const data = await response.json()
      if (data.error) throw Error(data.error.info)
      if (memory.size >= 80) memory.delete(memory.keys().next().value)
      memory.set(url, { data, time: Date.now() })
      return data
    }
  })
    .catch((err) => {
      if (prev) return prev.data
      throw err
    })
    .finally(() => requests.delete(url))
  requests.set(url, pending)
  return pending
}
const api = (params, host = 'en.wikipedia.org', ttl) =>
  cached(
    'https://' +
      host +
      '/w/api.php?' +
      new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params }),
    ttl,
  )
export const search = async (term) =>
  (
    await api(
      { action: 'query', list: 'search', srsearch: term, srlimit: 8, srprop: '' },
      undefined,
      600000,
    )
  ).query.search.map((r) => r.title)
let introductions
export async function offline(title) {
  introductions ??= fetch(asset('introductions.json'))
    .then((r) => r.json())
    .catch(() => {
      introductions = null
      return {}
    })
  const data = await introductions
  return Object.hasOwn(data, title) ? data[title] : null
}
export async function article(title) {
  const result = await api({
    action: 'query',
    titles: title,
    redirects: 1,
    prop: 'extracts|pageprops|pageimages|links',
    exintro: 1,
    explaintext: 1,
    ppprop: 'wikibase_item|disambiguation',
    piprop: 'name',
    pilicense: 'free',
    plnamespace: 0,
    pllimit: 24,
  })
  const p = result.query.pages[0]
  if (p.missing || p.invalid) throw Error('No matching article. Try searching for a related title.')
  return {
    title: p.title,
    id: p.pageprops?.wikibase_item,
    extract: p.extract,
    file: p.pageimage,
    links: p.links?.map((i) => i.title) || [],
    ambiguous: p.pageprops?.disambiguation !== undefined,
  }
}
function text(html) {
  // The fragment is never attached to the document. Render extracted text only.
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  for (const n of tpl.content.querySelectorAll(
    'sup,style,script,table,figure,.mw-editsection,.hatnote,.navbox,.metadata,.thumb,.toc,#toc,.mw-table-of-contents,.sidebar,nav,style',
  ))
    n.remove()
  return tpl.content
}
export async function sections(title) {
  const result = await api({ action: 'parse', page: title, prop: 'tocdata', redirects: 1 })
  return (result.parse.tocdata?.sections || result.parse.sections || [])
    .filter(
      (s) =>
        Number(s.hLevel ?? s.level) === 2 &&
        !/^(See also|Notes|References|External links|Further reading|Bibliography|Sources|Citations)/i.test(
          s.line,
        ),
    )
    .map((s) => ({
      page: result.parse.title,
      index: s.index,
      name: text(s.line).textContent,
      anchor: s.anchor,
    }))
}
export async function sectionText(title, index) {
  const result = await api({
    action: 'parse',
    page: title,
    section: index,
    redirects: 1,
    prop: 'text',
    disableeditsection: 1,
    disablelimitreport: 1,
  })
  const body = text(result.parse.text)
  const rows = []
  let heading = ''
  for (const el of body.querySelectorAll('h3,h4,h5,h6,p,li')) {
    if (el.matches('h3,h4,h5,h6')) {
      heading = el.textContent.trim()
      continue
    }
    if (el.parentElement.closest('li,p')) continue
    const value = el.textContent.trim()
    if (value.length < 12 || /^Below, the events of World War II/.test(value)) continue
    const date = /^(AD )?\d+( BC)?$/.test(title)
      ? value.match(/^([A-Z][a-z]+ \d{1,2})\s+[–—-]/)?.[1]
      : null
    rows.push({
      links: articleLinks(el),
      text: date ? value.slice(date.length).replace(/^\s*[–—-]\s*/, '') : value,
      heading: date || heading,
    })
    if (rows.length >= 50) break
  }
  return rows
}
const entities = async (ids, props) =>
  (
    await api(
      { action: 'wbgetentities', ids: ids.join('|'), props, languages: 'en', sitefilter: 'enwiki' },
      'www.wikidata.org',
    )
  ).entities
export async function relations(title, id) {
  const entity = (await entities([id], 'claims|descriptions'))[id]
  if (!entity?.claims) return []
  const links = []
  for (const key of Object.keys(propNames)) {
    let rows = (entity.claims[key] || []).filter(
      (c) => c.rank !== 'deprecated' && !c.qualifiers?.P582 && !c.qualifiers?.P585,
    )
    if (rows.some((c) => c.rank === 'preferred')) rows = rows.filter((c) => c.rank === 'preferred')
    for (const c of rows.slice(0, 4)) {
      const item = c.mainsnak?.datavalue?.value?.id
      if (item && item !== id && !links.some((l) => l.item === item)) links.push({ key, item })
    }
  }
  if (!links.length) return []
  const small = links.slice(0, 32)
  const map = await entities(
    small.map((l) => l.item),
    'sitelinks|descriptions',
  )
  return small.flatMap(({ key, item }) => {
    const target = map[item],
      name = target?.sitelinks?.enwiki?.title
    return name
      ? [
          {
            from: title,
            to: name,
            label: propNames[key],
            cat: category(name, target?.descriptions?.en?.value || ''),
            source: wd(id) + '#' + key,
          },
        ]
      : []
  })
}
export async function photo(name) {
  if (!name || /\.svg$|flag of|coat of arms/i.test(name)) return null
  const info = (
    await api(
      {
        action: 'query',
        titles: 'File:' + name,
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: 800,
        iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
      },
      'commons.wikimedia.org',
    )
  ).query.pages[0]?.imageinfo?.[0]
  const meta = info?.extmetadata,
    lic = meta?.LicenseShortName?.value
  if (
    !info?.thumburl?.startsWith('https://upload.wikimedia.org/') ||
    !/^CC BY(-SA)? [234]\.0$|^CC0$|^Public domain$/i.test(lic || '')
  )
    return null
  const author = text(meta.Artist?.value || '').textContent.trim()
  if (!author && lic.startsWith('CC BY')) return null
  return {
    url: info.thumburl,
    link: info.descriptionurl,
    author,
    lic,
    license: meta.LicenseUrl?.value?.startsWith('https://creativecommons.org/')
      ? meta.LicenseUrl.value
      : null,
  }
}

// Discover nearby annual articles in a single request. Redirects to general
// articles, decades or a differently named territory aren't year matches.
export async function annualEvents(candidates, stale) {
  const result = await api({
    action: 'query',
    prop: 'info',
    titles: candidates.map((c) => c.title).join('|'),
  })
  const available = new Set(
    result.query.pages.filter((p) => !p.missing && !p.invalid && !p.redirect).map((p) => p.title),
  )
  for (const c of candidates.filter((c) => available.has(c.title)).slice(0, 2)) {
    if (stale()) return
    const list = await sections(c.title)
    const event = list.find((s) => /^Events\b/i.test(s.name))
    if (!event || stale()) continue
    const rows = await sectionText(event.page || c.title, event.index)
    if (rows.length) return { ...c, rows, anchor: event.anchor }
  }
}
