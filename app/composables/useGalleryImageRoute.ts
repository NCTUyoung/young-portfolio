import { watch, computed, ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useGalleryStore } from '~/stores/gallery'
import { useImageViewerStore } from '~/stores/imageViewer'
import { applySearchAndYearFilter } from '~/stores/gallerySelectors'
import type { GalleryItem } from '~~/shared/types/gallery'

/**
 * 圖片庫頁面：檢視器與網址 `?image=<id>` 雙向同步。
 * - 開啟／切換圖片時更新 query，便於分享與重新整理還原。
 * - 帶 `?image=` 進入時，待作品載入後開啟檢視器。
 * - **智慧導覽範圍**：若網址路徑為 `/gallery/<category>/<event>`，viewer 左右切換僅限該事件作品；
 *   否則退回 `allWorks`（跨類別瀏覽）。讓「從事件分享連結進入」的使用者不會一路切到其他事件。
 */
export function useGalleryImageRoute () {
  const route = useRoute()
  const router = useRouter()
  const galleryStore = useGalleryStore()
  const imageViewerStore = useImageViewerStore()
  // Shared images open after the server's closed viewer has hydrated.
  const routeMounted = ref(false)
  onMounted(() => { routeMounted.value = true })

  const { allWorks, photographyWorks, digitalWorks, isLoading, galleryDataReady, filterState, activeYearFilter } = storeToRefs(galleryStore)
  const { isOpen: viewerOpen, currentViewerImage } = storeToRefs(imageViewerStore)

  /** 根據路徑 `/gallery/<cat>/<event>` 決定 viewer 導覽清單（智慧 scope） */
  const viewerScopeList = computed<GalleryItem[]>(() => {
    const raw = route.params.event
    const v = Array.isArray(raw) ? raw[0] : raw
    if (!v || typeof v !== 'string') return allWorks.value

    let decoded: string
    try { decoded = decodeURIComponent(v) } catch { decoded = v }
    const cat = filterState.value.selectedCategory
    const pool = cat === 'digital'
      ? digitalWorks.value
      : cat === 'photography'
        ? photographyWorks.value
        : allWorks.value
    const scoped = pool.filter(w => w.event?.name === decoded)
    return scoped.length > 0 ? scoped : allWorks.value
  })

  function clearImageQuery () {
    if (!/^\/gallery\/(?:digital|photography)(?:\/|$)/.test(route.path)) return
    const next = { ...route.query } as Record<string, string | string[] | undefined>
    delete next.image
    router.replace({ query: next, hash: route.hash })
  }

  function syncViewerQueryFromStore () {
    if (!import.meta.client) return
    if (!/^\/gallery\/(?:digital|photography)(?:\/|$)/.test(route.path)) return
    if (viewerOpen.value && currentViewerImage.value) {
      const id = currentViewerImage.value.id
      if (route.query.image !== id) {
        router.replace({ query: { ...route.query, image: id }, hash: route.hash })
      }
    } else if (!viewerOpen.value && route.query.image !== undefined) {
      clearImageQuery()
    }
  }

  watch([viewerOpen, currentViewerImage], syncViewerQueryFromStore)

  function tryOpenViewerFromQuery () {
    if (!import.meta.client) return
    if (!routeMounted.value) return
    if (!/^\/gallery\/(?:digital|photography)(?:\/|$)/.test(route.path)) return
    const raw = route.query.image
    const id = Array.isArray(raw) ? raw[0] : raw
    if (!id || typeof id !== 'string') return
    if (isLoading.value || !allWorks.value.length) return
    if (viewerOpen.value) return
    const found = allWorks.value.find((img: GalleryItem) => img.id === id)
    if (found) {
      const scope = viewerScopeList.value
      // 若 scope 是事件集合卻不包含該圖（？image 不屬於此 event），退回 allWorks
      let list = scope.some(w => w.id === id) ? scope : allWorks.value
      if (route.params.event && list === scope) {
        const visible = applySearchAndYearFilter(scope, filterState.value.searchQuery, activeYearFilter.value)
          .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        if (visible.some(image => image.id === id)) {
          list = visible
        } else {
          // A shared photo takes precedence over stale local filters hiding it.
          galleryStore.resetSecondaryFilters()
          list = [...scope].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        }
      }
      imageViewerStore.openImageViewer(found, list)
      return
    }
    // 資料已全數 ready 卻找不到 id → 屬於過期或誤貼網址，把 query 清掉避免誤導
    if (galleryDataReady.value) {
      clearImageQuery()
    }
  }

  watch([() => route.query.image, isLoading, allWorks, galleryDataReady, routeMounted], tryOpenViewerFromQuery, { immediate: true })
}
