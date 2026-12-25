import { tiltControl } from './motion.js'
import './app.css'
import { sky } from './astrolabe.js'
import { interpret, summary, positions } from './reading.js'

const $ = (s) => document.querySelector(s)
for (const event of ['selectstart', 'copy', 'cut']) {
  document.addEventListener(event, (e) => e.preventDefault())
}
const panel = $('#panel'),
  hit = $('#hit'),
  sheet = $('#sheet')
const EMPTY = []
const motion = tiltControl($('#gl'))
const meter = $('#meter')
let showFPS = false
let reading,
  view = 'home',
  index = 0,
  opened = [],
  dealTimer,
  updateScene,
  pending,
  error = false
let timer,
  expiry = 0,
  budget = 0,
  sequence = 0,
  gesture,
  hold,
  blockedUntil = 0
let reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
try {
  reduce = JSON.parse(localStorage.getItem('reduce') ?? String(reduce))
} catch {}
sky()
function finishIntro() {
  document.body.classList.remove('arriving')
  $('#welcome')?.remove()
}
if (!reduce) {
  document.body.classList.add('arriving')
  document.body.dataset.arrival = String(performance.now())
  setTimeout(finishIntro, 2350)
} else finishIntro()
function state() {
  return {
    home: view === 'home',
    cards: reading?.cards || EMPTY,
    index,
    open: opened,
    reduce,
  }
}
function fallback() {
  const f = $('#fallback')
  if (updateScene) {
    f.replaceChildren()
    return
  }
  if (view === 'home')
    f.innerHTML = [-2, -1, 0, 1, 2]
      .map(
        (i) =>
          `<img alt="" src="/back.webp" style="--r:${i * 16}deg;--x:${i * 34}%;--y:${i * i * 4}%;z-index:${3 - Math.abs(i)}">`,
      )
      .join('')
  else {
    const card = reading.cards[index],
      visible = opened.includes(index)
    f.innerHTML = `<img class="face" src="${visible ? '/cards/' + card.id + '.webp' : '/back.webp'}" alt="" style="--r:${visible && card.reversed ? 180 : 0}deg;--x:0;--y:0">`
  }
}
function accent() {
  if (reduce) return
  $('#aura').animate?.(
    [{ opacity: 0.36 }, { opacity: 0.54 }, { opacity: 0.36 }],
    { duration: 900 },
  )
}
function scene(deal = false) {
  document.body.classList.toggle('reduced', reduce)
  updateScene?.({ ...state(), deal })
  fallback()
}
function loseScene() {
  document.body.classList.add('lite')
  motion.stop()
  meter.hidden = true
  updateScene = null
  fallback()
}
import('./scene.js')
  .then((m) => m.setup($('#gl'), loseScene))
  .then((fn) => {
    updateScene = fn
    scene()
  })
  .catch(loseScene)
function dateName(day) {
  const date = day ? new Date(day + 'T12:00:00+07:00') : new Date()
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(date)
}
function current() {
  return interpret(reading.cards[index])
}
function paint(deal = false) {
  const home = view === 'home',
    cards = reading?.cards || EMPTY
  document.body.classList.toggle('reading', !home)
  let head, foot
  if (home) {
    head = `<div class="line">${dateName(reading?.day)}</div><h1>Tarot hôm nay</h1><p class="sub">Dành cho <strong>Phùng Văn Quyền</strong></p>`
    hit.setAttribute(
      'aria-label',
      error
        ? 'Kết nối lại'
        : opened.length
          ? 'Xem lại trải bài'
          : 'Rút bài hôm nay',
    )
    foot = error
      ? '<p class="message">Chưa thể kết nối.</p>'
      : '<svg class="phases" aria-hidden="true" viewBox="0 0 184 32"><path stroke="currentColor" stroke-width=".75" d="M0 16H29M155 16H184"/><g fill="currentColor"><path d="M30 16l3-2 3 2-3 2zm118 0 3-2 3 2-3 2z"/><path id="moons" d="M53 10a6 6 0 1 0 0 12q-7-6 0-12M73 8a8 8 0 0 0 0 16Z"/><circle cx="92" cy="16" r="9"/><use href="#moons" transform="translate(184 0) scale(-1 1)"/></g></svg>'
  } else {
    const count = cards.length,
      open = opened.includes(index),
      all = opened.length === count
    const card = current(),
      position = positions(count)[index]
    head = `<div class="line">Lá ${index + 1} / ${count} · ${position}</div><h1>${open ? card.name : 'Thông điệp hôm nay'}</h1>
    <p class="sub">${open ? card.en + ' · ' + (card.reversed ? 'Ngược' : 'Xuôi') : deal ? 'Đang chia ' + count + ' lá bài…' : 'Dành cho Phùng Văn Quyền'}</p>`
    hit.setAttribute(
      'aria-label',
      all
        ? 'Xem tổng kết'
        : open
          ? 'Đọc lời giải ' + card.name
          : 'Lật lá ' + (index + 1),
    )
    const dots = cards
      .map(
        (_, i) =>
          `<i class="${opened.includes(i) ? 'done ' : ''}${index === i ? 'active' : ''}"></i>`,
      )
      .join('')
    foot = `<div class="progress" aria-hidden="true">${dots}</div><p class="message" aria-live="polite">${open ? card.meaning : ''}</p>`
  }
  $('#headline').innerHTML = head
  $('#controls').innerHTML = foot
  scene(deal)
}

function valid() {
  return reading && Date.now() < expiry && performance.now() < budget
}
function reset() {
  cancel()
  clearTimeout(dealTimer)
  document.body.classList.remove('dealing')
  clearTimeout(timer)
  reading = null
  opened = []
  index = 0
  view = 'home'
  blockedUntil = 0
  if (panel.open) panel.close()
  sheet.replaceChildren()
  paint()
}
async function sync() {
  const ticket = ++sequence
  if (!valid() && reading) reset()
  const start = performance.now()
  try {
    const res = await fetch('/api/today', {
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    })
    if (!res.ok) throw Error()
    const next = await res.json()
    if (ticket !== sequence) return
    const remaining = next.expires - next.now - (performance.now() - start)
    if (remaining < 1) {
      reset()
      timer = setTimeout(sync, 350)
      return
    }
    const changed = next.day !== reading?.day
    if (changed && reading) reset()
    if (changed) reading = next
    expiry = Date.now() + remaining
    budget = performance.now() + remaining
    clearTimeout(timer)
    timer = setTimeout(() => {
      reset()
      sync()
    }, remaining)
    if (changed || error) {
      error = false
      paint()
    }
    if (pending) {
      pending = false
      startReading()
    }
  } catch {
    if (ticket !== sequence || valid()) return
    error = true
    pending = false
    reset()
  }
}
function startReading() {
  if (!valid()) {
    pending = true
    if (error || reading) sync()
    else $('#controls').innerHTML = '<p class="message">Đang kết nối…</p>'
    return
  }
  view = 'reading'
  const deal = !opened.length && !reduce
  blockedUntil = performance.now() + (deal ? 1890 : 0)
  paint(deal)
  if (deal) {
    document.body.classList.add('dealing')
    accent()
  }
  if (deal)
    dealTimer = setTimeout(() => {
      document.body.classList.remove('dealing')
      if (view === 'reading' && !opened.length) {
        $('#headline .sub').textContent = 'Dành cho Phùng Văn Quyền'
      }
    }, 1890)
}
function show(title, html, kind) {
  sheet.innerHTML =
    '<div class="ornament" aria-hidden="true">✦</div><h2 id="dialogTitle">' +
    title +
    '</h2>' +
    html

  panel.dataset.kind = kind
  if (!panel.open) panel.showModal()
  sheet.scrollTop = 0
  sheet.focus({ preventScroll: true })
}
function detail() {
  const c = current()
  show(
    c.name,
    `<div class="sub">${c.en} · ${c.reversed ? 'Ngược' : 'Xuôi'} · ${positions(reading.cards.length)[index]}</div>
 <h3>${c.keyword}</h3><p class="lead">${c.meaning}</p>
 ${['Tình cảm', 'Công việc', 'Tài chính', 'Gợi ý cho Quyền'].map((v, i) => '<h3>' + v + '</h3><p>' + c.notes[i] + '</p>').join('')}`,
    'detail',
  )
}
function total() {
  const cards = reading.cards
  show(
    'Thông điệp cho Quyền',
    `<div class="sub">${dateName(reading.day)} · ${cards.length} lá</div>
 <div class="thumb">${cards.map(({ id, reversed }, i) => `<img draggable="false" data-index="${i}" src="/cards/${id}.webp" style="transform:rotate(${reversed ? 180 : 0}deg)" alt="${interpret(cards[i]).name}">`).join('')}</div>
 ${summary(cards)
   .map(([title, text]) => '<h3>' + title + '</h3><p>' + text + '</p>')
   .join('')}
 <p>Lời bài là gợi ý để bạn tự suy ngẫm.</p>`,
    'total',
  )
}
function home() {
  clearTimeout(dealTimer)
  document.body.classList.remove('dealing')
  pending = false
  blockedUntil = 0
  view = 'home'
  panel.close()
  paint()
}
function action(type, n) {
  finishIntro()
  if (type === 'home') {
    home()
    return
  }
  if (performance.now() < blockedUntil) return
  if (type === 'guide') {
    guide(0)
    return
  }
  if (view === 'home') {
    if (type === 'tap' || type === 'up') startReading()
    return
  }
  if (!valid()) {
    reset()
    sync()
    return
  }
  const count = reading.cards.length
  if (type === 'go') {
    index = (n + count) % count
  } else if (opened.includes(index)) {
    if (type === 'tap' && opened.length === count) total()
    else detail()
    return
  } else {
    opened = [...opened, index]
    accent()
    blockedUntil = performance.now() + (reduce ? 0 : 340)
  }
  paint()
}

// Each help or preference page behaves like a card: swipe across to browse,
// tap to turn a preference over, swipe down to return to the spread.
let guideIndex = 0
function guide(page, warning = '') {
  const level = $('#gl').dataset.level
  const pages = [
    [
      'Quyền Tarot',
      `<div class="settingFace"><img src="/mark.svg" alt="" draggable="false"><p class="lead">Phùng Văn Quyền</p><p>${level ? 'Đồ họa tự động · ' + level : 'Đồ họa nhẹ'}</p>
 <p class="credit">Rider–Waite–Smith · 1909<br>Pamela Colman Smith · Saskia Jansen</p></div>`,
    ],
    ['Giảm chuyển động', '', reduce],
  ]
  if (level && !reduce) {
    pages.push(['Hiển thị FPS', level, showFPS])
    pages.push(['Nghiêng điện thoại', '', motion.active])
  }
  guideIndex = (page + pages.length) % pages.length
  const [name, info, value] = pages[guideIndex]
  const content =
    guideIndex === 0
      ? info
      : `<div class="settingFace"><img src="/mark.svg" alt="" draggable="false"><p class="lead">${value ? 'Đang bật' : 'Đang tắt'}</p><p>${info}</p><p class="tapSetting">${warning}</p></div>`
  show(
    name,
    content +
      '<p class="guideIndex">' +
      (guideIndex + 1) +
      ' / ' +
      pages.length +
      '</p>',
    'guide',
  )
}
async function panelTap(target) {
  if (panel.dataset.kind !== 'guide') {
    const id = target?.dataset.index
    panel.close()
    if (id !== undefined) action('go', Number(id))
    return
  }
  if (guideIndex === 0) {
    panel.close()
    return
  }
  if (guideIndex === 1) {
    reduce = !reduce
    try {
      localStorage.setItem('reduce', String(reduce))
    } catch {}
    if (reduce) {
      motion.stop()
      blockedUntil = 0
    }
    scene()
  } else if (guideIndex === 2) showFPS = !showFPS
  else if (motion.active) motion.stop()
  else {
    let failed = false
    await motion.enable(() => {
      failed = true
      if (panel.open && guideIndex === 3) guide(3, 'Cảm biến không khả dụng.')
    })
    if (failed || !panel.open) return
  }
  meter.hidden = reduce || !showFPS || !updateScene
  guide(guideIndex)
}
function cancel() {
  clearTimeout(hold)
  gesture = null
}
// A second finger also cancels any pending card tap, swipe or hold.
function blockPinch(e) {
  cancel()
  if (e.cancelable) e.preventDefault()
}
document.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length > 1) blockPinch(e)
  },
  { passive: false },
)
// Safari also reports native zoom gestures outside the pointer sequence.
for (const event of ['gesturestart', 'gesturechange']) {
  document.addEventListener(event, blockPinch, { passive: false })
}
function down(e) {
  if (!e.isPrimary || e.button !== 0) return
  cancel()
  const el = e.currentTarget
  if (el === hit) finishIntro()
  if (el === panel && e.target === panel) return
  const g = (gesture = {
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    target: e.target,
    el,
  })
  el.setPointerCapture(e.pointerId)
  if (el === hit)
    hold = setTimeout(() => {
      if (gesture === g) {
        gesture = null
        action('guide')
      }
    }, 580)
}
function move(e) {
  if (
    gesture?.id === e.pointerId &&
    Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 10
  )
    clearTimeout(hold)
}
function up(e) {
  const g = gesture
  if (!g || g.id !== e.pointerId) return
  cancel()
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y
  const tap = Math.max(Math.abs(dx), Math.abs(dy)) < 16
  const horizontal = Math.abs(dx) > Math.abs(dy)
  if (g.el === panel) {
    if (tap) panelTap(g.target)
    else if (panel.dataset.kind === 'guide') {
      if (horizontal && Math.abs(dx) > 28) guide(guideIndex - Math.sign(dx))
      else if (dy > 30) panel.close()
    }
    return
  }
  if (tap) {
    const rect = hit.getBoundingClientRect(),
      x = (e.clientX - rect.left) / rect.width
    if (view === 'reading' && x < 0.19 && index > 0) action('go', index - 1)
    else if (view === 'reading' && x > 0.81 && index < reading.cards.length - 1)
      action('go', index + 1)
    else action('tap')
  } else if (horizontal && Math.abs(dx) > 26)
    action('go', index - Math.sign(dx))
  else if (!horizontal && Math.abs(dy) > 26) action(dy < 0 ? 'up' : 'home')
}
for (const el of [hit, panel]) {
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', cancel)
  el.addEventListener('contextmenu', (e) => e.preventDefault())
}
hit.onclick = (e) => {
  if (e.detail === 0 && !panel.open) action('tap')
}
panel.onclose = () => {
  if (!panel.open) {
    sheet.replaceChildren()
    hit.focus({ preventScroll: true })
  }
}
document.addEventListener('keydown', (e) => {
  if (
    (e.ctrlKey || e.metaKey) &&
    !e.shiftKey &&
    !e.altKey &&
    /^[acx]$/i.test(e.key)
  ) {
    e.preventDefault()
    return
  }
  if (e.repeat) return
  const key = e.key
  if (
    ![
      'ArrowDown',
      'ArrowUp',
      'ArrowLeft',
      'ArrowRight',
      'Enter',
      ' ',
      'Escape',
      'h',
      'H',
    ].includes(key)
  )
    return
  if (panel.open && panel.dataset.kind !== 'guide' && key.startsWith('Arrow'))
    return
  e.preventDefault()
  const dir = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0
  if (panel.open) {
    if (dir) guide(guideIndex + dir)
    else if (key === 'Escape' || key === 'ArrowDown') panel.close()
    else if (key === 'Enter' || key === ' ') panelTap()
  } else if (dir) action('go', index + dir)
  else if (key === 'h' || key === 'H') action('guide')
  else if (key === 'Escape' || key === 'ArrowDown') action('home')
  else action(key === 'ArrowUp' ? 'up' : 'tap')
})
document.addEventListener('visibilitychange', cancel)

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    document.body.style.visibility = 'hidden'
    panel.close()
  } else {
    if (!valid()) reset()
    document.body.style.visibility = ''
    sync()
  }
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    document.body.style.visibility = ''
    reset()
    sync()
  }
})
paint()
sync()
