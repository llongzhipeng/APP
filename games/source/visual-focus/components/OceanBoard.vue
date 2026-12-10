<template>
  <div class="ocean-board" :class="{ 'ocean-preview': preview, 'ocean-paused': paused }">
    <ol v-if="!preview && sequence.length" class="target-list" :aria-label="t('targetOrder')">
      <li v-for="(creature, index) in sequence" :key="creature.id"
        :class="{ collected: index < found, 'next-target': index === found }"
        :aria-current="index === found ? 'step' : null">
        <span class="target-index" aria-hidden="true">{{ index < found ? '✓' : index + 1 }}</span>
        <img :src="sprite(creature)" alt="">
        <span>{{ creature[lang] }}</span>
      </li>
    </ol>
    <div class="creature-grid" :style="{ '--columns': columns }">
      <template v-for="(creature, index) in creatures">
        <img v-if="preview" :key="creature.id" class="ocean-creature preview-creature" :style="driftStyle(index)" :src="sprite(creature)" alt="">
        <button v-else :key="creature.id" type="button" class="ocean-creature"
          :class="{ 'creature-found': sequence.slice(0, found).includes(creature), 'creature-wrong': wrongId === creature.id,
            'creature-reveal': feedback && sequence[found] === creature }"
          :style="driftStyle(index)" :aria-label="creature[lang]"
          :disabled="!active || paused || sequence.slice(0, found).includes(creature)"
          @click="$emit('pick', creature)">
          <img :src="sprite(creature)" alt="">
          <span v-if="sequence.slice(0, found).includes(creature)" class="creature-check" aria-hidden="true">✓</span>
        </button>
      </template>
    </div>
  </div>
</template>

<script>
import { t } from '../i18n.js'

const sprites = import.meta.glob('../assets/sea/*.png', { eager: true, import: 'default' })

export default {
  name: 'OceanBoard',
  props: {
    lang: String,
    creatures: { type: Array, required: true },
    sequence: { type: Array, default: () => [] },
    found: { type: Number, default: 0 },
    wrongId: String,
    active: Boolean,
    feedback: Boolean,
    paused: Boolean,
    preview: Boolean,
  },
  computed: {
    columns() { return Math.min(5, Math.ceil(this.creatures.length / 2.8)) },
  },
  methods: {
    sprite(creature) { return sprites['../assets/sea/' + creature.id + '.png'] },
    t(key) { return t(this.lang, key) },
    driftStyle(index) {
      return {
        '--drift-delay': '-' + ((index * 13) % 11) / 3 + 's',
        '--drift-x': ((index * 17) % 11 - 5) + 'px',
        '--drift-y': ((index * 19) % 13 - 6) + 'px',
      }
    },
  },
}
</script>
