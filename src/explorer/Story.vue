<script setup>
import { inject, computed } from 'vue'
import { paths } from './paths'
import { yearLabel, summary, other } from './knowledge'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
const { journey, begin, page, open, edges, year, tab } = inject('atlas')
const path = computed(() => journey.value.path)
const list = computed(() => paths[path.value])
const stop = computed(() => list.value[journey.value.i])
function go(i) {
  begin(path.value, false, i)
}
</script>
<template>
  <div class="story" :key="path + stop.i">
    <div class="line">
      <select aria-label="Reading path" :value="path" @change="begin($event.target.value)">
        <option v-for="(_, name) in paths" :value="name">{{ name }} history</option>
      </select>
      <span>{{ stop.i + 1 }} / {{ list.length }}</span>
    </div>
    <progress :max="list.length" :value="stop.i + 1" aria-label="Chapter position" />
    <select :value="stop.i" aria-label="Chapter" @change="go(+$event.target.value)">
      <option v-for="s in list" :value="s.i">
        {{ s.approx ? 'c. ' : '' }}{{ yearLabel(s.year) }} · {{ s.heading }}
      </option>
    </select>
    <button v-if="year !== stop.year" class="more" @click="go(stop.i)">
      Map set to {{ yearLabel(year) }} · Show chapter year
    </button>
    <div class="eyebrow">
      {{ path === 'World' ? 'Milestone' : 'Reference year' }} · {{ stop.approx ? 'c. ' : ''
      }}{{ yearLabel(stop.year) }}
    </div>
    <h2>{{ stop.heading }}</h2>
    <p class="intro">
      {{
        stop.body ||
        summary(page?.extract, 2) ||
        'Use the Wikipedia link below to read this chapter.'
      }}
    </p>
    <details>
      <summary>
        <small>QUICK RECALL</small
        >{{
          stop.question ||
          (stop.i
            ? 'Which chapter came immediately before this one?'
            : 'What is the opening topic of this path?')
        }}
      </summary>
      <p>{{ stop.answer || list[Math.max(0, stop.i - 1)].heading }}</p>
    </details>
    <div class="story-nav">
      <button class="secondary" :disabled="!stop.i" @click="go(stop.i - 1)">
        <ChevronLeft />Previous
      </button>
      <button v-if="stop.i + 1 < list.length" class="primary" @click="go(stop.i + 1)">
        Next chapter<ChevronRight />
      </button>
      <button v-else class="primary" @click="go(0)">Read again</button>
    </div>
    <p v-if="list[stop.i + 1]">
      Next · {{ yearLabel(list[stop.i + 1].year) }} · {{ list[stop.i + 1].heading }}
    </p>
    <h3>Explore this chapter</h3>
    <template v-if="stop.links">
      <button v-for="l in stop.links" class="connection" @click="open(l.split(': ')[1])">
        {{ l.replace(': ', ' · ') }}<ChevronRight />
      </button>
    </template>
    <template v-else>
      <button v-for="e in edges.slice(0, 3)" class="connection" @click="open(other(stop.title, e))">
        {{ e.cat }} · {{ other(stop.title, e) }}<ChevronRight />
      </button>
    </template>
    <button class="connection" @click="tab = 'Sections'">Article sections<ChevronRight /></button>
  </div>
</template>
