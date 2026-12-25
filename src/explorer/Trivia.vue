<script setup>
import { inject, ref, computed, nextTick } from 'vue'
import { ArrowRight, X, ExternalLink, Brain } from '@lucide/vue'
import { questions, byId, categories, choices, pick, correct, difficulty } from './questions'
import { summary, pretty } from './knowledge'
import { offline } from './wiki'
const props = defineProps({ initial: String })
const { progress, open, change } = inject('atlas')
const stats = computed(() => progress.stats)
const modes = ['General', 'Category', 'Country', 'History', 'Review', 'Mistakes']
const countryOptions = [...new Set(questions.map((i) => i.country).filter(Boolean))].sort()
const filter = ref(
  props.initial === 'Review' || props.initial === 'Mistakes'
    ? props.initial
    : countryOptions.includes(props.initial)
      ? 'Country'
      : 'General',
)
const country = ref(countryOptions.includes(props.initial) ? props.initial : 'Japan')
const category = ref('Science'),
  answerType = ref('Multiple choice')
const active = ref(null),
  seen = ref([]),
  phase = ref('setup'),
  given = ref(''),
  options = ref([]),
  score = ref(0),
  explanation = ref(''),
  input = ref(),
  queue = ref([]),
  number = ref(5)
const pool = computed(() => {
  const a = stats.value
  switch (filter.value) {
    case 'Review':
      return a.due.map((i) => byId.get(i.key)).filter(Boolean)
    case 'Mistakes':
      return [...a.facts.values()]
        .filter((i) => !i.ok)
        .map((i) => byId.get(i.key))
        .filter(Boolean)
    case 'Country':
      return questions.filter((q) => q.country === country.value)
    case 'History':
      return questions.filter((q) => ['History', 'Wars', 'Civilizations'].includes(q.category))
    case 'Category':
      return questions.filter((q) => q.main && q.category === category.value)
    default:
      return questions.filter((q) => q.main)
  }
})
const right = computed(() => active.value && correct(active.value, given.value))
function start() {
  queue.value = pool.value
  score.value = 0
  seen.value = []
  number.value = Math.min(5, queue.value.length)
  next()
}
function next() {
  if (seen.value.length >= number.value) {
    phase.value = 'done'
    return
  }
  const q = pick(queue.value, stats.value, seen.value)
  active.value = q
  given.value = ''
  explanation.value = ''
  options.value = choices(q)
  phase.value = 'question'
  nextTick(() => input.value?.focus())
}
async function respond(value) {
  if (!value.trim() || phase.value !== 'question') return
  given.value = value
  phase.value = 'answer'
  const q = active.value
  seen.value.push(q.key)
  if (right.value) score.value++
  const { key, topic, category, country, answer, prompt, source } = q
  progress.record('answer', {
    key,
    topic,
    country,
    category,
    answer,
    prompt,
    source,
    ok: right.value,
    response: value,
  })
  explanation.value = q.explain
  if (q.source.includes('wikidata')) return
  const entry = await offline(decodeURIComponent(q.source.split('/wiki/')[1]).replaceAll('_', ' '))
  if (active.value === q && entry?.extract) {
    const sentences = Array.from(
      new Intl.Segmenter('en', { granularity: 'sentence' }).segment(entry.extract),
      (x) => x.segment,
    )
    const match = sentences.find((v) => v.toLowerCase().includes(q.answer.toLowerCase()))
    explanation.value =
      (q.key.startsWith('fact/') ? '' : q.explain + ' ') + (match || summary(entry.extract, 1))
  }
}
</script>
<template>
  <section class="at-page">
    <div class="quiz-wrap">
      <div class="eyebrow"><Brain />Trivia</div>
      <h1>
        {{
          phase === 'setup'
            ? 'Test your knowledge'
            : phase === 'done'
              ? 'Round complete'
              : filter === 'Country'
                ? pretty(country)
                : filter === 'Category'
                  ? category
                  : filter + ' trivia'
        }}
      </h1>
      <div class="box" v-if="phase === 'setup'">
        <h3>Choose a round</h3>
        <div class="pills">
          <button v-for="f in modes" :key="f" :class="{ selected: filter === f }" @click="filter = f">
            {{ f }}
          </button>
        </div>
        <label v-if="filter === 'Country'"
          >Country or territory<select v-model="country">
            <option v-for="c in countryOptions" :key="c" :value="c">{{ pretty(c) }}</option>
          </select></label
        >
        <label v-if="filter === 'Category'"
          >Subject<select v-model="category">
            <option v-for="c in categories" :key="c">{{ c }}</option>
          </select></label
        >
        <h3>Answer style</h3>
        <div class="pills">
          <button
            v-for="type in ['Multiple choice', 'Typed answers']"
            :key="type"
            :class="{ selected: answerType === type }"
            @click="answerType = type"
          >
            {{ type }}
          </button>
        </div>
        <p v-if="!pool.length">
          No {{ filter === 'Review' ? 'due reviews' : 'unresolved mistakes' }}. Try a different round.
        </p>
        <p v-else>
          {{ Math.min(5, pool.length) }} questions · Adaptive level {{ difficulty(stats) }} of 3 ·
          {{ pool.length }} available
        </p>
        <button class="primary full" :disabled="!pool.length" @click="start">
          Start round <ArrowRight />
        </button>
      </div>
      <div v-else-if="phase === 'done'" class="box">
        <h2>{{ score }} of {{ number }} correct</h2>
        <p>Missed questions return in ten minutes. Correct answers start with a one-day interval.</p>
        <button class="primary full" @click="phase = 'setup'">Choose another round</button>
        <button class="secondary full" @click="change('Dashboard')">View dashboard</button>
      </div>
      <div v-else class="box">
        <div class="line fine">
          <span
            >{{ active.category }} · Question {{ seen.length + (phase === 'question' ? 1 : 0) }} of
            {{ number }}</span
          ><button @click="phase = 'setup'">End round <X /></button>
        </div>
        <progress :max="number" :value="seen.length" />
        <h2>{{ active.prompt }}</h2>
        <div v-if="answerType === 'Multiple choice'" class="options">
          <button
            class="secondary"
            v-for="(v, i) in options"
            :key="v"
            :disabled="phase === 'answer'"
            :class="{
              correct: phase === 'answer' && v === active.answer,
              wrong: phase === 'answer' && given === v && !right,
            }"
            @click="respond(v)"
          >
            <span>{{ 'ABCD'[i] }}</span>{{ v }}
          </button>
        </div>
        <form v-else-if="phase === 'question'" @submit.prevent="respond(given)">
          <input
            ref="input"
            placeholder="Type your answer"
            aria-label="Your answer"
            v-model="given"
            maxlength="160"
            required
            autocomplete="off"
          /><button class="primary">Check</button>
        </form>
        <div v-if="phase === 'answer'" aria-live="polite" class="feedback">
          <h3>{{ right ? 'Correct' : 'Correct answer' }} · {{ active.answer }}</h3>
          <p v-if="!right">You answered “{{ given }}”. This card returns in 10 minutes.</p>
          <p>{{ explanation }}</p>
          <div class="line fine">
            <a :href="active.source" target="_blank"
              >{{
                active.source.includes('wikidata')
                  ? 'Wikidata · CC0'
                  : 'Wikipedia contributors · CC BY-SA 4.0'
              }}
              <ExternalLink /></a
            ><button @click="open(active.topic)">Explore topic</button>
          </div>
          <button class="primary full" @click="next">
            {{ seen.length === number ? 'See results' : 'Next question' }}<ArrowRight />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
