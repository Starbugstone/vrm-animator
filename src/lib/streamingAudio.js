function abortReason(signal) {
  return signal?.reason || new DOMException('Playback aborted.', 'AbortError')
}

function waitForEvent(target, type, signal) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      target.removeEventListener(type, onEvent)
      target.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
    }
    const onEvent = () => { cleanup(); resolve() }
    const onError = () => { cleanup(); reject(new Error('Audio playback failed.')) }
    const onAbort = () => { cleanup(); reject(abortReason(signal)) }
    target.addEventListener(type, onEvent, { once: true })
    target.addEventListener('error', onError, { once: true })
    signal.addEventListener('abort', onAbort, { once: true })
    if (signal.aborted) onAbort()
  })
}

export async function playStreamedAudioResponse(response, audio, options = {}) {
  if (!audio) throw new Error('Audio playback is not available in this browser.')
  if (!response.body) throw new Error('Streaming audio is not available in this browser.')
  if (options.signal?.aborted) throw abortReason(options.signal)

  const controller = new AbortController()
  const { signal } = controller
  const onAbort = () => controller.abort(abortReason(options.signal))
  const onError = () => controller.abort(new Error('Audio playback failed.'))
  options.signal?.addEventListener('abort', onAbort, { once: true })
  audio.addEventListener('error', onError)
  const interrupted = new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(abortReason(signal)), { once: true })
  })
  // Abort can happen between awaited operations or while final cleanup runs.
  interrupted.catch(() => {})
  const wait = (operation) => Promise.race([operation, interrupted])
  const ended = waitForEvent(audio, 'ended', signal)
  ended.catch(() => {})
  let objectUrl = null
  let reader = null

  try {
    const mimeType = (response.headers.get('content-type') || 'audio/mpeg').split(';')[0].trim()
    const MediaSource = typeof window !== 'undefined' ? window.MediaSource : null
    if (MediaSource?.isTypeSupported?.(mimeType)) {
      const mediaSource = new MediaSource()
      objectUrl = URL.createObjectURL(mediaSource)
      const opened = waitForEvent(mediaSource, 'sourceopen', signal)
      audio.src = objectUrl
      await opened
      const sourceBuffer = mediaSource.addSourceBuffer(mimeType)
      sourceBuffer.mode = 'sequence'
      reader = response.body.getReader()
      let playback = null

      while (true) {
        const { done, value } = await wait(reader.read())
        if (done) break
        if (!value?.byteLength) continue

        // Wait for each append instead of accumulating an unbounded audio queue.
        const appended = waitForEvent(sourceBuffer, 'updateend', signal)
        appended.catch(() => {})
        sourceBuffer.appendBuffer(value)
        await appended
        if (!playback) {
          // Keep reading while play() waits for enough buffered audio to start.
          playback = audio.play().then(() => options.onStart?.())
          playback.catch((error) => controller.abort(error))
        }
      }

      if (!playback) throw new Error('The speech provider returned no audio.')
      if (mediaSource.readyState === 'open') mediaSource.endOfStream()
      await wait(playback)
    } else {
      const blob = await wait(response.blob())
      objectUrl = URL.createObjectURL(blob)
      audio.src = objectUrl
      await wait(audio.play())
      options.onStart?.()
    }

    await wait(ended)
    options.onEnd?.()
  } finally {
    controller.abort()
    options.signal?.removeEventListener('abort', onAbort)
    audio.removeEventListener('error', onError)
    if (objectUrl && audio.src === objectUrl) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load?.()
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    if (reader) {
      try { await reader.cancel() } catch { /* The stream may already be closed. */ }
      reader.releaseLock()
    }
  }
}
