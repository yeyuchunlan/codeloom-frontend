<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  ImagePlus,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquarePlus,
  PanelsTopLeft,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser'
import { uploadChatImage } from '@/api/appChatController'
import { addApp, listMyAppVoByPage, listGoodAppVoByPage } from '@/api/appController'
import { userLogout } from '@/api/userController'
import { getDeployUrl, getStaticPreviewUrl } from '@/config/env'
import { saveInitialChatImages } from '@/utils/initialChatImages'
import { formatTime } from '@/utils/time'
import { useIsMobile } from '@/composables/useIsMobile'
import { CodeGenTypeEnum } from '@/utils/codeGenTypes'
import AppCard from '@/components/AppCard.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'
import HeroDoodle from '@/components/illustrations/HeroDoodle.vue'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchFrame from '@/components/ui/SketchFrame.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const router = useRouter()
const loginUserStore = useLoginUserStore()
const isMobile = useIsMobile()

const PROMPT_MAX_LENGTH = 5000
const MAX_HOME_IMAGES = 4
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const IMAGE_RULE_MESSAGE = '仅支持 jpg/png/webp，单张不超过 2MB，最多 4 张'

interface HomeImageDraft {
  file: File
  name: string
  previewUrl: string
}

const userPrompt = ref('')
const creating = ref(false)
const navOpen = ref(false)
const selectedImages = ref<HomeImageDraft[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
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
const featuredTotalPages = computed(() =>
  Math.ceil(featuredAppsPage.total / featuredAppsPage.pageSize),
)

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
const primaryApp = computed(() => myApps.value[0])
const secondaryApps = computed(() => myApps.value.slice(1, 4))
const formatAppType = (type?: string) => {
  if (type === CodeGenTypeEnum.VUE_PROJECT) return 'Vue 应用'
  if (type === CodeGenTypeEnum.MULTI_FILE) return '多页面'
  return '网页应用'
}
const PROMPT_DRAFT_KEY = 'codeloom:home-prompt-draft'
const COMPOSER_AUTO_SIZE = { minRows: 4, maxRows: 8 }
const MOBILE_COMPOSER_AUTO_SIZE = { minRows: 1, maxRows: 6 }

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

const addImageFiles = (files: File[]) => {
  const remaining = Math.max(0, MAX_HOME_IMAGES - selectedImages.value.length)
  const accepted = files
    .filter((file) => ALLOWED_IMAGE_TYPES.includes(file.type) && file.size <= 2 * 1024 * 1024)
    .slice(0, remaining)
  if (accepted.length < files.length) {
    message.warning(IMAGE_RULE_MESSAGE)
  }
  accepted.forEach((file) => {
    selectedImages.value.push({
      file,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
    })
  })
}

const onImageFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (files.length) addImageFiles(files)
  input.value = ''
}

const onPromptPaste = (event: ClipboardEvent) => {
  const clipboard = event.clipboardData
  const files = Array.from(clipboard?.files ?? []).filter((file) => file.type.startsWith('image/'))
  if (!files.length) return
  const text = clipboard?.getData('text/plain') ?? ''
  if (!text.trim()) {
    event.preventDefault()
  }
  addImageFiles(files)
}

const openImagePicker = () => {
  if (!loginUserStore.loginUser.id) {
    message.warning('请先登录后上传图片')
    return
  }
  if (creating.value || selectedImages.value.length >= MAX_HOME_IMAGES) return
  fileInput.value?.click()
}

const removeSelectedImage = (index: number) => {
  const image = selectedImages.value[index]
  if (!image) return
  URL.revokeObjectURL(image.previewUrl)
  selectedImages.value.splice(index, 1)
}

const cleanupSelectedImages = () => {
  selectedImages.value.forEach((image) => URL.revokeObjectURL(image.previewUrl))
  selectedImages.value = []
}

const uploadSelectedImages = async (appId: string) => {
  const urls: string[] = []
  let failed = 0
  for (const image of selectedImages.value) {
    try {
      const res = await uploadChatImage(appId, image.file)
      if (res.data.code === 0 && res.data.data) {
        urls.push(res.data.data)
      } else {
        failed++
      }
    } catch {
      failed++
    }
  }
  return { urls, failed }
}

const startNewChat = async () => {
  navOpen.value = false
  await nextTick()
  const input = document.getElementById('app-prompt')
  if (!(input instanceof HTMLTextAreaElement)) return
  input.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
  input.focus({ preventScroll: true })
}

const navTo = (path: string) => {
  navOpen.value = false
  void router.push(path)
}

const doLogout = async () => {
  try {
    const res = await userLogout()
    if (res.data.code === 0) {
      loginUserStore.setLoginUser({
        userName: '未登录',
      })
      message.success('退出登录成功')
      navOpen.value = false
      await router.push('/user/login')
    } else {
      message.error('退出登录失败：' + res.data.message)
    }
  } catch (error) {
    console.error('退出登录失败：', error)
    message.error('退出登录失败，请检查网络后重试')
  }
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
      const appId = String(res.data.data)
      const { urls, failed } = await uploadSelectedImages(appId)
      saveInitialChatImages(appId, urls)
      message.success('应用创建成功')
      if (failed > 0) {
        message.warning(
          failed === selectedImages.value.length
            ? '图片上传失败，已从文字开始生成'
            : '部分图片上传失败，已跳过失败图片',
        )
      }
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

const onMobileFeaturedPageChange = async (page: number) => {
  featuredAppsPage.current = page
  await loadFeaturedApps()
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

onUnmounted(cleanupSelectedImages)
</script>

<template>
  <div id="homePage">
    <template v-if="isMobile">
      <div class="m-home">
        <header class="m-home__bar">
          <button type="button" class="m-icon-btn" aria-label="打开导航" @click="navOpen = true">
            <Menu aria-hidden="true" />
          </button>
          <BrandLogo class="m-home__brand" />
          <RouterLink v-if="!isLoggedIn" to="/user/login" class="m-home__login"> 登录 </RouterLink>
          <button
            v-else
            type="button"
            class="m-home__account"
            aria-label="打开账户菜单"
            @click="navOpen = true"
          >
            <SketchAvatar
              :src="loginUserStore.loginUser.userAvatar"
              :name="loginUserStore.loginUser.userName || '用户'"
              :size="32"
            />
          </button>
        </header>

        <section class="m-home__screen" aria-label="创建应用">
          <div class="m-home__greeting">
            <p class="m-home__eyebrow">
              <span class="m-home__eyebrow-line" aria-hidden="true"></span>
              <span>AI Application Builder / 01</span>
            </p>
            <h1 class="m-home__title">
              <span>把一句话，</span>
              <span class="m-home__title-accent">
                做成一个应用。
                <svg viewBox="0 0 286 12" fill="none" aria-hidden="true">
                  <path
                    d="M3 8.2c54-3.1 99-3.2 141-1.8 48 1.6 94 1.1 139-1.7"
                    stroke="currentColor"
                    stroke-width="1.4"
                    stroke-linecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p class="m-home__sub">描述想法，AI 生成、预览并部署你的网站。</p>
          </div>

          <div class="m-home__composer">
            <div class="m-prompt" @paste="onPromptPaste">
              <div class="m-prompt__label">
                <Sparkles aria-hidden="true" />
                <span>描述你想创建的应用</span>
              </div>
              <div v-if="selectedImages.length" class="home-composer-images">
                <div
                  v-for="(image, index) in selectedImages"
                  :key="image.previewUrl"
                  class="home-composer-image"
                >
                  <img :src="image.previewUrl" :alt="image.name" />
                  <button
                    type="button"
                    class="home-composer-image__remove"
                    :aria-label="`移除 ${image.name}`"
                    @click="removeSelectedImage(index)"
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
              </div>
              <SketchTextarea
                id="app-prompt"
                v-model:value="userPrompt"
                :rows="1"
                :maxlength="PROMPT_MAX_LENGTH"
                :auto-size="MOBILE_COMPOSER_AUTO_SIZE"
                resize="none"
                placeholder="例如：一个安静的个人博客…"
                class="m-prompt__input"
                aria-label="描述你想创建的应用"
              />
              <div class="m-prompt__bar">
                <span class="m-prompt__count">{{ userPrompt.length }}/{{ PROMPT_MAX_LENGTH }}</span>
                <input
                  ref="fileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  class="home-composer-file-input"
                  @change="onImageFileChange"
                />
                <button
                  type="button"
                  class="m-prompt__attach"
                  aria-label="添加图片"
                  :title="`添加图片（jpg/png/webp，单张≤2MB，最多4张）`"
                  :disabled="creating || selectedImages.length >= MAX_HOME_IMAGES"
                  @click="openImagePicker"
                >
                  <ImagePlus aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="m-prompt__send"
                  :disabled="creating || !userPrompt.trim()"
                  :aria-label="creating ? '正在创建' : '创建应用'"
                  @click="createApp"
                >
                  <LoaderCircle v-if="creating" class="m-prompt__spin" aria-hidden="true" />
                  <ArrowUp v-else aria-hidden="true" />
                </button>
              </div>
            </div>
            <div class="m-quick__head">
              <strong>快速开始</strong>
            </div>
            <div class="m-quick" aria-label="快捷提示词">
              <button
                v-for="item in quickPrompts"
                :key="item.label"
                type="button"
                class="m-quick__chip"
                @click="setPrompt(item.prompt)"
              >
                {{ item.label }}
              </button>
            </div>
          </div>

          <div v-if="!isLoggedIn" class="m-capabilities" aria-label="CodeLoom 能力">
            <div class="m-capability">
              <span class="m-capability__icon"><Sparkles aria-hidden="true" /></span>
              <strong>AI 生成</strong>
            </div>
            <div class="m-capability">
              <span class="m-capability__icon"><PanelsTopLeft aria-hidden="true" /></span>
              <strong>实时预览</strong>
            </div>
            <div class="m-capability">
              <span class="m-capability__icon"><Rocket aria-hidden="true" /></span>
              <strong>一键部署</strong>
            </div>
            <div class="m-capability">
              <span class="m-capability__icon"><ShieldCheck aria-hidden="true" /></span>
              <strong>持续保存</strong>
            </div>
          </div>
        </section>

        <section v-if="isLoggedIn" class="m-section" aria-labelledby="m-my-apps-title">
          <header class="m-section__head m-section__head--editorial">
            <div>
              <p class="m-section__index">Your apps / 02</p>
              <div class="m-section__title-line">
                <h2 id="m-my-apps-title">我的应用</h2>
                <span v-if="myAppsPage.total" class="m-section__count">
                  {{ myAppsPage.total }}
                </span>
              </div>
            </div>
            <RouterLink to="/my/apps" class="m-section__more">
              全部
              <ChevronRight aria-hidden="true" />
            </RouterLink>
          </header>

          <div
            v-if="myAppsLoading"
            class="m-app-stack"
            aria-label="正在加载我的应用"
            aria-busy="true"
          >
            <div class="m-app-hero m-app-hero--skeleton">
              <span class="m-app-hero__cover" />
              <span class="m-app-hero__skeleton-lines"><span /><span /></span>
            </div>
            <div v-for="index in 2" :key="index" class="m-app-row m-app-row--skeleton">
              <span class="m-app-row__thumb" />
              <span class="m-app-row__lines"><span /><span /></span>
            </div>
          </div>
          <div v-else-if="myAppsError" class="m-inline-state">
            <span>加载失败</span>
            <button type="button" @click="loadMyApps">重试</button>
          </div>
          <div v-else-if="primaryApp" class="m-app-stack">
            <button type="button" class="m-app-hero" @click="viewChat(primaryApp.id)">
              <span class="m-app-hero__cover">
                <img v-if="primaryApp.cover" :src="primaryApp.cover" alt="" loading="lazy" />
                <span v-else class="m-app-hero__placeholder" aria-hidden="true">
                  <span class="m-app-hero__sheet">
                    <span class="m-app-hero__sheet-line" />
                    <span class="m-app-hero__sheet-line m-app-hero__sheet-line--short" />
                    <span class="m-app-hero__sheet-block" />
                  </span>
                </span>
                <span class="m-app-hero__stamp">最近创作</span>
              </span>
              <span class="m-app-hero__body">
                <strong class="m-app-hero__title">
                  {{ primaryApp.appName || '未命名应用' }}
                </strong>
                <span class="m-app-hero__foot">
                  <small>
                    {{
                      primaryApp.updateTime
                        ? `${formatTime(primaryApp.updateTime, 'MM-DD HH:mm')} 更新`
                        : '刚刚创建'
                    }}
                  </small>
                  <span class="m-app-hero__cta">
                    继续创作
                    <ArrowRight aria-hidden="true" />
                  </span>
                </span>
              </span>
            </button>

            <ul v-if="secondaryApps.length" class="m-app-list">
              <li v-for="app in secondaryApps" :key="app.id">
                <button type="button" class="m-app-row" @click="viewChat(app.id)">
                  <span class="m-app-row__thumb">
                    <img v-if="app.cover" :src="app.cover" alt="" loading="lazy" />
                    <PanelsTopLeft v-else aria-hidden="true" />
                  </span>
                  <span class="m-app-row__lines">
                    <strong>{{ app.appName || '未命名应用' }}</strong>
                    <small>
                      {{
                        app.updateTime
                          ? `${formatTime(app.updateTime, 'MM-DD HH:mm')} 更新`
                          : '刚刚创建'
                      }}
                    </small>
                  </span>
                  <ChevronRight class="m-app-row__arrow" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>
          <p v-else class="m-hint">还没有应用，在上方输入一个想法开始吧。</p>
        </section>

        <section class="m-section" aria-labelledby="m-featured-title">
          <header class="m-section__head m-section__head--editorial">
            <div>
              <p class="m-section__index">Built with CodeLoom / 03</p>
              <h2 id="m-featured-title">精选案例</h2>
            </div>
          </header>

          <div
            v-if="featuredLoading"
            class="m-featured-row"
            aria-label="正在加载精选案例"
            aria-busy="true"
          >
            <div v-for="index in 2" :key="index" class="m-featured-card m-featured-card--skeleton">
              <span class="m-featured-card__skeleton-cover" />
              <span class="m-featured-card__skeleton-body">
                <span />
                <span />
              </span>
            </div>
          </div>
          <div v-else-if="featuredApps.length" class="m-featured-row">
            <button
              v-for="app in featuredApps"
              :key="app.id"
              type="button"
              class="m-featured-card"
              @click="viewWork(app)"
            >
              <span class="m-featured-card__cover">
                <img v-if="app.cover" :src="app.cover" alt="" loading="lazy" />
                <span v-else class="m-featured-card__cover-empty" aria-hidden="true">
                  <PanelsTopLeft />
                </span>
                <span class="m-featured-card__type">
                  {{ formatAppType(app.codeGenType) }}
                </span>
              </span>
              <span class="m-featured-card__body">
                <strong class="m-featured-card__name">
                  {{ app.appName || '未命名应用' }}
                </strong>
                <span class="m-featured-card__author">
                  <SketchAvatar
                    :src="app.user?.userAvatar"
                    :name="app.user?.userName || 'CodeLoom 用户'"
                    :size="22"
                  />
                  <span>{{ app.user?.userName || 'CodeLoom 用户' }}</span>
                </span>
                <span class="m-featured-card__cta">
                  预览应用
                  <ArrowRight aria-hidden="true" />
                </span>
              </span>
            </button>
          </div>
          <div v-else-if="featuredError" class="m-inline-state">
            <span>精选案例加载失败</span>
            <button type="button" @click="loadFeaturedApps">重试</button>
          </div>
          <nav
            v-if="!featuredError && featuredAppsPage.total > featuredAppsPage.pageSize"
            class="m-featured-pager"
            aria-label="精选案例分页"
            :aria-busy="featuredLoading"
          >
            <button
              type="button"
              class="m-featured-pager__button"
              aria-label="上一页"
              :disabled="featuredLoading || featuredAppsPage.current <= 1"
              @click="onMobileFeaturedPageChange(featuredAppsPage.current - 1)"
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <span class="m-featured-pager__count">
              {{ featuredAppsPage.current }} / {{ featuredTotalPages }}
            </span>
            <button
              type="button"
              class="m-featured-pager__button"
              aria-label="下一页"
              :disabled="featuredLoading || featuredAppsPage.current >= featuredTotalPages"
              @click="onMobileFeaturedPageChange(featuredAppsPage.current + 1)"
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </nav>
        </section>

        <footer class="m-home__footer">
          <span aria-hidden="true"></span>
          想法不需要完美，先做出第一版。
          <span aria-hidden="true"></span>
        </footer>
        <GlobalFooter class="m-home__site-footer" />
      </div>

      <a-drawer
        v-model:open="navOpen"
        placement="left"
        :width="300"
        :closable="false"
        :body-style="{ padding: '0' }"
      >
        <div class="m-nav">
          <div class="m-nav__head">
            <BrandLogo />
          </div>
          <div v-if="isLoggedIn" class="m-nav__user">
            <SketchAvatar
              :src="loginUserStore.loginUser.userAvatar"
              :name="loginUserStore.loginUser.userName || '用户'"
              :size="40"
            />
            <div class="m-nav__user-info">
              <strong>{{ loginUserStore.loginUser.userName || '未命名用户' }}</strong>
              <small>{{ loginUserStore.loginUser.userProfile || '继续完善你的应用' }}</small>
            </div>
          </div>
          <button type="button" class="m-nav__new" @click="startNewChat">
            <MessageSquarePlus aria-hidden="true" />
            新对话
          </button>
          <nav class="m-nav__list" aria-label="主导航">
            <button type="button" @click="navTo('/my/apps')">
              <FolderOpen aria-hidden="true" />
              我的应用
              <ChevronRight aria-hidden="true" />
            </button>
            <template v-if="isLoggedIn">
              <button type="button" @click="navTo('/user/profile')">
                <UserRound aria-hidden="true" />
                个人中心
                <ChevronRight aria-hidden="true" />
              </button>
              <button type="button" class="m-nav__logout" @click="doLogout">
                <LogOut aria-hidden="true" />
                退出登录
              </button>
            </template>
            <button v-else type="button" @click="navTo('/user/login')">
              <UserRound aria-hidden="true" />
              登录 / 注册
              <ChevronRight aria-hidden="true" />
            </button>
          </nav>
        </div>
      </a-drawer>
    </template>

    <template v-else>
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
                <path
                  d="M3 24C28 9 53 19 76 13c16-4 31-7 44-3"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                />
                <path
                  d="m113 5 3.5 5.5-6.2 1.8"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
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
          <div class="composer" @paste="onPromptPaste">
            <div class="composer__top">
              <label id="composer-title" for="app-prompt" class="composer__label">
                <Sparkles aria-hidden="true" />
                描述你想创建的应用
              </label>
              <span class="composer__hint">Keep it simple, start with an idea.</span>
            </div>

            <div v-if="selectedImages.length" class="home-composer-images">
              <div
                v-for="(image, index) in selectedImages"
                :key="image.previewUrl"
                class="home-composer-image"
              >
                <img :src="image.previewUrl" :alt="image.name" />
                <button
                  type="button"
                  class="home-composer-image__remove"
                  :aria-label="`移除 ${image.name}`"
                  @click="removeSelectedImage(index)"
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            </div>

            <SketchTextarea
              id="app-prompt"
              v-model:value="userPrompt"
              :rows="4"
              :maxlength="PROMPT_MAX_LENGTH"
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
                <input
                  ref="fileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  class="home-composer-file-input"
                  @change="onImageFileChange"
                />
                <SketchButton
                  variant="ghost"
                  size="large"
                  icon-only
                  aria-label="添加图片"
                  title="添加图片（jpg/png/webp，单张≤2MB，最多4张）"
                  :disabled="creating || selectedImages.length >= MAX_HOME_IMAGES"
                  @click="openImagePicker"
                >
                  <template #icon>
                    <ImagePlus />
                  </template>
                </SketchButton>
                <span class="composer__count" aria-hidden="true">
                  {{ userPrompt.length }}/{{ PROMPT_MAX_LENGTH }}
                </span>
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

        <div v-if="myAppsLoading" class="app-grid cl-reveal" aria-label="正在加载我的应用">
          <div v-for="index in 3" :key="index" class="project-skeleton cl-skeleton-surface">
            <span class="project-skeleton__preview" />
            <span class="project-skeleton__line" />
            <span class="project-skeleton__line project-skeleton__line--short" />
          </div>
        </div>
        <div v-else-if="!myAppsError && myApps.length" class="app-grid cl-reveal">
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

          <div v-if="featuredLoading" class="app-grid cl-reveal" aria-label="正在加载精选案例">
            <div v-for="index in 3" :key="index" class="project-skeleton cl-skeleton-surface">
              <span class="project-skeleton__preview" />
              <span class="project-skeleton__line" />
              <span class="project-skeleton__line project-skeleton__line--short" />
            </div>
          </div>
          <div v-else-if="!featuredError && featuredApps.length" class="app-grid cl-reveal">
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

          <div v-if="featuredAppsPage.total > featuredAppsPage.pageSize" class="pagination-wrap">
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
    </template>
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

.home-composer-file-input {
  display: none;
}

.home-composer-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 2px 10px;
}

.home-composer-image {
  position: relative;
  width: 56px;
  height: 56px;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: 10px;
  background: var(--cl-bg);
}

.home-composer-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home-composer-image__remove {
  position: absolute;
  top: 2px;
  right: 2px;
  display: inline-flex;
  width: 18px;
  height: 18px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  cursor: pointer;
}

.home-composer-image__remove svg {
  width: 12px;
  height: 12px;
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
    color var(--cl-duration-fast) var(--cl-ease),
    transform var(--cl-duration-fast) var(--cl-ease);
}

.quick-chip:hover {
  border-color: var(--cl-ink);
  background: var(--cl-surface);
  color: var(--cl-ink);
}

.quick-chip:active {
  transform: translateY(1px);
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
  display: block;
  background: var(--cl-subtle);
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
  background: repeating-linear-gradient(90deg, var(--cl-border-strong) 0 4px, transparent 4px 8px);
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

.m-home {
  --m-accent: #b84a32;
  display: flex;
  min-height: 100dvh;
  flex-direction: column;
  background: var(--cl-bg);
}

.m-home__bar {
  position: sticky;
  z-index: 40;
  top: 0;
  display: flex;
  min-height: var(--cl-mobile-header-height);
  flex: none;
  align-items: center;
  gap: 2px;
  padding: calc(8px + var(--cl-safe-top)) 10px 8px 6px;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-bg);
}

.m-home__brand {
  margin-right: auto;
}

.m-home__brand :deep(.brand-logo__mark) {
  width: 28px;
  height: 28px;
}

.m-home__brand :deep(.brand-logo__wordmark) {
  font-size: 19px;
}

.m-home__login {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  padding: 0 16px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.m-home__account {
  display: inline-flex;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}

.m-home__account:active {
  background: var(--cl-hover);
}

.m-home__screen {
  display: flex;
  flex: none;
  flex-direction: column;
  padding: 0 16px 14px;
}

.m-home__greeting {
  display: flex;
  flex-direction: column;
  padding: 16px 2px 20px;
}

.m-home__eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 12px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}

.m-home__eyebrow-line {
  width: 28px;
  height: 1px;
  flex: none;
  background: currentColor;
}

.m-home__title {
  margin: 0 0 18px;
  font-size: clamp(31px, 9.2vw, 39px);
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.025em;
}

.m-home__title > span {
  display: block;
}

.m-home__title-accent {
  position: relative;
  width: fit-content;
  padding-bottom: 7px;
}

.m-home__title-accent svg {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 10px;
  color: var(--cl-muted-strong);
  overflow: visible;
}

.m-home__sub {
  max-width: 330px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 13.5px;
  line-height: 1.65;
}

.m-home__composer {
  flex: none;
}

.m-quick {
  display: flex;
  gap: 8px;
  margin: 0 -16px;
  padding: 0 16px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.m-quick::-webkit-scrollbar {
  display: none;
}

.m-quick__chip {
  display: inline-flex;
  min-height: 44px;
  flex: none;
  align-items: center;
  padding: 0 14px;
  border: 1px dashed var(--cl-border);
  border-radius: var(--cl-radius-pill);
  background: transparent;
  color: var(--cl-ink);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
}

.m-quick__chip:active {
  background: var(--cl-hover);
}

.m-quick__head {
  display: flex;
  min-width: 0;
  align-items: center;
  padding: 18px 4px 8px;
}

.m-quick__head strong {
  font-size: 12.5px;
}

.m-prompt {
  padding: 4px 6px 6px;
  border: 1px solid var(--cl-border);
  border-radius: 22px;
  background: var(--cl-surface);
  box-shadow:
    0 1px 0 rgba(34, 34, 34, 0.04),
    0 8px 26px rgba(34, 34, 34, 0.06);
}

.m-prompt:focus-within {
  border-color: var(--cl-ink);
  box-shadow:
    0 0 0 3px var(--cl-focus-ring),
    0 8px 26px rgba(34, 34, 34, 0.06);
}

.m-prompt__label {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 10px 0 12px;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
}

.m-prompt__label svg {
  width: 16px;
  height: 16px;
  flex: none;
  color: var(--cl-muted-strong);
  stroke-width: 1.8;
}

.m-prompt .m-prompt__input {
  border: 0;
  background: transparent;
}

.m-prompt .m-prompt__input:focus-within {
  box-shadow: none;
}

.m-prompt__input :deep(.sketch-textarea__control) {
  padding: 8px 12px 6px;
  font-size: 16px;
  line-height: 1.55;
}

.m-prompt__bar {
  display: flex;
  min-height: 46px;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 2px 0 12px;
}

.m-prompt__count {
  margin-right: auto;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.m-prompt .home-composer-images {
  margin: 8px 10px 0 12px;
}

.m-prompt__attach {
  display: inline-flex;
  width: 44px;
  height: 44px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px dashed var(--cl-border-strong);
  border-radius: 50%;
  background: transparent;
  color: var(--cl-ink);
  cursor: pointer;
}

.m-prompt__attach:disabled {
  opacity: 0.45;
  cursor: default;
}

.m-prompt__attach svg {
  width: 20px;
  height: 20px;
  stroke-width: 1.8;
}

.m-prompt__send {
  display: inline-flex;
  width: 44px;
  height: 44px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--cl-ink);
  color: var(--cl-surface);
  cursor: pointer;
  transition: background-color 0.12s ease;
}

.m-prompt__send:not(:disabled):active {
  background: var(--cl-ink-strong);
}

.m-prompt__send:disabled {
  background: var(--cl-border-strong);
  cursor: default;
}

.m-prompt__send svg {
  width: 21px;
  height: 21px;
  stroke-width: 2;
}

.m-capabilities {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 20px;
  padding: 4px 0;
  border-top: 1px dashed var(--cl-border);
  border-bottom: 1px dashed var(--cl-border);
}

.m-capability {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  padding: 11px 4px;
}

.m-capability:nth-child(n + 3) {
  border-top: 1px dashed var(--cl-border);
}

.m-capability__icon {
  display: inline-flex;
  width: 32px;
  height: 32px;
  flex: none;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--cl-border-strong);
  border-radius: 50%;
  color: var(--cl-ink);
}

.m-capability__icon svg {
  width: 16px;
  height: 16px;
  stroke-width: 1.7;
}

.m-capability strong {
  font-size: 13px;
  font-weight: 650;
  line-height: 1.35;
}

.m-prompt__spin {
  animation: m-spin 0.9s linear infinite;
}

@keyframes m-spin {
  to {
    transform: rotate(360deg);
  }
}

.m-section {
  padding: 8px 16px 0;
}

.m-section:last-of-type {
  padding-bottom: 0;
}

.m-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 2px 10px;
}

.m-section__head--editorial {
  align-items: flex-end;
  padding: 34px 2px 14px;
}

.m-section__index {
  margin: 0 0 6px;
  color: var(--m-accent);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}

.m-section__title-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.m-section__head h2 {
  margin: 0;
}

.m-section__head--editorial h2 {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.035em;
}

.m-section__count {
  display: inline-flex;
  min-width: 23px;
  height: 23px;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  border: 1px solid var(--cl-border-strong);
  border-radius: var(--cl-radius-pill);
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.m-section__more {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  margin-bottom: -6px;
  color: var(--cl-muted-strong);
  font-size: 13px;
  text-decoration: none;
}

.m-section__more svg {
  width: 15px;
  height: 15px;
}

.m-app-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.m-app-hero {
  display: flex;
  width: 100%;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: 18px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.m-app-hero:active {
  background: var(--cl-subtle);
}

.m-app-hero__cover {
  position: relative;
  display: flex;
  width: 100%;
  aspect-ratio: 16 / 10;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-surface-sunken);
}

.m-app-hero__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.m-app-hero__placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f2f0e9;
  background-image:
    linear-gradient(rgba(34, 34, 34, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(34, 34, 34, 0.045) 1px, transparent 1px);
  background-size: 18px 18px;
}

.m-app-hero__sheet {
  display: flex;
  width: 44%;
  max-width: 156px;
  aspect-ratio: 4 / 3;
  flex-direction: column;
  gap: 8px;
  padding: 15px;
  border: 1px solid var(--cl-border-strong);
  border-radius: 3px;
  background: var(--cl-surface);
  box-shadow: 5px 5px 0 rgba(34, 34, 34, 0.07);
  transform: rotate(-1.5deg);
}

.m-app-hero__sheet-line {
  display: block;
  width: 72%;
  height: 5px;
  border-radius: 3px;
  background: var(--cl-border-strong);
}

.m-app-hero__sheet-line--short {
  width: 44%;
}

.m-app-hero__sheet-block {
  display: block;
  flex: 1;
  border: 1px dashed var(--cl-border-strong);
  border-radius: 3px;
  background: var(--cl-surface-sunken);
}

.m-app-hero__stamp {
  position: absolute;
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.m-app-hero__stamp {
  top: 12px;
  left: 12px;
  padding: 6px 9px;
  border-radius: 5px;
  background: var(--m-accent);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  box-shadow: 2px 2px 0 rgba(34, 34, 34, 0.12);
}

.m-app-hero__body {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 8px;
  padding: 13px 14px 14px;
}

.m-app-hero__title {
  display: block;
  overflow: hidden;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-app-hero__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.m-app-hero__foot small {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.m-app-hero__cta {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 600;
}

.m-app-hero__cta svg {
  width: 15px;
  height: 15px;
  stroke-width: 1.8;
}

.m-app-hero--skeleton {
  pointer-events: none;
}

.m-app-hero--skeleton .m-app-hero__cover {
  border-bottom: 0;
  background: var(--cl-surface-sunken);
}

.m-app-hero__skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 14px;
}

.m-app-hero__skeleton-lines span {
  display: block;
  width: 46%;
  height: 14px;
  border-radius: 7px;
  background: var(--cl-surface-sunken);
}

.m-app-hero__skeleton-lines span:last-child {
  width: 28%;
  height: 10px;
}

.m-app-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.m-app-row {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--cl-border);
  border-radius: 16px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

button.m-app-row:active {
  background: var(--cl-subtle);
}

.m-app-row__thumb {
  display: inline-flex;
  width: 72px;
  height: 54px;
  flex: none;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 10px;
  background: var(--cl-surface-sunken);
  color: var(--cl-border-strong);
}

.m-app-row__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.m-app-row__thumb svg {
  width: 22px;
  height: 22px;
  stroke-width: 1.6;
}

.m-app-row__lines {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.m-app-row__lines strong {
  overflow: hidden;
  font-size: 15px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-app-row__lines small {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.m-app-row__arrow {
  width: 17px;
  height: 17px;
  flex: none;
  color: var(--cl-muted-strong);
}

.m-app-row--skeleton {
  pointer-events: none;
}

.m-app-row--skeleton .m-app-row__lines {
  gap: 8px;
}

.m-app-row--skeleton .m-app-row__lines span {
  display: block;
  height: 12px;
  border-radius: 6px;
  background: var(--cl-surface-sunken);
}

.m-app-row--skeleton .m-app-row__lines span:last-child {
  width: 45%;
}

.m-featured-row {
  display: flex;
  gap: 12px;
  margin: 0 -16px;
  padding: 0 16px 8px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-left: 16px;
  scrollbar-width: none;
}

.m-featured-row::-webkit-scrollbar {
  display: none;
}

.m-featured-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 4px;
}

.m-featured-pager__button {
  display: inline-flex;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--cl-border-strong);
  border-radius: 50%;
  background: var(--cl-surface);
  color: var(--cl-ink);
  cursor: pointer;
}

.m-featured-pager__button:active:not(:disabled) {
  background: var(--cl-subtle);
}

.m-featured-pager__button:disabled {
  cursor: default;
  opacity: 0.35;
}

.m-featured-pager__button svg {
  width: 18px;
  height: 18px;
  stroke-width: 1.8;
}

.m-featured-pager__count {
  min-width: 52px;
  color: var(--cl-muted-strong);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-align: center;
}

.m-featured-card {
  display: flex;
  width: min(84vw, 326px);
  flex: none;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: 18px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  text-align: left;
  scroll-snap-align: start;
  cursor: pointer;
}

.m-featured-card:active {
  background: var(--cl-subtle);
}

.m-featured-card__cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-surface-sunken);
}

.m-featured-card__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.m-featured-card__cover-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f2f0e9;
  background-image:
    linear-gradient(rgba(34, 34, 34, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(34, 34, 34, 0.045) 1px, transparent 1px);
  background-size: 18px 18px;
  color: var(--cl-border-strong);
}

.m-featured-card__cover-empty svg {
  width: 34px;
  height: 34px;
  stroke-width: 1.4;
}

.m-featured-card__type {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  padding: 5px 8px;
  border: 1px solid rgba(34, 34, 34, 0.12);
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.92);
  color: var(--cl-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}

.m-featured-card__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 13px;
}

.m-featured-card__name {
  display: block;
  overflow: hidden;
  font-size: 16px;
  font-weight: 650;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-featured-card__author {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.m-featured-card__author > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-featured-card__cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 2px;
  padding-top: 10px;
  border-top: 1px dashed var(--cl-border);
  color: var(--cl-ink);
  font-size: 12.5px;
  font-weight: 600;
}

.m-featured-card__cta svg {
  width: 15px;
  height: 15px;
  flex: none;
  stroke-width: 1.8;
}

.m-featured-card--skeleton {
  border-color: var(--cl-border);
  background: var(--cl-surface);
  pointer-events: none;
}

.m-featured-card__skeleton-cover {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-surface-sunken);
}

.m-featured-card__skeleton-body {
  display: flex;
  min-height: 113px;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  padding: 12px 14px;
}

.m-featured-card__skeleton-body span {
  display: block;
  width: 68%;
  height: 14px;
  border-radius: 7px;
  background: var(--cl-surface-sunken);
}

.m-featured-card__skeleton-body span:last-child {
  width: 42%;
  height: 12px;
}

.m-inline-state {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 4px;
  color: var(--cl-muted-strong);
  font-size: 13px;
}

.m-inline-state button {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
}

.m-hint {
  margin: 4px 2px 0;
  color: var(--cl-muted-strong);
  font-size: 13px;
  line-height: 1.7;
}

.m-home__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 28px 16px 0;
  padding-top: 22px;
  border-top: 1px dashed var(--cl-border);
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.m-home__footer span {
  width: 22px;
  height: 1px;
  flex: none;
  background: var(--cl-border-strong);
}

.m-home__site-footer {
  border-top: 0;
}

.m-home__site-footer :deep(.site-footer__inner) {
  width: auto;
  margin: 0;
  padding: 18px 16px calc(22px + var(--cl-safe-bottom));
}

.m-nav {
  display: flex;
  height: 100%;
  flex-direction: column;
  padding: calc(18px + var(--cl-safe-top)) 16px calc(18px + var(--cl-safe-bottom));
  background: var(--cl-bg);
}

.m-nav__head {
  padding: 0 6px 16px;
}

.m-nav__head :deep(.brand-logo__mark) {
  width: 30px;
  height: 30px;
}

.m-nav__head :deep(.brand-logo__wordmark) {
  font-size: 20px;
}

.m-nav__user {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid var(--cl-border);
  border-radius: 14px;
  background: var(--cl-surface);
}

.m-nav__user-info {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.m-nav__user-info strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-nav__user-info small {
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-nav__new {
  display: flex;
  width: 100%;
  min-height: 50px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: var(--cl-radius-pill);
  background: var(--cl-ink);
  color: var(--cl-surface);
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.m-nav__new svg {
  width: 19px;
  height: 19px;
  stroke-width: 1.8;
}

.m-nav__list {
  display: flex;
  flex-direction: column;
  margin-top: 12px;
}

.m-nav__list button {
  display: flex;
  width: 100%;
  min-height: 52px;
  align-items: center;
  gap: 12px;
  padding: 0 8px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--cl-ink);
  font-family: inherit;
  font-size: 15px;
  text-align: left;
  cursor: pointer;
}

.m-nav__list button:active {
  background: var(--cl-hover);
}

.m-nav__list button > svg:first-child {
  width: 20px;
  height: 20px;
  flex: none;
  stroke-width: 1.7;
}

.m-nav__list button > svg:last-child:not(:first-child) {
  width: 16px;
  height: 16px;
  margin-left: auto;
  color: var(--cl-muted-strong);
}

.m-nav__list .m-nav__logout {
  margin-top: 8px;
  color: var(--cl-muted-strong);
}
</style>
