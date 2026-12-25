<script setup>
import { inject, computed, ref } from 'vue'
import {
  Flame,
  Globe2,
  CheckCheck,
  Target,
  ChevronRight,
  Bookmark,
  Settings,
  ArrowRight,
} from '@lucide/vue'
import { questions, categories } from './questions'
import { countryMap, pretty } from './knowledge'
const { progress, quiz, open, show } = inject('atlas')
const stats = computed(() => progress.stats)
const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '—')
const counts = computed(() => {
  const s = stats.value
  return [
    [Flame, 'Day streak', s.streak],
    [CheckCheck, 'Facts learned', s.learned.length],
    [Globe2, 'Countries & territories', [...s.visits.keys()].filter((t) => countryMap.has(t)).length],
    [Target, 'Trivia accuracy', pct(s.correct, s.attempts.length)],
  ]
})
const suggestions = computed(() => {
  const s = stats.value,
    seen = new Set([...s.visits.keys(), ...s.attempts.map((a) => a.topic)])
  const ranking = categories
    .map((c) => ({
      c,
      score: s.categories.has(c) ? s.categories.get(c).correct / s.categories.get(c).total : 0.75,
    }))
    .sort((a, b) => a.score - b.score)
  const result = []
  for (const { c, score } of ranking) {
    const q = questions.find((i) => i.category === c && !seen.has(i.topic) && i.main && i.level < 3)
    if (q) {
      seen.add(q.topic)
      result.push([q.topic, c, score < 0.75 ? 'Practice' : 'New'])
    }
  }
  return result.slice(0, 5)
})
const selected = ref('History'),
  amount = ref(12)
const list = computed(() => {
  const s = stats.value
  return (
    selected.value === 'Mistakes'
      ? s.attempts.filter((e) => !e.ok)
      : selected.value === 'Visits'
        ? [...s.visits.values()]
        : selected.value === 'Facts'
          ? s.learned
          : s.attempts
  )
    .slice()
    .reverse()
})
</script>
<template>
  <section class="at-page">
    <div class="dashboard">
      <div class="line">
        <div>
          <div class="eyebrow">Learning dashboard</div>
          <h1>Your progress</h1>
        </div>
        <button class="secondary" @click="show('Settings')"><Settings />Settings</button>
      </div>
      <div class="metrics">
        <div v-for="[icon, name, value] in counts" :key="name" class="box">
          <component :is="icon" />
          <h2>{{ value }}</h2>
          {{ name }}
        </div>
      </div>
      <div class="dash-grid">
        <div class="box">
          <div class="line">
            <h3>Daily goal</h3>
            {{ stats.daily }} / {{ stats.prefs.goal }} answers
          </div>
          <progress :value="stats.daily" :max="stats.prefs.goal" />
          <div class="line">
            <button class="primary" @click="quiz()">Play trivia<ArrowRight /></button
            ><button @click="show('Bookmarks')"><Bookmark />{{ stats.books.size }} saved</button>
          </div>
          <div class="spacing line">
            <h3>Due for review</h3>
            <b>{{ stats.due.length }}</b>
          </div>
          <p v-if="!stats.due.length">
            You’re caught up. Correct answers return after 1, 3, 7, 14, 30 and 60 days.
          </p>
          <button
            v-for="f in stats.due.slice(0, 4)"
            :key="f.key"
            class="connection"
            @click="open(f.topic)"
          >
            {{ f.topic }} · {{ f.category }}<ChevronRight />
          </button>
          <button class="secondary full" v-if="stats.due.length" @click="quiz('Review')">
            Review now
          </button>
        </div>
        <div class="box">
          <h3>Explore next</h3>
          <p>Unvisited topics, with weaker categories first.</p>
          <button v-for="[t, c, reason] in suggestions" :key="t" class="connection" @click="open(t)">
            <span
              >{{ pretty(t) }}<small>{{ reason }} · {{ c }}</small></span
            ><ChevronRight />
          </button>
          <p v-if="!suggestions.length">Try searching for a new subject.</p>
        </div>
        <div class="box">
          <h3>Mastery by category</h3>
          <p>
            A fact is learned on its first correct answer. Two more correct reviews when due establish
            mastery. Master a topic by mastering every attempted fact, with at least two facts.
          </p>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Accuracy</th>
                <th>Mastered / seen</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in categories" :key="c">
                <td>{{ c }}</td>
                <td>{{ pct(stats.categories.get(c)?.correct, stats.categories.get(c)?.total) }}</td>
                <td>
                  {{ stats.categories.get(c)?.mastered || 0 }} /
                  {{ stats.categories.get(c)?.seen || 0 }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="box">
          <h3>Learning log</h3>
          <p>
            {{ stats.visits.size }} subjects explored · {{ stats.nodes.size }} graph nodes visited
          </p>
          <div class="pills">
            <button
              v-for="t in ['History', 'Mistakes', 'Facts', 'Visits']"
              :class="{ selected: selected === t }"
              :key="t"
              @click="
                () => {
                  selected = t
                  amount = 12
                }
              "
            >
              {{ t }}
            </button>
          </div>
          <button v-if="selected === 'Mistakes' && list.length" @click="quiz('Mistakes')">
            Practice unresolved mistakes<ArrowRight />
          </button>
          <p v-if="!list.length">No entries yet.</p>
          <button
            v-for="entry in list.slice(0, amount)"
            :key="entry.id"
            class="connection"
            @click="open(entry.topic)"
          >
            <span
              >{{ entry.prompt || entry.topic
              }}<small v-if="entry.kind === 'answer'"
                >{{ entry.ok ? 'Correct' : 'Missed · ' + entry.response }} · Answer
                {{ entry.answer }}</small
              >
              <small
                >{{ entry.date }} ·
                {{
                  entry.kind === 'visit'
                    ? (entry.node ? 'Graph · ' : '') + stats.status(entry.topic)
                    : entry.category
                }}</small
              ></span
            ><ChevronRight />
          </button>
          <button class="secondary full" v-if="amount < list.length" @click="amount += 12">
            Show more
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
