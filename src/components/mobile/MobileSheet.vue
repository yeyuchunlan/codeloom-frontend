<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps<{
  open: boolean
  title?: string
}>()

const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
}>()

const close = () => {
  emit('update:open', false)
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.open) {
    close()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="m-sheet">
      <div v-if="open" class="m-sheet">
        <button
          type="button"
          class="m-sheet__scrim"
          aria-label="关闭"
          tabindex="-1"
          @click="close"
        ></button>
        <section
          class="m-sheet__panel"
          role="dialog"
          aria-modal="true"
          :aria-label="title || '操作面板'"
        >
          <span class="m-sheet__handle" aria-hidden="true"></span>
          <header v-if="title" class="m-sheet__header">
            <h2>{{ title }}</h2>
          </header>
          <div class="m-sheet__body">
            <slot />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.m-sheet {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.m-sheet__scrim {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  background: var(--cl-overlay);
  cursor: pointer;
}

.m-sheet__panel {
  position: relative;
  display: flex;
  max-height: 82dvh;
  flex-direction: column;
  padding: 8px 16px calc(14px + var(--cl-safe-bottom));
  border-radius: 20px 20px 0 0;
  background: var(--cl-surface);
  box-shadow: 0 -14px 44px rgba(34, 34, 34, 0.2);
}

.m-sheet__handle {
  width: 36px;
  height: 4px;
  flex: none;
  margin: 0 auto 6px;
  border-radius: var(--cl-radius-pill);
  background: var(--cl-border-strong);
}

.m-sheet__header {
  flex: none;
  padding: 4px 8px 10px;
  text-align: center;
}

.m-sheet__header h2 {
  margin: 0;
  overflow: hidden;
  color: var(--cl-ink);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-sheet__body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.m-sheet-enter-active,
.m-sheet-leave-active {
  transition: opacity 220ms var(--cl-ease);
}

.m-sheet-enter-active .m-sheet__panel,
.m-sheet-leave-active .m-sheet__panel {
  transition: transform 280ms var(--cl-ease-out);
}

.m-sheet-enter-from,
.m-sheet-leave-to {
  opacity: 0;
}

.m-sheet-enter-from .m-sheet__panel,
.m-sheet-leave-to .m-sheet__panel {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .m-sheet-enter-active,
  .m-sheet-leave-active,
  .m-sheet-enter-active .m-sheet__panel,
  .m-sheet-leave-active .m-sheet__panel {
    transition: none;
  }
}
</style>
