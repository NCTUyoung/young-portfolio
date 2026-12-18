const EYE_HEIGHT = 1.66
const BODY_RADIUS = .28
const WALL_DISTANCE = 12
const SCULPTURE_X = 0
const SCULPTURE_Z = -.16
const SCULPTURE_RADIUS = 1.18 + BODY_RADIUS
// Positive X half of the symmetrical floor plan. Allow the same shoulder
// clearance as the surrounding walls. Each step is at most ten centimetres.
const fittings = [
  [1.45,5.11,3.60,5.58],
  [5.32,5.76,5.08,5.52],
  [1.68,1.82,5.86,7.49],
  [4.49,5.61,-3.125,-.475]
]
const PITCH_LIMIT = Math.PI * .47
const WALLS = Array.from({ length: 10 }, (_, index) => {
  const angle = index * Math.PI / 5
  return { x: -Math.sin(angle), z: -Math.cos(angle) }
})

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

// Projects a visitor-sized circle into the walkable decagon and off the sculpture.
export function constrainHallPosition(x, z) {
  for (let pass = 0; pass < 2; pass++) {
    for (const normal of WALLS) {
      const excess = x * normal.x + z * normal.z - (WALL_DISTANCE - BODY_RADIUS)
      if (excess > 0) {
        x -= normal.x * excess
        z -= normal.z * excess
      }
    }
    for (const [left,right,back,front] of fittings) {
      const sign = Math.sign(x)
      const ax = Math.abs(x)
      const a = left - BODY_RADIUS, b = right + BODY_RADIUS
      const c = back - BODY_RADIUS, d = front + BODY_RADIUS
      if (ax <= a || ax >= b || z <= c || z >= d) continue
      const closest = Math.min(ax - a, b - ax, z - c, d - z)
      if (closest === ax - a) x = sign * a
      else if (closest === b - ax) x = sign * b
      else if (closest === z - c) z = c
      else z = d
    }
    const dx = x - SCULPTURE_X
    const dz = z - SCULPTURE_Z
    const distance = Math.hypot(dx, dz)
    if (distance < SCULPTURE_RADIUS) {
      const scale = SCULPTURE_RADIUS / (distance || 1)
      x = SCULPTURE_X + (distance ? dx : 0) * scale
      z = SCULPTURE_Z + (distance ? dz : 1) * scale
    }
  }
  return { x, z }
}

export function createHallWalk({ camera, canvas, stick, draw, onChange }) {
  let active = false
  let bounds
  let x = 0
  let z = 3
  let yaw = 0
  let pitch = 0
  let lastTime = null
  let lookPointer = null
  let stickPointer = null
  let stickX = 0
  let stickY = 0
  let shifted = false
  let suppressClick = false
  const pressed = new Set()

  function report() {
    const height = bounds?.height ?? EYE_HEIGHT
    if (bounds) {
      const facing = Math.atan2(x - bounds.target[0], z - bounds.target[2])
      const delta = Math.atan2(Math.sin(yaw - facing), Math.cos(yaw - facing))
      yaw = facing + clamp(delta, -bounds.turn, bounds.turn)
      pitch = clamp(pitch, -.92, .86)
    }
    camera.position.set(x, height, z)
    const horizontal = Math.cos(pitch)
    camera.lookAt(x - Math.sin(yaw) * horizontal, height + Math.sin(pitch), z - Math.cos(yaw) * horizontal)
    onChange?.({ x, z, yaw, pitch })
    draw()
  }

  function clearInputs() {
    pressed.clear()
    shifted = false
    lookPointer = null
    stickPointer = null
    stickX = 0
    stickY = 0
    stick?.style.setProperty('--stick-x', '0px')
    stick?.style.setProperty('--stick-y', '0px')
    lastTime = null
  }

  function step(dx, dz) {
    const length = Math.hypot(dx, dz)
    const count = Math.max(1, Math.ceil(length / .10))
    for (let i = 0; i < count; i++) {
      const constrain = bounds?.constrain ?? constrainHallPosition
      const next = constrain(x + dx / count, z + dz / count)
      x = next.x
      z = next.z
    }
    report()
  }

  function moveAlong(forward, right, distance) {
    distance *= bounds?.pace ?? 1
    const length = Math.hypot(forward, right)
    if (!length) return
    const scale = Math.max(length, 1)
    forward /= scale
    right /= scale
    step((-Math.sin(yaw) * forward + Math.cos(yaw) * right) * distance,
      (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * distance)
  }

  function editableTarget(target) {
    return target instanceof Element && !!target.closest('input, textarea, select, button, a, [contenteditable], [role="dialog"]')
  }

  const keyDirections = {
    KeyQ: 'turnLeft', KeyE: 'turnRight',
    KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  }

  function keyDown(event) {
    if (!active || event.altKey || event.ctrlKey || event.metaKey || editableTarget(event.target)) return
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      shifted = true
      return
    }
    const direction = keyDirections[event.code]
    if (!direction) return
    // Integrate up to each edge so a press between two slow frames still moves.
    if (!pressed.has(direction)) {
      update(event.timeStamp)
      pressed.add(direction)
    }
    event.preventDefault()
    draw()
  }

  function keyUp(event) {
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') shifted = false
    const direction = keyDirections[event.code]
    if (pressed.has(direction)) {
      update(event.timeStamp)
      pressed.delete(direction)
    }
  }

  function pointerDown(event) {
    if (!active || lookPointer || (event.pointerType === 'mouse' && event.button !== 0)) return
    suppressClick = false
    lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY,
      originX: event.clientX, originY: event.clientY, dragged: false }
    canvas.setPointerCapture?.(event.pointerId)
  }

  function pointerMove(event) {
    if (!active || lookPointer?.id !== event.pointerId) return
    const dx = event.clientX - lookPointer.x
    const dy = event.clientY - lookPointer.y
    lookPointer.x = event.clientX
    lookPointer.y = event.clientY
    if (Math.abs(dx) + Math.abs(dy) > 0) {
      lookPointer.dragged = lookPointer.dragged ||
        Math.hypot(event.clientX - lookPointer.originX, event.clientY - lookPointer.originY) > 7
      yaw -= dx * .0032
      pitch = clamp(pitch - dy * .0032, -PITCH_LIMIT, PITCH_LIMIT)
      report()
    }
  }

  function pointerEnd(event) {
    if (lookPointer?.id !== event.pointerId) return
    suppressClick = lookPointer.dragged
    lookPointer = null
    if (event.type === 'pointercancel') clearInputs()
  }

  function suppressDraggedClick(event) {
    if (!suppressClick) return
    suppressClick = false
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  function updateStick(event) {
    update(event.timeStamp)
    const rect = stick.getBoundingClientRect()
    const radius = Math.max(1, Math.min(rect.width, rect.height) * .34)
    let dx = event.clientX - rect.left - rect.width / 2
    let dy = event.clientY - rect.top - rect.height / 2
    const length = Math.hypot(dx, dy)
    if (length > radius) { dx *= radius / length; dy *= radius / length }
    stickX = dx / radius
    stickY = dy / radius
    stick.style.setProperty('--stick-x', `${dx}px`)
    stick.style.setProperty('--stick-y', `${dy}px`)
    draw()
  }

  function stickDown(event) {
    if (!active || stickPointer !== null) return
    stickPointer = event.pointerId
    stick.setPointerCapture?.(event.pointerId)
    event.stopPropagation()
    event.preventDefault()
    updateStick(event)
  }

  function stickMove(event) {
    if (stickPointer !== event.pointerId) return
    event.stopPropagation()
    event.preventDefault()
    updateStick(event)
  }

  function stickEnd(event) {
    if (stickPointer !== event.pointerId) return
    event.stopPropagation()
    update(event.timeStamp)
    stickPointer = null
    stickX = stickY = 0
    stick.style.setProperty('--stick-x', '0px')
    stick.style.setProperty('--stick-y', '0px')
    if (event.type === 'pointercancel') clearInputs()
  }

  function wheel(event) {
    if (!active) return
    event.preventDefault()
    moveAlong(event.deltaY < 0 ? 1 : -1, 0, Math.min(.65, Math.abs(event.deltaY) * .0025))
  }

  function visibility() { if (document.hidden) clearInputs() }
  function start(pose, area) {
    bounds = area
    if (!pose) {
      const direction = camera.position.clone()
      camera.getWorldDirection(direction)
      pose = { x: camera.position.x, z: camera.position.z,
        yaw: Math.atan2(-direction.x, -direction.z), pitch: Math.asin(clamp(direction.y, -1, 1)) }
    }
    const position = (bounds?.constrain ?? constrainHallPosition)(pose.x, pose.z)
    x = position.x
    z = position.z
    yaw = pose.yaw || 0
    pitch = clamp(pose.pitch || 0, -PITCH_LIMIT, PITCH_LIMIT)
    clearInputs()
    active = true
    report()
  }

  function stop() {
    active = false
    bounds = undefined
    clearInputs()
  }

  function update(time) {
    if (!active) return
    // A queued animation frame can predate the last keyboard or pointer event.
    if (lastTime !== null && time < lastTime) {
      draw()
      return
    }
    const dt = lastTime === null ? 0 : clamp((time - lastTime) / 1000, 0, .06)
    lastTime = time
    const turning = Number(pressed.has('turnLeft')) - Number(pressed.has('turnRight'))
    if (turning) { yaw += turning * dt * 1.7; report() }
    const forward = Number(pressed.has('forward')) - Number(pressed.has('back')) - stickY
    const right = Number(pressed.has('right')) - Number(pressed.has('left')) + stickX
    if (Math.abs(forward) > .08 || Math.abs(right) > .08) moveAlong(forward, right, dt * (shifted ? 4.2 : 2.5))
    if (turning || Math.abs(forward) > .08 || Math.abs(right) > .08) draw()
  }

  function move(direction, isPressed) {
    if (!['forward', 'back', 'left', 'right', 'turnLeft', 'turnRight'].includes(direction)) return
    if (isPressed) pressed.add(direction)
    else pressed.delete(direction)
    if (active && isPressed) draw()
  }

  function dispose() {
    stop()
    window.removeEventListener('keydown', keyDown)
    window.removeEventListener('keyup', keyUp)
    window.removeEventListener('blur', clearInputs)
    document.removeEventListener('visibilitychange', visibility)
    canvas.removeEventListener('pointerdown', pointerDown)
    canvas.removeEventListener('pointermove', pointerMove)
    canvas.removeEventListener('pointerup', pointerEnd)
    canvas.removeEventListener('pointercancel', pointerEnd)
    canvas.removeEventListener('click', suppressDraggedClick, true)
    canvas.removeEventListener('wheel', wheel)
    stick?.removeEventListener('pointerdown', stickDown)
    stick?.removeEventListener('pointermove', stickMove)
    stick?.removeEventListener('pointerup', stickEnd)
    stick?.removeEventListener('pointercancel', stickEnd)
  }

  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', clearInputs)
  document.addEventListener('visibilitychange', visibility)
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', pointerEnd)
  canvas.addEventListener('pointercancel', pointerEnd)
  canvas.addEventListener('click', suppressDraggedClick, true)
  canvas.addEventListener('wheel', wheel, { passive: false })
  stick?.addEventListener('pointerdown', stickDown)
  stick?.addEventListener('pointermove', stickMove)
  stick?.addEventListener('pointerup', stickEnd)
  stick?.addEventListener('pointercancel', stickEnd)

  return { start, stop, update, pose: () => ({ x, z, yaw, pitch }), move, dispose, get active() { return active } }
}
