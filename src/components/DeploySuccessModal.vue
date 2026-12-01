<script setup lang="ts">
import { computed } from 'vue'
import { message } from 'ant-design-vue'
import { Copy } from 'lucide-vue-next'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchInput from '@/components/ui/SketchInput.vue'

interface Props {
  open: boolean
  deployUrl: string
}

interface Emits {
  (e: 'update:open', value: boolean): void
  (e: 'open-site'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
})

const handleCopyUrl = async () => {
  try {
    await navigator.clipboard.writeText(props.deployUrl)
    message.success('链接已复制到剪贴板')
  } catch (error) {
    console.error('复制失败：', error)
    message.error('复制失败')
  }
}

const handleOpenSite = () => {
  emit('open-site')
}

const handleClose = () => {
  visible.value = false
}
</script>

<template>
  <a-modal v-model:open="visible" title="部署成功" :footer="null" width="560px">
    <div class="deploy-success">
      <div class="success-art" aria-hidden="true">
        <svg viewBox="0 0 160 120" fill="none">
          <path
            d="M32 23c36-3 71-2 98 1 2 23 2 50 0 71-34 3-66 3-98 .6-2-25-2-50 0-72.6Z"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path d="M32 40c33-2 64-1 98 0M45 32h.2m9 0h.2m9 0h.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          <path d="m62 70 12 13 28-31" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M110 100c8-10 17-11 25-4M48 100c6-8 12-10 19-6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 4" />
          <path d="m133 32 2.2 5.8 6.2.8-4.8 4 .4 6.2-5.3-3.2-5.7 1.4 1.8-6-3.5-5.2 6.3.8Z" fill="currentColor" />
        </svg>
      </div>
      <span class="success-kicker">Deploy / Complete</span>
      <h3>网站部署成功</h3>
      <p>你的网站已经成功部署，可以通过以下链接访问：</p>
      <div class="deploy-url">
        <SketchInput :value="deployUrl" readonly aria-label="部署后的网站地址">
          <template #suffix>
            <SketchButton
              variant="ghost"
              size="small"
              icon-only
              aria-label="复制部署链接"
              @click="handleCopyUrl"
            >
              <template #icon>
                <Copy />
              </template>
            </SketchButton>
          </template>
        </SketchInput>
      </div>
      <div class="deploy-actions">
        <SketchButton variant="primary" @click="handleOpenSite">访问网站</SketchButton>
        <SketchButton variant="secondary" @click="handleClose">关闭</SketchButton>
      </div>
    </div>
  </a-modal>
</template>

<style scoped>
.deploy-success {
  padding: 8px 4px 4px;
  text-align: center;
}

.success-art {
  width: 160px;
  margin: 0 auto 8px;
  color: var(--cl-border-strong);
}

.success-art svg {
  width: 100%;
  height: auto;
}

.success-kicker {
  color: var(--cl-muted);
  font-family: var(--cl-font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.deploy-success h3 {
  margin: 6px 0 10px;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.deploy-success p {
  margin: 0 0 22px;
  color: var(--cl-muted-strong);
  font-size: 13px;
}

.deploy-url {
  margin-bottom: 22px;
}

.deploy-url :deep(.sketch-input__suffix) {
  padding-right: 2px;
}

.deploy-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 9px;
}
</style>