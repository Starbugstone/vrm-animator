import { afterEach, describe, expect, it, vi } from 'vitest'
import { playStreamedAudioResponse } from './streamingAudio.js'

function makeAudio() {
  const audio = new EventTarget()
  Object.assign(audio, { play: vi.fn().mockResolvedValue(), pause: vi.fn(), load: vi.fn(), removeAttribute: vi.fn() })
  return audio
}

function makeResponse() {
  return { headers: new Headers({ 'content-type': 'audio/mpeg' }), body: {}, blob: vi.fn().mockResolvedValue(new Blob(['audio'])) }
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

function mockUrls() {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:speech')
  return vi.spyOn(URL, 'revokeObjectURL')
}

describe('speech playback cleanup', () => {
  it('settles aborted playback and releases its URL even without an ended event', async () => {
    const revoke = mockUrls()
    const controller = new AbortController()
    const audio = makeAudio()
    const started = vi.fn()
    const result = playStreamedAudioResponse(makeResponse(), audio, { signal: controller.signal, onStart: started })
    const assertion = expect(result).rejects.toMatchObject({ name: 'AbortError' })
    await vi.waitFor(() => expect(started).toHaveBeenCalledOnce())
    controller.abort()
    await assertion
    expect(revoke).toHaveBeenCalledWith('blob:speech')
    expect(audio.pause).toHaveBeenCalledOnce()
  })

  it('releases playback resources when audio.play rejects', async () => {
    const revoke = mockUrls()
    const audio = makeAudio()
    audio.play.mockRejectedValue(new Error('Playback denied'))
    await expect(playStreamedAudioResponse(makeResponse(), audio)).rejects.toThrow('Playback denied')
    expect(revoke).toHaveBeenCalledOnce()
  })

  it('continues buffering while play waits for more audio', async () => {
    mockUrls()
    const audio = makeAudio()
    let resolvePlay
    let source
    let appended = 0
    class MediaSource extends EventTarget {
      static isTypeSupported() { return true }
      constructor() { super(); source = this; this.readyState = 'open' }
      addSourceBuffer() {
        const buffer = new EventTarget()
        buffer.appendBuffer = () => queueMicrotask(() => {
          appended += 1
          buffer.dispatchEvent(new Event('updateend'))
          if (appended === 2) resolvePlay()
        })
        return buffer
      }
      endOfStream() { queueMicrotask(() => audio.dispatchEvent(new Event('ended'))) }
    }
    vi.stubGlobal('MediaSource', MediaSource)
    Object.defineProperty(audio, 'src', { set() { queueMicrotask(() => source.dispatchEvent(new Event('sourceopen'))) } })
    audio.play.mockImplementation(() => new Promise((resolve) => { resolvePlay = resolve }))
    const reader = {
      read: vi.fn().mockResolvedValueOnce({ value: new Uint8Array([1]), done: false })
        .mockResolvedValueOnce({ value: new Uint8Array([2]), done: false })
        .mockResolvedValue({ done: true }),
      cancel: vi.fn().mockResolvedValue(), releaseLock: vi.fn(),
    }
    const response = { ...makeResponse(), body: { getReader: () => reader } }
    await playStreamedAudioResponse(response, audio)
    expect(appended).toBe(2)
    expect(reader.releaseLock).toHaveBeenCalledOnce()
  })
})
