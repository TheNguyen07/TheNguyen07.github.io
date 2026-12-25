<script setup>
import { ref, inject, watch, computed, onBeforeUnmount, onMounted } from 'vue'
import { ChevronLeft, ChevronRight, BookOpen, Play, Pause } from '@lucide/vue'
import { ordinal, calendar, today, yearTitle } from './chronology'
import { yearLabel } from './knowledge'
import index from './maps.json' with { type: 'json' }
const { playing, year, begin, open, topic, journey } = inject('atlas')
const props = defineProps(['snap', 'pending', 'warning'])
const draft = ref(),
  era = ref(),
  start = ref(-3099),
  span = ref(0),
  speed = ref(1)
const dates = [
  ...index.years.filter((s) => s.year < 1886).map((s) => s.year),
  ...Array.from({ length: 134 }, (_, i) => 1886 + i),
  today,
]
const end = computed(() => (span.value ? start.value + span.value : today))
const ticks = computed(() => {
  if (start.value === -3099 && !span.value) return [-3100, -2000, -1000, 1, 1000, today]
  return Array.from({ length: 5 }, (_, i) =>
    calendar(Math.round(start.value + ((end.value - start.value) * i) / 4)),
  )
})
function tickStyle(y) {
  const x = (ordinal(y) - start.value) / (end.value - start.value)
  return {
    left: x * 100 + '%',
    transform: 'translateX(' + (x === 1 ? -100 : x === 0 ? 0 : -50) + '%)',
  }
}
let timer
function fit() {
  start.value = span.value
    ? Math.min(today - span.value, ordinal(year.value) - span.value / 2)
    : Math.min(-3099, ordinal(year.value))
}
function pause() {
  clearTimeout(timer)
  playing.value = false
}
function choose(y) {
  pause()
  if (Number.isSafeInteger(y) && y !== 0 && y <= today) year.value = y
}
function goToday() {
  choose(today)
  draft.value=today
  era.value=1
}
function advance() {
  if (!playing.value) return
  const next = dates.find((y) => y > year.value)
  if (!next || props.warning || document.hidden) return pause()
  if (!props.pending) year.value = next
  timer = setTimeout(advance, props.pending ? 350 : 2000 / speed.value)
}
function toggle() {
  if (playing.value) return pause()
  playing.value = true
  if (year.value === today || props.warning) {
    year.value = dates[0]
    timer = setTimeout(advance, 2000 / speed.value)
  } else advance()
}
watch([topic, journey], pause)
watch(span, () => {
  pause()
  fit()
})
watch(
  year,
  (y) => {
    draft.value = Math.abs(y)
    era.value = y < 0 ? -1 : 1
    if (ordinal(y) < start.value || ordinal(y) > end.value) fit()
    if (y === today) pause()
  },
  { immediate: true },
)
onMounted(() => document.addEventListener('visibilitychange', pause))
onBeforeUnmount(() => {
  pause()
  document.removeEventListener('visibilitychange', pause)
})
</script>
<template>
  <div
    class="chronology"
    @pointerdown.capture="
      (e) => {
        if (!e.target.closest('.playback')) pause()
      }
    "
  >
    <div class="year-row">
      <form @submit.prevent="choose(draft * era)">
        <button
          type="button"
          aria-label="Previous year"
          @click="choose(calendar(ordinal(year) - 1))"
        >
          <ChevronLeft />
        </button>
        <input
          aria-label="Year"
          type="number"
          required
          min="1"
          :max="era === 1 ? today : Number.MAX_SAFE_INTEGER"
          v-model.number="draft"
        />
        <select v-model="era" aria-label="Era">
          <option :value="-1">BCE</option>
          <option :value="1">CE</option>
        </select>
        <button class="go">Go</button>
        <button
          type="button"
          aria-label="Next year"
          :disabled="year === today"
          @click="choose(calendar(ordinal(year) + 1))"
        >
          <ChevronRight />
        </button>
      </form>
      <button
        class="playback play"
        :aria-label="playing ? 'Pause timeline' : 'Play timeline'"
        title="Play available maps"
        @click="toggle"
      >
        <Pause v-if="playing" /><Play v-else />
      </button>
      <button
        class="playback speed"
        aria-label="Playback speed"
        @click="speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1"
      >
        {{ speed }}×
      </button>
      <button
        @click="goToday"
      >
        Today
      </button>
      <button class="path-start" @click="begin('World', year !== today)">
        <BookOpen />World history
      </button>
    </div>
    <div class="track-wrap">
      <div class="scale">
        <input
          type="range"
          :aria-valuetext="yearLabel(year)"
          aria-label="Map year"
          :min="start"
          :max="end"
          :value="ordinal(year)"
          @input="choose(calendar(+$event.target.value))"
        />
        <div class="ticks">
          <button v-for="y in ticks" :key="y" :style="tickStyle(y)" @click="choose(y)">
            {{ y < 0 ? -y + ' BCE' : y === 1 ? '1 CE' : y }}
          </button>
        </div>
      </div>
      <select aria-label="Timeline scale" v-model.number="span">
        <option :value="0">All years</option>
        <option :value="500">500 years</option>
        <option :value="100">100 years</option>
      </select>
    </div>
    <div class="year-caption">
      <button
        class="year-read"
        @click="open(yearTitle(year), { tab: 'Sections' })"
        title="Read about this year on Wikipedia"
      >
        {{ yearLabel(year) }} · Events
      </button>
      <span v-if="snap?.modern">Modern borders</span>
      <strong v-else-if="!snap">No mapped borders</strong>
      <strong v-else-if="snap.year !== year">Reference only · {{ yearLabel(snap.year) }}</strong>
      <span v-else>{{ snap.annual ? 'Dec 31 · approximate' : 'Approximate borders' }}</span>
    </div>
  </div>
</template>
