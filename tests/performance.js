// Run against a local server. Counts actual WebGL submissions, not display ticks.
// A forced 30Hz test phase is isolated to this browser context.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  await p.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArrays
    const raf = window.requestAnimationFrame.bind(window)
    window.framesLog = []
    window.flow = 'normal'
    window.requestAnimationFrame = (cb) => {
      const loop = (t) => {
        if (window.flow === 'slow' && t - last < 33) return raf(loop)
        last = t
        cb(t)
      }
      let last = performance.now()
      return raf(loop)
    }
    WebGL2RenderingContext.prototype.drawArrays = function (
      mode,
      first,
      count,
    ) {
      if (mode === this.POINTS)
        window.framesLog.push([performance.now(), count])
      return draw.call(this, mode, first, count)
    }
  })
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:18182/', {
    waitUntil: 'networkidle',
  })
  await p.waitForSelector('#gl.cosmic')
  async function sample(name, ms) {
    await p.evaluate(() => (window.framesLog.length = 0))
    await p.waitForTimeout(ms)
    const frames = await p.evaluate(() => window.framesLog)
    assert.ok(frames.length >= 2)
    const intervals = frames
      .slice(1)
      .map(([t], i) => t - frames[i][0])
      .sort((a, b) => a - b)
    const rate =
      (1000 * (frames.length - 1)) / (frames.at(-1)[0] - frames[0][0])
    const count = frames.at(-1)[1]
    console.log(name, {
      fps: rate.toFixed(1),
      p95ms: intervals[Math.floor(intervals.length * 0.95)].toFixed(1),
      particles: count,
    })
    return count
  }
  const before = await sample('home', 4600)
  await p.tap('#hit')
  await sample('deal', 2150)
  await p.tap('#hit')
  await sample('flip', 1150)
  const bounds = await p.locator('#hit').boundingBox()
  await p.mouse.move(208, bounds.y + bounds.height / 2)
  await p.mouse.down()
  await p.mouse.move(90, bounds.y + bounds.height / 2, { steps: 4 })
  await p.mouse.up()
  await sample('move', 1050)
  await p.evaluate(() => (window.flow = 'slow'))
  const after = await sample('forced low frame rate', 2000)
  assert.ok(after < before || after === 10)
  await p.evaluate(() => (window.flow = 'normal'))
  const recovered = await sample('recovery', 10900)
  assert.ok(recovered > after)
} finally {
  await browser.close()
}
