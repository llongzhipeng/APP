<script>
import FocusActivity from '../../visual-focus/App.vue'

export default {
  extends: FocusActivity,
  props: {
    mode: { default: 'bowl-ball' },
    gameType: { default: 'hwcq' },
  },
}
</script>
