// Phone motion is optional and session-only. Establish the first sample as
// the neutral position so holding a phone upright does not tip the deck.
export function tiltControl(host) {
  let neutral,
    active = false,
    timeout
  const notify = (x, y) =>
    host.dispatchEvent(new CustomEvent('tilt', { detail: { x, y } }))
  const clamp = (v) => Math.min(0.47, Math.max(-0.47, v / 35))
  function onMotion({ beta, gamma }) {
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return
    if (!neutral) {
      clearTimeout(timeout)
      neutral = { beta, gamma }
    }
    const angle =
      ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180
    const x = gamma - neutral.gamma,
      y = beta - neutral.beta
    notify(
      clamp(x * Math.cos(angle) + y * Math.sin(angle)),
      clamp(y * Math.cos(angle) - x * Math.sin(angle)),
    )
  }
  function stop() {
    active = false
    neutral = null
    clearTimeout(timeout)
    window.removeEventListener('deviceorientation', onMotion)
    notify(0, 0)
  }
  window.addEventListener('orientationchange', () => {
    neutral = null
  })
  document.addEventListener('visibilitychange', () => {
    neutral = null
  })
  return {
    get active() {
      return active
    },
    stop,
    async enable(unavailable) {
      const sensor = window.DeviceOrientationEvent
      if (!window.isSecureContext || !sensor) return unavailable()
      try {
        if (
          sensor.requestPermission &&
          (await sensor.requestPermission()) !== 'granted'
        )
          return unavailable()
        if (document.body.classList.contains('reduced')) return
        active = true
        window.addEventListener('deviceorientation', onMotion)
        timeout = setTimeout(() => {
          if (!neutral) {
            stop()
            unavailable()
          }
        }, 3500)
      } catch {
        unavailable()
      }
    },
  }
}
