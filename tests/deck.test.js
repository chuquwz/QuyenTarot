import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { deck } from '../src/cards.js'
import { interpret, positions, summary } from '../src/reading.js'

test('78 distinct illustrations and names, correct order, 156 interpretations', () => {
  const sources = readFileSync('public/sources.txt', 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
  assert.equal(new Set(deck.map((c) => c.en)).size, 78)
  assert.equal(new Set(deck.map((c) => c.name)).size, 78)
  assert.equal(new Set(deck.flatMap((c) => [c.up, c.down])).size, 156)
  const photos = new Set()
  for (let id = 0; id < 78; id++) {
    const file = readFileSync('public/cards/' + id + '.webp')
    assert.equal(file.toString('ascii', 8, 12), 'WEBP')
    photos.add(file.toString('base64', 0, 96))
    const prefix =
      id < 22
        ? String(id).padStart(2, '0') + '_'
        : deck[id].en.split(' ').at(-1) +
          '_' +
          String(((id - 22) % 14) + 1).padStart(2, '0')
    assert.ok(sources[id].includes('RWS1909_-_' + prefix))
    for (const reversed of [true, false]) {
      const card = interpret({ id, reversed })
      assert.ok(card.keyword && card.meaning.length > 20)
      assert.equal(card.notes.length, 4)
      assert.ok(card.notes.every((n) => n.length > 20))
    }
  }
  assert.equal(photos.size, 78)
})
test('both spreads combine actual cards, repeatably', () => {
  for (const n of [5, 10]) {
    assert.equal(positions(n).length, n)
    for (let k = 0; k < 78; k++) {
      const cards = Array.from({ length: n }, (_, i) => ({
        id: (i + k) % 78,
        reversed: Boolean((i + k) % 2),
      }))
      const result = summary(cards)
      assert.deepEqual(result, summary(cards))
      assert.ok(
        result
          .flat()
          .join(' ')
          .includes(deck[cards[n - 1].id].name),
      )
      assert.ok(!JSON.stringify(result).includes('undefined'))
    }
  }
})
