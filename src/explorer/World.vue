<script setup>
import L from 'leaflet'
import { labelPoint } from './anchors'
import 'leaflet/dist/leaflet.css'
import { ref, watch, inject, onMounted, onBeforeUnmount, computed } from 'vue'
import {
  Layers,
  Globe2,
  Maximize,
  Minimize,
  Plus,
  Minus,
  LocateFixed,
  ChevronDown,
  Info,
} from '@lucide/vue'
import { countryMap, asset, pretty, yearLabel } from './knowledge'
import { paths as pathsData } from './paths'
import { canonical, tracks, trackFor, milestone } from './campaigns'
import YearBar from './YearBar.vue'
import { reference, today, atYear } from './chronology'

const {
  journey,
  tab,
  open,
  topic,
  country,
  year,
  historic,
  progress,
  theme,
  focus,
  show,
  mapTarget,
} = inject('atlas')
const el = ref(),
  menu = ref(false),
  label = ref(true),
  cities = ref(true),
  track = ref(false),
  terrain = ref(true),
  warning = ref(''),
  pending = ref(false),
  retry = ref(0)

const past = computed(() => year.value !== today)
const snap = computed(() => reference(year.value))
const mapDate = computed(() => yearLabel(snap.value?.year ?? year.value))
const cache = new Map()
let timer
async function packed(name, signal = AbortSignal.timeout(45000)) {
  const r = await fetch(asset('history/' + name), { signal })
  if (!r.ok) throw Error('Missing map')
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
async function historical(s, signal) {
  if (s.annual) {
    const key = 'annual'
    if (!cache.has(key))
      cache.set(
        key,
        packed('states.bin').catch((e) => {
          cache.delete(key)
          throw e
        }),
      )
    return atYear(await cache.get(key), s.year)
  }
  if (cache.has(s.year)) return cache.get(s.year)
  const data = s.packed
    ? await packed(s.filename + '.bin', signal)
    : await json(asset('history/' + s.filename), signal)
  if (cache.size >= 5) cache.delete([...cache.keys()].find((k) => k !== 'annual'))
  cache.set(s.year, data)
  return data
}
let map,
  paths,
  labels,
  lines,
  tiles,
  observer,
  renderId = 0,
  places = [],
  modern,
  boundaries,
  initial = true,
  controller
const countries = [...countryMap.values()].sort((a, b) => a.rank - b.rank)
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const homes = () =>
  map.setView(
    [37.9, 135.35],
    Math.max(
      3.5,
      Math.min(
        5.85,
        Math.log2((Math.min(el.value.clientWidth / 27, el.value.clientHeight / 25.5) * 360) / 256),
      ),
    ),
    { animate: false },
  )
const world = () => {
  initial = false
  return map.fitBounds(
    [
      [-54, -176],
      [74, 176],
    ],
    { padding: [4, 4], animate: !reduced() },
  )
}
function locate(t) {
  const c = countryMap.get(t)
  if (!c) return
  const layer = paths?.getLayers().find((x) => x.feature.properties.title === t)
  if (t === 'Japan') return homes()
  let z = layer ? map.getBoundsZoom(layer.getBounds(), false, L.point(80, 90)) : 5
  if (z < 2.7) z = 3
  if (['United States', 'Australia', 'Canada', 'Russia', 'China', 'Brazil'].includes(t)) z = 3
  if (['France', 'United Kingdom', 'Norway', 'New Zealand'].includes(t)) z = 4.5
  map.setView(c.at, Math.min(z, 7), { animate: !reduced() })
}
const fill = {
  Mastered: '#f1bc5d',
  Learning: '#9c8bfe',
  Explored: '#52d6bd',
  Unexplored: '#456576',
}
const pinned = ref(''),
  canPin = ref(false)
let comparison
function clearPin() {
  comparison?.remove()
  comparison = null
  pinned.value = ''
}
function pin() {
  const shapes = paths
    ?.getLayers()
    .map((l) => l.feature)
    .filter((f) => selectedRegion(f.properties))
  if (!shapes?.length) return
  comparison = L.geoJSON(shapes, {
    interactive: false,
    style: { weight: 3, opacity: 1, color: '#42e4f5', fill: false, dashArray: '9 5' },
  }).addTo(map)
  pinned.value = canonical(shapes[0].properties.NAME, year.value) + ' · ' + mapDate.value
  menu.value = false
}
function selectedRegion(p) {
  if (historic.value) return p.NAME === historic.value.NAME
  if (!p.NAME) return false
  const track = trackFor(topic.value, year.value)
  if (!milestone(track, year.value)) return canonical(p.NAME, year.value) === topic.value
  if (track.topic === 'Germany') return canonical(p.NAME, year.value) === 'Germany'
  if (track.topic === 'Holy Roman Empire') return p.NAME === 'Holy Roman Empire'
  return !['Germany', 'Italy'].includes(p.NAME) && trackFor(p.NAME, year.value) === track
}
function style(f) {
  if (past.value) {
    const p = f.properties,
      chosen = selectedRegion(p)
    const key = p.SUBJECTO || p.NAME || ''
    const hash = Array.from(key).reduce((a, v) => (a * 31 + v.charCodeAt(0)) % 360, 0)
    return {
      color: chosen ? '#ffcd63' : theme.value === 'light' ? '#324356' : '#c3cbbb',
      weight: chosen ? 2 : 1,
      fillColor: chosen ? '#dda635' : 'hsl(' + hash + ',45%,52%)',
      fillOpacity: chosen ? 0.76 : 0.47,
      dashArray: '4 3',
    }
  }
  const title = f.properties.title,
    active = title === topic.value,
    s = progress.stats.status(title)
  const light = theme.value === 'light'
  return {
    color: active ? (light ? '#9d6206' : '#ffd36f') : light ? '#596e76' : '#91a8a9',
    weight: active ? 2.3 : 0.85,
    opacity: active ? 1 : 0.7,
    fillColor: active ? '#eeaf43' : track.value ? fill[s] : light ? '#8eb69e' : '#2c6365',
    fillOpacity: active ? 0.61 : track.value ? 0.43 : !terrain.value ? 0.9 : light ? 0.27 : 0.09,
  }
}
function paint() {
  canPin.value = false
  if (!paths) return
  paths.setStyle(style)
  const chosen = paths
    .getLayers()
    .find((l) =>
      past.value
        ? selectedRegion(l.feature.properties)
        : l.feature.properties.title === topic.value,
    )
  chosen?.bringToFront()
  canPin.value = past.value && !!chosen
  comparison?.bringToFront()
  drawLabels()
}
function drawLabels() {
  if (!map || !labels) return
  labels.clearLayers()
  const used = [],
    z = map.getZoom(),
    size = map.getSize()
  function add(name, at, kind, action, weight = 12, force = false) {
    const p = map.latLngToContainerPoint(at)
    if (
      p.x < 5 ||
      p.y < 10 ||
      p.x > size.x - 5 ||
      p.y > size.y - 10 ||
      (p.x < 68 && p.y > size.y - 220) ||
      (p.x < 255 && p.y < 63)
    )
      return
    const city = kind.includes('town'),
      w = name.length * (city ? 6.55 : weight * 0.79) + 16,
      h = city ? 20 : 26
    if (!city && (p.x - w / 2 < 0 || p.x + w / 2 > size.x)) return
    const rect = [p.x - (city ? 6 : w / 2), p.y - h / 2, p.x + (city ? w : w / 2), p.y + h / 2]
    if (
      !force &&
      used.some(
        (b) => rect[0] < b[2] + 4 && rect[2] + 4 > b[0] && rect[1] < b[3] + 3 && rect[3] + 3 > b[1],
      )
    )
      return
    used.push(rect)
    const node = document.createElement('span')
    node.className = 'at-label ' + kind
    node.style.fontSize = weight + 'px'
    node.textContent = name
    const marker = L.marker(at, {
      interactive: !!action,
      keyboard: false,
      icon: L.divIcon({ className: 'at-marker', html: node, iconSize: [0, 0], iconAnchor: [0, 0] }),
    })
    if (action) marker.on('click', action)
    labels.addLayer(marker)
  }
  if (!label.value) return
  if (past.value) {
    const candidates = []
    paths?.eachLayer((l) => {
      const anchor = l.anchor
      if (anchor && l.feature.properties.NAME)
        candidates.push([l, (anchor.width * map.options.crs.scale(z)) / 360])
    })
    const named = new Set()
    candidates
      .sort((a, b) => b[1] - a[1])
      .forEach(([l, w]) => {
        const p = l.feature.properties
        const compact = size.x < 550
        const minWidth = compact
          ? Math.max(23, canonical(p.NAME, year.value).length * 1.7)
          : Math.max(43, canonical(p.NAME, year.value).length * 4.7)
        if (w > minWidth && !named.has(p.NAME)) {
          named.add(p.NAME)
          add(
            canonical(p.NAME, year.value),
            [l.anchor.lat, l.anchor.lng],
            'historic',
            () => selectHistorical(p),
            compact ? 8 : 11,
          )
        }
      })
    return
  }
  const focusCountry = country.value
  const place = (p) =>
    add(
      p[0] === 'Shenyeng' ? 'Shenyang' : p[0],
      p.slice(1, 3),
      'town ' + (p[4] ? 'capital ' : '') + (focusCountry?.code === p[5] && p[4] ? 'homepin' : ''),
      () => open(p[0] === 'Shenyeng' ? 'Shenyang' : p[0]),
      p[4] ? 13 : 12,
    )
  if (cities.value && z >= 3)
    places.filter((p) => p[4] && p[5] === focusCountry?.code).forEach(place)
  for (const c of focusCountry
    ? [focusCountry, ...countries.filter((c) => c !== focusCountry)]
    : countries) {
    if (c.rank > Math.max(2, (z - 1) * 1.52) && focusCountry !== c) continue
    let at = c.at,
      name = pretty(c.title)
    const east = z > 4.0 && z < 6.7
    if (east) {
      const anchors = {
        Japan: [37.3, 138.95],
        China: [36.2, 118.65],
        'South Korea': [36.2, 127.8],
        'North Korea': [40.9, 127.25],
        Russia: [46.6, 135.8],
        Taiwan: [23.7, 121],
      }
      if (anchors[c.title]) at = anchors[c.title]
      if (c.title === 'China' && map.getBounds().contains(c.at)) at = c.at
    }
    const active = c.title === topic.value
    add(
      name,
      at,
      'nation ' + (active ? 'chosen' : ''),
      () => open(c.title, { map: true }),
      active ? (z < 3 ? 11 : 16) : z < 3 ? 9 : c.rank < 3 ? 13 : 11,
    )
  }
  if (cities.value && z >= 3.2) {
    for (const p of places)
      if (
        p[3] <= z - 1.15 ||
        (p[4] && z >= 4.3) ||
        ([
          'Vladivostok',
          'Shanghai',
          'Osaka',
          'Ōsaka',
          'Sapporo',
          'Hiroshima',
          'Busan',
          'Sendai',
          'Fukuoka',
          'Beijing',
        ].includes(p[0]) &&
          z >= 5)
      )
        place(p)
  }
  for (const [s, lat, lng] of [
    ['North Pacific Ocean', 33, 147.7],
    ['Sea of Japan', 40.5, 134.8],
    ['East China Sea', 29, 125],
    ['Pacific Ocean', 3, -142],
    ['North Atlantic Ocean', 32, -39],
    ['Indian Ocean', -20, 80],
    ['South Atlantic Ocean', -29, -18],
    ['Mediterranean Sea', 34, 18],
    ['Philippine Sea', 21, 135],
    ['Arabian Sea', 14, 63],
    ['South China Sea', 13, 113],
  ]) {
    if (z >= 3 || s.endsWith('Ocean')) add(s, [lat, lng], 'sea', () => open(s), z >= 4.5 ? 14 : 11)
  }
}
function selectHistorical(p) {
  if (p.NAME)
    open(canonical(p.NAME, year.value), {
      historic: { ...p, displayDate: mapDate.value },
      map: true,
    })
}
function layerEvents(f, l) {
  const p = f.properties
  const name = canonical(p.NAME || p.title, year.value)
  if (!name) return
  if (past.value) l.anchor = labelPoint(f.geometry)
  const txt = document.createElement('span')
  txt.textContent = name + (past.value ? ' · ' + mapDate.value : '')
  l.bindTooltip(txt, { sticky: true, direction: 'top', className: 'countrytip', offset: [0, -9] })
  l.on({
    click: () => (past.value ? selectHistorical(p) : open(name, { map: true })),
    mouseover: () => {
      l.setStyle({ fillOpacity: Math.max(style(f).fillOpacity, 0.23), weight: 1.8 })
    },
    mouseout: () => {
      l.setStyle(style(f))
    },
  })
}
async function json(url, signal) {
  const r = await fetch(url, { signal })
  if (!r.ok) throw Error('Map unavailable')
  return r.json()
}
async function render() {
  const id = ++renderId
  controller?.abort()
  controller = new AbortController()
  paths?.remove()
  paths = null
  lines?.remove()
  labels.clearLayers()
  warning.value = ''
  pending.value = true
  try {
    let data
    if (past.value) {
      if (!snap.value) {
        if (initial) world()
        return
      }
      data = await historical(
        snap.value,
        AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]),
      )
    } else {
      modern ??= await json(asset('world.json'))
      data = modern
      if (!places.length) places = await json(asset('places.json'))
      boundaries ??= await json(asset('borders.json'))
    }
    if (id !== renderId) return
    paths = L.geoJSON(data, { style, onEachFeature: layerEvents, smoothFactor: 0.2 }).addTo(map)
    if (!past.value)
      lines = L.geoJSON(boundaries, {
        style: { color: '#ff9080', weight: 1.8, dashArray: '5 4' },
        onEachFeature(f, l) {
          const txt = document.createElement('span')
          txt.textContent = [f.properties.type, f.properties.name, f.properties.note]
            .filter(Boolean)
            .join(' · ')
          l.bindTooltip(txt, { sticky: true, className: 'countrytip' })
        },
      }).addTo(map)
    if (initial) {
      if (past.value && tracks.some((t) => t.topic === topic.value))
        locate(tracks.find((t) => t.topic === topic.value).place)
      else if (past.value && journey.value && tab.value === 'Story')
        locate(pathsData[journey.value.path][journey.value.i].place || journey.value.path)
      else if (past.value && !country.value) world()
      else if (country.value && topic.value !== 'Japan') locate(topic.value)
      initial = false
    }
    paint()
  } catch (e) {
    if (id === renderId) {
      paths?.remove()
      paths = null
      warning.value = 'Map data unavailable. Retry or choose a different year.'
    }
  } finally {
    if (id === renderId) pending.value = false
  }
}
onMounted(() => {
  map = L.map(el.value, {
    zoomControl: false,
    attributionControl: false,
    zoomSnap: 0.05,
    zoomDelta: 0.75,
    minZoom: 0.6,
    maxZoom: 9,
    preferCanvas: true,
    maxBounds: [
      [-85, -182],
      [85, 182],
    ],
    maxBoundsViscosity: 0.95,
  })
  homes()
  tiles = L.tileLayer(asset('terrain/{z}/{x}/{y}.webp'), {
    tileSize: 1024,
    zoomOffset: -2,
    minNativeZoom: 2,
    maxNativeZoom: 6,
    noWrap: true,
    bounds: [
      [-85.05, -179.9999],
      [85.05, 179.9999],
    ],
    keepBuffer: 1,
  }).addTo(map)
  labels = L.layerGroup().addTo(map)
  map.on('moveend zoomend', drawLabels)
  map.on('click', () => {
    menu.value = false
  })
  let lastWidth = el.value.clientWidth
  observer = new ResizeObserver(() => {
    const current = el.value.clientWidth
    map.invalidateSize({ animate: false })
    if (
      topic.value === 'Japan' &&
      !past.value &&
      Math.abs(lastWidth - current) > 450 &&
      map.getBounds().contains([36, 138])
    )
      homes()
    lastWidth = current
    drawLabels()
  })
  observer.observe(el.value)
  render()
})
watch(
  () => [snap.value?.year, retry.value],
  ([y, n], [old, prev]) => {
    if (y === old && n === prev) return
    historic.value = null
    clearTimeout(timer)
    renderId++
    controller?.abort()
    paths?.remove()
    paths = null
    canPin.value = false
    lines?.remove()
    labels.clearLayers()
    warning.value = ''
    pending.value = !!snap.value
    timer = setTimeout(render, 180)
  },
)
watch([topic, theme, historic, track, () => progress.stats], paint)
watch(mapTarget, (t) => (t.title === 'World' ? world() : locate(t.title)))
watch([label, cities], drawLabels)
watch(terrain, (on) => {
  tiles.setOpacity(on ? 1 : 0)
  paint()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  renderId++
  controller?.abort()
  observer?.disconnect()
  map.remove()
  map = null
})
</script>
<template>
  <section class="world" :class="{ noRelief: !terrain }">
    <div
      ref="el"
      class="geo"
      aria-label="Interactive world map. Use search to select a country by keyboard."
    ></div>
    <div class="map-topleft">
      <button
        class="at-float"
        @click="
          () => {
            menu = !menu
          }
        "
        :aria-expanded="menu"
      >
        <Layers />Layers<ChevronDown class="small" />
      </button>
      <button class="at-float" @click="world"><Globe2 />World view</button>
      <div v-if="menu" class="at-pop layer-menu">
        <label><input type="checkbox" v-model="terrain" />Shaded relief</label>
        <label><input type="checkbox" v-model="label" />Map labels</label>
        <button v-if="past && !pinned" :disabled="!canPin" @click="pin">
          Pin border for comparison
        </button>
        <p v-if="past && !pinned">
          {{
            canPin
              ? 'Pin the selected outline, then change year.'
              : 'Select a historical region first.'
          }}
        </p>
        <label v-if="!past"><input type="checkbox" v-model="cities" />Cities</label>
        <label v-if="!past"><input type="checkbox" v-model="track" />Learning progress</label>
        <div v-if="track && !past" v-for="(color, status) in fill" :key="status">
          <i class="swatch" :style="{ background: color }" />{{ status }}
        </div>
        <p>
          {{
            past
              ? 'Dashed outlines are approximate.'
              : 'Dashed coral lines mark claims and disputed borders.'
          }}
        </p>
        <button @click="show('Sources')"><Info />Map sources</button>
      </div>
    </div>
    <button
      v-if="pinned"
      class="at-float pin-outline"
      @click="clearPin"
      aria-label="Remove pinned border"
    >
      <i />{{ pinned }} ×
    </button>
    <div class="map-msg" v-if="warning || pending" role="status">
      {{ warning || 'Loading boundaries…' }}
      <button v-if="warning && snap" @click="retry++">Retry</button>
    </div>
    <div class="war-notice" v-if="year >= 1938 && year <= 1945">
      <a
        v-if="year === 1942"
        href="https://encyclopedia.ushmm.org/content/en/map/german-administration-of-europe-1942"
        target="_blank"
        >View 1942 occupation map</a
      >
      <span v-else>Wartime control may differ</span>
    </div>
    <div class="at-map-actions">
      <button
        class="at-float icon"
        :aria-label="focus ? 'Exit full screen' : 'Full screen'"
        :title="focus ? 'Exit full screen' : 'Full screen'"
        @click="focus = !focus"
      >
        <Minimize v-if="focus" /><Maximize v-else />
      </button>
      <button
        class="at-float icon"
        v-if="!past && country"
        title="Center on selection"
        aria-label="Center on selection"
        @click="locate(topic)"
      >
        <LocateFixed />
      </button>
      <div class="at-float">
        <button class="icon" title="Zoom in" aria-label="Zoom in" @click="map.zoomIn(0.75)">
          <Plus /></button
        ><button class="icon" title="Zoom out" aria-label="Zoom out" @click="map.zoomOut(0.75)">
          <Minus />
        </button>
      </div>
    </div>
    <div class="at-compass" aria-hidden="true">
      N<svg viewBox="0 0 60 60" fill="none" stroke="currentColor">
        <circle cx="30" cy="30" r="22" />
        <circle cx="30" cy="30" r="19" stroke-dasharray="1 4" />
        <path d="M2 30h56M30 3v54M14 14l32 32M14 46l32-32" opacity=".7" />
        <path d="M30 2l6.5 33L30 30l-6.5 5z" fill="currentColor" />
        <path d="M30 54l-5-16 5-4 5 4z" />
      </svg>
    </div>
    <button class="at-credit" @click="show('Sources')">
      <Info />Natural Earth{{
        snap?.annual ? ' · CShapes 2.0' : past && snap ? ' · A. Ourednik' : ''
      }}
      · Leaflet
    </button>
  </section>
  <YearBar :pending="pending" :warning="warning" :snap="snap" />
</template>
