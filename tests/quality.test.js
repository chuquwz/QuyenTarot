import { strict as assert } from 'node:assert'
import test from 'node:test'
import {
  compactPhone,
  FrameBudget,
  profiles,
  resolution,
  initialLevel,
} from '../src/quality.js'

test('limits the WebGL surface on high density phones in either orientation', () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    assert.ok(compactPhone({ width, height }, 5, 3))
    assert.equal(compactPhone({ width, height }, 0, 3), false)
    const scale = resolution(4, width, height, 3, true)
    assert.ok(scale <= 2 && width * height * scale ** 2 <= 860001)
  }
  assert.equal(resolution(4, 390, 400, 3, true), 2)
})

function send(budget, fps, seconds) {
  for (let i = 0; i < fps * seconds; i++) budget.sample(1000 / fps)
}
test('chooses sensible initial quality and honors the stage pixel limit', () => {
  assert.equal(initialLevel({ hardwareConcurrency: 2 }), 1)
  assert.equal(initialLevel({ hardwareConcurrency: 8, deviceMemory: 8 }), 4)
  assert.equal(initialLevel({}), 3)
  for (const [index, tier] of profiles.entries()) {
    for (const [w, h, dpr] of [
      [320, 460, 2],
      [430, 660, 3],
      [660, 1120, 4],
    ]) {
      const ratio = resolution(index, w, h, dpr)
      assert.ok(ratio <= dpr && ratio <= tier.dpr)
      assert.ok(w * h * ratio ** 2 <= tier.pixels + 1)
    }
  }
})
test('maintains 60 Hz, ignores one outlier, adjusts to 50 Hz and sustained overload', () => {
  const b = new FrameBudget(4)
  send(b, 60, 1)
  b.sample(130)
  send(b, 60, 1)
  assert.equal(b.level, 4)
  send(b, 50, 1.5)
  assert.ok(b.level < 4)
  send(b, 25, 1)
  assert.equal(b.level, 0)
  send(b, 60, 4)
  assert.equal(b.level, 0)
  send(b, 60, 22)
  assert.equal(b.level, 4)
  assert.equal(b.fps, 60)
})
test('a reset after hiding the app discards the old partial sample', () => {
  const b = new FrameBudget(2)
  send(b, 20, 0.25)
  b.reset()
  send(b, 60, 1)
  assert.equal(b.level, 2)
  assert.equal(b.fps, 60)
})
