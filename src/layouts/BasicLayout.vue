<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'
import MobileDesktopOnly from '@/components/mobile/MobileDesktopOnly.vue'
import { useIsMobile } from '@/composables/useIsMobile'

const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const isWorkspace = computed(() => Boolean(route.meta.workspace))
const isAdmin = computed(() => Boolean(route.meta.admin))
const blockedOnMobile = computed(() => isMobile.value && isAdmin.value)
const routeLoading = ref(false)

const removeBeforeEach = router.beforeEach((to, from) => {
  if (to.fullPath !== from.fullPath) routeLoading.value = true
  return true
})
const removeAfterEach = router.afterEach(() => {
  routeLoading.value = false
})
const removeRouterError = router.onError(() => {
  routeLoading.value = false
})

onUnmounted(() => {
  removeBeforeEach()
  removeAfterEach()
  removeRouterError()
})

// 记录上一路由的 workspace：仅前后都不是工作台时启用过渡，避免头尾瞬失导致旧页塌帧
const prevWorkspace = ref(isWorkspace.value)
watch(
  () => route.meta.workspace,
  (_current, prev) => {
    prevWorkspace.value = Boolean(prev)
  },
)
const routeTransitionEnabled = computed(() => !isWorkspace.value && !prevWorkspace.value)
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--workspace': isWorkspace }">
    <div
      class="route-progress"
      :class="{ 'route-progress--active': routeLoading }"
      aria-hidden="true"
    >
      <span />
    </div>
    <GlobalHeader v-if="!isWorkspace && !isMobile" />
    <main
      class="app-main"
      :class="{
        'app-main--workspace': isWorkspace,
        'app-main--no-route-fade': !routeTransitionEnabled,
      }"
    >
      <MobileDesktopOnly v-if="blockedOnMobile" @go-home="router.push('/')" />
      <router-view v-else v-slot="{ Component }">
        <Transition name="route-fade">
          <component :is="Component" :key="route.path" />
        </Transition>
      </router-view>
    </main>
    <GlobalFooter v-if="!isWorkspace && !isAdmin && !isMobile" />
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  background: var(--cl-bg);
}

.app-shell--workspace {
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
}

.app-main {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.app-main > :deep(*) {
  min-width: 0;
}

.app-main--workspace {
  height: 100dvh;
  overflow: hidden;
}

.route-progress {
  position: fixed;
  z-index: 1100;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 180ms var(--cl-ease);
}

.route-progress span {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--cl-ink);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 180ms var(--cl-ease);
}

.route-progress--active {
  opacity: 1;
  transition-duration: 60ms;
}

.route-progress--active span {
  transform: scaleX(0.88);
  transition: transform 3.2s var(--cl-ease-out);
}

.route-fade-enter-active {
  transition:
    opacity 180ms var(--cl-ease-out),
    transform 180ms var(--cl-ease-out);
}

.route-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

/* 工作台相关切换保持瞬时：压到 0ms，避免动态切换 Transition 的 css 属性触发 vnode 链断裂 */
.app-main--no-route-fade :deep(.route-fade-enter-active) {
  transition-duration: 0ms;
}

@media (max-width: 900px) {
  .app-shell--workspace {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }

  .app-main--workspace {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }
}

@media (max-width: 768px) {
  .app-shell--workspace,
  .app-main--workspace {
    height: var(--cl-vv-height, 100dvh);
    min-height: 0;
    overflow: hidden;
  }
}
</style>
