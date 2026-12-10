<template>
  <div class="kitchen" :class="{ 'board-paused': paused, 'board-preview': preview }" :aria-label="t('liveDemo')">
    <div class="board-track" :style="{ '--bowl-size': bowlSize + '%' }">
      <Bowl
        v-for="(position, id) in positions"
        :key="id"
        :left="slotLeft(position)"
        :lifted="visible && targets.includes(id)"
        :ball="visible && targets.includes(id)"
        :move="moveFor(position)"
      />
      <div class="numbers" v-if="!preview" :style="{ gridTemplateColumns: 'repeat(' + positions.length + ', 1fr)' }">
        <button v-for="(_, index) in positions" :key="index" type="button"
          :disabled="!active || paused"
          :aria-label="t('slot', { n: index + 1 })"
          :aria-pressed="active ? String(selected.includes(index)) : null"
          :class="{ picked: selected.includes(index), found: visible && feedback && targets.some(id => positions[id] === index),
            missed: feedback && selected.includes(index) && !targets.some(id => positions[id] === index) }"
          @click="$emit('pick', index)">
          {{ index + 1 }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import Bowl from './Bowl.vue'
import { t } from '../i18n.js'

export default {
  name: 'Board',
  components: { Bowl },
  props: {
    lang: String,
    positions: { type: Array, required: true },
    targets: { type: Array, required: true },
    selected: { type: Array, default: () => [] },
    visible: Boolean,
    active: Boolean,
    feedback: Boolean,
    paused: Boolean,
    preview: Boolean,
    swap: Array,
    swapMs: Number,
  },
  computed: {
    bowlSize() { return Math.min(24, 78 / this.positions.length) },
  },
  methods: {
    t(key, args) { return t(this.lang, key, args) },
    slotLeft(index) { return (index + 0.5) * 100 / this.positions.length },
    moveFor(position) {
      if (!this.swap || !this.swap.includes(position)) return null
      const isLeft = this.swap[0] === position
      return { to: this.slotLeft(this.swap[isLeft ? 1 : 0]), front: isLeft, ms: this.swapMs }
    },
  },
}
</script>
