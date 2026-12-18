import { printPostcard } from './effects/postcard.js'
import { printTicket } from './effects/admission.js'
import { hallWallForYear, wallAngles } from './hall-hanging.js'
import { discoveries } from './effects/exploration.js'

const $ = selector => document.querySelector(selector)
const canvas = $('canvas')
const shell = $('#scene')
const still = $('.still')
const arrivalTitle = $('#arrival-title')
const arrivalStage = $('#arrival-stage')

// Allow a preview to paint before creating a WebGL context or releasing the previous scene.
function afterPaint() {
  return document.hidden ? Promise.resolve() : new Promise(resolve => {
    requestAnimationFrame(() => setTimeout(resolve, 0))
  })
}
const dialog = $('dialog')
const roomTitle = $('#room-title')
const index = $('.room-index')
const doors = $('.doors')
const years = $('.years')
const hallView = $('#hall-view')
const walkButton = $('#walk-toggle')
const walkEnter = $('#walk-enter')
const quiet = $('#quiet')
const guide = $('#guide')
const resumeWalk = $('#resume-walk')
const previewWall = $('#wall-preview')
const mobile = matchMedia('(max-width: 650px)')
const isEmbedded = document.documentElement.dataset.embed === '1'
const source = new URLSearchParams(location.search).get('from')

function setStill(src, mobileSrc, description) {
  const source = still.querySelector('source')
  const image = still.querySelector('img')
  if (source.getAttribute('srcset') !== mobileSrc) source.setAttribute('srcset', mobileSrc)
  if (image.getAttribute('src') !== src) image.src = src
  image.alt = description
}

async function readJSON(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('展覽資料未能載入')
  return response.json()
}

async function mount() {
  let data
  let registry
  try {
    const inline = $('#exhibit-data')
    ;[data, registry] = await Promise.all([
      inline ? JSON.parse(inline.textContent) : readJSON('./exhibition.json'),
      readJSON('./work-registry.json')
    ])
  } catch {
    shell.setAttribute('aria-busy', 'false')
    shell.dataset.ready = 'true'
    $('#status').className = 'notice'
    $('#status').textContent = '展覽資料未能載入，請重新整理。'
    return
  }
  const works = new Map(registry.map(work => [work.id, work]))
  const yearOptions = [...new Set(registry.map(work => work.year))].sort((a, b) => a - b)
  const paintings = [...registry, ...(data.archive ?? [])]
  const artById = new Map(paintings.map(item => [item.id, item]))
  const stops = $('.stations')
  const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'near', ArrowDown: 'far', '+': 'near', '-': 'far' }

  function roomFromHash() {
    const id = location.hash.slice(1)
    return works.has(id) ? id : 'hall'
  }

  const savedWork = works.get(history.state?.paintedWorldsWork)
  const origin = source === 'work' ? (savedWork ?? works.get(roomFromHash())) : undefined
  $('#gallery-link').hidden = isEmbedded || location.protocol === 'file:'
  if (!isEmbedded) {
    const link = $('#source-return')
    if (source === 'home') {
      link.href = '../'
      link.textContent = '回到首頁'
    } else if (source === 'light') {
      link.href = '../exhibition/light/#painting'
      link.textContent = '回到繪作站'
    } else if (origin) {
      const gallery = new URL($('#gallery-link').href)
      gallery.searchParams.set('image', origin.workId)
      link.href = gallery.href
      link.textContent = '回到《' + origin.art.title + '》'
      if (!savedWork) history.replaceState({ ...history.state, paintedWorldsWork: origin.id }, '')
    }
    if (link.textContent) {
      link.hidden = false
      $('#gallery-link').hidden = true
    }
  }

  let room = roomFromHash()
  let year = works.get(room)?.year ?? yearOptions.at(-1)
  let station = 0
  let closeup = false
  let viewBeforeCloseup = 'overview'
  let live = false
  let loading = false
  let engine
  let enginePromise
  let revision = 0
  let walking = false
  let pausedPose
  let wallSelected = false
  let previewing = false
  let savedWalk
  let savedView
  let reticle
  let archivePose
  let wall = hallView.value
  let hallYear = year
  const explore = $('#explore')
  const field = $('#field')
  const marker = $('#find-light')
  const lightSwitch = $('#light-switch')
  const note = $('#field-note')
  let exploring = false
  let lit = false
  let noteTimer
  const found = new Set()

  function tell(text) {
    clearTimeout(noteTimer)
    note.textContent = text
    note.hidden = false
    noteTimer = setTimeout(() => { note.hidden = true }, 5700)
  }

  function switchLight() {
    if (!exploring) return
    lit = !lit
    engine.illuminate(lit)
    const [name,,, hint] = discoveries[room]
    if (lit) found.add(room)
    tell(lit ? hint : '已恢復原光線')
    for (const control of [marker, lightSwitch]) control.setAttribute('aria-pressed', String(lit))
    lightSwitch.textContent = lit ? '恢復原光' : '點亮' + name
    canvas.focus({ preventScroll: true })
  }

  function setExploring(active) {
    if (exploring === active) return
    exploring = active
    shell.dataset.exploring = String(active)
    explore.setAttribute('aria-pressed', String(active))
    explore.querySelector('span').textContent = active ? '結束探索' : '探索畫界'
    field.hidden = !active
    marker.hidden = true
    if (active) {
      if (!guide.hidden) setGuide(false)
      const [name] = discoveries[room]
      marker.setAttribute('aria-label', name)
      marker.title = name
      lightSwitch.textContent = '點亮' + name
      lit = false
      for (const control of [marker, lightSwitch]) control.setAttribute('aria-pressed', 'false')
      tell(mobile.matches ? '搖桿移動，滑動環看，點星光改變光線。' : 'WASD 移動，拖曳環看，點星光或按 Enter。')
      setWalking(true)
    } else {
      clearTimeout(noteTimer)
      setWalking(false)
      engine.illuminate(false)
      if (live) engine.setView(view())
    }
    refresh()
  }

  explore.onclick = () => setExploring(!exploring)
  lightSwitch.onclick = marker.onclick = switchLight
  // A drag on the canvas can suppress the next synthesized click on touch
  // devices. Accept a release on the same control and cancel the duplicate.
  for (const control of [explore, marker, lightSwitch, $('#recenter'), $('#postcard')]) {
    control.addEventListener('touchend', event => {
      if (!event.cancelable || event.changedTouches.length !== 1) return
      const touch = event.changedTouches[0]
      if (!control.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return
      event.preventDefault()
      control.click()
    }, { passive: false })
  }
  $('#recenter').onclick = () => {
    engine.walk()
    canvas.focus({ preventScroll: true })
  }
  $('#postcard').onclick = () => {
    const work = works.get(room)
    engine.capture(frame => {
      const card = printPostcard(frame, work, lit)
      card.toBlob(blob => {
        if (!blob) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = '畫界明信片－' + work.title + '.png'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      })
    })
    canvas.focus({ preventScroll: true })
  }

  function view() {
    if (room === 'hall') {
      if (closeup) return data.figureView
      if (engine) return hallView.value === 'overview' ? engine.hallOverview() : engine.hallView(hallView.value)
      return data.hallView[mobile.matches ? 'mobile' : 'desktop']
    }
    const v = data.rooms[room].views[station]
    return mobile.matches ? { ...v, target: v.mobileTarget ?? v.target, fov: v.mobileFov } : v
  }

  const yearWorks = () => paintings.filter(work => work.year === year)
  const wallName = name => name.startsWith('archive') ? '2018　原畫' : name + '　展牆'

  // Plan and camera use the same coordinates. North in the plan is the garden.
  const vertices = Array.from({ length: 10 }, (_, i) => {
    const angle = (i + .5) * Math.PI / 5
    return [-12.62 * Math.sin(angle), -12.62 * Math.cos(angle)].join(',')
  })
  $('#floor-plan').setAttribute('d', 'M' + vertices.join('L') + 'Z')
  for (const [name, degrees] of Object.entries(wallAngles)) {
    const angle = degrees * Math.PI / 180
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    label.setAttribute('x', -14.3 * Math.sin(angle))
    label.setAttribute('y', -14.3 * Math.cos(angle))
    label.textContent = name.startsWith('archive') ? '18' : name.slice(-2)
    $('#locator').append(label)
  }

  const services = { billetterie: '領取免費紀念票', concierge: '查詢展間導覽' }
  const visitor = $('#visitor')
  const locationLabel = $('#wall-name')
  const navigation = {
    stick: $('#walk-stick'),
    source: id => artById.get(id)?.art.src,
    onMarker({ x, y, z }) {
      const visible = exploring && Math.abs(z) < 1 && Math.abs(x) < 1 - 50 / innerWidth &&
        y < 1 - 152 / innerHeight && y > -1 + 258 / innerHeight
      if (marker.hidden === visible) marker.hidden = !visible
      if (!visible) return
      const left = ((x + 1) * 50).toFixed(3) + '%'
      const top = ((1 - y) * 50).toFixed(3) + '%'
      if (marker.style.left !== left) marker.style.left = left
      if (marker.style.top !== top) marker.style.top = top
    },
    onPose({ x, z, yaw, pitch }) {
      const dx = x.toFixed(3), dz = z.toFixed(3)
      const angle = yaw.toFixed(4), tilt = pitch.toFixed(4)
      const state = shell.dataset
      if (state.walkPitch !== tilt) state.walkPitch = tilt
      if (state.walkX === dx && state.walkZ === dz && state.walkYaw === angle) return
      if (state.walkX !== dx) state.walkX = dx
      if (state.walkZ !== dz) state.walkZ = dz
      if (state.walkYaw !== angle) state.walkYaw = angle
      if (exploring) return
      visitor.setAttribute('transform', 'translate(' + x + ' ' + z + ') rotate(' + (-yaw * 180 / Math.PI) + ')')
      // Find the wall at the end of the viewing ray, including off-centre positions.
      let nearest = Infinity
      let facing = ''
      for (let i = -4; i <= 5; i++) {
        const a = i * Math.PI / 5
        const alignment = Math.cos(yaw - a)
        if (alignment <= 0) continue
        const d = (12 + x * Math.sin(a) + z * Math.cos(a)) / alignment
        if (d >= nearest) continue
        nearest = d
        facing = i === 0 ? '庭園' : i === 5 ? '入口' : wallName(Object.keys(wallAngles).find(k => wallAngles[k] === i * 36))
      }
      if (locationLabel.textContent !== facing) locationLabel.textContent = facing
    },
    onAim(id) {
      reticle = id
      walkEnter.hidden = !id
      if (id) walkEnter.textContent = services[id] ?? ((works.has(id) ? '進入' : '看原畫') + '《' + artById.get(id).title + '》')
    }
  }

  // The scene stays fixed to the viewport. The guide never changes its size.
  function setWalking(active, pose) {
    walking = active
    shell.dataset.walking = String(active)
    $('#walk-hud').hidden = !active
    if (active) {
      engine.walk(pose)
      canvas.focus({ preventScroll: true })
    } else engine?.stopWalk()
  }

  function setGuide(open, preview = false) {
    if (open && exploring) setExploring(false)
    const hall = room === 'hall'
    guide.hidden = !open
    if (open) document.body.dataset.guide = 'open'
    else delete document.body.dataset.guide
    if (hall) {
      if (open) wallSelected = false
      previewing = preview
      if (walking) {
        pausedPose = engine.pose()
        setWalking(false)
      }
      if (!open && live) {
        if (preview) {
          pausedPose = undefined
          engine.setView(view())
        } else {
          if (closeup) {
            closeup = false
            hallView.value = viewBeforeCloseup
            engine.setView(view())
          }
          setWalking(true, wallSelected ? undefined : pausedPose)
          pausedPose = undefined
        }
      }
    }
    refresh()
    if (open) {
      guide.scrollTop = 0
      roomTitle.focus({ preventScroll: true })
    } else if (live) canvas.focus({ preventScroll: true })
    else (hall ? walkButton : quiet).focus({ preventScroll: true })
  }

  function openPainting(id) {
    if (!id || room !== 'hall') return
    if (Object.hasOwn(services, id)) openService(id)
    else if (works.has(id)) goToRoom(id)
    else if (artById.has(id)) openOriginal(id)
  }

  function focusWall(name) {
    // Choosing from the index may preview a different wall. Keep the visitor’s
    // location until they explicitly resume walking from that wall.
    wallSelected = true
    savedView = savedWalk = undefined
    closeup = false
    hallView.value = name
    if (name !== 'overview') year = name.startsWith('archive') ? 2018 : Number(name)
    renderDoors()
    refresh()
    if (live) engine.setView(view(), true)
    if (shell.dataset.hangingCount) shell.dataset.hangingYear = String(year)
  }

  function renderDoors() {
    $('.index-header__mark').textContent = found.size
      ? '已點亮　' + found.size + ' / ' + registry.length + ' 間畫界'
      : paintings.length + ' 幅掛畫　／　' + registry.length + ' 間畫界'
    for (const button of years.children) button.setAttribute('aria-pressed', String(Number(button.dataset.year ?? 2018) === year))
    const selection = yearWorks()
    doors.replaceChildren(...selection.map(work => {
      const link = document.createElement('a')
      link.href = works.has(work.id) ? '#' + work.id : work.art.src
      if (work.wall) link.dataset.print = work.id
      else link.dataset.door = work.id
      const image = document.createElement('img')
      image.width = 54
      image.height = 70
      image.decoding = 'async'
      image.loading = 'lazy'
      image.alt = ''
      image.src = work.art.thumb
      const title = document.createElement('strong')
      title.textContent = work.art.title
      link.append(image, title)
      if (found.has(work.id)) {
        link.dataset.discovered = 'true'
        link.title = '已點亮' + discoveries[work.id][0]
      }
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        openPainting(work.id)
      }
      return link
    }))
    doors.scrollTop = 0
    $('#status').textContent = year + ' 年，' + selection.length + ' 幅作品'
  }

  $('#archive-toggle').onclick = () => focusWall(hallView.value === 'archive-a' ? 'archive-b' : 'archive-a')
  for (const option of yearOptions) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.year = String(option)
    button.textContent = String(option)
    button.onclick = () => focusWall(hallWallForYear(option))
    years.append(button)
  }

  function selectStation(position) {
    if (exploring) setExploring(false)
    station = position
    refresh()
    if (live) engine.setView(view(), true)
    $('#status').textContent = data.rooms[room].views[station].label
  }

  function refresh() {
    const hall = room === 'hall'
    const settings = data.rooms[room]
    const work = works.get(room)
    const shot = hall ? Number(closeup) : station
    const point = settings?.views?.[station]
    const description = point?.description ?? (hall
      ? (closeup ? '中央雕像《唯一真神》' : '畫界迴廊與中央雕像《唯一真神》')
      : work.art.title)
    const title = work?.title ?? settings.title
    if (roomTitle.textContent !== title) {
      roomTitle.textContent = title
      document.title = title + '｜Young Portfolio'
    }
    const previousWorld = document.body.dataset.world
    document.body.dataset.world = room
    document.body.dataset.immersive = hall ? (walking ? 'walk' : 'hall') : 'art'
    if (isEmbedded && (previousWorld === 'hall') !== hall) {
      window.parent.postMessage({ type: 'painted-world:room', open: !hall }, location.origin)
    }
    document.body.dataset.mode = live ? 'webgl' : 'stills'
    document.body.dataset.stop = String(station)
    $('#visitor-services').hidden = !hall
    $('#sculpture').hidden = !hall
    $('#sculpture').textContent = closeup ? '回到展廊' : '近看雕像'
    $('.room-route').hidden = hall
    index.hidden = !hall
    // Only attach the current year's thumbnail URLs when the corridor is shown.
    if (hall && !doors.childElementCount) renderDoors()
    $('.work-plaque').hidden = hall
    if (work) {
      const artTitle = $('#work-title')
      artTitle.textContent = work.art.title
      artTitle.hidden = work.art.title === title
      $('#catalog').textContent = '數位繪畫　／　' + work.art.date
    }

    stops.hidden = !point
    if (stops.dataset.room !== room) {
      stops.dataset.room = room
      stops.replaceChildren(...(settings?.views ?? []).map((stop, position) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = stop.label
        button.setAttribute('aria-label', stop.label)
        const cue = document.createElement('span')
        cue.id = 'station-cue-' + position
        cue.className = 'station-cue'
        button.setAttribute('aria-describedby', cue.id)
        button.append(cue)
        button.onclick = () => selectStation(position)
        return button
      }))
    }
    Array.from(stops.children).forEach((button, position) => {
      button.setAttribute('aria-pressed', String(position === station))
      button.querySelector('.station-cue').textContent = position === station ? '目前站點' : position === station + 1 ? '下一站' : ''
    })

    $('#back').hidden = hall
    walkButton.hidden = !hall
    walkButton.setAttribute('aria-expanded', String(hall && !guide.hidden))
    walkButton.querySelector('span').textContent = guide.hidden ? '作品索引' : live ? '繼續走動' : '收起索引'
    resumeWalk.hidden = !hall || walking || !guide.hidden || !live
    previewWall.hidden = !hall
    previewWall.textContent = closeup ? '只看雕像' : hallView.value === 'overview' ? '只看全景' : '只看展牆'
    quiet.hidden = hall
    explore.hidden = hall || !live || !guide.hidden
    quiet.setAttribute('aria-expanded', String(!hall && !guide.hidden))
    quiet.textContent = guide.hidden ? '展開導覽' : '收起導覽'
    if (!live && hall && !closeup && hallView.value !== 'overview') {
      const stillName = './media/hall-' + hallView.value
      setStill(stillName + '.webp', stillName + '-mobile.webp', description)
    } else if (!live) {
      const src = settings?.stills[shot] ?? work.art.thumb
      setStill(src, settings?.mobileStills?.[shot] ?? src, description)
    }
    still.hidden = live && !loading
    if (loading && arrivalTitle.textContent !== title) arrivalTitle.textContent = title
    shell.setAttribute('aria-busy', String(loading))
    shell.dataset.ready = String(!loading)
    shell.dataset.preview = String(!settings)
    canvas.tabIndex = live ? 0 : -1
    if (live) canvas.setAttribute('aria-label', exploring ? '探索畫界。方向鍵移動，Q、E 轉身，Enter 切換光線，Esc 結束探索。'
      : walking ? '自由走動。方向鍵移動，Q、E 轉身，拖曳環看，按 Enter 進入畫作，Esc 開啟作品索引。' : description.replace(/。$/, '') + '。可用方向鍵調整角度與遠近。')
    canvas.setAttribute('aria-hidden', String(!live))
    $('.view-tools').hidden = !live
    hallView.hidden = !hall
    $('#view-caption').hidden = !point
    $('#view-caption').textContent = point ? description : ''
    $('#hint').textContent = !settings ? '展間準備中，原作已可觀看。'
      : live ? (hall ? '點選掛畫，或選年份移到展牆。' : '拖曳環看，可用雙指縮放。')
      : loading ? '立體場景載入中。' : (hall ? '從作品索引進入畫中展間。' : '目前顯示展間定格。')
  }

  async function showScene() {
    const run = ++revision
    loading = Object.hasOwn(data.models, room)
    arrivalStage.textContent = '載入中'
    refresh()
    if (!loading) return
    const preview = afterPaint()
    enginePromise ??= Promise.all([import('./renderer.js'), preview])
      .then(([{ createExhibition }]) => createExhibition(canvas, data, openPainting, navigation))
      .catch(() => undefined)
    await preview
    if (run !== revision) return
    engine = await enginePromise
    if (run !== revision) return
    if (engine) {
      try {
        const shown = await engine.show(room, view(), paintings)
        if (run !== revision) return
        if (shown) {
          const hall = room === 'hall'
          let count
          if (hall) {
            arrivalStage.textContent = '載入展牆'
            count = await engine.hangPaintings(paintings)
            if (run !== revision) return
          }
          arrivalStage.textContent = '準備光影'
          await engine.prepare()
          if (run !== revision) return
          // A visitor can change the station or open the guide during loading.
          engine.setView(hall && savedView ? savedView : view())
          if (hall) {
            if (guide.hidden && !previewing) setWalking(true, savedWalk)
            else if (!guide.hidden) pausedPose = savedWalk
            savedWalk = undefined
          }
          engine.present()
          await new Promise(resolve => requestAnimationFrame(resolve))
          if (run !== revision) return
          live = true
          if (hall) {
            shell.dataset.hangingCount = String(count)
            shell.dataset.hangingYear = String(year)
            if (count !== paintings.length) $('#status').textContent = '部分掛畫未能載入，仍可從作品索引進入。'
          }
        }
      } catch (error) {
        if (run !== revision) return
        if (walking) setWalking(false)
        engine.clear()
        console.warn('Using the still image for', room, error)
      }
    }
    loading = false
    refresh()
    if (walking) canvas.focus({ preventScroll: true })
  }

  function onRoomChange(id) {
    if (id === room) return
    if (exploring) setExploring(false)
    archivePose = undefined
    if (dialog.open) dialog.close()
    if (room === 'hall') {
      wall = hallView.value
      // History may open an earlier room after the visitor changed the active wall.
      const incomingYear = works.get(id)?.year ?? year
      hallYear = walking ? year : incomingYear
      if (!walking && incomingYear !== year) wall = hallWallForYear(hallYear)
      savedWalk = walking ? engine.pose() : pausedPose
      savedView = live && !walking && !closeup && incomingYear === year ? engine.currentView() : undefined
    }
    if (walking) setWalking(false)
    pausedPose = undefined
    previewing = wallSelected = false
    guide.hidden = true
    delete document.body.dataset.guide
    delete shell.dataset.hangingYear
    delete shell.dataset.hangingCount
    room = id
    if (room === 'hall') {
      year = hallYear
      hallView.value = wall
      renderDoors()
    }
    station = 0
    closeup = live = false
    void showScene()
    const control = room === 'hall' ? walkButton : $('#back')
    control.focus({ preventScroll: true })
  }

  function goToRoom(id) {
    if (id === room) return
    if (!isEmbedded) history.pushState(history.state, '', '#' + id)
    onRoomChange(id)
  }

  $('#back').onclick = () => goToRoom('hall')
  $('#sculpture').onclick = () => {
    if (!closeup) viewBeforeCloseup = hallView.value
    closeup = !closeup
    hallView.value = closeup ? 'overview' : viewBeforeCloseup
    refresh()
    if (live) engine.setView(view(), true)
  }
  hallView.onchange = () => focusWall(hallView.value)
  walkButton.onclick = () => setGuide(guide.hidden)
  resumeWalk.onclick = () => setGuide(false)
  previewWall.onclick = () => setGuide(false, true)
  walkEnter.onclick = () => openPainting(reticle)
  quiet.onclick = () => setGuide(guide.hidden)

  function adjacent(step) {
    const at = registry.findIndex(item => item.id === room)
    if (at >= 0) goToRoom(registry[(at + step + registry.length) % registry.length].id)
  }
  $('#previous').onclick = () => adjacent(-1)
  $('#next').onclick = () => adjacent(1)

  let ticket
  const directions = $('#directions')
  const saveTicket = $('#save-ticket')
  function openService(id) {
    if (room !== 'hall' || dialog.open) return
    if (walking) {
      archivePose = engine.pose()
      engine.stopWalk()
    }
    const isTicket = id === 'billetterie'
    dialog.dataset.service = id
    $('#original-title').textContent = isTicket ? '售票處・入館紀念票' : '服務台・展間導覽'
    const image = dialog.querySelector('img')
    image.hidden = !isTicket
    $('#original-date').hidden = !isTicket
    directions.hidden = isTicket
    saveTicket.hidden = !isTicket
    if (isTicket) {
      ticket ??= printTicket()
      image.src = saveTicket.href = ticket
      image.alt = '畫界迴廊全館參觀券'
      $('#original-date').textContent = '全館免費參觀。這張紀念票可以存到你的裝置。'
    }
    dialog.showModal()
  }
  $('#ticket-desk').onclick = () => openService('billetterie')
  $('#service-desk').onclick = () => openService('concierge')
  $('#show-plan').onclick = () => {
    dialog.close()
    archivePose = undefined
    setGuide(true)
  }
  for (const [id, title] of [['2021-e39','橙香露台'],['2022-07-12','午後茶桌'],['2023-20','海風停靠'],
    ['2024-28','紅藍迴廊'],['2025-36','雙子'],['stage','紅色舞台']]) {
    const work = works.get(id)
    if (!work) continue
    const link = document.createElement('button')
    link.type = 'button'
    link.dataset.tour = id
    const image = document.createElement('img')
    image.src = data.rooms[id].stills[0]
    image.loading = 'lazy'
    image.alt = ''
    const label = document.createElement('span')
    label.textContent = title
    const yearLabel = document.createElement('small')
    yearLabel.textContent = String(work.year)
    link.append(image, yearLabel, label)
    link.onclick = () => goToRoom(id)
    directions.querySelector('nav').append(link)
  }

  function openOriginal(id) {
    if (walking) {
      archivePose = engine.pose()
      engine.stopWalk()
    }
    const { art } = artById.get(id)
    $('#original-title').textContent = art.title
    $('#original-date').textContent = art.date + '　數位繪畫'
    const image = dialog.querySelector('img')
    image.src = art.src
    image.alt = art.title
    dialog.showModal()
  }
  $('#original').onclick = () => openOriginal(room)
  $('#close').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      delete dialog.dataset.service
      directions.hidden = saveTicket.hidden = true
      dialog.querySelector('img').hidden = $('#original-date').hidden = false
      dialog.querySelector('img').removeAttribute('src')
    }
    if (archivePose && walking && live) {
      engine.walk(archivePose)
      canvas.focus({ preventScroll: true })
    }
    archivePose = undefined
  })
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const bounds = dialog.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close()
  })
  for (const button of document.querySelectorAll('[data-move]')) {
    button.onclick = () => { if (live) engine.move(button.dataset.move) }
  }
  canvas.onkeydown = event => {
    if (!walking && keys[event.key] && live) {
      event.preventDefault()
      engine.move(keys[event.key])
    }
  }
  window.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || dialog.open) return
    // The host dialog owns browser fullscreen, even when loading just focused the canvas.
    if (event.key === 'Escape' && isEmbedded && window.parent.document.fullscreenElement) return
    if (event.key === 'Escape' && (!guide.hidden || walking || previewing || !isEmbedded)) {
      event.preventDefault()
      if (event.repeat) return
      if (exploring) setExploring(false)
      else if (!guide.hidden || previewing) setGuide(false)
      else if (room === 'hall') setGuide(true)
      else goToRoom('hall')
    } else if (exploring && event.key === 'Enter' && event.target === canvas) {
      event.preventDefault()
      if (!event.repeat) switchLight()
    } else if (walking && event.key === 'Enter' && reticle && event.target === canvas) {
      event.preventDefault()
      if (!event.repeat) openPainting(reticle)
    }
  }, true)
  canvas.addEventListener('exhibit-lost', () => {
    ++revision
    live = false
    if (exploring) setExploring(false)
    delete shell.dataset.hangingYear
    delete shell.dataset.hangingCount
    if (walking) setWalking(false)
    savedWalk = savedView = undefined
    live = loading = false
    refresh()
  })
  canvas.addEventListener('exhibit-restored', showScene)
  mobile.addEventListener('change', () => {
    if (live && !walking) engine.setView(view())
    refresh()
  })
  let resizeFrame = 0
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      if (room === 'hall' && live && !closeup && !walking) engine.setView(view())
    })
  })
  window.addEventListener('hashchange', () => onRoomChange(roomFromHash()))

  await showScene()
}

if (isEmbedded) {
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
    event.preventDefault()
    if (event.repeat) return
    if (dialog.open) dialog.close()
    else window.parent.postMessage({ type: 'painted-world:close' }, location.origin)
  })
}

void mount()
