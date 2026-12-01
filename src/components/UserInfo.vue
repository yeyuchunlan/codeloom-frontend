<script setup lang="ts">
import SketchAvatar from '@/components/ui/SketchAvatar.vue'

interface Props {
  user?: API.UserVO
  size?: number | 'small' | 'default' | 'large'
  showName?: boolean
}

withDefaults(defineProps<Props>(), {
  size: 'default',
  showName: true,
})
</script>

<template>
  <div class="user-info">
    <SketchAvatar
      :src="user?.userAvatar"
      :name="user?.userName"
      :size="size"
    />
    <span v-if="showName" class="user-name">{{ user?.userName || '未知用户' }}</span>
  </div>
</template>

<style scoped>
.user-info {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.user-name {
  overflow: hidden;
  color: var(--cl-ink);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>