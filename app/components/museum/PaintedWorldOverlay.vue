<template>
  <dialog
    ref="dialog"
    data-painted-world-dialog
    class="painted-world-dialog"
    aria-label="畫界迴廊"
    @cancel="onCancel"
    @close="onClose"
  >
    <div ref="panel" class="world-panel" :data-room-open="roomOpen">
      <div class="world-toolbar">
        <button
          v-if="fullscreenSupported"
          type="button"
          :aria-pressed="isFullscreen"
          @click="toggleFullscreen"
        >{{ isFullscreen ? '離開全螢幕' : '進入全螢幕' }}</button>
        <button type="button" autofocus @click="dialog?.close()">離開畫界</button>
      </div>
      <iframe v-if="frameURL" :key="frameSession" ref="frame" :src="frameURL" title="畫界展間" />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const panel = useTemplateRef<HTMLDivElement>('panel')
const frame = useTemplateRef<HTMLIFrameElement>('frame')
const frameURL = ref('')
const frameSession = ref(0)
const fullscreenSupported = ref(false)
const isFullscreen = ref(false)
const roomOpen = ref(false)
const baseURL = useRuntimeConfig().app.baseURL.replace(/\/?$/, '/')
const route = useRoute()
let opener: HTMLAnchorElement | null = null

function open(anchor: HTMLAnchorElement) {
  const host = dialog.value
  if (!host?.showModal || host.open) return false

  try {
    const url = new URL(anchor.href)
    if (url.origin !== window.location.origin || url.pathname !== `${baseURL}painted-worlds/index.html`) return false
    url.searchParams.set('embed', '1')
    host.showModal()
    opener = anchor
    frameSession.value++
    frameURL.value = url.href
    return true
  } catch {
    return false
  }
}

function onClose() {
  // A native close event can arrive after the dialog has already reopened.
  if (dialog.value?.open) return
  if (document.fullscreenElement === panel.value) void document.exitFullscreen().catch(() => {})
  frameURL.value = ''
  roomOpen.value = false
  const previous = opener
  opener = null
  if (previous?.isConnected) previous.focus({ preventScroll: true })
}

function onCancel(event: Event) {
  // Escape leaves browser fullscreen while keeping the exhibition open.
  if (document.fullscreenElement === panel.value) {
    event.preventDefault()
    void document.exitFullscreen().catch(() => {})
  }
}

function onFullscreenChange() {
  isFullscreen.value = document.fullscreenElement === panel.value
}

function toggleFullscreen() {
  if (!panel.value) return
  if (document.fullscreenElement === panel.value) {
    void document.exitFullscreen().catch(() => {})
  } else if (!document.fullscreenElement) {
    // The browser requires this call directly inside the user's click event.
    void panel.value.requestFullscreen().catch(() => {})
  }
}

function onMessage(event: MessageEvent) {
  if (!dialog.value?.open || event.origin !== window.location.origin || event.source !== frame.value?.contentWindow) return
  if (event.data?.type === 'painted-world:room' && typeof event.data.open === 'boolean') {
    roomOpen.value = event.data.open
  } else if (event.data?.type === 'painted-world:close') {
    if (document.fullscreenElement === panel.value) void document.exitFullscreen().catch(() => {})
    else dialog.value.close()
  }
}

onMounted(() => {
  fullscreenSupported.value = document.fullscreenEnabled && typeof panel.value?.requestFullscreen === 'function'
  window.addEventListener('message', onMessage)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onBeforeUnmount(() => {
  if (document.fullscreenElement === panel.value) void document.exitFullscreen().catch(() => {})
  window.removeEventListener('message', onMessage)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})
watch(() => route.path.replace(/\/+$/, ''), () => dialog.value?.close())

defineExpose({ open })
</script>

<style scoped>
:global(html:has(dialog[data-painted-world-dialog][open])) {
  overflow: hidden;
  overscroll-behavior: none;
}

.painted-world-dialog {
  inset: 0;
  inline-size: 100vw;
  block-size: 100dvh;
  max-inline-size: none;
  max-block-size: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  overscroll-behavior: contain;
  border: 0;
  color: var(--museum-ink);
  background: var(--museum-paper);
}

.painted-world-dialog::backdrop { background: rgb(18 15 12 / 0.76); }

.world-panel {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  block-size: 100%;
  background: var(--museum-paper);
}

.world-panel:fullscreen {
  inline-size: 100vw;
  block-size: 100dvh;
  padding: 0;
}

.world-toolbar {
  display: flex;
  justify-content: flex-end;
  gap: clamp(12px, 2vw, 24px);
  padding: env(safe-area-inset-top, 0px) clamp(12px, 3vw, 32px) 0;
  border-bottom: 1px solid var(--museum-line);
}

.world-panel[data-room-open='true'] { display: block; }
.world-panel[data-room-open='true'] .world-toolbar {
  position: absolute;
  z-index: 1;
  top: calc(env(safe-area-inset-top, 0px) + clamp(8px, 1.6vw, 24px));
  right: max(env(safe-area-inset-right, 0px), clamp(8px, 1.6vw, 24px));
  gap: 4px;
  padding: 0 4px;
  border: 0;
  background: color-mix(in srgb, var(--museum-paper) 94%, transparent);
}

.world-toolbar button {
  min-block-size: 44px;
  padding-inline: 8px;
  color: inherit;
  font-size: 0.875rem;
}

.world-toolbar button:hover { text-decoration: underline; text-underline-offset: .24em; }
.world-toolbar button:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }

iframe {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  min-inline-size: 0;
  border: 0;
}

</style>
