<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'

const route = useRoute()
const isWorkspace = computed(() => Boolean(route.meta.workspace))
const isAdmin = computed(() => Boolean(route.meta.admin))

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
    <GlobalHeader v-if="!isWorkspace" />
    <main
      class="app-main"
      :class="{
        'app-main--workspace': isWorkspace,
        'app-main--no-route-fade': !routeTransitionEnabled,
      }"
    >
      <router-view v-slot="{ Component }">
        <Transition name="route-fade" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </router-view>
    </main>
    <GlobalFooter v-if="!isWorkspace && !isAdmin" />
  </div>
</template>

<style scoped>
.app-shell {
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

.route-fade-enter-active,
.route-fade-leave-active {
  transition: opacity var(--cl-duration-fast) var(--cl-ease);
}

.route-fade-enter-from,
.route-fade-leave-to {
  opacity: 0;
}

/* 工作台相关切换保持瞬时：压到 0ms，避免动态切换 Transition 的 css 属性触发 vnode 链断裂 */
.app-main--no-route-fade :deep(.route-fade-enter-active),
.app-main--no-route-fade :deep(.route-fade-leave-active) {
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