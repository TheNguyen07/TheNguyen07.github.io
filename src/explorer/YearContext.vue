<script setup>
import InlineText from './InlineText.vue'
import { computed, inject, ref, watch } from 'vue'
import { ExternalLink } from '@lucide/vue'
import { annualEvents, sections, sectionText, offline } from './wiki'
import { annualTitles, datedPassage, localEvent } from './period'
import { yearLabel, wiki, summary, pretty } from './knowledge'
import { yearTitle } from './chronology'
const { year, topic, playing, open, returnPoint } = inject('atlas')
const entry = ref(),
  status = ref(''),
  expanded = ref(false)
const shown = computed(() => entry.value?.rows?.slice(0, expanded.value ? 10 : 2) || [])
function explore(title, options) {
  returnPoint.value = { topic: topic.value, year: year.value }
  open(title, options)
}
watch(
  [topic, year, playing],
  ([t, y, isPlaying], _, cleanup) => {
    let stale = false,
      timer
    cleanup(() => {
      stale = true
      clearTimeout(timer)
    })
    expanded.value = false
    entry.value = null
    const local = localEvent(t, y)
    status.value = isPlaying
      ? 'Pause the timeline to look up this year.'
      : 'Looking for dated events…'
    if (local) {
      const saved = { ...local, reference: !local.body }
      entry.value = saved
      if (!local.body)
        offline(local.title).then((p) => {
          if (!stale && entry.value?.title === local.title)
            entry.value.body = summary(p?.extract, 2)
        })
      if (local.year === y && local.body) {
        status.value = ''
        return
      }
    }
    if (isPlaying) return
    timer = setTimeout(async () => {
      try {
        const candidates = annualTitles(t, y).filter(
          (c) => !local || c.year === y || Math.abs(c.year - y) < Math.abs(local.year - y),
        )
        const annual = candidates.length ? await annualEvents(candidates, () => stale) : null
        if (stale) return
        if (annual) {
          entry.value = annual
          status.value = ''
          return
        }
        if (!local || local.year !== y) {
          const list = await sections(t)
          if (stale) return
          const history = list.find((s) => /^History\b/i.test(s.name))
          if (history) {
            const rows = await sectionText(t, history.index)
            if (stale) return
            const hit = datedPassage(rows, y)
            if (hit && (!local || hit.delta < Math.abs(local.year - y)))
              entry.value = { ...hit, title: t, anchor: history.anchor, passage: true }
          }
        }
        status.value = entry.value ? '' : 'No dated country entry found nearby.'
      } catch {
        if (!stale)
          status.value = entry.value ? 'Showing saved history.' : 'Live history unavailable.'
      }
    }, 650)
  },
  { immediate: true },
)
</script>
<template>
  <div class="year-context" aria-label="Country history by year">
    <div class="eyebrow">{{ pretty(topic) }} · {{ yearLabel(year) }}</div>
    <template v-if="entry">
      <div class="context-date" v-if="entry.year !== year || entry.reference">
        {{ entry.reference ? 'Chapter reference' : 'Nearby record' }} · {{ yearLabel(entry.year) }}
      </div>
      <template v-if="entry.rows">
        <h2>Events in {{ yearLabel(entry.year) }}</h2>
        <div v-for="(row, i) in shown" :key="i">
          <h3 v-if="row.heading && row.heading !== shown[i - 1]?.heading">{{ row.heading }}</h3>
          <p><InlineText :value="row.text" :anchors="row.links" :source="wiki(entry.title)" /></p>
        </div>
        <button class="more" v-if="entry.rows.length > 2" @click="expanded = !expanded">
          {{ expanded ? 'Show less' : 'More events' }}
        </button>
      </template>
      <template v-else>
        <h2>{{ entry.heading }}</h2>
        <p v-if="entry.body"><InlineText :value="entry.body" /></p>
        <button v-if="!entry.passage" class="more" @click="explore(entry.title)">
          Explore {{ entry.title }} →
        </button>
      </template>
      <a :href="wiki(entry.title) + (entry.anchor ? '#' + entry.anchor : '')" target="_blank"
        >Wikipedia <ExternalLink
      /></a>
    </template>
    <p v-if="status" class="fine">{{ status }}</p>
    <button class="more world-events" @click="explore(yearTitle(year), { tab: 'Sections' })">
      World events · {{ yearLabel(year) }} →
    </button>
  </div>
</template>
