<script setup>
import InlineText from './InlineText.vue'
import { computed, inject } from 'vue'
import { ChevronRight, ChevronLeft, ExternalLink } from '@lucide/vue'
import { milestone, germany, rome, empire, activeWar } from './campaigns'
import { yearLabel, wiki } from './knowledge'
import { reference } from './chronology'
const props = defineProps(['track'])
const { year, open, topic, returnPoint } = inject('atlas')
const stop = computed(() => milestone(props.track, year.value))
const before = computed(() => props.track.stops.findLast((s) => s.year < year.value))
const after = computed(() => props.track.stops.find((s) => s.year > year.value))
const war = computed(() => activeWar(props.track, year.value))
function branch(t) {
  if (!returnPoint.value || returnPoint.value.topic === topic.value)
    returnPoint.value = { topic: topic.value, year: year.value }
  open(t)
}
const source = computed(() =>
  props.track === germany && year.value < 1939
    ? wiki('History of Germany')
    : props.track === rome && year.value < 0
      ? wiki('Roman Republic')
      : props.track.source,
)
const snapshot = computed(() => reference(year.value))
</script>
<template>
  <section class="campaign" aria-label="Wars and borders">
    <template v-if="stop">
      <div class="line">
        <b>{{ track.name }} · {{ yearLabel(year) }}</b
        ><a target="_blank" :href="source">Timeline <ExternalLink /></a>
      </div>
      <button class="war-link" v-if="war" @click="branch(war)">{{ war }} <ChevronRight /></button>
      <p v-if="track === empire && topic === 'Germany'">
        The Holy Roman Empire included many German territories. Its boundaries differed from modern
        Germany’s.
      </p>
      <p v-if="year !== stop.year" class="earlier">
        Earlier milestone · {{ yearLabel(stop.year) }}
      </p>
      <h2>
        {{ stop.heading.startsWith(war + ' · ') ? stop.heading.split(' · ').at(-1) : stop.heading }}
      </h2>
      <p><InlineText :value="stop.body" /></p>
      <template v-if="track === germany && year === 1942">
        <p class="map-note">
          The outline omits occupations and some annexations. For example, Austria appears
          separately even though Nazi Germany annexed it in 1938.
        </p>
        <h3>The Holocaust</h3>
        <p>
          In occupied Poland, Nazi Germany began mass killing at Bełżec, Sobibór and Treblinka
          during Operation Reinhard. The main targets were Jews.
        </p>
        <a
          target="_blank"
          href="https://encyclopedia.ushmm.org/content/en/article/operation-reinhard-einsatz-reinhard"
          >US Holocaust Memorial Museum <ExternalLink
        /></a>
      </template>
      <h3>How to read the borders</h3>
      <p><InlineText :value="stop.borders" /></p>
      <a
        v-if="track === germany && year === 1942"
        target="_blank"
        href="https://encyclopedia.ushmm.org/content/en/map/german-administration-of-europe-1942"
        >View the 1942 occupation map · USHMM <ExternalLink
      /></a>
      <p class="map-note">
        {{
          !snapshot
            ? 'No political layer for this date.'
            : snapshot.annual
              ? 'Political boundaries · December 31, ' +
                snapshot.year +
                '. Wartime occupation may differ.'
              : 'Approximate reference map · ' + yearLabel(snapshot.year) + '.'
        }}
      </p>
      <div class="campaign-links">
        <button
          v-if="track === germany && year >= 1933 && year <= 1945 && topic !== 'Nazi Germany'"
          @click="branch('Nazi Germany')"
        >
          <span>Regime</span>Nazi Germany<ChevronRight />
        </button>
        <button @click="branch(stop.person)">
          <span>Key figure</span>{{ stop.person }}<ChevronRight />
        </button>
        <button @click="branch(stop.event)">
          <span>Explore</span>{{ stop.event }}<ChevronRight />
        </button>
      </div>
      <a :href="wiki(stop.event)" target="_blank">Read the source <ExternalLink /></a>
      <div class="story-nav">
        <button class="secondary" :disabled="!before" @click="year = before.year">
          <ChevronLeft />{{ before ? yearLabel(before.year) : 'First' }}
        </button>
        <button class="secondary" :disabled="!after" @click="year = after.year">
          {{ after ? yearLabel(after.year) : 'Last' }}<ChevronRight />
        </button>
      </div>
      <label
        >Jump to a milestone
        <select
          aria-label="Campaign milestone"
          :value="year"
          @change="year = Number($event.target.value)"
        >
          <option v-if="year !== stop.year" :value="year">
            {{ yearLabel(year) }} · Current selection
          </option>
          <option v-for="s in track.stops" :value="s.year" :key="s.year">
            {{ yearLabel(s.year) }} · {{ s.heading }}
          </option>
        </select></label
      >
    </template>
    <button v-else class="start-reading" @click="year = track.anchor">
      Explore {{ track.name }} · {{ yearLabel(track.anchor) }}<ChevronRight />
    </button>
  </section>
</template>
