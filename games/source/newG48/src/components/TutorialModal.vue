<template>
  <div class="modal-mask">
    <div class="modal" :data-training-clip="`newG48-tap-step-${step}`">
      <div class="header">
        <h2>{{ t('tutorialTitle') }}</h2>
        <button class="skip" @click="$emit('skip')">{{ t('skip') }}</button>
      </div>

      <div class="body">
        <div v-if="step < 3" class="demo" :style="{ backgroundImage: `url('${imgSky}')` }">
          <div v-if="step === 1" class="star-row">
            <div v-for="star in examples" :key="star.emotion" class="star-example">
              <img :src="star.image" class="star-img" alt="" />
              <span class="badge" :class="star.emotion">{{ star.points }}</span>
              <span class="star-label">{{ t(star.label) }}</span>
            </div>
          </div>
          <template v-else>
            <button
              v-for="star in examples"
              :key="star.emotion"
              type="button"
              class="demo-tap-star"
              :class="star.emotion"
              :aria-label="t(star.emotion === 'happy' ? 'happyStar' : 'sadStar')"
              @click="practiceResult = star"
            >
              <img :src="star.image" class="star-img" alt="" draggable="false" />
            </button>
            <span v-if="practiceResult" class="practice-result" :class="practiceResult.emotion" role="status">
              {{ practiceResult.points }} · {{ t(practiceResult.feedback) }}
            </span>
          </template>
        </div>
        <div v-else class="level-demo">
          <div v-for="level in difficulties" :key="level.level" class="level-item">
            <strong>Lv {{ level.level }}</strong>
            <span :aria-label="t('happyStar') + ' ' + level.happy">
              <img :src="examples[0].image" alt="" /> {{ level.happy }}
            </span>
            <span :aria-label="t('sadStar') + ' ' + level.sad">
              <img :src="examples[1].image" alt="" /> {{ level.sad }}
            </span>
          </div>
        </div>
        <div class="info">
          <div class="step-indicator">
            <div class="dot" v-for="n in stepCount" :key="n" :class="{ active: n === step }"></div>
          </div>
          <h3>{{ t(stepKey + 'Title') }}</h3>
          <p>{{ t(stepKey + 'Desc') }}</p>
        </div>
      </div>

      <div class="footer">
        <button class="btn btn-secondary" :disabled="step===1" @click="prev">{{ t('prev') }}</button>
        <button class="btn btn-primary" @click="next">
          {{ step === stepCount ? t('startNow') : t('next') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { t } from '../i18n.js'
import { resolveImage } from '../assets.js'
import { DIFFICULTIES } from '../difficulty.js'

const examples = [
  { emotion: 'happy', image: resolveImage('/images/1.png'), points: '+5', label: 'tutorialTapHappy', feedback: 'tutorialTapCollected' },
  { emotion: 'sad', image: resolveImage('/images/2.png'), points: '−5', label: 'tutorialTapSad', feedback: 'tutorialTapLost' },
]
const imgSky = resolveImage('/images/bac.png')
const stepCount = 3

export default {
  name: 'TutorialModal',
  data() {
    return { step: 1, stepCount, examples, imgSky, difficulties: DIFFICULTIES, practiceResult: null }
  },
  computed: {
    stepKey() { return 'tutorialTap' + this.step },
  },
  methods: {
    t,
    prev() {
      if (this.step > 1) {
        this.practiceResult = null
        this.step--
      }
    },
    next() {
      if (this.step === this.stepCount) {
        this.$emit('done')
      } else {
        this.practiceResult = null
        this.step++
      }
    },
  },
}
</script>

<style scoped>
.modal-mask {
  position: fixed; inset: 0; background: rgba(44, 39, 33, 0.35);
  display: flex; align-items: center; justify-content: center;
  z-index: 100;
  animation: fadeIn 0.2s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.modal {
  width: 100vmin; max-width: 96vw; max-height: 82vh;
  background: #ffffff;
  border-radius: 2.4vmin; overflow: hidden;
  box-shadow: 0 2vmin 6vmin rgba(44, 39, 33, 0.18);
  display: flex; flex-direction: column;
  animation: slideUp 0.28s ease;
}
@keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
.header {
  padding: 1.8vmin 3vmin;
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 0.15vmin solid #f0eadf;
}
.header h2 {
  font-size: 3.2vmin; font-weight: 700;
  color: #2c2721;
}
.skip {
  padding: 1vmin 2.2vmin; border-radius: 1.2vmin;
  background: transparent; color: #7a7266;
  border: 0.2vmin solid #e5ddce;
  font-size: 2vmin;
  font-weight: 500;
}
.skip:hover { border-color: #d97757; color: #d97757; }

.body { padding: 2.4vmin 3vmin 1.6vmin; min-height: 0; overflow-y: auto; }

.demo {
  height: clamp(120px, 30vmin, 220px);
  background: #131832 center/cover no-repeat;
  border-radius: 2vmin;
  overflow: hidden;
  position: relative;
  margin-bottom: 2vmin;
}
.star-row {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: space-evenly;
}
.star-example {
  position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 0.7vmin;
}
.star-img {
  display: block;
  width: clamp(62px, 15vmin, 110px);
  height: auto;
  filter: drop-shadow(0 6px 12px rgba(9, 12, 28, 0.38));
}
.badge, .practice-result {
  padding: 0.75vmin 1.8vmin;
  border-radius: 999px;
  font-size: clamp(14px, 2.6vmin, 20px);
  font-weight: 700;
  color: #fff;
  background: #226b49;
}
.badge {
  position: absolute;
  top: 0;
  right: -2vmin;
}
.badge.sad, .practice-result.sad { background: #a63734; }
.star-label {
  font-size: clamp(14px, 2.6vmin, 20px);
  color: #fff;
  font-weight: 700;
}
.demo-tap-star {
  position: absolute;
  top: 0;
  padding: 0;
  border: 0;
  background: transparent;
  touch-action: manipulation;
  animation: demo-fall 4.6s linear infinite;
}
.demo-tap-star.happy { left: 22%; animation-delay: -1s; }
.demo-tap-star.sad { right: 22%; animation-delay: -2.5s; }
@keyframes demo-fall {
  from { top: 0; transform: translateY(-100%); }
  to { top: 100%; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .demo-tap-star { top: 25%; animation: none; }
}
.practice-result { position: absolute; bottom: 0.7vmin; left: 50%; transform: translateX(-50%); white-space: nowrap; pointer-events: none; }

.level-demo {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
  gap: 0.6rem;
  margin-bottom: 2vmin;
}
.level-item {
  display: grid;
  justify-items: center;
  gap: 0.24rem;
  padding: 0.45rem;
  border-radius: 0.8rem;
  background: #f2effb;
  color: #282245;
  font-size: clamp(14px, 2.3vmin, 18px);
}
.level-item span { display: flex; align-items: center; gap: 0.25rem; }
.level-item img { width: 22px; height: 22px; }

.info { text-align: center; }
.step-indicator { display: flex; justify-content: center; gap: 1.2vmin; margin-bottom: 1.4vmin; }
.dot {
  width: 1.2vmin; height: 1.2vmin; min-width: 9px; min-height: 9px; border-radius: 50%; background: #e5ddce;
  transition: all 0.3s;
}
.dot.active { background: #d97757; width: 3.4vmin; min-width: 24px; border-radius: 4px; }
.info h3 { font-size: clamp(17px, 3vmin, 24px); margin-bottom: 0.6vmin; color: #2c2721; font-weight: 700; }
.info p { font-size: clamp(15px, 2.5vmin, 21px); color: #6b6357; line-height: 1.6; }

.footer {
  padding: 1.6vmin 3vmin; border-top: 0.15vmin solid #f0eadf;
  display: flex; justify-content: space-between; gap: 2vmin; flex-shrink: 0;
}
.btn {
  padding: 1.2vmin 3.6vmin; border-radius: 1.4vmin; border: 0;
  font-weight: 600; font-size: 2.4vmin;
  min-width: 18vmin; transition: all 0.2s;
}
.btn-primary {
  background: #d97757; color: #fff;
}
.btn-primary:hover { background: #c5674a; }
.btn-secondary {
  background: #ffffff; color: #2c2721;
  border: 0.2vmin solid #e5ddce;
}
.btn-secondary:hover:not(:disabled) { border-color: #d97757; color: #d97757; }
.btn-secondary:disabled { opacity: 0.35; cursor: not-allowed; }
</style>
