<template>
  <span class="bowl-object" :class="{ lifted, 'is-moving': move }" :style="motionStyle" aria-hidden="true">
    <span class="bowl-shadow"></span>
    <span v-if="ball" class="red-ball"></span>
    <span class="bowl-shell">
      <span class="bowl-knob"></span>
      <span class="bowl-dome"></span>
      <span class="bowl-band"></span>
      <span class="bowl-rim"></span>
    </span>
  </span>
</template>

<script>
export default {
  name: 'Bowl',
  props: {
    left: { type: Number, required: true },
    lifted: Boolean,
    ball: Boolean,
    move: Object,
  },
  computed: {
    motionStyle() {
      const style = { left: this.left + '%' }
      if (this.move) {
        style['--from'] = this.left + '%'
        style['--to'] = this.move.to + '%'
        style['--arc'] = this.move.front ? '19px' : '-45px'
        style['--speed'] = this.move.ms + 'ms'
        style.zIndex = this.move.front ? 4 : 2
      }
      return style
    },
  },
}
</script>
