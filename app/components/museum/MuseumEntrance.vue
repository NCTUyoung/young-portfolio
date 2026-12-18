<script setup lang="ts">
import { joinURL } from 'ufo'
import PaintedWorldLink from '~/components/museum/PaintedWorldLink.vue'

const { cover } = defineProps<{
  cover: { desktop: string, mobile: string, alt: string }
}>()

const baseURL = useRuntimeConfig().app.baseURL
const corridorUrl = joinURL(baseURL, 'painted-worlds/index.html?from=home')
</script>

<template>
  <section class="museum-entrance" aria-labelledby="museum-entrance-title">
    <div class="museum-entrance__edition" aria-hidden="true"><span class="museum-entrance__seal">楊</span><span>YOUNG PORTFOLIO — MMXXVI</span></div>
    <figure class="museum-entrance__work">
      <picture class="museum-entrance__picture">
        <source media="(max-width: 599px)" :srcset="joinURL(baseURL, cover.mobile)" width="720" height="896">
        <img
          :src="joinURL(baseURL, cover.desktop)"
          :alt="cover.alt"
          width="1300"
          height="720"
          fetchpriority="high"
          loading="eager"
          decoding="async"
        >
      </picture>
      <figcaption class="museum-entrance__plaque">
        <span>中央展廳</span>
        <span><strong class="font-jp">唯一真神</strong> 雕像與展廳</span>
      </figcaption>
    </figure>

    <div class="museum-entrance__intro">
      <p class="museum-entrance__eyebrow">NCTU Young ／ 個人展</p>
      <h1 id="museum-entrance-title" class="museum-heading">作品集</h1>
      <p class="museum-entrance__subtitle">繪畫・攝影・畫中世界</p>
      <p class="museum-entrance__lead">沿著展牆看畫，或走進畫裡。<br>穿過花田與月台，選一個角度留下明信片。</p>
    </div>
    <PaintedWorldLink :href="corridorUrl" class="museum-entrance__routes" aria-label="逛 3D 迴廊">
      <span class="museum-entrance__strip" aria-hidden="true">
        <img
          v-for="scene in ['2021-13', '2024-28', '2024-23']" :key="scene"
          :src="joinURL(baseURL, 'painted-worlds/rooms/' + scene + '/view-0.webp')" alt="" decoding="async" fetchpriority="low">
      </span>
      <span class="museum-entrance__pass">
        逛 3D 迴廊
        <svg width="40" height="16" viewBox="0 0 40 16" aria-hidden="true" fill="none" stroke="currentColor">
          <path d="M0 8h38M31 1l7 7-7 7"/>
        </svg>
      </span>
    </PaintedWorldLink>
    <p class="museum-entrance__footnote">37 幅掛畫 ／ 27 間立體展間</p>
  </section>
</template>

<style scoped>
.museum-entrance { position: relative; display: grid; grid-template-columns: minmax(20rem,.9fr) minmax(0,1.1fr); grid-template-rows: auto minmax(0,1fr) auto auto; grid-template-areas: "edition work" "intro work" "routes work" "footnote work"; gap: 0 clamp(1.5rem,4vw,4rem); min-height: min(830px,calc(100svh - 5rem)); padding: clamp(1.5rem,3vw,3rem) clamp(1.5rem,4vw,4.5rem) clamp(3rem,5vw,4.5rem); color: var(--museum-ink); background: radial-gradient(ellipse at 15% 8%,#fdf7ea,transparent 44%),var(--museum-light); border-bottom: 1px solid var(--museum-line); overflow: hidden; }
.museum-entrance__edition { grid-area: edition; display: flex; align-items: center; gap: .85rem; color: var(--museum-muted); font-size: .65rem; font-weight: 600; letter-spacing: .2em; }
.museum-entrance__seal { display: grid; place-items: center; width: 2.2rem; height: 2.2rem; color: var(--museum-light); background: var(--museum-mark); font-family: var(--font-jp,serif); font-size: 1.125rem; letter-spacing: 0; transform: rotate(-5deg); }
.museum-entrance__intro { grid-area: intro; align-self: center; min-width: 0; padding: 2.5rem 0; }
.museum-entrance__eyebrow { margin: 0 0 1.3rem; color: var(--museum-mark); font-size: .78rem; letter-spacing: .24em; }
.museum-entrance__intro h1 { margin: 0; font-family: var(--font-jp,'Noto Serif JP',serif); font-size: clamp(4rem,7.7vw,8.75rem); line-height: 1.18; font-weight: 300; letter-spacing: .14em; }
.museum-entrance__subtitle { margin: .4rem 0 0; font-size: clamp(.92rem,1.25vw,1.15rem); letter-spacing: .25em; }
.museum-entrance__lead { margin: 2.35rem 0 0; color: var(--museum-muted); font-size: clamp(.85rem,1vw,.98rem); line-height: 2.1; letter-spacing: .05em; }
.museum-entrance__routes {
  grid-area: routes;
  display: block;
  max-width: 27rem;
  color: #fffaed;
  background: #143e36;
  text-decoration: none;
}
.museum-entrance__routes:focus-visible { outline: 2px solid var(--museum-mark); outline-offset: 4px; }
.museum-entrance__strip { display: flex; gap: 2px; overflow: hidden; background: var(--museum-light); }
.museum-entrance__strip img { object-fit: cover; width: 0; flex: 1; height: clamp(74px, 10svh, 104px); transition: flex-grow .6s; }
.museum-entrance__pass { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.4rem; font-size: 1.05rem; letter-spacing: .12em; }
.museum-entrance__pass svg { color: #edcc95; transition: transform .35s; }
@media (hover: hover) {
  .museum-entrance__strip img:hover { flex-grow: 1.65; }
  .museum-entrance__routes:hover svg { transform: translateX(6px); }
}
.museum-entrance__footnote { grid-area: footnote; margin: 1.15rem 0 0; color: var(--museum-muted); font-size: .68rem; letter-spacing: .2em; }
.museum-entrance__work { grid-area: work; align-self: center; display: flex; flex-direction: column; min-width: 0; height: min(690px,calc(100svh - 12rem)); min-height: 420px; margin: 0; }
.museum-entrance__picture { display: block; flex: 1; min-height: 0; overflow: hidden; background: var(--museum-warm); }
.museum-entrance__picture img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 52% center; }
.museum-entrance__plaque { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: baseline; gap: .3rem 1rem; padding-top: .85rem; color: var(--museum-muted); font-size: .75rem; letter-spacing: .06em; }
.museum-entrance__plaque strong { color: var(--museum-ink); font-size: .9rem; font-weight: 400; }
:global(html.dark .museum-entrance) { background: radial-gradient(ellipse at 15% 8%,#3a3029,transparent 46%),var(--museum-light); }
:global(html.dark .museum-entrance__picture img) { filter: brightness(.9); }
@media (max-width: 740px) {
  .museum-entrance {
    grid-template-columns: minmax(0,1fr);
    grid-template-rows: auto auto auto auto auto;
    grid-template-areas: "edition" "intro" "work" "routes" "footnote";
    min-height: auto;
    padding: 1rem 1rem 1.5rem;
  }
  .museum-entrance__intro { padding: 1.1rem 0 1.2rem; }
  .museum-entrance__intro h1 { font-size: clamp(2.8rem,13vw,4.5rem); }
  .museum-entrance__eyebrow, .museum-entrance__lead { display: none; }
  .museum-entrance__work { width: 100%; height: clamp(14rem,42svh,26rem); min-height: 0; margin-bottom: 1rem; }
  .museum-entrance__picture img { object-position: center 59%; }
  .museum-entrance__plaque { padding: .5rem 0 0; }
  .museum-entrance__routes { max-width: none; }
  .museum-entrance__pass { padding: .8rem 1rem; font-size: .95rem; }
  .museum-entrance__strip img { height: clamp(52px,8svh,74px); }
  .museum-entrance__footnote { margin-top: .75rem; }
}
@media (max-height: 690px) and (max-width: 740px) {
  .museum-entrance__edition { display: none; }
  .museum-entrance__intro { padding-top: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .museum-entrance__strip img, .museum-entrance__pass svg { transition: none; }
}
</style>
