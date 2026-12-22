import { readonly, ref } from 'vue'

const MOBILE_QUERY = '(max-width: 768px)'

const isMobile = ref(false)

if (typeof window !== 'undefined') {
  const media = window.matchMedia(MOBILE_QUERY)
  isMobile.value = media.matches
  media.addEventListener('change', (event) => {
    isMobile.value = event.matches
  })
}

export function useIsMobile() {
  return readonly(isMobile)
}
