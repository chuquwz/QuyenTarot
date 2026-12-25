// The budget covers the transparent WebGL stage, not the DOM or text.
export const profiles = [
  { name: 'Nhẹ', stars: 10, dpr: 1, pixels: 290000 },
  { name: 'Vừa', stars: 18, dpr: 1.35, pixels: 480000 },
  { name: 'Cao', stars: 28, dpr: 1.75, pixels: 810000 },
  { name: 'Rất cao', stars: 42, dpr: 2.2, pixels: 1240000 },
  { name: 'Ultra', stars: 60, dpr: 2.8, pixels: 1920000 },
]
export function initialLevel({
  hardwareConcurrency: cores,
  deviceMemory: ram,
}) {
  if (ram <= 2 || cores <= 2) return 1
  if (ram <= 4 || cores <= 4) return 2
  return cores >= 8 ? 4 : 3
}
// High-density, compact touch screens include the 390 x 844 iPhones.
// Leave the text at native resolution and budget only the 3D surface.
export function compactPhone(screen, touch, dpr) {
  return touch > 0 && dpr >= 2.5 && Math.min(screen.width, screen.height) <= 430
}
export function resolution(level, w, h, dpr, compact = false) {
  const tier = profiles[level]
  const cap = compact ? Math.min(860000, tier.pixels) : tier.pixels
  return Math.min(
    tier.dpr,
    compact ? 2 : Infinity,
    dpr || 1,
    Math.sqrt(cap / (w * h)),
  )
}

// Count frames actually drawn. An isolated OS pause should not permanently
// lower quality. Require several healthy windows before increasing load.
export class FrameBudget {
  constructor(level) {
    this.level = level
    this.reset()
    this.backoff = 0
    this.fps = 0
    this.samples = 0
  }
  reset() {
    this.elapsed = 0
    this.frames = 0
    this.late = 0
    this.stable = 0
    this.streak = 0
  }
  sample(ms) {
    if (ms <= 0 || !Number.isFinite(ms)) return false
    this.elapsed += Math.min(ms, 500)
    this.frames++
    if (ms > 18.75) this.late++
    this.streak = ms > 26 ? this.streak + 1 : 0
    if (this.elapsed < 850 && this.streak < 7) return false
    this.fps = Math.round((1000 * this.frames) / this.elapsed)
    this.samples++
    const current = this.level
    const strained =
      this.streak >= 7 ||
      (this.late >= 3 && (this.fps < 57 || this.late / this.frames > 0.12))
    if (strained) {
      this.level = Math.max(0, current - (this.fps < 33 ? 2 : 1))
      this.backoff = 6
      this.stable = 0
    } else if (this.backoff > 0) this.backoff--
    else if (this.fps >= 58 && this.late <= 1) {
      if (++this.stable >= 4) {
        this.level = Math.min(profiles.length - 1, current + 1)
        this.stable = 0
      }
    } else this.stable = 0
    this.elapsed = this.frames = this.late = this.streak = 0
    return current !== this.level
  }
}
