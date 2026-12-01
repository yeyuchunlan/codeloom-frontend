<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'

const route = useRoute()
const isWorkspace = computed(() => Boolean(route.meta.workspace))
const isAdmin = computed(() => Boolean(route.meta.admin))
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--workspace': isWorkspace }">
    <GlobalHeader v-if="!isWorkspace" />
    <main class="app-main" :class="{ 'app-main--workspace': isWorkspace }">
      <router-view />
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
</style>