// A print keeps every pixel of the captured view; all typography lives on the mount.
const roomAccents = {
  '2021-e39': '#8c6843', '2021-13': '#69775b', '2021-01-14': '#866748',
  '2022-07-12': '#8c6b70', '2022-08-13': '#577c91', '2022-01-16': '#787a68',
  '2022-02-26': '#a08042', '2022-23': '#786483', '2022-15': '#607b65',
  '2023-22': '#637a8b', '2023-20': '#617f87', '2023-31': '#736b66',
  '2023-51': '#65717d', '2024-55': '#677584', '2024-23': '#84746b',
  '2024-18-4': '#727579', '2024-28': '#95665e', '2024-52': '#617489',
  solitude: '#6e6c77', '2025-36': '#827076', mirror: '#70818c',
  diamond: '#6b8390', cosplayer: '#87737e', 'porsche-356': '#777b6e',
  raven: '#665f78', stage: '#85565c', orchard: '#647c68'
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
const sans = '"Noto Sans TC", "Microsoft JhengHei", sans-serif'
const serif = '"Noto Serif JP", "PMingLiU", serif'

function domeStamp(ctx, cx, cy, radius, ink, lit) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = ink
  ctx.globalAlpha = .7
  ctx.lineWidth = Math.max(1, radius / 42)
  const point = (index, r) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5
    return [Math.cos(angle) * r, Math.sin(angle) * r]
  }
  for (const scale of [1, .84, .42]) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const [x, y] = point(i, radius * scale)
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    ctx.closePath()
    ctx.stroke()
  }
  for (let i = 0; i < 10; i++) {
    const [x1, y1] = point(i, radius * .84)
    const [x2, y2] = point(i, radius * .42)
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, radius * .15, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = lit ? .85 : .38
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.arc(0, 0, radius * .055, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function wrapTitle(ctx, title, maxWidth, maxLines = 2) {
  const words = Array.from(title)
  const lines = ['']
  for (const character of words) {
    const last = lines.length - 1
    if (lines[last] && ctx.measureText(lines[last] + character).width > maxWidth && lines.length < maxLines) {
      lines.push(character)
    } else {
      lines[last] += character
    }
  }
  return lines
}

/** Return a synchronous, full-resolution collection postcard for a captured WebGL canvas. */
export function printPostcard(frame, work, lit) {
  const width = frame.width
  const height = frame.height
  const short = Math.min(width, height)
  const narrow = width < height * .82
  const margin = Math.round(clamp(short * .044, 18, 62))
  const header = Math.round(clamp(short * .063, 38, 68))
  const footer = Math.round(clamp(short * (narrow ? .35 : .24), 160, 242))
  const card = document.createElement('canvas')
  card.width = width + margin * 2
  card.height = height + margin * 2 + header + footer
  const ctx = card.getContext('2d')
  const accent = roomAccents[work?.id] ?? '#726b60'
  const paper = work?.id === 'stage' ? '#f7f1eb' : work?.id === 'orchard' ? '#f5f3e9' : '#f7f5ef'
  const ink = '#302d2b'
  const muted = '#68635e'
  const imageY = margin + header

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, card.width, card.height)

  // Header: a quiet collection mark, separated from the image by unprinted paper.
  const labelSize = Math.round(clamp(short * .019, 12, 20))
  ctx.fillStyle = accent
  ctx.font = `600 ${labelSize}px ${sans}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('畫界迴廊', margin, margin + header * .52)
  ctx.textAlign = 'right'
  ctx.fillStyle = muted
  ctx.font = `400 ${Math.max(11, labelSize - 1)}px ${sans}`
  ctx.fillText('館藏明信片', card.width - margin, margin + header * .52)

  // Integer coordinates and no destination size preserve the source aspect and pixels.
  ctx.drawImage(frame, margin, imageY)
  const imageBottom = imageY + height
  ctx.strokeStyle = accent
  ctx.globalAlpha = .42
  ctx.lineWidth = 1
  ctx.strokeRect(margin - .5, imageY - .5, width + 1, height + 1)
  ctx.globalAlpha = 1

  const stampRadius = Math.round(clamp(short * (narrow ? .105 : .065), 37, 69))
  const stampX = card.width - margin - stampRadius
  const stampY = imageBottom + margin + stampRadius + 3
  domeStamp(ctx, stampX, stampY, stampRadius, accent, lit)

  const title = String(work?.art?.title || work?.title || '畫界').trim()
  const room = String(work?.title || '').trim()
  const maxTitleWidth = card.width - margin * 2 - stampRadius * 2 - margin
  let titleSize = Math.round(clamp(short * .054, 25, 52))
  ctx.font = `400 ${titleSize}px ${serif}`
  let lines = wrapTitle(ctx, title, maxTitleWidth)
  while (lines.some(line => ctx.measureText(line).width > maxTitleWidth) && titleSize > 20) {
    titleSize -= 1
    ctx.font = `400 ${titleSize}px ${serif}`
    lines = wrapTitle(ctx, title, maxTitleWidth)
  }
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  const titleY = imageBottom + margin + titleSize
  const lineStep = titleSize * 1.2
  lines.forEach((line, index) => ctx.fillText(line, margin, titleY + index * lineStep))

  if (room && room !== title) {
    ctx.fillStyle = accent
    ctx.font = `400 ${Math.round(clamp(short * .022, 13, 21))}px ${sans}`
    ctx.fillText('展間　' + room, margin, titleY + lines.length * lineStep + 5)
  }

  const ruleY = card.height - margin - Math.round(clamp(short * .048, 29, 48))
  ctx.strokeStyle = accent
  ctx.globalAlpha = .35
  ctx.beginPath()
  ctx.moveTo(margin, ruleY + .5)
  ctx.lineTo(card.width - margin, ruleY + .5)
  ctx.stroke()
  ctx.globalAlpha = 1

  const date = String(work?.art?.date || work?.year || '').trim()
  const metaSize = Math.round(clamp(short * .02, 12, 19))
  ctx.font = `400 ${metaSize}px ${sans}`
  ctx.fillStyle = muted
  ctx.textAlign = 'left'
  ctx.fillText(date ? '作品日期　' + date : '館藏作品', margin, card.height - margin - 3)
  ctx.textAlign = 'right'
  ctx.fillText('MUSÉE YOUNG', card.width - margin, card.height - margin - 3)
  return card
}
