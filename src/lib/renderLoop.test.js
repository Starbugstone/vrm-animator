import { afterEach, expect, it, vi } from 'vitest'
import { startRenderLoop } from './renderLoop.js'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('caps high-refresh displays and suspends hidden or off-screen renderers', () => {
  const pending = new Map()
  let sequence = 0
  let intersect
  let hidden = false
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    pending.set(++sequence, callback)
    return sequence
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => pending.delete(id))
  const disconnect = vi.fn()
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) { intersect = callback }
    observe() {}
    disconnect = disconnect
  })
  const render = vi.fn()
  const stop = startRenderLoop(render, document.body)
  const tick = (time) => {
    const callbacks = [...pending.values()]
    pending.clear()
    callbacks.forEach((callback) => callback(time))
  }
  tick(0); tick(8); tick(17)
  expect(render).toHaveBeenCalledTimes(2)
  intersect([{ isIntersecting: false }])
  expect(pending.size).toBe(0)
  intersect([{ isIntersecting: true }])
  tick(1000)
  expect(render).toHaveBeenCalledTimes(3)
  hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  expect(pending.size).toBe(0)
  stop()
  hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  expect(pending.size).toBe(0)
  expect(disconnect).toHaveBeenCalledOnce()
})
