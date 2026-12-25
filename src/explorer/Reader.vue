<script setup>
import InlineText from './InlineText.vue'
import { computed, ref } from 'vue'
import { readable } from './reading'
const props = defineProps(['content', 'overview', 'anchors', 'section', 'source'])
const blocks = computed(() => readable(props.content))
const count = ref(props.overview ? 2 : 4)
</script>
<template>
  <div class="atlas-reader">
    <section v-for="(block, i) in blocks.slice(0, count)" :key="i">
      <h3>{{ block.title }}</h3>
      <p v-for="(part, j) in block.parts" :key="j">
        <InlineText
          :value="part"
          :anchors="props.anchors || block.anchors[j]"
          :section="props.section"
          :source="props.source"
        />
      </p>
    </section>
    <button v-if="count < blocks.length" class="more" @click="count += 4">
      Continue reading · {{ blocks[count].title }} ↓
    </button>
    <button
      v-else-if="blocks.length > (overview ? 2 : 4)"
      class="more"
      @click="count = overview ? 2 : 4"
    >
      Show less ↑
    </button>
  </div>
</template>
