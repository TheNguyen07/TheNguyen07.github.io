<script setup>
import { ref, computed, inject, watch } from 'vue'
import { Network, BookOpen, X } from '@lucide/vue'
import { other, wiki } from './knowledge'
import { segments, mention } from './links'
const props = defineProps({ value: String, anchors: Array, section: String, source: String })
const { topic, edges, follow, tab } = inject('atlas')
const selected = ref(null)
const parts = computed(() =>
  segments(props.value, topic.value, props.anchors, edges.value, !props.anchors?.length),
)
const relation = computed(
  () =>
    selected.value &&
    (edges.value.find((e) => other(topic.value, e) === selected.value.title) ||
      mention(topic.value, selected.value.title, props.source || wiki(topic.value), props.section)),
)
watch(
  () => props.value,
  () => (selected.value = null),
)
function go(graph) {
  const link = relation.value
  const target = selected.value.title
  selected.value = null
  follow(target, link, graph, tab.value)
}
</script>
<template>
  <span class="linked-prose" @keydown.esc.stop="selected = null"
    ><template v-for="(part, i) in parts" :key="i"
      ><button
        v-if="part.title"
        class="term"
        :aria-expanded="selected?.title === part.title"
        :title="'Explore ' + part.title"
        @click="selected = selected?.title === part.title ? null : part"
      >
        {{ part.text }}</button
      ><template v-else>{{ part.text }}</template></template
    >
    <span v-if="relation" class="term-card" role="group" aria-label="Topic connection">
      <button class="term-close" aria-label="Close connection" @click="selected = null">
        <X />
      </button>
      <span
        ><b>{{ relation.from }}</b> {{ relation.label }} <b>{{ relation.to }}</b></span
      >
      <span class="term-actions"
        ><button @click="go(false)"><BookOpen />Open topic</button
        ><button @click="go(true)"><Network />View connection</button></span
      >
    </span></span
  >
</template>
