<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'

interface Props {
  content: string
  streaming?: boolean
}

const props = defineProps<Props>()

const md: MarkdownIt = new MarkdownIt({
  // 关闭原始 HTML：AI/历史消息里的标签按普通文本展示，避免 v-html 注入
  html: false,
  linkify: true,
  typographer: true,
})

type RenderRule = NonNullable<typeof md.renderer.rules.table_open>
const defaultTableOpen: RenderRule =
  md.renderer.rules.table_open ??
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
const defaultTableClose: RenderRule =
  md.renderer.rules.table_close ??
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
  `<div class="md-table-wrap">${defaultTableOpen(tokens, idx, options, env, self)}`
md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
  `${defaultTableClose(tokens, idx, options, env, self)}</div>`

const nonTextBlocks = new Set(['HR', 'TABLE', 'IMG', 'BR', 'VIDEO', 'IFRAME', 'INPUT', 'SVG'])

const container = ref<HTMLElement>()
const displayHtml = ref('')
let caret: HTMLSpanElement | null = null

const removeCaret = () => {
  caret?.remove()
  caret = null
}

const placeCaret = () => {
  removeCaret()
  if (!props.streaming || !container.value) return
  let node = container.value
  while (node.lastElementChild) {
    const last = node.lastElementChild as HTMLElement
    if (nonTextBlocks.has(last.tagName.toUpperCase())) break
    node = last
  }
  const span = document.createElement('span')
  span.className = 'markdown-caret'
  // 负延迟按当前时间取相位，避免每次重渲染都从 0 重播闪烁周期
  span.style.animationDelay = `-${(performance.now() % 1000) / 1000}s`
  node.appendChild(span)
  caret = span
}

const render = () => {
  displayHtml.value = md.render(props.content)
  void nextTick(placeCaret)
}

// 流式期间由上游打字机统一节流，这里直接渲染，避免双定时器节奏错位
watch([() => props.content, () => props.streaming], render, { immediate: true })

onBeforeUnmount(removeCaret)
</script>

<template>
  <div ref="container" class="markdown-content" :class="{ 'is-streaming': streaming }" v-html="displayHtml"></div>
</template>

<style scoped>
.markdown-content {
  color: var(--cl-ink-strong);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.72;
  overflow-wrap: anywhere;
}

.markdown-content :deep(.markdown-caret) {
  display: inline-block;
  width: 2px;
  height: 1em;
  margin-left: 2px;
  background: var(--cl-ink);
  vertical-align: text-bottom;
  animation: markdown-caret-blink 1s steps(2, start) infinite;
}

@keyframes markdown-caret-blink {
  to {
    visibility: hidden;
  }
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin: 1.45em 0 0.5em;
  color: var(--cl-ink);
  font-weight: 700;
  line-height: 1.3;
}

.markdown-content :deep(h1) {
  padding-bottom: 0.3em;
  border-bottom: 1px solid var(--cl-border);
  font-size: 1.4em;
}

.markdown-content :deep(h2) {
  padding-bottom: 0.25em;
  border-bottom: 1px dashed var(--cl-border);
  font-size: 1.25em;
}

.markdown-content :deep(h3) {
  font-size: 1.1em;
}

.markdown-content :deep(p) {
  margin: 0.74em 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0.74em 0;
  padding-left: 1.45em;
}

.markdown-content :deep(li) {
  margin: 0.26em 0;
}

.markdown-content :deep(blockquote) {
  margin: 1em 0;
  padding: 0.55em 0.9em;
  border-left: 2px dashed var(--cl-border-strong);
  background: var(--cl-subtle);
  color: var(--cl-muted-strong);
  font-weight: 400;
}

.markdown-content :deep(code) {
  padding: 0.16em 0.36em;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-xs);
  background: var(--cl-subtle);
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: 0.88em;
}

.markdown-content :deep(pre) {
  margin: 0.9em 0;
  padding: 0.9em;
  overflow-x: auto;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface-code);
  scrollbar-color: var(--cl-border-strong) transparent;
  scrollbar-width: thin;
}

.markdown-content :deep(pre code) {
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 0.86em;
  line-height: 1.55;
}

.markdown-content :deep(.md-table-wrap) {
  margin: 0.9em 0;
  overflow-x: auto;
  scrollbar-color: var(--cl-border-strong) transparent;
  scrollbar-width: thin;
}

.markdown-content :deep(table) {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  font-size: 0.9em;
}

.markdown-content :deep(table th),
.markdown-content :deep(table td) {
  padding: 0.48em 0.7em;
  border: 1px solid var(--cl-border);
  text-align: left;
}

.markdown-content :deep(table th) {
  background: var(--cl-subtle);
  font-weight: 700;
}

.markdown-content :deep(a) {
  color: var(--cl-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.markdown-content :deep(a:hover) {
  text-decoration-style: dashed;
}

.markdown-content :deep(img) {
  max-width: 100%;
  height: auto;
  margin: 0.5em 0;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
}

.markdown-content :deep(hr) {
  margin: 1.4em 0;
  border: 0;
  border-top: 1px dashed var(--cl-border);
}
</style>
