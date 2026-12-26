import { ref, onMounted, onBeforeUnmount } from 'vue'

const ROTATE_MS = 3000
/** Matches the opacity transition on `.splash-text`. */
const FADE_MS = 500

const SPLASH_MESSAGES = [
  'Tip to tip',
  'Rule #1: IGNORE Rhys',
  'Blood Price!',
  'DO NOT RELEASE!!!',
  'mxk ydb',
  'Soak the balls!',
  'What do you mean "you people"?',
  'Just a gentle jerk',
  'Get sucked',
  'Nilay NO!!!',
  'Proud on you',
  'Damit Delmos!',
  "My wife is home, let's kill the bitch!",
  'Do you have a weapon equipped?',
  'We don\'t want "kind", we want pumpers! -Samaar',
]

function shuffleArray(arr) {
  const shuffled = [...arr]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * Rotating splash text for the header. Shows every message once before
 * reshuffling, and never the same one twice in a row.
 * @returns {{ currentSplash: import('vue').Ref<string>, splashVisible: import('vue').Ref<boolean> }}
 */
export function useSplashText() {
  const currentSplash = ref('')
  const splashVisible = ref(true)
  let shuffled = shuffleArray(SPLASH_MESSAGES)
  let index = 0
  let interval = null
  let fadeTimer = null

  function rotate() {
    splashVisible.value = false
    fadeTimer = setTimeout(() => {
      index++
      if (index >= shuffled.length) {
        const last = shuffled.at(-1)
        shuffled = shuffleArray(SPLASH_MESSAGES)
        if (shuffled[0] === last) [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]]
        index = 0
      }
      currentSplash.value = shuffled[index]
      splashVisible.value = true
    }, FADE_MS)
  }

  onMounted(() => {
    currentSplash.value = shuffled[0]
    // Text that swaps itself out every three seconds is exactly what
    // prefers-reduced-motion is for; show one message and leave it.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    interval = setInterval(rotate, ROTATE_MS)
  })

  onBeforeUnmount(() => {
    clearInterval(interval)
    clearTimeout(fadeTimer)
  })

  return { currentSplash, splashVisible }
}
