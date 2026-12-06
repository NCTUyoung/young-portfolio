<template>
  <!--
    搜尋 + 年份篩選：低調一行，與全站「細線／簡素」呼應；手機上由左排列。
    rail variant：lg+ 在左 rail 內固定垂直堆疊（不會跑回 row）。
  -->
  <div
    v-if="showToolbar"
    :class="variant === 'rail'
      ? 'mb-2 flex flex-col gap-4 items-stretch'
      : 'mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'"
  >
    <!--
      搜尋欄：hairline 下底線、無框。
      Rail 版（Path B）：border 改 stone-200/50 半透明，幾乎隱身於余白中，
      避免 rail 內 search + year 兩條粗 hairline 把空間切碎（Windows form 感的主因之一）。
    -->
    <label
      :class="[
        'relative flex min-w-0 flex-1 items-center gap-2 border-b focus-within:border-accent-400 dark:focus-within:border-accent-500 transition-colors',
        variant === 'rail'
          ? 'border-stone-200/50 dark:border-stone-700/40'
          : 'border-stone-200 dark:border-stone-700'
      ]"
    >
      <Icon name="lucide:search" class="w-4 h-4 text-stone-400 dark:text-stone-500 shrink-0" aria-hidden="true"/>
      <input
        :value="filterState.searchQuery"
        type="search"
        :placeholder="searchPlaceholder"
        class="w-full bg-transparent py-2 text-sm font-light tracking-wide text-stone-700 dark:text-stone-200 placeholder:text-stone-500 dark:placeholder:text-stone-400 placeholder:font-light focus:outline-none"
        :aria-label="searchPlaceholder"
        @input="onSearchInput"
      >
      <button
        v-if="filterState.searchQuery"
        type="button"
        class="flex h-11 w-11 flex-none items-center justify-center text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-100 transition-colors"
        aria-label="清除搜尋"
        @click="clearSearch"
      >
        <Icon name="lucide:x" class="w-3.5 h-3.5" aria-hidden="true"/>
      </button>
    </label>

    <!-- 年份：純文字底線選單，展開時顯示年度與數量 -->
    <div v-if="filterState.selectedCategory === 'photography' && availableYears.length > 1" :class="variant === 'rail' ? 'flex items-center justify-between gap-3' : 'flex items-center gap-2 whitespace-nowrap'">
      <span class="jp-section-label !text-xs !text-stone-600 dark:!text-stone-300">Year</span>
      <select
        :value="filterState.yearFilter ?? ''"
        :class="[
          'border-b bg-transparent pb-1 text-sm font-light tracking-wide text-stone-700 dark:text-stone-200 focus:border-accent-400 focus:outline-none',
          variant === 'rail'
            ? 'border-stone-200/50 dark:border-stone-700/40 flex-1 min-w-0'
            : 'border-stone-200 dark:border-stone-700 min-w-[6rem]'
        ]"
        aria-label="依年份篩選"
        @change="onYearChange"
      >
        <option value="">全部年份</option>
        <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useGalleryStore } from '~/stores/gallery'

withDefaults(defineProps<{
  /**
   * default: 桌機 sm+ 一行 / 手機垂直
   * rail: 永遠垂直堆疊（rail 內專用）
   */
  variant?: 'default' | 'rail'
}>(), { variant: 'default' })

const galleryStore = useGalleryStore()
const { filterState, availableYears } = storeToRefs(galleryStore)
const { setSearchQuery, setYearFilter } = galleryStore

const showToolbar = computed(() => true)

const searchPlaceholder = computed(() => {
  const cat = filterState.value.selectedCategory
  if (cat === 'digital') return '搜尋數位作品（標題、描述、標籤）'
  if (cat === 'photography') return '搜尋攝影作品（標題、描述、標籤）'
  return '搜尋作品（標題、描述、標籤）'
})

const onSearchInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  setSearchQuery(target.value)
}

const clearSearch = () => {
  setSearchQuery('')
}

const onYearChange = (event: Event) => {
  const target = event.target as HTMLSelectElement
  const value = target.value
  setYearFilter(value === '' ? null : value)
}
</script>
