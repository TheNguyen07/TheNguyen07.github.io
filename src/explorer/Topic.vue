<script setup>
import YearContext from './YearContext.vue'
import { today } from './chronology'
import Campaign from './Campaign.vue'
import Reader from './Reader.vue'
import { tracks, trackFor, milestone, activeWar } from './campaigns'
import { yearTitle } from './chronology'
import Story from './Story.vue'
import { paths } from './paths'
import { ref, computed, inject, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  X,
  ExternalLink,
  Landmark,
  Languages,
  Coins,
  Users,
  Network,
  ChevronDown,
  ChevronRight,
  Brain,
  ArrowUpRight,
  Globe2,
  MapPin,
  BookOpen,
  Flag,
  RefreshCw,
  Hourglass,
  ChevronsUp,
  ChevronsDown,
} from '@lucide/vue'
import { asset, pretty, other, wiki, wd, clean, colors, yearLabel } from './knowledge'
import { sections, sectionText, article, photo, search } from './wiki'
import { events, histories } from './subjects'
const {
  activeAnchor,
  savedSection,
  rememberLinks,
  jump,
  returnPoint,
  returnToMap,
  journey,
  begin,
  progress,
  expanded,
  resume,
  mode,
  year,
  topic,
  country,
  historic,
  mapSelection,
  open,
  change,
  panel,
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
} = inject('atlas')

const t = topic.value
const track = computed(() =>
  mode.value === 'Map'
    ? trackFor(
        tab.value === 'Story' && journey.value?.path === 'Germany' ? 'Germany' : t,
        year.value,
      )
    : null,
)
const current = computed(() => milestone(track.value, year.value))
const contextual = computed(
  () =>
    mode.value === 'Map' &&
    year.value !== today &&
    (country.value || mapSelection.value || track.value) &&
    (!current.value ||
      (!activeWar(track.value, year.value) && Math.abs(current.value.year - year.value) > 5)),
)
const scroll = ref()
watch([year, tab], () => {
  if (scroll.value && (current.value || contextual.value) && tab.value === 'Overview')
    scroll.value.scrollTop = 0
})
const nearby = computed(() => {
  const i = paths.World.findIndex((s) => s.year >= year.value)
  const start =
    i === -1 ? paths.World.length - 3 : Math.max(0, Math.min(i - 1, paths.World.length - 3))
  return paths.World.slice(start, start + 3).filter((s) => Math.abs(s.year - year.value) <= 100)
})
const c = country.value
const image = ref(null),
  names = ref([]),
  active = ref(''),
  texts = ref({}),
  status = ref(''),
  attempt = ref(0)
const hasQuiz = c && ['P36', 'P30', 'P38'].some((k) => c.claims[k]?.length)
const japan = t === 'Japan'
const cover = computed(() =>
  japan ? asset('japan.jpg') : image.value?.url || asset('terrain/0/0/0.webp'),
)
const resolved = computed(() => names.value[0]?.page || page.value?.title || t)
watch(active, (idx) => {
  activeAnchor.value = names.value.find((s) => s.index === idx)?.anchor || ''
})
const src = computed(() => wiki(resolved.value))
const failures = ref({})
const pendingSections = new Set()
const isYear = /^(AD )?\d+( BC)?$/.test(t)
const lead = ref([])
watch(
  [() => page.value, tab],
  async ([p, view]) => {
    if (view !== 'Overview' || !p?.extract || !p.links || lead.value.length) return
    try {
      const rows = await sectionText(p.title, 0)
      if (live) lead.value = rows.flatMap((row) => row.links)
    } catch {}
  },
  { immediate: true },
)

const progressState = computed(() => progress.stats.status(t))
const connections = computed(() => edges.value.filter((e) => other(t, e) !== t))
const facts = computed(() =>
  c
    ? [
        ['Capital', c.claims.P36, Landmark],
        ['Language', c.claims.P37, Languages],
        ['Currency', c.claims.P38, Coins],
        ['Government', c.claims.P122, Flag],
      ].filter((f) => f[1]?.length)
    : [],
)
const cards = [
  ['Mount Fuji', 'japan.jpg'],
  ['Kyoto', 'kyoto.jpg'],
  ['The Great Wave off Kanagawa', 'wave.jpg'],
]
const sectionsList = computed(() =>
  tab.value === 'History'
    ? names.value
        .filter((s) =>
          /history|origin|formation|independence|background|etymology|early life|development/i.test(
            s.name,
          ),
        )
        .sort((a, b) => Number(/history/i.test(b.name)) - Number(/history/i.test(a.name)))
    : names.value,
)
const suggestions = [
  ['History & formation', 'history formation independence'],
  ['Geography', 'geography'],
  ['Government', 'politics government'],
  ['Culture', 'culture traditions'],
  ['Economy', 'economy'],
  ['Religion', 'religion'],
  ['Languages', 'languages'],
  ['Famous people', 'list of notable people'],
  ['Landmarks', 'historic landmarks heritage sites'],
  ['Inventions', 'list of inventions discoveries'],
  ['Major events', 'timeline of history'],
]
const curated = {
  Japan: [
    'History of Japan',
    'Geography of Japan',
    'Government of Japan',
    'Culture of Japan',
    'Economy of Japan',
    'Religion in Japan',
    'Languages of Japan',
    'List of Japanese people',
    'List of World Heritage Sites in Japan',
    'List of Japanese inventions and discoveries',
    'Timeline of Japanese history',
  ],
}
const results = ref([]),
  pending = ref(false)
let live = true
onBeforeUnmount(() => {
  live = false
})
async function fetchSections() {
  status.value = 'Loading sections…'
  try {
    names.value = await sections(page.value?.title || t)
    status.value = names.value.length ? '' : 'No separate sections in this article.'
    if (!live) return
    if (savedSection.value && names.value.some((s) => s.anchor === savedSection.value)) {
      const item = names.value.find((s) => s.anchor === savedSection.value)
      savedSection.value = ''
      read(item)
      return
    }
    if (tab.value === 'History' && sectionsList.value.length) read(sectionsList.value[0])
    if (tab.value === 'Sections' && /^(AD )?\d+( BC)?$/.test(t)) {
      const event = names.value.find((s) => /^Events/i.test(s.name))
      if (event) read(event)
    }
  } catch {
    status.value = 'Sections unavailable. Open the source or retry.'
  }
}
async function read(s, retry = false) {
  if (!retry && active.value === s.index) {
    active.value = ''
    return
  }
  active.value = s.index
  if (texts.value[s.index] || pendingSections.has(s.index)) return
  pendingSections.add(s.index)
  delete failures.value[s.index]
  try {
    const rows = await sectionText(s.page || resolved.value, s.index)
    if (!live) return
    let related = rows
    if (isYear && /^Events/i.test(s.name)) {
      const pattern = new RegExp('^' + t.replace(' BC', '\\s*BCE?') + '(?![a-z0-9])', 'i')
      if (s.page && s.page !== t) related = rows.filter((r) => pattern.test(r.text))
      rows.sort((a, b) => Number(pattern.test(b.text)) - Number(pattern.test(a.text)))
      for (const row of rows) {
        const part = row.text.match(/^(\d+ (?:(?:BC|AD)E?))\s*[—–-]\s*/i)
        if (part) {
          row.heading = part[1]
          row.text = row.text.slice(part[0].length)
        }
      }
    }
    texts.value[s.index] = rows
    rememberLinks(
      t,
      related.flatMap((row) => row.links),
      src.value + '#' + s.anchor,
      s.name,
    )
  } catch {
    failures.value[s.index] = 'Could not load this section.'
  } finally {
    pendingSections.delete(s.index)
  }
}
let searchToken = 0
async function explore(i) {
  if (curated[t]) return open(curated[t][i])
  const id = ++searchToken
  results.value = []
  pending.value = true
  try {
    const matches = await search(t + ' ' + suggestions[i][1])
    if (id === searchToken) results.value = matches
  } catch {
    if (id === searchToken) results.value = []
  } finally {
    if (id === searchToken) pending.value = false
  }
}
watch(tab, () => {
  active.value = ''
  searchToken++
  pending.value = false
  results.value = []
  if (tab.value === 'History' && !names.value.length) fetchSections()
  else if (tab.value === 'History' && sectionsList.value[0]) read(sectionsList.value[0])
})
watch(
  () => page.value?.file,
  async (file) => {
    if (japan || !file || c?.claims.P36?.[0]) return
    try {
      image.value = await photo(file)
    } catch {}
  },
)
onMounted(async () => {
  if (tab.value === 'History' || tab.value === 'Sections') fetchSections()
  if (!japan && c?.claims.P36?.[0])
    try {
      const cap = await article(c.claims.P36[0])
      if (live) image.value = await photo(cap.file)
    } catch {}
})
const buttons = computed(() => ['Overview', c ? 'History' : 'Sections', 'Connections'])
const sectionTab = computed(() => tab.value === 'Sections' || tab.value === 'History')
watch(tab, (x) => {
  if (x === 'Sections' && !names.value.length) fetchSections()
})
</script>
<template>
  <aside class="at-panel" :class="{ expanded }" aria-label="Topic details">
    <button class="resume" v-if="returnPoint && t !== returnPoint.topic" @click="returnToMap">
      <ArrowLeft />Back to {{ returnPoint.topic }} · {{ yearLabel(returnPoint.year) }}
    </button>
    <button class="resume" v-else-if="journey && tab !== 'Story'" @click="resume()">
      <ArrowLeft />Resume {{ journey.path }} history · {{ journey.i + 1 }} /
      {{ paths[journey.path].length }}
    </button>
    <div
      ref="scroll"
      class="at-scroll"
      :class="{ wartime: (current || contextual) && tab === 'Overview', reading: tab === 'Story' }"
    >
      <div
        class="cover"
        :class="{ fallback: !japan && !image }"
        :style="{
          backgroundImage:
            'linear-gradient(180deg, #02101c44, transparent 28%, #06122040 48%, #081725ee),url(' +
            cover +
            ')',
        }"
      >
        <div class="line">
          <div class="history-tools">
            <button aria-label="Previous topic" :disabled="!cursor" @click="step(-1)">
              <ArrowLeft /></button
            ><button
              aria-label="Next topic"
              :disabled="cursor === trail.length - 1"
              @click="step(1)"
            >
              <ArrowRight />
            </button>
          </div>
          <div class="row">
            <button
              class="icon resize-panel"
              :aria-label="expanded ? 'Shrink topic panel' : 'Expand topic panel'"
              @click="expanded = !expanded"
            >
              <ChevronsDown v-if="expanded" /><ChevronsUp v-else /></button
            ><button
              class="icon"
              :class="{ gold: progress.stats.books.has(t) }"
              :aria-label="progress.stats.books.has(t) ? 'Remove bookmark' : 'Bookmark topic'"
              @click="progress.bookmark(t)"
            >
              <Bookmark :fill="progress.stats.books.has(t) ? 'currentColor' : 'none'" /></button
            ><button class="icon" aria-label="Close topic panel" @click="panel = false">
              <X />
            </button>
          </div>
        </div>
        <div>
          <div class="eyebrow" v-if="tab !== 'Story'">
            <span class="jp" v-if="japan"></span><MapPin v-else />{{
              historic ? 'Historical region' : c ? c.area : 'Wikipedia'
            }}
          </div>
          <div class="title-line" v-if="tab !== 'Story'">
            <h1 :class="{ long: t.length > 17 }">{{ pretty(t) }}</h1>
            <span class="state" :class="progressState"><i />{{ progressState }}</span>
          </div>
        </div>
      </div>
      <div class="tabs" v-if="tab !== 'Story'">
        <button
          v-for="name in buttons"
          :key="name"
          @click="
            () => {
              tab = name
              progress.visit(t, mode === 'Graph')
            }
          "
          :class="{ current: tab === name || (tab === 'Sections' && name === 'History') }"
        >
          {{ name }}
        </button>
      </div>
      <div class="at-body" :key="tab">
        <YearContext v-if="contextual && tab === 'Overview'" />
        <Campaign
          v-if="
            track &&
            (!contextual || current) &&
            (tab === 'Overview' ||
              tab === 'History' ||
              (tab === 'Story' && current && year !== paths[journey.path][journey.i].year))
          "
          :track="track"
        />
        <div v-if="historic && mode === 'Map'" class="callout">
          <b>{{ historic.NAME }} · {{ historic.displayDate }} · Map label</b>
          <p v-if="historic.SUBJECTO && historic.SUBJECTO !== historic.NAME">
            Recorded authority or claim · {{ historic.SUBJECTO }}
          </p>
          <p v-if="historic.PARTOF && historic.PARTOF !== historic.NAME">
            Part of {{ historic.PARTOF }}
          </p>
          <p v-if="!current">
            Wikipedia matches this map label by name. The article may describe a different period or
            entity.
          </p>
        </div>
        <Story v-if="tab === 'Story'" />
        <template v-if="tab === 'Overview'">
          <button class="start-reading" v-if="paths[t]" @click="begin(t)">
            <BookOpen />Read {{ pretty(t) }} history · {{ paths[t].length }} chapters<ArrowRight />
          </button>
          <div class="eyebrow" v-if="current || contextual">General article · {{ pretty(t) }}</div>
          <Reader
            v-if="page?.extract"
            :content="page.extract"
            :anchors="lead"
            :source="src"
            overview
          />
          <p v-else-if="loading" role="status">Loading from Wikipedia…</p>
          <p v-if="error" class="fine">
            {{ error }} <button @click="load"><RefreshCw /> Retry</button>
          </p>
          <div class="facts" v-if="c">
            <div class="eyebrow">
              {{
                historic || year !== new Date().getFullYear() ? 'Modern country facts' : 'Key facts'
              }}
            </div>
            <div class="fact" v-for="[title, values, icon] in facts" :key="title">
              <component :is="icon" /><span
                >{{ title
                }}{{
                  new Set(values).size > 1 && ['Capital', 'Language'].includes(title) ? 's' : ''
                }}</span
              >
              <div>
                <button v-for="v in new Set(values)" :key="v" @click="open(v)">
                  {{ clean(v) }}
                </button>
              </div>
            </div>
            <div class="fact" v-if="c.pop > 0">
              <Users /><span
                >Population <small>({{ c.popYear }})</small></span
              ><b>{{ c.pop.toLocaleString('en-US') }}</b>
            </div>
          </div>
          <template v-if="japan">
            <div class="line discover">
              <div class="eyebrow">Discover Japan</div>
              <button @click="tab = 'Connections'">View all <ArrowRight /></button>
            </div>
            <div class="at-cards">
              <button v-for="[name, file] in cards" :key="name" @click="open(name)">
                <img :src="asset(file)" alt="" /><span>{{
                  name.startsWith('The Great') ? 'The Great Wave' : name
                }}</span>
              </button>
            </div>
          </template>
          <template v-else-if="connections.length">
            <div class="line discover">
              <div class="eyebrow">Related topics</div>
              <button @click="tab = 'Connections'">View all <ArrowRight /></button>
            </div>
            <button
              class="connection"
              v-for="e in connections.slice(0, 4)"
              :key="other(t, e)"
              @click="open(other(t, e))"
            >
              <i class="swatch" :style="{ background: colors[e.cat] }" />{{ other(t, e)
              }}<ChevronRight />
            </button>
          </template>
          <template v-if="c">
            <div class="eyebrow spacing">Explore by subject</div>
            <div class="pills">
              <button
                v-for="([name], i) in suggestions"
                :key="name"
                @click="
                  () => {
                    explore(i)
                    attempt = i + 1
                  }
                "
              >
                {{ name }}
              </button>
            </div>
            <div v-if="attempt && !japan">
              <div class="fine spacing">
                {{
                  pending
                    ? 'Searching…'
                    : results.length
                      ? 'Wikipedia results for ' + suggestions[attempt - 1][0]
                      : 'No matches available. Try another topic.'
                }}
              </div>
              <button v-for="r in results" :key="r" class="connection" @click="open(r)">
                {{ r }} <ArrowUpRight />
              </button>
            </div>
          </template>
          <button class="secondary full" @click="tab = 'Sections'">
            <BookOpen /> Browse article sections
          </button>
        </template>
        <template v-if="sectionTab">
          <div class="line">
            <div class="eyebrow">
              {{ tab === 'History' ? 'Origins & formation' : 'Article sections' }}
            </div>
            <button v-if="c" @click="tab = tab === 'History' ? 'Sections' : 'History'">
              {{ tab === 'History' ? 'All sections' : 'History' }}
            </button>
          </div>
          <p class="decade-note" v-if="isYear && resolved !== t">
            Wikipedia groups {{ t }} under <b>{{ resolved }}</b>. Dates below refer to individual
            entries.
          </p>
          <div v-if="t === yearTitle(year)" class="periods">
            <button
              v-for="group in tracks.filter(
                (k) => milestone(k, year)?.year === year || activeWar(k, year),
              )"
              @click="jump(group, year)"
            >
              {{ group.name }} ·
              {{
                milestone(group, year)?.year === year
                  ? milestone(group, year).heading
                  : activeWar(group, year)
              }}<ChevronRight />
            </button>
            <p v-if="nearby.length">Nearby chapters</p>
            <button v-for="entry in nearby" @click="begin('World', false, entry.i)">
              {{ yearLabel(entry.year) }} · {{ entry.heading }}<ChevronRight />
            </button>
          </div>
          <button class="start-reading" v-if="tab === 'History' && paths[t]" @click="begin(t)">
            Read in order<ArrowRight />
          </button>
          <template v-if="tab === 'History' && histories[t]">
            <p>
              Follow selected periods and turning points. Boundaries and political identities
              changed over time.
            </p>
            <div class="periods">
              <button v-for="(era, i) in histories[t]" :key="era" @click="begin(t, false, i)">
                {{ yearLabel(paths[t][i].year) }} · {{ era }}<ChevronRight />
              </button>
            </div>
          </template>
          <p v-if="status" class="fine">
            {{ status }}
            <button v-if="status.includes('retry')" @click="fetchSections">Retry</button>
          </p>
          <div v-for="s in sectionsList" :key="s.index" class="section">
            <button
              class="line"
              @click="
                () => {
                  read(s)
                  progress.visit(t)
                }
              "
              :aria-expanded="active === s.index"
            >
              {{ s.name }} <ChevronDown />
            </button>
            <template v-if="active === s.index">
              <p v-if="failures[s.index]" role="alert">
                {{ failures[s.index] }}
                <button class="more" @click="read(s, true)">Retry section</button>
              </p>
              <p v-else-if="!texts[s.index]">Loading…</p>
              <p v-else-if="!texts[s.index].length">
                No readable text found. Open the full section for tables or images.
              </p>
              <Reader
                v-else
                :content="texts[s.index]"
                :section="isYear && resolved !== t ? resolved + ' · ' + s.name : s.name"
                :source="src + '#' + s.anchor"
              />
              <a :href="src + '#' + s.anchor" target="_blank">Full section <ExternalLink /></a>
            </template>
          </div>
          <p v-if="!status && !sectionsList.length">
            No matching history section. Browse all sections or search for a related topic.
          </p>
          <template v-if="c && tab === 'History'">
            <button class="connection" @click="open('History of ' + pretty(t))">
              History of {{ pretty(t) }}<ChevronRight />
            </button>
            <template
              v-for="e in connections.filter((e) =>
                /replaced|follows|succeeded|underwent|ruled by/.test(e.label),
              )"
              :key="other(t, e)"
              ><button class="connection" @click="open(other(t, e))">
                {{ e.label }} · {{ other(t, e) }}<ChevronRight /></button
            ></template>
            <button
              v-if="japan"
              v-for="[y, title, desc] in events.filter((e) =>
                /Japan|Nara|Meiji|Heian|Tokugawa/.test(e[1]),
              )"
              :key="title"
              class="connection"
              @click="open(title)"
            >
              {{ y }} · {{ desc }} <ChevronRight />
            </button>
            <button class="secondary full" @click="begin(paths[t] ? t : 'World')">
              <Hourglass />Start reading path
            </button>
          </template>
        </template>
        <template v-if="tab === 'Connections'">
          <div class="eyebrow">Connected topics</div>
          <p class="fine">
            Relationships reflect source statements and may depend on the period or point of view.
            Follow the links to check context.
          </p>
          <div v-for="e in connections" :key="other(t, e)" class="edge">
            <button class="connection" @click="open(other(t, e))">
              <i class="swatch" :style="{ background: colors[e.cat] }" /><span
                >{{ other(t, e) }}<small>{{ e.from }} {{ e.label }} {{ e.to }}</small></span
              >
            </button>
            <a
              :href="e.source"
              target="_blank"
              title="Relationship source"
              aria-label="Relationship source"
              ><ExternalLink
            /></a>
          </div>
          <p v-if="loading">Finding relationships…</p>
          <p v-if="!loading && !connections.length">No connections available for this title.</p>
          <button v-if="error || sourceError" @click="load">Retry live data <RefreshCw /></button>
        </template>
        <footer class="sources">
          <a :href="src" target="_blank">Wikipedia <ExternalLink /></a>
          <a v-if="page?.id || c" :href="wd(page?.id || c.id)" target="_blank"
            >Wikidata <ExternalLink
          /></a>
          <button @click="show('Sources')">Credits & licenses</button>
          <small
            >Wikipedia contributors · CC BY-SA 4.0 · shortened<br />Wikidata · CC0 · Natural Earth
            population estimates</small
          >
          <small v-if="image"
            ><a :href="image.link" target="_blank">Image · {{ image.author }}</a>
            <a :href="image.license || image.link" target="_blank">{{ image.lic }}</a> ·
            cropped</small
          >
        </footer>
      </div>
    </div>
    <div class="at-footer">
      <button v-if="tab === 'Story'" class="secondary" @click="tab = 'Overview'">
        <BookOpen />Full topic
      </button>
      <button v-else-if="mode !== 'Graph'" class="secondary" @click="change('Graph')">
        <Network />View graph
      </button>
      <button v-else class="secondary" @click="change('Map')"><Globe2 />View map</button>
      <button class="primary" @click="quiz(hasQuiz ? t : '')">
        <Brain />{{ hasQuiz ? 'Quiz me' : 'Play trivia' }}
      </button>
    </div>
  </aside>
</template>
