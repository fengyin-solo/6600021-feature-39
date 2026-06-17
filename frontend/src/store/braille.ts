import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { BRAILLE_MAP, textToBraille, brailleToText, dotsToUnicode } from '../utils/braille'
import type { LearnMode } from '../types'

export const useBrailleStore = defineStore('braille', () => {
  const inputText = ref('')
  const brailleOutput = ref<number[][]>([])
  const learnMode = ref<LearnMode>('charToBraille')
  const quizChar = ref('')
  const selectedDots = ref<number[]>([])
  const score = ref({ correct: 0, total: 0 })
  const history = ref<{ input: string; correct: boolean }[]>([])
  const enableVibration = ref(true)
  const enableVisualFeedback = ref(true)
  const feedbackVisible = ref(false)
  const feedbackCorrect = ref(false)
  const feedbackText = ref('')
  const feedbackExpected = ref<number[]>([])
  const feedbackActual = ref<number[]>([])

  const brailleUnicode = computed(() =>
    brailleOutput.value.map(d => dotsToUnicode(d)).join('')
  )

  function translate() {
    brailleOutput.value = textToBraille(inputText.value)
  }

  function reverseTranslate() {
    // Simple: take selectedDots and find matching char
    return brailleToText(selectedDots.value)
  }

  function generateQuiz() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    quizChar.value = chars[Math.floor(Math.random() * chars.length)]
    selectedDots.value = []
  }

  function toggleDot(dot: number) {
    const idx = selectedDots.value.indexOf(dot)
    if (idx >= 0) selectedDots.value.splice(idx, 1)
    else selectedDots.value.push(dot)
  }

  function showFeedback(correct: boolean, expected: number[], actual: number[]) {
    feedbackCorrect.value = correct
    feedbackExpected.value = expected
    feedbackActual.value = actual
    if (correct) {
      feedbackText.value = `正确！「${quizChar.value}」的盲文就是点 ${expected.join('-')}。`
    } else {
      feedbackText.value = `错误。「${quizChar.value}」的正确盲文是点 ${expected.join('-')}，你选了点 ${actual.join('-') || '（无）'}。`
    }
    feedbackVisible.value = true
  }

  function hideFeedback() {
    feedbackVisible.value = false
  }

  function checkQuizAnswer() {
    const expected = [...(BRAILLE_MAP[quizChar.value] || [])].sort()
    const actual = [...selectedDots.value].sort()
    const correct = JSON.stringify(actual) === JSON.stringify(expected)
    score.value.total++
    if (correct) score.value.correct++
    history.value.unshift({ input: quizChar.value, correct })
    if (enableVibration.value && navigator.vibrate) {
      navigator.vibrate(correct ? 100 : [100, 50, 100])
    }
    if (enableVisualFeedback.value) {
      showFeedback(correct, BRAILLE_MAP[quizChar.value] || [], selectedDots.value)
    } else {
      generateQuiz()
    }
  }

  function proceedAfterFeedback() {
    hideFeedback()
    generateQuiz()
  }

  function resetScore() {
    score.value = { correct: 0, total: 0 }
    history.value = []
  }

  function exportPDF(): string {
    const lines = inputText.value.toUpperCase().split('')
    let out = '盲文翻译输出\n\n'
    for (const ch of lines) {
      const dots = BRAILLE_MAP[ch] || []
      out += `${ch} → [${dots.join(',')}] ${dotsToUnicode(dots)}\n`
    }
    return out
  }

  return {
    inputText, brailleOutput, learnMode, quizChar, selectedDots, score, history,
    enableVibration, enableVisualFeedback,
    feedbackVisible, feedbackCorrect, feedbackText, feedbackExpected, feedbackActual,
    brailleUnicode, translate, reverseTranslate, generateQuiz, toggleDot,
    checkQuizAnswer, resetScore, exportPDF, hideFeedback, proceedAfterFeedback
  }
})
