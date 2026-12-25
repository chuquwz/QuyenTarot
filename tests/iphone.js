import { webkit, chromium, devices } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
mkdirSync('.work', { recursive: true })
const base = process.env.BASE_URL || 'http://127.0.0.1:18182/'
async function checkText(page, selector) {
  const blocked = await page.locator(selector).evaluate((el) => {
    const style = getComputedStyle(el)
    const options = { bubbles: true, cancelable: true }
    const events = ['selectstart', 'copy', 'cut', 'gesturestart', 'gesturechange']
      .map((type) => new Event(type, options))
    for (const modifier of ['ctrlKey', 'metaKey']) {
      for (const key of ['a', 'c', 'x']) {
        events.push(new KeyboardEvent('keydown', {
          ...options, [modifier]: true, key,
        }))
      }
    }
    return (style.userSelect || style.webkitUserSelect) === 'none' &&
      events.every((e) => !el.dispatchEvent(e))
  })
  assert.ok(blocked, selector)
}
for (const engine of [webkit, chromium]) {
  const name = engine.name()
  const b = await engine.launch(
    engine === chromium ? { channel: 'chrome' } : {},
  )
  try {
    const p = await b.newPage({ ...devices['iPhone 12 Pro'], locale: 'vi-VN' })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(name, m.text().slice(0, 180))
    })
    p.setDefaultTimeout(8000)
    await p.goto(base, { waitUntil: 'networkidle' })
    async function snap(step) {
      await p.waitForTimeout(750)
      console.log(
        name,
        step,
        await p.evaluate(() => [
          innerWidth,
          innerHeight,
          devicePixelRatio,
          document.querySelector('canvas')?.width,
          document.querySelector('#meter').textContent,
        ]),
      )
      await p.screenshot({
        path: '.work/' + name + '-' + step + '.png',
        scale: 'css',
      })
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.documentElement.scrollHeight <= innerHeight + 1,
        ),
      )
    }

    await p.waitForTimeout(2250)
    await snap('safari')
    await checkText(p, '#headline h1')
    await p.keyboard.press('Control+a')
    assert.equal(await p.evaluate(() => window.getSelection().toString()), '')
    assert.equal(await p.locator('button').count(), 0)
    await p.tap('#hit')
    await p.waitForTimeout(2100)
    await p.tap('#hit')
    await snap('flip')
    await p.tap('#hit')
    await p.waitForSelector('#panel[open]')
    await snap('reading')
    await checkText(p, '#sheet .lead')
    await p.tap('#sheet h2')
    await p.waitForSelector('#panel[open]', { state: 'hidden' })
    await p.keyboard.press('Escape')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.addStyleTag({ content: ':root{--top:47px;--bottom:34px}' })
    await snap('full')
    if (await p.locator('canvas').count())
      assert.ok(await p.locator('canvas').evaluate((c) => c.width <= 780))
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
