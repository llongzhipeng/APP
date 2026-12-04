import { difficultyFor, durationFor, isActiveBatchGame, usesOriginalGameFlow } from '../session'
import { endTutorialNarration, openTutorialNarration, readGameOverview } from '../audio/cues.js'
import { showReadableTutorial, hideReadableTutorial } from '../tutorial-reading.js'

export { isActiveBatchGame }
export const getBatchStartDifficultyForGame = difficultyFor

export function applyBatchTutorialEntry(key, { setDuration, setStartDifficulty, openTutorial }) {
  if (!isActiveBatchGame(key)) return
  setStartDifficulty?.(difficultyFor(key))
  if (usesOriginalGameFlow) return
  setDuration(durationFor(key))
  openTutorial()
  showReadableTutorial()
  openTutorialNarration()
}

export function applyBatchDirectStart(key, { setDuration, startGame }) {
  if (!isActiveBatchGame(key) || usesOriginalGameFlow) return
  setDuration(durationFor(key))
  startGame()
  readGameOverview()
}

export function afterBatchTutorial(key, startGame) {
  if (!isActiveBatchGame(key)) return false
  endTutorialNarration()
  hideReadableTutorial()
  if (usesOriginalGameFlow) return false
  startGame(durationFor(key), difficultyFor(key))
  return true
}
