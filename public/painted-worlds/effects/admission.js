// Render the souvenir locally. Nothing about a visit is transmitted or stored.
export function printTicket() {
  const paper = document.createElement('canvas')
  paper.width = 1800
  paper.height = 846
  const ctx = paper.getContext('2d')
  const serial = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase().padStart(8,'0')
  const date = new Intl.DateTimeFormat('zh-TW',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
  const cream = '#faf2da', brass = '#ba8e46', ink = '#123933'
  function box(x,y,w,h,color) {
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  function type(text,x,y,font,color,align='left') {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = font
    ctx.fillText(text,x,y)
  }
  box(0,0,1800,846,cream)
  box(26,26,1748,794,ink)
  box(1378,34,387,778,cream)
  ctx.strokeStyle = brass
  for (const gap of [43,54]) {
    ctx.lineWidth = gap===43 ? 4 : 1.6
    ctx.strokeRect(gap,gap,1800-gap*2,846-gap*2)
  }
  ctx.save()
  ctx.translate(380,423)
  ctx.lineWidth = 2.8
  for(let n=0;n<32;n++) {
    ctx.rotate(Math.PI/16)
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(-98,132,-66,240,0,282)
    ctx.bezierCurveTo(66,240,98,132,0,0)
    ctx.stroke()
  }
  for(const radius of [287,300,126,118,70,58]) {
    ctx.beginPath()
    ctx.arc(0,0,radius,0,Math.PI*2)
    ctx.stroke()
  }
  ctx.restore()
  type('Y',381,445,'italic 70px Georgia',cream,'center')
  type('M U S É E    Y O U N G',751,220,'37px Georgia',brass)
  type('畫 界 迴 廊',743,387,'600 108px "PMingLiU",serif',cream)
  box(753,445,525,2,brass)
  type('全 館 參 觀 券',752,548,'52px "PMingLiU",serif',cream)
  type('COLLECTION   /   2018 — 2026',753,661,'33px Georgia',brass)
  type('入 館 紀 念',1569,209,'46px "PMingLiU",serif',ink,'center')
  type('ADMIT ONE',1569,288,'33px Georgia',ink,'center')
  type(date,1569,424,'42px Georgia',ink,'center')
  type('免 費',1569,508,'42px "PMingLiU",serif',ink,'center')
  box(1443,605,252,2,brass)
  type('Nº '+serial,1569,683,'34px Georgia',ink,'center')
  return paper.toDataURL('image/png')
}
