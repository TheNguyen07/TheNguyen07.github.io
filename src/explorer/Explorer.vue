<script setup>
import {
  provide,
  ref,
  computed,
  defineAsyncComponent,
  watch,
  reactive,
  onMounted,
  onBeforeUnmount,
} from 'vue'
import {
  Map as MapIcon,
  Network,
  Brain,
  ChartNoAxesColumn,
  Sun,
  Moon,
  UserRound,
  Bookmark,
  Search,
  ArrowUpRight,
  ChevronRight,
  PanelRightOpen,
  X,
  Compass,
} from '@lucide/vue'
import { useProgress } from './progress'
import { localNetwork, ranked } from './mindmap'
import { mention } from './links'
import { allTopics, countryMap, normalize, pretty, distinct, other } from './knowledge'
import { article, relations, offline, search } from './wiki'
import { paths } from './paths'
import { tracks, canonical } from './campaigns'
import { dateSearch as datedQuery } from './period'
import World from './World.vue'
import Topic from './Topic.vue'
import './atlas.css'
const Graph = defineAsyncComponent(() => import('./Graph.vue'))
const Trivia = defineAsyncComponent(() => import('./Trivia.vue'))
const Dashboard = defineAsyncComponent(() => import('./Dashboard.vue'))
const Account = defineAsyncComponent(() => import('./Account.vue'))
const progress = reactive(useProgress())
const mode = ref('Map'),
  topic = ref('Japan'),
  panel = ref(true),
  focus = ref(false),
  year = ref(new Date().getFullYear())
const trail = ref(['Japan']),
  cursor = ref(0),
  dialog = ref(''),
  modal = ref(),
  tab = ref('Overview'),
  quizFilter = ref(''),
  mapTarget = ref(null)
const page = ref(null),
  liveEdges = ref([]),
  loading = ref(false),
  error = ref(''),
  sourceError = ref(''),
  historic = ref(null)
const query = ref(''),
  searching = ref(false),
  showSearch = ref(false),
  searchError = ref(''),
  results = ref([]),
  box = ref(),
  input = ref(),
  selected = ref(0)
const country = computed(() => countryMap.get(topic.value))
const visual = computed(() => ['Map', 'Graph'].includes(mode.value))
const sitename = document.title
const nav = {
  Map: MapIcon,

  Graph: Network,
  Trivia: Brain,
  Dashboard: ChartNoAxesColumn,
}
let requestId = 0,
  searchId = 0,
  timer
const theme = computed(() => progress.stats.prefs.theme)
const activeAnchor = ref(''),
  savedSection = ref(''),
  seenLinks = ref([]),
  direct = ref(null)
const edges = computed(() => {
  const t = topic.value
  const matches = (e) => e.from === t || e.to === t
  const d = direct.value
  return ranked(
    t,
    [
      ...localNetwork(t, year.value),
      ...liveEdges.value,
      ...(d && matches(d) ? [d] : []),
      ...seenLinks.value.filter(matches),
    ],
    d && matches(d) ? other(t, d) : undefined,
  )
})
function rememberLinks(t, links, source, section) {
  const entries = links
    .filter((a) => a.title !== t && !/^\d+( BC)?$/.test(a.title))
    .slice(0, 30)
    .map((a) => mention(t, a.title, source, section))
  seenLinks.value = [...entries, ...seenLinks.value].slice(0, 120)
}
function follow(target, link, graph, view) {
  const origin = topic.value
  returnPoint.value = {
    topic: origin,
    year: year.value,
    anchor: activeAnchor.value,
    tab: view,
    mode: mode.value,
  }
  if (graph && mode.value !== 'Graph') change('Graph')
  open(target, { link })
  if (graph && matchMedia('(max-width:780px)').matches) panel.value = false
}
async function load() {
  const t = topic.value,
    id = ++requestId
  page.value = null
  liveEdges.value = []
  error.value = ''
  sourceError.value = ''
  loading.value = true
  let fallback = await offline(t)
  if (id !== requestId) return
  page.value = fallback
  try {
    const p = await article(t)
    if (id !== requestId) return
    page.value = p
    if (p.id) {
      try {
        const live = await relations(t, p.id)
        if (id === requestId) liveEdges.value = live
      } catch {
        if (id === requestId) sourceError.value = 'Live Wikidata unavailable.'
      }
    }
    if (id === requestId && edges.value.length < 5)
      liveEdges.value = distinct(t, [
        ...liveEdges.value,
        ...p.links
          .filter((to) => p.extract?.includes(to))
          .map((to) => ({
            from: t,
            to,
            label: 'mentions',
            cat: 'Other',
            source: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title),
          })),
      ])
  } catch (e) {
    if (id === requestId)
      error.value = fallback ? 'Saved Wikipedia excerpt · live update unavailable.' : e.message
  } finally {
    if (id === requestId) loading.value = false
  }
}
function change(name) {
  if (name !== mode.value) focus.value = false
  mode.value = name
  expanded.value = false
  if (name === 'Graph') {
    if (tab.value === 'Story') tab.value = 'Overview'
    historic.value = null
    panel.value = !matchMedia('(max-width:780px)').matches
    progress.visit(topic.value, true)
  }
  if (name === 'Map') {
    historic.value = null
    panel.value = true
  }
  if (name === 'Trivia') quizFilter.value = ''
}
const returnPoint = ref(null)
function jump(track, y = track.anchor) {
  returnPoint.value = null
  year.value = y
  open(track.topic, { map: true })
  mapTarget.value = { title: track.place }
}
function returnToMap() {
  const saved = returnPoint.value
  returnPoint.value = null
  if (mode.value !== (saved.mode || 'Map')) change(saved.mode || 'Map')
  year.value = saved.year
  open(saved.topic, { tab: saved.tab, anchor: saved.anchor })
  const track = tracks.find((k) => k.topic === saved.topic)
  if (track) mapTarget.value = { title: track.place }
}
function open(t, opts = {}) {
  t = canonical(t, year.value)
  if (!t) return
  if (!visual.value) change('Map')
  if (focus.value) focus.value = false
  if (!opts.history && t !== topic.value) {
    trail.value.splice(cursor.value + 1)
    trail.value.push(t)
    cursor.value++
  }
  savedSection.value = opts.anchor || ''
  activeAnchor.value = ''
  direct.value = opts.link || edges.value.find((e) => other(topic.value, e) === t) || null
  if (opts.link) seenLinks.value = [opts.link, ...seenLinks.value].slice(0, 120)
  mapSelection.value = !!opts.historic
  historic.value = opts.historic || null
  topic.value = t
  panel.value = true
  tab.value = opts.tab || 'Overview'
  progress.visit(t, mode.value === 'Graph')
  if (!opts.map && mode.value === 'Map') {
    const dest =
      tracks.find((k) => k.topic === t)?.place ||
      (['Roman Empire', 'Roman Republic', 'Western Roman Empire'].includes(t) ? 'Italy' : t)
    if (countryMap.has(dest)) mapTarget.value = { title: dest }
  }
  if (dialog.value) modal.value?.close()
  closeSearch()
}
function step(n) {
  cursor.value += n
  open(trail.value[cursor.value], { history: true })
}
function quiz(filter = '') {
  change('Trivia')
  quizFilter.value = filter
}
function show(name) {
  dialog.value = name
  if (!modal.value.open) modal.value.showModal()
}
function closeSearch() {
  showSearch.value = false
  query.value = ''
  input.value?.blur()
}
function choose(t) {
  const match = datedQuery(t)
  if (match) {
    if (mode.value !== 'Map') change('Map')
    if (match.track) jump(match.track, match.year)
    else {
      year.value = match.year
      returnPoint.value = null
      open(match.topic, match.country ? {} : { tab: 'Sections' })
    }
  } else open(t)
  closeSearch()
}
watch(topic, load, { immediate: true })
watch(query, (val) => {
  const term = val.trim(),
    id = ++searchId
  clearTimeout(timer)
  selected.value = 0
  results.value = []
  searchError.value = ''
  searching.value = false
  if (!term) return
  if (datedQuery(term)) {
    results.value = [term]
    return
  }
  const key = normalize(term)
  results.value = [...new Set([...allTopics, ...tracks.map((k) => k.topic)])]
    .filter((t) => normalize(t).includes(key) || normalize(pretty(t)).includes(key))
    .sort(
      (a, b) =>
        Number(normalize(b).startsWith(key)) - Number(normalize(a).startsWith(key)) ||
        a.length - b.length,
    )
    .slice(0, 6)
  if (term.length < 2) return
  searching.value = true
  timer = setTimeout(async () => {
    try {
      const r = await search(term)
      if (id === searchId)
        results.value = [...new Set([...r.slice(0, 4), ...results.value, ...r])].slice(0, 9)
    } catch {
      if (id === searchId) searchError.value = 'Live search unavailable. Showing saved matches.'
    } finally {
      if (id === searchId) searching.value = false
    }
  }, 390)
})
function outside(e) {
  if (!box.value?.contains(e.target)) showSearch.value = false
}
function keys(e) {
  if (dialog.value) return
  if (e.key === 'Escape') {
    if (showSearch.value) closeSearch()
    else if (focus.value) focus.value = false
    else panel.value = false
  }
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
    e.preventDefault()
    input.value?.focus()
  }
}
onMounted(() => {
  document.title = 'Atlas · World Knowledge Explorer'
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', keys)
})
onBeforeUnmount(() => {
  requestId++
  searchId++
  clearTimeout(timer)
  document.title = sitename
  document.removeEventListener('keydown', keys)
  document.removeEventListener('pointerdown', outside)
})
const journey = ref(null),
  expanded = ref(false),
  playing = ref(false),
  mapSelection = ref(false)
function resume() {
  const { path, i, selected } = journey.value
  year.value = selected
  begin(path, true, i)
}
function begin(path, fromYear = false, position) {
  const list = paths[path]
  const i =
    position ?? (fromYear ? Math.max(0, list.findLast((x) => x.year <= year.value)?.i ?? 0) : 0)
  const entry = list[i]
  if (!fromYear) year.value = entry.year
  journey.value = { path, i, selected: year.value }
  if (mode.value !== 'Map') change('Map')
  open(entry.title, { tab: 'Story', map: true })
  mapTarget.value = { title: entry.place || path }
}
provide('atlas', {
  activeAnchor,
  savedSection,
  follow,
  rememberLinks,
  seenLinks,
  returnPoint,
  returnToMap,
  jump,
  begin,
  journey,
  expanded,
  playing,
  mapSelection,
  resume,
  progress,
  mode,
  year,
  topic,
  country,
  historic,
  open,
  change,
  panel,
  focus,
  theme,
  tab,
  page,
  edges,
  loading,
  error,
  sourceError,
  load,
  step,
  trail,
  cursor,
  show,
  quiz,
  mapTarget,
})
</script>
<template>
  <div class="atlas" :class="{ light: theme === 'light', focused: focus }">
    <header class="at-head" v-show="!focus">
      <a class="at-logo" href="#" title="Back to portfolio" aria-label="Atlas · Back to portfolio"
        ><Compass />Atlas</a
      >
      <nav aria-label="Explorer views" class="at-nav">
        <button
          v-for="(icon, name) in nav"
          :key="name"
          :aria-current="name === mode ? 'page' : undefined"
          @click="change(name)"
        >
          <component :is="icon" />{{ name }}
        </button>
      </nav>
      <div class="at-search" ref="box" :class="{ searchOpen: showSearch }">
        <Search />
        <input
          v-model="query"
          ref="input"
          placeholder="Try Germany 1942…"
          aria-label="Search any topic"
          maxlength="180"
          @focus="showSearch = true"
          @keydown.enter.prevent="choose(results[selected] || query.trim())"
          @keydown.down.prevent="selected = Math.max(0, Math.min(selected + 1, results.length - 1))"
          @keydown.up.prevent="selected = Math.max(selected - 1, 0)"
        />
        <button v-if="showSearch" @click="closeSearch" aria-label="Close search"><X /></button
        ><kbd v-else>/</kbd>
        <div v-if="showSearch" class="at-pop results">
          <div class="eyebrow">
            {{ query ? (searching ? 'Searching Wikipedia…' : 'Topics') : 'Discover' }}
          </div>
          <button
            v-for="(t, i) in query
              ? results
              : [
                  'Japan',
                  'Roman Empire',
                  'Holy Roman Empire',
                  'Germany 1942',
                  'The Great Wave off Kanagawa',
                  'Black hole',
                ]"
            :key="t"
            :class="{ sel: query && i === selected }"
            @click="choose(t)"
          >
            <Search />{{ t }}<ChevronRight />
          </button>
          <p v-if="searchError">{{ searchError }}</p>
          <button v-if="query.trim()" @click="choose(query.trim())">
            <ArrowUpRight />Open “{{ query.trim() }}”
          </button>
        </div>
      </div>
      <div class="tools">
        <button
          class="icon bookmarks"
          title="Bookmarks"
          aria-label="Bookmarks"
          @click="show('Bookmarks')"
        >
          <Bookmark />
        </button>
        <button
          class="icon theme"
          aria-label="Toggle color mode"
          title="Toggle color mode"
          @click="progress.pref('theme', theme === 'dark' ? 'light' : 'dark')"
        >
          <Sun v-if="theme === 'dark'" /><Moon v-else />
        </button>
        <button
          class="avatar icon"
          title="Account and settings"
          aria-label="Account and settings"
          @click="show('Settings')"
        >
          <template v-if="progress.user">{{
            progress.user.email[0].toUpperCase()
          }}</template><UserRound v-else />
        </button>
      </div>
    </header>
    <div v-if="progress.storageWarning" class="warning">{{ progress.storageWarning }}</div>
    <main v-if="visual" class="at-stage" :class="{ withPanel: panel && !focus }">
      <div class="viewport">
        <World v-if="mode !== 'Graph'" />
        <Graph v-else />
        <button
          v-if="!panel && !focus"
          aria-label="Open topic panel"
          class="at-float restore"
          @click="panel = true"
        >
          <PanelRightOpen />{{ pretty(topic) }}
        </button>
      </div>
      <Topic v-if="panel && !focus" :key="topic" />
    </main>
    <Trivia v-else-if="mode === 'Trivia'" :initial="quizFilter" />
    <Dashboard v-else />
    <dialog ref="modal" class="at-dialog" @close="dialog = ''" @click.self="modal.close()">
      <div v-if="dialog">
        <div class="line">
          <h2>{{ dialog }}</h2>
          <button class="icon" aria-label="Close dialog" @click="modal.close()"><X /></button>
        </div>
        <template v-if="dialog === 'Bookmarks'">
          <p v-if="!progress.stats.books.size">
            Use the bookmark button on a topic to save it here.
          </p>
          <div v-for="t in progress.stats.books" :key="t" class="line divider">
            <button @click="open(t)">{{ t }}<ChevronRight /></button
            ><button class="icon gold" @click="progress.bookmark(t)" :aria-label="'Remove ' + t">
              <Bookmark fill="currentColor" />
            </button>
          </div>
        </template>
        <Account v-else-if="dialog === 'Settings'" @close="modal.close()" />
        <template v-else>
          <h3>Articles and relationships</h3>
          <p>
            Excerpts and summaries from
            <a href="https://en.wikipedia.org/" target="_blank">Wikipedia contributors</a> are
            shortened and shared under
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank"
              >CC BY-SA 4.0</a
            >. Structured statements from
            <a href="https://www.wikidata.org/" target="_blank">Wikidata</a> are CC0. Follow topic
            and connection links for details and revisions. Saved data dates to December 2026.
          </p>
          <h3>Cartography</h3>
          <p>
            Public domain
            <a target="_blank" href="https://www.naturalearthdata.com/">Natural Earth</a> relief,
            places and generalized boundaries. Modern borders use a de facto viewpoint. Dashed coral
            lines indicate mapped disputes or claims. Coverage is incomplete and implies no
            endorsement.
          </p>
          <p>
            <a href="https://icr.ethz.ch/data/cshapes/" target="_blank">CShapes 2.0</a> · Schvitz et
            al. (2022), GW dates, 1886–2019. Reduced attributes and year-end selection under
            <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank"
              >CC BY-NC-SA 4.0</a
            >. Political units may include dependencies. Wartime occupation and disputed control may
            differ.
          </p>
          <p>
            Earlier layers by André Ourednik and contributors,
            <a target="_blank" href="https://github.com/aourednik/historical-basemaps"
              >Historical Basemaps</a
            >
            (<a href="./atlas/history/LICENSE.txt" target="_blank">GPL-3.0</a>). These sketches
            include cultural regions and colonial claims. They are approximate even where lines look
            precise.
          </p>
          <h3>Japan photography and artwork</h3>
          <p>
            <a
              href="https://commons.wikimedia.org/wiki/File:Chureito_Pagoda_and_Mount_Fuji.jpg"
              target="_blank"
              >Chureito Pagoda and Mount Fuji</a
            >
            by Manishprabhune and
            <a href="https://commons.wikimedia.org/wiki/File:Kinkakuji_temple.jpg" target="_blank"
              >Kinkakuji temple</a
            >
            by Helito, cropped for display under CC BY-SA 4.0.
            <a
              href="https://commons.wikimedia.org/wiki/File:The_Great_Wave_off_Kanagawa.jpg"
              target="_blank"
              >The Great Wave</a
            >
            by Hokusai, public domain.
          </p>
          <p><a href="./atlas/licenses.txt" target="_blank">Software and typeface licenses</a></p>
        </template>
      </div>
    </dialog>
  </div>
</template>
