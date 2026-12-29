// Avoid spending GPU time on hidden previews or rendering faster than 60 fps.
export function startRenderLoop(render, element) {
  let frame = null
  let lastTime = null
  let visible = true
  let stopped = false

  function tick(time) {
    frame = window.requestAnimationFrame(tick)
    if (lastTime !== null && time - lastTime < 1000 / 60 - 0.5) return
    lastTime = time
    render()
  }

  function sync() {
    if (stopped || document.hidden || !visible) {
      if (frame !== null) window.cancelAnimationFrame(frame)
      frame = null
      lastTime = null
    } else if (frame === null) {
      frame = window.requestAnimationFrame(tick)
    }
  }

  const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  observer?.observe(element)
  document.addEventListener('visibilitychange', sync)
  sync()

  return () => {
    stopped = true
    sync()
    observer?.disconnect()
    document.removeEventListener('visibilitychange', sync)
  }
}
