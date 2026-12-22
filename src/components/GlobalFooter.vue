<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner cl-container">
      <div class="site-footer__brand">
        <BrandLogo compact />
        <span>把想法做成应用。</span>
      </div>
      <div class="site-footer__meta">
        <span class="site-footer__descriptor">CodeLoom / AI Application Builder</span>
        <span>© {{ currentYear }} CodeLoom</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-top: 1px dashed var(--cl-border);
  background: var(--cl-bg);
}

.site-footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-block: 24px;
}

.site-footer__brand,
.site-footer__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.site-footer__brand :deep(.brand-logo__mark) {
  width: 24px;
  height: 24px;
}

@media (max-width: 768px) {
  .site-footer__inner {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .site-footer__meta {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }

  .site-footer__descriptor {
    display: none;
  }
}
</style>
