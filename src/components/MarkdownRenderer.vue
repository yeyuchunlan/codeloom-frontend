<template>
  <div class="markdown-content" :class="{ 'is-streaming': streaming }" v-html="renderedMarkdown"></div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import MarkdownIt from 'markdown-it'

interface Props {
  content: string
  // 流式输出中：显示尾部光标
  streaming?: boolean
}

const props = defineProps<Props>()

const md: MarkdownIt = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
})

const nonTextBlocks = new Set(['HR', 'TABLE', 'IMG', 'BR', 'VIDEO', 'IFRAME', 'INPUT', 'SVG'])

const findCaretTarget = (root: HTMLElement) => {
  let node = root
  while (node.lastElementChild) {
    const last = node.lastElementChild as HTMLElement
    if (nonTextBlocks.has(last.tagName.toUpperCase())) return node
    node = last
  }
  return node
}

const renderedMarkdown = computed(() => {
  const html = md.render(props.content)
  if (!props.streaming) return html
  const holder = document.createElement('div')
  holder.innerHTML = html
  const caret = document.createElement('span')
  caret.className = 'markdown-caret'
  findCaretTarget(holder).appendChild(caret)
  return holder.innerHTML
})
</script>

<style scoped>
.markdown-content {
  color: var(--cl-ink);
  font-size: 14px;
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
  background: #f5f3ed;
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

.markdown-content :deep(table) {
  width: 100%;
  margin: 0.9em 0;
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