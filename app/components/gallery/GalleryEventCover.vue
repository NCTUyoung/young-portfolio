<template>
  <section
    v-if="images.length"
    class="event-cover"
    aria-labelledby="event-cover-heading"
    data-testid="gallery-event-cover"
    :data-hydrated="hydrated"
  >
    <GalleryPhotoLightTable
      :key="eventName"
      :items="images"
      :event-name="eventName"
      :active-image-id="activeImageId"
      @image-open="$emit('imageOpen', $event)"
    >
      <template #intro>
        <a
          :href="returnHref"
          class="event-cover-map-return"
          data-testid="event-cover-return-map"
          @click="$emit('return', $event)"
        >
          <Icon name="lucide:arrow-left" aria-hidden="true" />
          <span>{{ returnLabel }}</span>
        </a>
        <h1 id="event-cover-heading" class="event-cover-heading font-jp">{{ eventName }}</h1>
        <p class="event-cover-meta-line">
          <span v-if="eventInfo?.location">{{ eventInfo.location }}</span>
          <span v-if="timeRange">{{ timeRange }}</span>
          <span>{{ images.length }} 張影像</span>
        </p>
      </template>
    </GalleryPhotoLightTable>

    <div v-if="prologue || narrative?.mood || axisRows.length" class="event-cover-notes">
      <p v-if="prologue" class="prologue-body font-jp">{{ prologue }}</p>
      <p v-if="narrative?.mood" class="prologue-mood">{{ narrative.mood }}</p>
      <dl v-if="axisRows.length" class="event-cover-axes">
        <div v-for="row in axisRows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd><span v-for="value in row.values" :key="value">{{ value }}</span></dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import GalleryPhotoLightTable from './GalleryPhotoLightTable.vue'
import type { GalleryItem, MixedPhotoItem } from '~~/shared/types/gallery'

const props = defineProps<{
  group: MixedPhotoItem
  returnHref: string
  returnLabel: string
  activeImageId?: string
}>()
defineEmits<{ imageOpen: [image: GalleryItem]; return: [event: MouseEvent] }>()

const hydrated = ref(false)
onMounted(() => { hydrated.value = true })
const eventName = computed(() => props.group.eventName || '攝影作品')
const eventInfo = computed(() => props.group.eventInfo)
const images = computed(() => props.group.images || [])
const timeRange = computed(() => props.group.timeRange || '')
const narrative = computed(() => images.value[0]?.seriesNarrative)
const prologue = computed(() => narrative.value?.prologue?.trim() || narrative.value?.narrative?.trim())
const axisRows = computed(() => [
  { label: '技法', values: narrative.value?.techniques },
  { label: '題材', values: narrative.value?.topics },
  { label: '工具', values: narrative.value?.tools }
].filter(row => row.values?.length))
</script>

<style scoped>
.event-cover { padding-top: clamp(1.1rem, 3vw, 2.5rem); }
.event-cover-map-return {
  display: inline-flex; align-items: center; gap: 0.5rem; min-height: 44px;
  margin-bottom: 0.6rem; color: var(--museum-muted); font-size: 0.82rem;
  text-decoration: underline; text-underline-offset: 6px; text-decoration-color: var(--museum-line);
}
.event-cover-map-return:hover { color: var(--museum-ink); text-decoration-color: currentColor; }
.event-cover-map-return:focus-visible { outline: 2px solid var(--museum-ink); outline-offset: 5px; }
.event-cover-heading { font-size: clamp(1.9rem, 4.2vw, 3.9rem); font-weight: 300; letter-spacing: 0.045em; line-height: 1.25; color: var(--museum-ink); overflow-wrap: anywhere; }
.event-cover-meta-line { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; margin-top: 0.8rem; font-size: 0.82rem; line-height: 1.8; color: var(--museum-muted); }
.event-cover-notes {
  max-width: 39rem;
  margin: 1.2rem 0 clamp(2rem, 4vw, 3rem);
  padding: clamp(1rem, 3vw, 2rem) clamp(0rem, 2.5vw, 2rem) 0;
  border-top: 1px solid var(--museum-line);
}
.prologue-body { margin: 0; font-size: 1rem; line-height: 2.1; color: var(--museum-ink); }
.prologue-mood { margin-top: 1rem; font-size: 0.8rem; color: var(--museum-muted); }
.event-cover-axes { margin-top: 1.5rem; display: grid; gap: 0.6rem; }
.event-cover-axes > div { display: flex; align-items: baseline; gap: 1rem; font-size: 0.8rem; color: var(--museum-muted); }
.event-cover-axes dt { flex: 0 0 2rem; }
.event-cover-axes dd { display: flex; flex-wrap: wrap; gap: 0.4rem 0.8rem; }
</style>
