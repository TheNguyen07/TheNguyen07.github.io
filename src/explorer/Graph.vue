<script setup>
import cytoscape from 'cytoscape'
import { inject, onMounted, onBeforeUnmount, watch, ref, computed, nextTick } from 'vue'
import {
  Maximize,
  Minimize,
  Scan,
  Plus,
  Minus,
  Filter,
  ChevronLeft,
  ChevronRight,
} from '@lucide/vue'
import { colors, other, pretty, distinct, wiki } from './knowledge'
import { localNetwork, ranked, nodeType } from './mindmap'
import { sectionText } from './wiki'
import { mention } from './links'
import { forest, pathTo, modes, reverseFacts } from './forest'
const media = matchMedia('(max-width:780px)')
let narrow = media.matches
function resizeLayout() {
  narrow = media.matches
  manual = false
  redraw()
}
const {
  topic,
  edges,
  year,
  seenLinks,
  open,
  focus,
  theme,
  progress,
  step,
  trail,
  cursor,
  loading,
} = inject('atlas')
const root = ref(),
  filter = ref('All'),
  offset = ref(0),
  menu = ref(false)
const mode = ref('Expanded'),
  config = computed(() => modes[mode.value])
const count = computed(() => config.value.widths[0])
const extra = ref(new Map()),
  pins = ref(new Map()),
  actions = ref(new Map())
const selected = ref(''),
  selection = ref([]),
  branchesMenu = ref(),
  cross = ref(false),
  busy = ref(new Set()),
  failed = ref(new Set())
const direct = computed(() => distinct(topic.value, [...edges.value, ...reverseFacts(topic.value)]))
const filtered = computed(() =>
  direct.value.filter(
    (e) =>
      filter.value === 'All' ||
      e.cat === filter.value ||
      (filter.value === 'Politics' && politics(e)),
  ),
)
const politics = (e) =>
  /government|held position|ruled|politic|presiden|revolution|treaty|parliament|republic|monarchy/i.test(
    e.label + ' ' + other(topic.value, e),
  )
const cats = computed(() => [
  ...new Set([
    ...direct.value.map((e) => e.cat),
    ...(direct.value.some(politics) ? ['Politics'] : []),
  ]),
])
const index = computed(() => {
  const memo = new Map()
  const incoming = direct.value,
    origin = topic.value,
    y = year.value,
    visited = seenLinks.value,
    live = new Map(extra.value)
  return (t) => {
    if (!memo.has(t))
      memo.set(
        t,
        t === origin
          ? incoming
          : ranked(t, [
              ...localNetwork(t, y),
              ...reverseFacts(t),
              ...visited.filter((e) => e.from === t || e.to === t),
              ...(live.get(t) || []),
            ]),
      )
    return memo.get(t)
  }
})
const tree = computed(() =>
  forest(
    topic.value,
    mode.value,
    filtered.value.slice(offset.value, offset.value + count.value),
    index.value,
    { pins: pins.value, actions: actions.value, selection: selection.value },
  ),
)
const nodesTotal = computed(() => tree.value.nodes.size)
const currentNode = computed(() => tree.value.nodes.get(selected.value))
const neighbors = computed(() =>
  tree.value.cross.filter((e) => [e.from, e.to].includes(selected.value)),
)
const full = computed(() => nodesTotal.value >= config.value.limit)
function clearSelection() {
  selected.value = ''
  selection.value = []
}
function select(t) {
  const n = tree.value.nodes.get(t)
  if (!n) return
  menu.value = false
  branchesMenu.value.open = false
  selected.value = t
  selection.value = pathTo(n)
  cy.center(cy.getElementById(t))
}
function pin() {
  if (pins.value.has(selected.value)) pins.value.delete(selected.value)
  else pins.value.set(selected.value, selection.value)
}
function toggle(closed) {
  const n = currentNode.value
  if (!n) return
  if (closed) {
    for (const [t, a] of actions.value)
      if (a.path.some((e) => [e.from, e.to].includes(n.title))) actions.value.delete(t)
  }
  actions.value.delete(n.title)
  actions.value.set(n.title, {
    path: selection.value,
    closed,
    count: closed ? 0 : n.children.length + 5,
  })
  if (!closed) fetchMore(n.title)
}
async function fetchMore(t) {
  if (extra.value.has(t) || busy.value.has(t)) return
  busy.value.add(t)
  failed.value.delete(t)
  try {
    const rows = await sectionText(t, 0)
    const names = rows
      .flatMap((row) => row.links)
      .map((a) => a.title)
      .filter((n) => n !== t && !/^\d/.test(n))
    extra.value.set(
      t,
      [...new Set(names)].slice(0, 24).map((n) => mention(t, n, wiki(t))),
    )
    if (extra.value.size > 220) extra.value.delete(extra.value.keys().next().value)
  } catch {
    failed.value.add(t)
  } finally {
    busy.value.delete(t)
  }
}
let budget = 0
watch([mode, topic, filter, offset], () => {
  budget = 0
  clearSelection()
  actions.value.clear()
  menu.value = false
  if (branchesMenu.value) branchesMenu.value.open = false
})
watch([mode, filter], () => (offset.value = 0))
watch(topic, () => {
  pins.value.clear()
  filter.value = 'All'
  offset.value = 0
})
watch(
  [tree, () => busy.value.size],
  ([snapshot, active], prev, cleanup) => {
    if (active || full.value || budget >= config.value.requests) return
    const target = snapshot.ordered.find(
      (n) =>
        n.depth &&
        n.depth < config.value.widths.length &&
        (!n.children.length ||
          (mode.value === 'Explorer' && n.children.length < config.value.widths[n.depth])) &&
        !actions.value.has(n.title) &&
        !extra.value.has(n.title) &&
        !failed.value.has(n.title) &&
        !busy.value.has(n.title),
    )
    if (!target) return
    const timer = setTimeout(() => {
      budget++
      fetchMore(target.title)
    }, 650)
    cleanup(() => clearTimeout(timer))
  },
  { immediate: true },
)
function read() {
  seenLinks.value = [...selection.value, ...seenLinks.value].slice(0, 120)
  open(selected.value, { link: currentNode.value.edge })
}
const stateColor = {
  Unexplored: '#475869',
  Explored: '#46bca4',
  Learning: '#9682f3',
  Mastered: '#ffbf58',
}
let cy, observer
function redraw() {
  if (!cy) return
  const dark = theme.value === 'dark',
    current = topic.value
  const nodes = [],
    links = []
  const font = dark ? '#f0f5fa' : '#122638',
    bg = dark ? '#0a1928' : '#e6edf1'
  const { ordered, cross: bridges } = tree.value
  for (const n of ordered) {
    const { title, depth: level, edge, lane, parent } = n
    const color = colors[edge?.cat || nodeType(title)] || colors.Other
    const text = pretty(title) || title
    const label = text.length > 42 ? text.slice(0, 40) + '…' : text
    const vertical = narrow && !tree.value.split
    const position = vertical
      ? { x: lane * 166, y: level * 185 }
      : { x: n.side * level * (narrow ? 250 : 305), y: lane * 94 }
    nodes.push({
      data: {
        id: title,
        text: (pins.value.has(title) ? '◆ ' : '') + label,
        color,
        level,
        size: 72,
        border: stateColor[progress.stats.status(title)],
      },
      position,
      classes: title === selected.value ? 'chosen' : '',
    })
    if (edge) {
      const shift = (lane - parent.lane) / 2
      links.push({
        data: {
          id: 'atlas-link-' + links.length,
          source: edge.from,
          target: edge.to,
          label: edge.label.startsWith('mentions') ? 'mentions' : edge.label,
          dx: vertical ? shift * 94 : 0,
          dy: vertical ? 0 : shift * 60,
          color,
        },
      })
    }
  }
  for (const e of bridges) {
    if (!cross.value && ![e.from, e.to].includes(selected.value)) continue
    links.push({
      classes: 'bridge',
      data: {
        id: 'atlas-link-' + links.length,
        source: e.from,
        target: e.to,
        color: '#51cbbc',
        label: [e.from, e.to].includes(selected.value) ? e.label : '',
        dx: 0,
        dy: 0,
      },
    })
  }
  const style = [
    {
      selector: 'node',
      style: {
        width: narrow ? 143 : 169,
        shape: 'round-rectangle',
        'background-opacity': 0.17,
        'text-valign': 'center',
        height: 'data(size)',
        'background-color': 'data(color)',
        'border-width': 2,
        'border-color': 'data(border)',
        'border-opacity': 0.9,
        label: 'data(text)',
        'font-weight': 600,
        'font-family': 'AtlasSans, sans-serif',
        'font-size': 15,
        'text-wrap': 'wrap',
        'text-max-width': narrow ? 133 : 156,
        'text-margin-y': 0,
        color: font,
        'text-outline-width': 1,
        'text-outline-color': bg,
        'overlay-opacity': 0,
      },
    },
    {
      selector: 'node[level = 0]',
      style: {
        'background-color': dark ? '#493720' : '#ffdfa5',
        'background-opacity': 1,
        'border-color': '#eeb957',
        'font-size': 17,
        'border-width': 3,
      },
    },
    {
      selector: 'node.chosen',
      style: { 'border-color': '#ffcb65', 'border-width': 4, 'background-opacity': 0.42 },
    },
    { selector: 'node:active', style: { 'border-width': 6 } },
    {
      selector: 'edge',
      style: {
        'curve-style': 'bezier',
        'line-color': 'data(color)',
        'line-opacity': 0.7,
        width: 1.6,
        'target-arrow-shape': 'triangle',
        'target-arrow-color': dark ? '#7896aa' : '#597180',
        label: 'data(label)',
        'font-size': narrow ? 12 : 13,
        'font-family': 'AtlasSans, sans-serif',
        color: dark ? '#c7d8e4' : '#2d485a',
        'text-background-color': bg,
        'text-background-opacity': 1,
        'text-background-padding': 4,
        'text-wrap': 'wrap',
        'text-max-width': narrow ? 93 : 125,
        'text-margin-x': 'data(dx)',
        'text-margin-y': 'data(dy)',
        'text-rotation': 'none',
      },
    },
    {
      selector: 'edge.bridge',
      style: {
        'line-style': 'dashed',
        'line-opacity': 0.55,
        'curve-style': 'unbundled-bezier',
        'control-point-distances': 65,
        'target-arrow-color': '#51cbbc',
      },
    },
  ]
  cy.batch(() => {
    cy.elements().remove()
    cy.add([...nodes, ...links])
    cy.style(style)
  })
  if (selected.value) focusSelection()
  else if (!manual) fit(false)
}
function focusSelection() {
  const el = cy.getElementById(selected.value)
  if (!el.length) return
  if (cy.zoom() < 0.72) cy.zoom(0.8)
  cy.center(el)
  cy.panBy({ x: 0, y: -Math.min(74, cy.height() / 6) })
}
let manual = false
function fit(all = true) {
  if (!cy) return
  manual = all

  cy?.resize()
  cy?.fit(undefined, cy.width() < 530 ? 7 : 20)
  const floor = narrow ? 0.7 : 0.59
  if (!all && cy.zoom() < floor) {
    cy.zoom(floor)
    const pos = cy.getElementById(topic.value).position()
    cy.pan({
      x: (narrow || tree.value.split ? cy.width() / 2 : 88) - pos.x * cy.zoom(),
      y: (narrow && !tree.value.split ? 48 : cy.height() / 2) - pos.y * cy.zoom(),
    })
  }
  if (cy?.zoom() > 1.45) {
    cy.zoom(1.45)
    cy.center()
  }
}
function zoom(f) {
  manual = true
  cy.zoom({ level: cy.zoom() * f, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } })
}
watch([mode, topic, filter, offset], () => (manual = false))
watch([tree, theme, topic, selected, cross], () => nextTick(redraw))
onMounted(() => {
  cy = cytoscape({
    container: root.value,
    style: [],
    layout: { name: 'preset' },
    minZoom: 0.003,
    maxZoom: 4,
  })
  cy.on('tap', 'node', (e) => {
    if (e.target.id() === topic.value) open(topic.value)
    else select(e.target.id())
  })
  cy.on('tap', (e) => {
    if (e.target === cy) {
      menu.value = false
      branchesMenu.value.open = false
      clearSelection()
    }
  })

  cy.on('dragpan scrollzoom pinchzoom', () => (manual = true))
  observer = new ResizeObserver(() => fit(false))
  observer.observe(root.value)
  media.addEventListener('change', resizeLayout)
  redraw()
})
onBeforeUnmount(() => {
  media.removeEventListener('change', resizeLayout)
  observer?.disconnect()
  cy?.destroy()
  cy = null
})
</script>
<template>
  <section class="graph" :data-pins="pins.size" :data-nodes="nodesTotal">
    <div
      class="cy"
      ref="root"
      aria-label="Knowledge graph. Use Branches for keyboard navigation."
    ></div>
    <div class="map-topleft">
      <select v-model="mode" class="at-float density" aria-label="Graph density">
        <option v-for="(_, name) in modes" :key="name">{{ name }}</option>
      </select>
      <button class="at-float" @click="menu = !menu" :aria-expanded="menu">
        <Filter />{{ filter === 'All' ? 'Categories' : filter }}
      </button>
      <button
        class="at-float next-set"
        v-if="filtered.length > count"
        @click="offset = offset + count >= filtered.length ? 0 : offset + count"
      >
        {{ offset + count >= filtered.length ? 'First' : 'More' }} · {{ offset / count + 1 }}/{{
          Math.ceil(filtered.length / count)
        }}
      </button>
      <div v-if="menu" class="at-pop layer-menu">
        <button
          v-for="cat in ['All', ...cats]"
          :key="cat"
          @click="
            () => {
              filter = cat
              menu = false
            }
          "
        >
          <i :style="{ background: colors[cat] || 'currentColor' }" class="swatch" />{{ cat }}
        </button>
      </div>
    </div>
    <div class="at-map-actions">
      <button
        class="at-float icon"
        :aria-label="focus ? 'Exit full screen' : 'Full screen'"
        @click="focus = !focus"
      >
        <Minimize v-if="focus" /><Maximize v-else />
      </button>
      <button class="at-float icon" aria-label="Fit graph" @click="fit(true)"><Scan /></button>
      <div class="at-float">
        <button class="icon" aria-label="Zoom in" @click="zoom(1.25)"><Plus /></button
        ><button class="icon" aria-label="Zoom out" @click="zoom(0.8)"><Minus /></button>
      </div>
    </div>
    <details ref="branchesMenu" class="branch-list" @toggle="branchesMenu?.open && (menu = false)">
      <summary>Branches</summary>
      <div class="at-pop">
        <label
          ><input type="checkbox" v-model="cross" /> Cross-links ({{ tree.cross.length }})</label
        >
        <p>Choose a topic to expand, pin or read it. Pins keep a path visible in this graph.</p>
        <button
          v-for="n in tree.ordered.slice(1)"
          :key="n.title"
          :class="{ sub: n.depth > 1 }"
          :style="{ paddingLeft: Math.min(n.depth, 5) * 10 + 'px' }"
          @click="select(n.title)"
        >
          {{ pins.has(n.title) ? '◆ ' : '' }}{{ n.edge.from }} · {{ n.edge.label }} ·
          {{ n.edge.to }}
        </button>
      </div>
    </details>
    <div class="node-tools" v-if="currentNode" aria-live="polite">
      <button class="dismiss" aria-label="Close node controls" @click="clearSelection">×</button>
      <strong>{{ selected }}</strong>
      <div>{{ currentNode.edge.from }} {{ currentNode.edge.label }} {{ currentNode.edge.to }}</div>
      <details v-if="neighbors.length">
        <summary>{{ neighbors.length }} cross-links</summary>
        <button v-for="e in neighbors" @click="select(other(selected, e))">
          {{ e.from }} · {{ e.label }} · {{ e.to }}
        </button>
      </details>
      <div class="branch-actions">
        <button
          v-if="!actions.get(selected)?.closed && currentNode.children.length"
          @click="toggle(true)"
        >
          Collapse
        </button>
        <button :disabled="busy.has(selected)" @click="toggle(false)">
          {{
            busy.has(selected)
              ? 'Loading…'
              : failed.has(selected)
                ? 'Retry'
                : currentNode.children.length
                  ? 'Expand more'
                  : 'Expand'
          }}
        </button>
        <button @click="pin">{{ pins.has(selected) ? 'Unpin' : 'Pin' }}</button>
        <button @click="read">Open topic</button>
      </div>
      <small v-if="failed.has(selected)"
        >Live links unavailable. Saved connections still work.</small
      >
      <small v-else-if="full">At capacity. Expansion prioritizes this branch and keeps pins.</small>
      <small v-else-if="actions.get(selected)?.closed">Collapsed. Pinned paths stay visible.</small>
      <small
        v-else-if="
          extra.has(selected) &&
          actions.has(selected) &&
          !index(selected).some((e) => !tree.nodes.has(other(selected, e)))
        "
        >No more unique links available.</small
      >
    </div>
    <div class="graph-status" v-if="!direct.length">
      {{ loading ? 'Finding connections…' : 'No connections available. Search for another topic.' }}
    </div>
    <div class="graph-path at-float">
      <button class="icon" aria-label="Graph back" :disabled="!cursor" @click="step(-1)">
        <ChevronLeft />
      </button>
      <b :title="topic">{{ topic }}</b><small>{{ nodesTotal }} topics</small>
      <button
        class="icon"
        aria-label="Graph forward"
        :disabled="cursor === trail.length - 1"
        @click="step(1)"
      >
        <ChevronRight />
      </button>
    </div>
  </section>
</template>
