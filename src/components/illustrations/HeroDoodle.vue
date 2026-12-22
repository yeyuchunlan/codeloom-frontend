<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const rootEl = ref<HTMLElement>()
const paused = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!rootEl.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(
    ([entry]) => {
      paused.value = !entry.isIntersecting
    },
    { threshold: 0 },
  )
  observer.observe(rootEl.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <div
    ref="rootEl"
    class="hero-doodle"
    :class="{ 'hero-doodle--paused': paused }"
    aria-hidden="true"
  >
    <svg class="hero-doodle__art" viewBox="0 0 640 520" fill="none">
      <g class="hero-doodle__faint">
        <path
          d="M118 70C240 34 430 40 520 92C566 170 560 330 512 420C400 468 230 466 132 420C86 330 84 160 118 70Z"
          stroke="currentColor"
          stroke-width="1.2"
          stroke-linecap="round"
          stroke-dasharray="6 9"
        />
        <path d="M96 300C82 240 92 170 122 118" stroke="currentColor" stroke-width="1" stroke-dasharray="3 7" />
      </g>

      <g class="hero-doodle__window hero-doodle__window--back" transform="rotate(5 505 147)">
        <path
          d="M424 90C470 86 540 86 584 92C588 126 588 168 584 202C536 208 470 208 424 202C420 166 420 126 424 90Z"
          fill="#fbfaf6"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
        />
        <path d="M424 114C470 110 538 110 584 114" stroke="currentColor" stroke-width="1.5" />
        <circle cx="438" cy="102" r="2" fill="currentColor" />
        <circle cx="450" cy="102" r="2" fill="currentColor" />
        <circle cx="462" cy="102" r="2" fill="currentColor" />
        <path d="M440 132H556M440 148H520M440 164H540" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <path d="M440 180H500" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="4 5" />
      </g>

      <g class="hero-doodle__window hero-doodle__window--front" transform="rotate(-4 532 202)">
        <path
          d="M466 152C506 148 566 148 600 154C604 184 604 222 600 252C560 258 506 258 466 252C462 220 462 184 466 152Z"
          fill="#ffffff"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <path d="M466 176C506 172 560 172 600 176" stroke="currentColor" stroke-width="1.6" />
        <circle cx="480" cy="164" r="2" fill="currentColor" />
        <circle cx="492" cy="164" r="2" fill="currentColor" />
        <circle cx="504" cy="164" r="2" fill="currentColor" />
        <path
          d="M482 214C494 196 508 194 520 206C526 212 530 218 534 224C540 214 550 210 562 214C572 218 578 226 582 236"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
        />
        <circle cx="570" cy="196" r="6" stroke="currentColor" stroke-width="1.3" />
        <path d="M482 242H560" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="4 5" />
      </g>

      <g class="hero-doodle__details">
        <path d="M150 350C120 300 150 240 200 220" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="5 7" />
        <path d="M192 214L202 219L194 228" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M120 128L124 140L136 144L124 148L120 160L116 148L104 144L116 140Z" fill="#ffffff" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
        <path d="M556 316L559 325L568 328L559 331L556 340L553 331L544 328L553 325Z" fill="currentColor" />
        <path d="M88 258H100M94 252V264" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
        <path d="M596 120H606M601 115V125" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
      </g>

      <image
        class="hero-doodle__girl"
        href="/images/hero-girl.png"
        x="40"
        y="135"
        width="380"
        height="352.6"
        preserveAspectRatio="xMidYMid meet"
      />
      <g class="hero-doodle__laptop" transform="translate(370 210) scale(0.5)">
        <ellipse cx="350" cy="498" rx="170" ry="10" fill="#222222" opacity="0.06" />
        <path
          d="M244 334C300 328 392 328 452 334L460 440C390 448 300 448 236 440Z"
          fill="#ffffff"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linejoin="round"
        />
        <rect x="260" y="352" width="180" height="72" rx="6" fill="#f4f2ec" stroke="currentColor" stroke-width="1.4" />
        <path d="M286 372L274 388L286 404" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M330 372L342 388L330 404" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M300 380H316M300 392H312" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        <path d="M356 372H420M356 386H404M356 400H412" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <path d="M236 448H460" stroke="currentColor" stroke-width="1.6" />
        <path
          d="M214 452L486 452L506 486C420 496 280 496 194 486Z"
          fill="#fbfaf6"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linejoin="round"
        />
        <rect x="320" y="466" width="60" height="12" rx="5" stroke="currentColor" stroke-width="1.3" />
        <path d="M240 462H296M404 462H460" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="3 5" />
      </g>

      <g class="hero-doodle__pencil" transform="translate(-40 95) rotate(-35 140 378)">
        <rect x="96" y="368" width="88" height="18" rx="4" fill="#ffffff" stroke="currentColor" stroke-width="1.8" />
        <path d="M184 368L206 377L184 386Z" fill="#ffffff" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M198 374L206 377L198 380Z" fill="currentColor" />
        <rect x="84" y="368" width="12" height="18" rx="3" fill="#f4f2ec" stroke="currentColor" stroke-width="1.5" />
        <path d="M112 368V386M168 368V386" stroke="currentColor" stroke-width="1.2" />
      </g>
    </svg>

    <svg class="hero-doodle__plane-layer" viewBox="0 0 640 520" fill="none" aria-hidden="true">
      <g class="hero-doodle__plane">
        <path d="M520 56L586 34L556 88L544 66Z" fill="#ffffff" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M586 34L544 66M544 66L540 84" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        <path d="M498 98C516 72 544 60 572 52" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="4 6" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.hero-doodle {
  position: relative;
  width: 100%;
  color: var(--cl-ink);
}

.hero-doodle__art {
  width: 100%;
  height: auto;
  overflow: visible;
}

.hero-doodle__plane-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  transform-origin: 86% 11.5%;
  animation: hero-plane-drift 5.5s ease-in-out infinite;
}

.hero-doodle--paused .hero-doodle__plane-layer {
  animation-play-state: paused;
}

.hero-doodle__faint {
  color: var(--cl-border-strong);
}

.hero-doodle__window--back {
  color: var(--cl-border-strong);
}

.hero-doodle__details {
  color: var(--cl-muted-strong);
}

.hero-doodle__girl {
  pointer-events: none;
}

.hero-doodle__laptop {
  filter: drop-shadow(4px 6px 0 rgba(34, 34, 34, 0.05));
}

@keyframes hero-plane-drift {
  0%,
  100% {
    transform: translate(0, 0) rotate(0deg);
  }
  50% {
    transform: translate(4px, -5px) rotate(2deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-doodle__plane-layer {
    animation: none;
  }
}
</style>