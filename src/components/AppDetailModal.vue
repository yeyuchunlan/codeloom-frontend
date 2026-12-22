<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, Trash2 } from 'lucide-vue-next'
import UserInfo from './UserInfo.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import { formatTime } from '@/utils/time'
import { formatCodeGenType } from '@/utils/codeGenTypes'

interface Props {
  open: boolean
  app?: API.AppVO
  showActions?: boolean
}

interface Emits {
  (e: 'update:open', value: boolean): void
  (e: 'edit'): void
  (e: 'delete'): void
}

const props = withDefaults(defineProps<Props>(), {
  showActions: false,
})

const emit = defineEmits<Emits>()

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
})

const handleEdit = () => {
  emit('edit')
}

const handleDelete = () => {
  emit('delete')
}
</script>

<template>
  <a-modal v-model:open="visible" title="应用详情" :footer="null" width="500px">
    <div class="app-detail-content">
      <div class="app-basic-info">
        <div class="info-item">
          <span class="info-label">创建者</span>
          <UserInfo :user="app?.user" size="small" />
        </div>
        <div class="info-item">
          <span class="info-label">生成类型</span>
          <SketchTag v-if="app?.codeGenType" variant="dashed" size="small">
            {{ formatCodeGenType(app.codeGenType) }}
          </SketchTag>
          <span v-else class="empty-value">未设置</span>
        </div>
        <div class="info-item">
          <span class="info-label">创建时间</span>
          <span>{{ formatTime(app?.createTime) }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">应用 ID</span>
          <span class="mono-value">{{ app?.id ?? '—' }}</span>
        </div>
      </div>

      <div v-if="showActions" class="app-actions">
        <SketchButton variant="primary" @click="handleEdit">
          修改
          <template #icon>
            <Pencil />
          </template>
        </SketchButton>
        <a-popconfirm
          title="确定要删除这个应用吗？"
          ok-text="确定"
          cancel-text="取消"
          @confirm="handleDelete"
        >
          <SketchButton variant="danger">
            删除
            <template #icon>
              <Trash2 />
            </template>
          </SketchButton>
        </a-popconfirm>
      </div>
    </div>
  </a-modal>
</template>

<style scoped>
.app-detail-content {
  padding-block: 4px;
}

.app-basic-info {
  margin-bottom: 24px;
}

.info-item {
  display: flex;
  min-height: 34px;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
}

.info-label {
  width: 84px;
  flex: none;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.empty-value {
  color: var(--cl-muted-strong);
}

.mono-value {
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.app-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  padding-top: 18px;
  border-top: 1px dashed var(--cl-border);
}
</style>