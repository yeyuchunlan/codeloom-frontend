<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowRight,
  ArrowUp,
  PanelsTopLeft,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser'
import { addApp, listMyAppVoByPage, listGoodAppVoByPage } from '@/api/appController'
import { getDeployUrl, getStaticPreviewUrl } from '@/config/env'
import AppCard from '@/components/AppCard.vue'
import HeroDoodle from '@/components/illustrations/HeroDoodle.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchFrame from '@/components/ui/SketchFrame.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const router = useRouter()
const loginUserStore = useLoginUserStore()

const userPrompt = ref('')
const creating = ref(false)
const myAppsLoading = ref(false)
const featuredLoading = ref(false)

const myApps = ref<API.AppVO[]>([])
const myAppsError = ref(false)
const myAppsPage = reactive({
  current: 1,
  pageSize: 6,
  total: 0,
})

const featuredApps = ref<API.AppVO[]>([])
const featuredError = ref(false)
const featuredAppsPage = reactive({
  current: 1,
  pageSize: 6,
  total: 0,
})

const quickPrompts = [
  {
    label: '个人博客',
    prompt:
      '创建一个现代化的个人博客网站，包含文章列表、详情页、分类标签、搜索功能、评论系统和个人简介页面。采用简洁的设计风格，支持响应式布局，文章支持Markdown格式，首页展示最新文章和热门推荐。',
  },
  {
    label: '企业官网',
    prompt:
      '设计一个专业的企业官网，包含公司介绍、产品服务展示、新闻资讯、联系我们等页面。采用商务风格的设计，包含轮播图、产品展示卡片、团队介绍、客户案例展示，支持多语言切换和在线客服功能。',
  },
  {
    label: '在线商城',
    prompt:
      '构建一个功能完整的在线商城，包含商品展示、购物车、用户注册登录、订单管理、支付结算等功能。设计现代化的商品卡片布局，支持商品搜索筛选、用户评价、优惠券系统和会员积分功能。',
  },
  {
    label: '作品集',
    prompt:
      '制作一个精美的作品展示网站，适合设计师、摄影师、艺术家等创作者。包含作品画廊、项目详情页、个人简历、联系方式等模块。采用瀑布流或网格布局展示作品，支持图片放大预览和作品分类筛选。',
  },
]

const isLoggedIn = computed(() => Boolean(loginUserStore.loginUser.id))
const PROMPT_DRAFT_KEY = 'codeloom:home-prompt-draft'
const COMPOSER_AUTO_SIZE = { minRows: 4, maxRows: 8 }

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const scrollToSection = (id: string) =>
  nextTick(() => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  })

const setPrompt = async (prompt: string) => {
  userPrompt.value = prompt
  await nextTick()
  const input = document.getElementById('app-prompt')
  if (!(input instanceof HTMLTextAreaElement)) return
  input.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
  input.focus({ preventScroll: true })
}

const createApp = async () => {
  if (!userPrompt.value.trim()) {
    message.warning('请输入应用描述')
    return
  }

  if (!loginUserStore.loginUser.id) {
    message.warning('请先登录')
    sessionStorage.setItem(PROMPT_DRAFT_KEY, userPrompt.value)
    await router.push({ path: '/user/login', query: { redirect: '/' } })
    return
  }

  creating.value = true
  try {
    const res = await addApp({
      initPrompt: userPrompt.value.trim(),
    })

    if (res.data.code === 0 && res.data.data) {
      message.success('应用创建成功')
      const appId = String(res.data.data)
      await router.push(`/app/chat/${appId}`)
    } else {
      message.error('创建失败：' + res.data.message)
    }
  } catch (error) {
    console.error('创建应用失败：', error)
    message.error('创建失败，请重试')
  } finally {
    creating.value = false
  }
}

const loadMyApps = async () => {
  if (!loginUserStore.loginUser.id) {
    return
  }

  myAppsLoading.value = true
  myAppsError.value = false
  try {
    const res = await listMyAppVoByPage({
      pageNum: myAppsPage.current,
      pageSize: myAppsPage.pageSize,
      sortField: 'createTime',
      sortOrder: 'desc',
    })

    if (res.data.code === 0 && res.data.data) {
      myApps.value = res.data.data.records || []
      myAppsPage.total = Number(res.data.data.totalRow) || 0
    } else {
      myAppsError.value = true
    }
  } catch (error) {
    console.error('加载我的应用失败：', error)
    myAppsError.value = true
  } finally {
    myAppsLoading.value = false
  }
}

const loadFeaturedApps = async () => {
  featuredLoading.value = true
  featuredError.value = false
  try {
    const res = await listGoodAppVoByPage({
      pageNum: featuredAppsPage.current,
      pageSize: featuredAppsPage.pageSize,
      sortField: 'createTime',
      sortOrder: 'desc',
    })

    if (res.data.code === 0 && res.data.data) {
      featuredApps.value = res.data.data.records || []
      featuredAppsPage.total = Number(res.data.data.totalRow) || 0
    } else {
      featuredError.value = true
    }
  } catch (error) {
    console.error('加载精选应用失败：', error)
    featuredError.value = true
  } finally {
    featuredLoading.value = false
  }
}

const onMyAppsPageChange = async (page: number) => {
  myAppsPage.current = page
  await loadMyApps()
  scrollToSection('my-apps-title')
}

const onFeaturedPageChange = async (page: number) => {
  featuredAppsPage.current = page
  await loadFeaturedApps()
  scrollToSection('featured-title')
}

const viewChat = (appId: string | number | undefined) => {
  if (appId) {
    router.push(`/app/chat/${appId}?view=1`)
  }
}

const viewWork = (app: API.AppVO) => {
  if (app.deployKey) {
    window.open(getDeployUrl(app.deployKey), '_blank', 'noopener,noreferrer')
    return
  }
  // 精选应用未部署时退回静态预览（与生成页预览同一来源）
  if (app.id && app.codeGenType) {
    window.open(
      getStaticPreviewUrl(app.codeGenType, String(app.id)),
      '_blank',
      'noopener,noreferrer',
    )
  }
}

const goToLogin = () => {
  router.push({ path: '/user/login', query: { redirect: '/' } })
}

onMounted(() => {
  const draft = sessionStorage.getItem(PROMPT_DRAFT_KEY)
  if (draft) {
    userPrompt.value = draft
    sessionStorage.removeItem(PROMPT_DRAFT_KEY)
  }
  loadMyApps()
  loadFeaturedApps()
})
</script>

<template>
  <div id="homePage">
    <section class="hero-section">
      <div class="hero-grid cl-container">
        <div class="hero-copy">
          <div class="cl-eyebrow">
            <span class="eyebrow-mark" aria-hidden="true"></span>
            AI Application Builder / 01
          </div>
          <h1 class="hero-title">
            <span>把一句话，</span>
            <span>做成<span class="cl-hand-underline hero-title__accent">一个应用。</span></span>
          </h1>
          <p class="hero-description">
            描述你的想法，AI 会生成完整页面、逐步完善细节，并把它变成可以预览和部署的网站。
          </p>
          <div class="hero-annotation" aria-hidden="true">
            <svg viewBox="0 0 124 30" fill="none">
              <path d="M3 24C28 9 53 19 76 13c16-4 31-7 44-3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
              <path d="m113 5 3.5 5.5-6.2 1.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>从想法直接开始</span>
          </div>
        </div>

        <div class="hero-art">
          <HeroDoodle />
          <span class="hero-art__caption">Idea 001 / Ready to build</span>
        </div>
      </div>
    </section>

    <section id="create" class="composer-section cl-container" aria-labelledby="composer-title">
      <SketchFrame :inset="1" class="composer-frame">
        <div class="composer">
          <div class="composer__top">
            <label id="composer-title" for="app-prompt" class="composer__label">
              <Sparkles aria-hidden="true" />
              描述你想创建的应用
            </label>
            <span class="composer__hint">Keep it simple, start with an idea.</span>
          </div>

          <SketchTextarea
            id="app-prompt"
            v-model:value="userPrompt"
            :rows="4"
            :maxlength="1000"
            :auto-size="COMPOSER_AUTO_SIZE"
            resize="none"
            placeholder="例如：创建一个简洁的个人博客网站，包含文章列表、详情页和关于我……"
            class="composer__textarea"
            aria-label="描述你想创建的应用"
          />

          <div class="composer__bottom">
            <span class="composer__status">
              <span class="status-dot" aria-hidden="true"></span>
              AI 已准备就绪
            </span>
            <div class="composer__actions">
              <span class="composer__count" aria-hidden="true">{{ userPrompt.length }}/1000</span>
              <SketchButton
                variant="primary"
                size="large"
                icon-only
                :loading="creating"
                aria-label="创建应用"
                title="创建应用"
                @click="createApp"
              >
                <template #icon>
                  <ArrowUp />
                </template>
              </SketchButton>
            </div>
          </div>
        </div>
      </SketchFrame>

      <div class="quick-row">
        <span class="quick-row__label">快速开始</span>
        <div class="quick-row__items" aria-label="快捷提示词">
          <button
            v-for="item in quickPrompts"
            :key="item.label"
            type="button"
            class="quick-chip"
            @click="setPrompt(item.prompt)"
          >
            {{ item.label }}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>

    <section class="capabilities cl-container" aria-label="平台能力">
      <div class="capability">
        <Sparkles aria-hidden="true" />
        <div>
          <strong>AI 智能生成</strong>
          <span>从一句描述到完整应用</span>
        </div>
      </div>
      <div class="capability">
        <PanelsTopLeft aria-hidden="true" />
        <div>
          <strong>实时预览</strong>
          <span>生成过程随时可见</span>
        </div>
      </div>
      <div class="capability">
        <Rocket aria-hidden="true" />
        <div>
          <strong>一键部署</strong>
          <span>完成后直接分享链接</span>
        </div>
      </div>
      <div class="capability">
        <ShieldCheck aria-hidden="true" />
        <div>
          <strong>数据归你</strong>
          <span>项目与对话安全保存</span>
        </div>
      </div>
    </section>

    <section class="content-section cl-container" aria-labelledby="my-apps-title">
      <header class="section-heading">
        <div>
          <span class="cl-eyebrow">Your apps / 02</span>
          <h2 id="my-apps-title" class="section-title">我的应用</h2>
        </div>
        <span class="section-count">
          {{ isLoggedIn ? `${myAppsPage.total} 个应用` : '登录后同步' }}
        </span>
      </header>

      <div v-if="myAppsLoading" class="app-grid" aria-label="正在加载我的应用">
        <div v-for="index in 3" :key="index" class="project-skeleton">
          <span class="project-skeleton__preview" />
          <span class="project-skeleton__line" />
          <span class="project-skeleton__line project-skeleton__line--short" />
        </div>
      </div>
      <div v-else-if="!myAppsError && myApps.length" class="app-grid">
        <AppCard
          v-for="app in myApps"
          :key="app.id"
          :app="app"
          @view-chat="viewChat"
          @view-work="viewWork"
        />
      </div>
      <SketchEmptyState
        v-else-if="myAppsError"
        title="我的应用加载失败"
        description="网络或服务异常，请稍后重试。"
      >
        <template #actions>
          <SketchButton variant="secondary" @click="loadMyApps">重新加载</SketchButton>
        </template>
      </SketchEmptyState>
      <SketchEmptyState
        v-else-if="!isLoggedIn"
        title="登录后查看你的应用"
        description="每个应用都会保存在你的工作台，登录后即可继续生成或部署。"
      >
        <template #actions>
          <SketchButton variant="primary" @click="goToLogin">
            登录工作台
            <template #icon>
              <ArrowRight />
            </template>
          </SketchButton>
        </template>
      </SketchEmptyState>
      <SketchEmptyState
        v-else
        title="还没有应用"
        description="在上方描述一个想法，让 CodeLoom 帮你做出第一版。"
      >
        <template #actions>
          <SketchButton variant="secondary" @click="setPrompt(quickPrompts[0].prompt)">
            试试个人博客
          </SketchButton>
        </template>
      </SketchEmptyState>

      <div v-if="myAppsPage.total > myAppsPage.pageSize" class="pagination-wrap">
        <a-pagination
          :current="myAppsPage.current"
          :page-size="myAppsPage.pageSize"
          :total="myAppsPage.total"
          :show-size-changer="false"
          :show-total="(total: number) => `共 ${total} 个应用`"
          @change="onMyAppsPageChange"
        />
      </div>
    </section>

    <section class="featured-section" aria-labelledby="featured-title">
      <div class="cl-container">
        <header class="section-heading">
          <div>
            <span class="cl-eyebrow">Built with CodeLoom / 03</span>
            <h2 id="featured-title" class="section-title">精选案例</h2>
          </div>
          <span class="section-count">真实生成 / 可预览</span>
        </header>

        <div v-if="featuredLoading" class="app-grid" aria-label="正在加载精选案例">
          <div v-for="index in 3" :key="index" class="project-skeleton">
            <span class="project-skeleton__preview" />
            <span class="project-skeleton__line" />
            <span class="project-skeleton__line project-skeleton__line--short" />
          </div>
        </div>
        <div v-else-if="!featuredError && featuredApps.length" class="app-grid">
          <AppCard
            v-for="app in featuredApps"
            :key="app.id"
            :app="app"
            :featured="true"
            @view-chat="viewChat"
            @view-work="viewWork"
          />
        </div>
        <SketchEmptyState
          v-else-if="featuredError"
          title="精选案例加载失败"
          description="网络或服务异常，请稍后重试。"
          compact
        >
          <template #actions>
            <SketchButton variant="secondary" @click="loadFeaturedApps">重新加载</SketchButton>
          </template>
        </SketchEmptyState>
        <SketchEmptyState
          v-else
          title="精选案例正在整理中"
          description="先去我的应用里看看，或者创建第一个属于你的案例。"
          compact
        />

        <div
          v-if="featuredAppsPage.total > featuredAppsPage.pageSize"
          class="pagination-wrap"
        >
          <a-pagination
            :current="featuredAppsPage.current"
            :page-size="featuredAppsPage.pageSize"
            :total="featuredAppsPage.total"
            :show-size-changer="false"
            :show-total="(total: number) => `共 ${total} 个案例`"
            @change="onFeaturedPageChange"
          />
        </div>
      </div>
    </section>

    <section class="closing-note cl-container" aria-label="结束语">
      <span aria-hidden="true"></span>
      <p>想法不需要完美，先做出第一版。</p>
      <span aria-hidden="true"></span>
    </section>
  </div>
</template>

<style scoped>
#homePage {
  min-height: 100vh;
  background: var(--cl-bg);
}

#my-apps-title,
#featured-title {
  scroll-margin-top: 90px;
}

@media (min-width: 769px) and (max-width: 900px) {
  #my-apps-title,
  #featured-title {
    scroll-margin-top: 132px;
  }
}

.hero-section {
  padding: clamp(56px, 8vw, 104px) 0 clamp(40px, 6vw, 72px);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(380px, 0.92fr);
  align-items: center;
  gap: clamp(24px, 5vw, 72px);
}

.eyebrow-mark {
  width: 22px;
  height: 1px;
  background: var(--cl-ink);
}

.hero-title {
  max-width: 780px;
  margin-bottom: 24px;
  font-size: clamp(52px, 6.9vw, 92px);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 0.98;
}

.hero-title > span {
  display: block;
}

.hero-title__accent {
  position: relative;
  font-style: normal;
  z-index: 0;
}

.hero-title__accent::after {
  z-index: -1;
  bottom: -0.22em;
  height: 0.22em;
  opacity: 0.85;
}

.hero-description {
  max-width: 570px;
  margin-bottom: 0;
  color: var(--cl-muted-strong);
  font-size: clamp(15px, 1.5vw, 18px);
  line-height: 1.75;
}

.hero-annotation {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 24px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.hero-annotation svg {
  width: 94px;
  height: 26px;
  overflow: visible;
}

.hero-art {
  position: relative;
  min-width: 0;
}

.hero-art :deep(.hero-doodle) {
  transform: rotate(1.2deg);
}

.hero-art__caption {
  display: block;
  margin-top: -12px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.08em;
  text-align: right;
  text-transform: uppercase;
}

.composer-section {
  position: relative;
  z-index: 2;
  scroll-margin-top: 90px;
}

@media (min-width: 769px) and (max-width: 900px) {
  .composer-section {
    scroll-margin-top: 132px;
  }
}

.composer-frame {
  color: var(--cl-ink);
  box-shadow: 7px 8px 0 rgba(34, 34, 34, 0.06);
}

.composer-frame :deep(.sketch-frame__content) {
  border-radius: var(--cl-radius-sm);
}

.composer {
  padding: clamp(18px, 3vw, 30px);
}

.composer__top,
.composer__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.composer__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.composer__count {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  font-variant-numeric: tabular-nums;
}

.composer__top {
  margin-bottom: 11px;
}

.composer__label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 700;
}

.composer__label svg {
  width: 15px;
  height: 15px;
  stroke-width: 1.8;
}

.composer__hint {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.03em;
}

.composer__textarea {
  border: 0;
  background: transparent;
  box-shadow: none;
}

.composer__textarea :deep(.sketch-textarea__control) {
  padding: 8px 2px;
  font-size: clamp(16px, 1.7vw, 19px);
  line-height: 1.6;
}

.composer__bottom {
  margin-top: 10px;
  padding-top: 14px;
  border-top: 1px dashed var(--cl-border);
}

.composer__status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cl-ink);
}

.quick-row {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  margin-top: 20px;
}

.quick-row__label {
  flex: none;
  padding-top: 9px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.quick-row__items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-chip {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-pill);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease);
}

.quick-chip:hover {
  border-color: var(--cl-ink);
  background: var(--cl-surface);
  color: var(--cl-ink);
}

.quick-chip svg {
  width: 13px;
  height: 13px;
  transition: transform var(--cl-duration-fast) var(--cl-ease);
}

.quick-chip:hover svg {
  transform: translateX(2px);
}

.capabilities {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  margin-top: clamp(48px, 7vw, 86px);
  padding-block: 24px;
  border-top: 1px dashed var(--cl-border);
  border-bottom: 1px dashed var(--cl-border);
}

.capability {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
  padding: 0 22px;
  border-right: 1px solid var(--cl-border);
}

.capability:first-child {
  padding-left: 0;
}

.capability:last-child {
  border-right: 0;
}

.capability > svg {
  width: 22px;
  height: 22px;
  flex: none;
  color: var(--cl-ink);
  stroke-width: 1.45;
}

.capability strong,
.capability span {
  display: block;
}

.capability strong {
  margin-bottom: 1px;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 700;
}

.capability span {
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-section {
  padding-block: clamp(64px, 9vw, 112px) clamp(48px, 7vw, 86px);
}

.featured-section {
  padding-block: clamp(56px, 8vw, 90px);
  border-top: 1px dashed var(--cl-border);
  border-bottom: 1px dashed var(--cl-border);
  background: var(--cl-surface-band);
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}

.section-heading .cl-eyebrow {
  margin-bottom: 8px;
}

.section-title {
  margin: 0;
  font-size: clamp(30px, 3.6vw, 44px);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.section-count {
  padding-bottom: 6px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.app-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  animation: grid-enter var(--cl-duration-fast) var(--cl-ease);
}

@keyframes grid-enter {
  from {
    opacity: 0;
  }
}

.project-skeleton {
  overflow: hidden;
  min-height: 300px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface);
}

.project-skeleton__preview,
.project-skeleton__line {
  position: relative;
  display: block;
  overflow: hidden;
  background: var(--cl-subtle);
}

.project-skeleton__preview::after,
.project-skeleton__line::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--cl-hover) 50%,
    transparent 100%
  );
  transform: translateX(-100%);
  animation: home-skeleton 1.2s ease-in-out infinite;
}

.project-skeleton__preview {
  aspect-ratio: 16 / 9;
  border-bottom: 1px solid var(--cl-border);
}

.project-skeleton__line {
  width: 63%;
  height: 12px;
  margin: 22px 18px 0;
  border-radius: var(--cl-radius-pill);
}

.project-skeleton__line--short {
  width: 38%;
  height: 8px;
  margin-top: 10px;
}

@keyframes home-skeleton {
  to {
    transform: translateX(100%);
  }
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 36px;
}

.closing-note {
  display: flex;
  align-items: center;
  gap: 18px;
  padding-block: 26px 40px;
  color: var(--cl-muted-strong);
}

.closing-note span {
  height: 1px;
  flex: 1;
  background: repeating-linear-gradient(
    90deg,
    var(--cl-border-strong) 0 4px,
    transparent 4px 8px
  );
}

.closing-note p {
  flex: none;
  margin: 0;
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.06em;
}

@media (max-width: 1180px) {
  .hero-grid {
    grid-template-columns: minmax(0, 1fr) minmax(330px, 0.75fr);
  }

  .app-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .capabilities {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 0;
  }

  .capability:nth-child(2) {
    border-right: 0;
  }

  .capability:nth-child(3) {
    padding-left: 0;
  }
}

@media (max-width: 900px) {
  .hero-section {
    padding-top: 54px;
  }

  .hero-grid {
    grid-template-columns: 1fr;
  }

  .hero-art {
    width: min(100%, 480px);
    margin-inline: auto;
  }

  .hero-title {
    font-size: clamp(48px, 12vw, 76px);
  }

  .quick-row {
    display: block;
  }

  .quick-row__label {
    display: block;
    padding-top: 0;
    margin-bottom: 8px;
  }
}

@media (max-width: 768px) {
  .hero-section {
    padding-top: 36px;
  }

  .hero-art {
    display: none;
  }

  .hero-title {
    font-size: clamp(38px, 11vw, 46px);
    line-height: 1.05;
  }

  .hero-annotation {
    margin-top: 18px;
  }

  .quick-row__items {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: none;
  }

  .quick-row__items::-webkit-scrollbar {
    display: none;
  }

  .quick-chip {
    flex: none;
  }

  .app-grid {
    grid-template-columns: 1fr;
  }

  .capabilities {
    grid-template-columns: 1fr;
  }

  .capability,
  .capability:nth-child(3) {
    padding: 0 0 0 12px;
    border-right: 0;
    border-left: 1px dashed var(--cl-border-strong);
  }

  .composer__hint,
  .composer__status {
    display: none;
  }

  .composer__top {
    margin-bottom: 7px;
  }

  .composer__textarea :deep(.sketch-textarea__control) {
    font-size: 16px;
  }

  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .section-count {
    padding-bottom: 0;
  }

  .hero-art__caption {
    text-align: center;
  }

  .quick-chip {
    min-height: 44px;
  }
}
</style>