<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { ChevronRight, FileText, Folder } from 'lucide-vue-next'
import { getFileTree } from '@/api/appFileController'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'

interface FileNode {
  name: string
  path: string
  type: 'dir' | 'file'
  children?: FileNode[]
}

interface TreeRow {
  node: FileNode
  depth: number
}

const props = defineProps<{
  appId: string | number
}>()

const emit = defineEmits<{
  (event: 'open', path: string): void
}>()

const nodes = ref<FileNode[]>([])
const loading = ref(false)
const loaded = ref(false)
const collapsedDirs = ref<Set<string>>(new Set())
const activePath = ref('')
const focusedPath = ref('')
const listRef = ref<HTMLElement>()
let loadToken = 0

const rows = computed<TreeRow[]>(() => {
  const out: TreeRow[] = []
  const walk = (list: FileNode[], depth: number) => {
    for (const node of list) {
      out.push({ node, depth })
      if (node.type === 'dir' && !collapsedDirs.value.has(node.path) && node.children?.length) {
        walk(node.children, depth + 1)
      }
    }
  }
  walk(nodes.value, 0)
  return out
})

const sortNodes = (list: FileNode[]) => {
  list.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'dir' ? -1 : 1
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  })
}

const load = async (force = false) => {
  // 父组件挂载时 appId 可能尚未就绪，空值直接跳过，避免无意义报错
  if (!props.appId) return
  if (loading.value) return
  if (loaded.value && !force) return
  const token = ++loadToken
  loading.value = true
  try {
    const res = await getFileTree({ appId: props.appId as unknown as number })
    if (token !== loadToken) return
    if (res.data.code !== 0) {
      message.error(res.data.message || '加载文件列表失败')
      return
    }
    nodes.value = (res.data.data || []) as unknown as FileNode[]
    loaded.value = true
  } catch (error) {
    if (token === loadToken) {
      console.error('加载文件列表失败：', error)
      message.error('加载文件列表失败')
    }
  } finally {
    if (token === loadToken) {
      loading.value = false
    }
  }
}

const insertPath = (path: string) => {
  const segments = path.split('/').filter(Boolean)
  if (segments.length === 0) return
  let list = nodes.value
  let prefix = ''
  segments.forEach((segment, index) => {
    prefix = prefix ? `${prefix}/${segment}` : segment
    const isFile = index === segments.length - 1
    let node = list.find((item) => item.name === segment)
    if (!node) {
      node = {
        name: segment,
        path: prefix,
        type: isFile ? 'file' : 'dir',
        children: isFile ? undefined : [],
      }
      list.push(node)
      sortNodes(list)
    }
    if (!isFile) {
      node.type = 'dir'
      node.children = node.children || []
      list = node.children
    }
  })
}

const removePath = (path: string) => {
  const remove = (list: FileNode[]): FileNode[] =>
    list
      .filter((node) => node.path !== path)
      .map((node) => (node.children ? { ...node, children: remove(node.children) } : node))
  nodes.value = remove(nodes.value)
  if (activePath.value === path) {
    activePath.value = ''
  }
}

const expandPath = (path: string) => {
  const parts = path.split('/').filter(Boolean)
  const dirs = new Set(collapsedDirs.value)
  let prefix = ''
  parts.forEach((segment, index) => {
    prefix = prefix ? `${prefix}/${segment}` : segment
    if (index < parts.length - 1) {
      dirs.delete(prefix)
    }
  })
  dirs.delete(path)
  collapsedDirs.value = dirs
}

const setActivePath = (path: string) => {
  activePath.value = path
}

const tabbablePath = computed(() => {
  const paths = rows.value.map((row) => row.node.path)
  if (focusedPath.value && paths.includes(focusedPath.value)) return focusedPath.value
  if (activePath.value && paths.includes(activePath.value)) return activePath.value
  return paths[0] || ''
})

watch(activePath, (path) => {
  if (path) focusedPath.value = path
})

const focusRowAt = (index: number) => {
  const items = listRef.value?.querySelectorAll<HTMLElement>('.file-tree__row')
  if (!items || items.length === 0) return
  items[Math.max(0, Math.min(index, items.length - 1))]?.focus()
}

const onRowKeydown = (event: KeyboardEvent, index: number, node: FileNode) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    onRowClick(node)
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    focusRowAt(index + 1)
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    focusRowAt(index - 1)
    return
  }
  if (event.key === 'ArrowRight') {
    if (node.type !== 'dir') return
    event.preventDefault()
    if (collapsedDirs.value.has(node.path)) {
      toggleDir(node)
    } else if (node.children?.length) {
      focusRowAt(index + 1)
    }
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    if (node.type === 'dir' && !collapsedDirs.value.has(node.path)) {
      toggleDir(node)
      return
    }
    const parentPath = node.path.includes('/') ? node.path.slice(0, node.path.lastIndexOf('/')) : ''
    if (!parentPath) return
    const items = listRef.value?.querySelectorAll<HTMLElement>('.file-tree__row') || []
    const parentIndex = Array.from(items).findIndex((el) => el.dataset.path === parentPath)
    if (parentIndex >= 0) focusRowAt(parentIndex)
  }
}

const toggleDir = (node: FileNode) => {
  const dirs = new Set(collapsedDirs.value)
  if (dirs.has(node.path)) {
    dirs.delete(node.path)
  } else {
    dirs.add(node.path)
  }
  collapsedDirs.value = dirs
}

const onRowClick = (node: FileNode) => {
  if (node.type === 'dir') {
    toggleDir(node)
    return
  }
  activePath.value = node.path
  emit('open', node.path)
}

defineExpose({ load, insertPath, removePath, expandPath, setActivePath })
</script>

<template>
  <div class="file-tree">
    <div v-if="loading" class="file-tree__hint cl-loading-inline">
      <SketchSpinner :size="12" label="正在加载文件" />
      正在加载文件
    </div>
    <div v-else-if="rows.length === 0" class="file-tree__hint">暂无文件</div>
    <ul v-else ref="listRef" class="file-tree__list cl-scroll" role="tree" aria-label="项目文件">
      <li
        v-for="(row, index) in rows"
        :key="row.node.path"
        class="file-tree__row"
        role="treeitem"
        :tabindex="row.node.path === tabbablePath ? 0 : -1"
        :data-path="row.node.path"
        :aria-selected="row.node.path === activePath"
        :aria-expanded="
          row.node.type === 'dir' ? !collapsedDirs.has(row.node.path) : undefined
        "
        :class="{
          'file-tree__row--active': row.node.path === activePath,
          'file-tree__row--dir': row.node.type === 'dir',
        }"
        :style="{ paddingLeft: `${8 + row.depth * 12}px` }"
        @click="onRowClick(row.node)"
        @focus="focusedPath = row.node.path"
        @keydown="onRowKeydown($event, index, row.node)"
      >
        <ChevronRight
          v-if="row.node.type === 'dir'"
          class="file-tree__chevron"
          :class="{ 'file-tree__chevron--open': !collapsedDirs.has(row.node.path) }"
        />
        <component :is="row.node.type === 'dir' ? Folder : FileText" class="file-tree__icon" />
        <span class="file-tree__name">{{ row.node.name }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.file-tree {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-right: 1px dashed var(--cl-border);
  background: var(--cl-surface-muted);
}

.file-tree__hint {
  padding: 12px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.file-tree__list {
  min-height: 0;
  flex: 1;
  margin: 0;
  padding: 6px 0;
  overflow: auto;
  list-style: none;
}

.file-tree__row {
  display: flex;
  align-items: center;
  gap: 5px;
  padding-block: 4px;
  padding-right: 8px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.file-tree__row:hover {
  background: var(--cl-subtle);
  color: var(--cl-ink);
}

.file-tree__row:focus-visible {
  outline-offset: -2px;
}

.file-tree__row--active {
  background: var(--cl-subtle);
  color: var(--cl-ink);
  font-weight: 600;
}

.file-tree__chevron {
  width: 12px;
  height: 12px;
  flex: none;
  transition: transform var(--cl-duration-fast) var(--cl-ease);
}

.file-tree__chevron--open {
  transform: rotate(90deg);
}

.file-tree__icon {
  width: 13px;
  height: 13px;
  flex: none;
  stroke-width: 1.6;
}

.file-tree__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .file-tree__row {
    min-height: 36px;
    padding-block: 8px;
  }
}
</style>
