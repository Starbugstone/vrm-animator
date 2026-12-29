import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./client', () => ({
  apiStreamRequest: vi.fn(),
}))

import { apiStreamRequest } from './client'
import { streamAvatarChatMessage } from './chat'

function createStreamResponse(chunks) {
  let index = 0

  return {
    body: {
      getReader() {
        return {
          read: async () => {
            if (index >= chunks.length) {
              return { done: true, value: undefined }
            }

            const encoder = new TextEncoder()
            return {
              done: false,
              value: encoder.encode(chunks[index++]),
            }
          },
        }
      },
    },
  }
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('streamAvatarChatMessage', () => {
  it('rejects truncated streams and releases the reader on failure', async () => {
    const reader = {
      read: vi.fn().mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('event: text.delta\r\ndata: {"delta":"Partial"}\r\n\r\n') })
        .mockResolvedValue({ done: true }),
      cancel: vi.fn().mockResolvedValue(), releaseLock: vi.fn(),
    }
    apiStreamRequest.mockResolvedValue({ body: { getReader: () => reader } })
    const onTextDelta = vi.fn()
    await expect(streamAvatarChatMessage('token', 1, { message: 'Hi' }, { onTextDelta })).rejects.toThrow('before the reply was saved')
    expect(onTextDelta).toHaveBeenCalledWith({ delta: 'Partial' })
    expect(reader.cancel).toHaveBeenCalledOnce()
    expect(reader.releaseLock).toHaveBeenCalledOnce()
  })

  it('dispatches streamed events even when SSE blocks arrive across chunk boundaries', async () => {
    apiStreamRequest.mockResolvedValue(createStreamResponse([
      'event: status\ndata: {"message":"Preparing avatar context..."}\n\n',
      'event: text.delta\ndata: {"delta":"Hel',
      'lo"}\n\nevent: cue\ndata: {"cueType":"emotion","value":"happy"}\n\n',
      'event: cue\ndata: {"cueType":"animation","value":"Swing Arms","delayMs":2500}\n\n',
      'event: memory\ndata: {"entry":"likes jasmine tea","scope":"relationship"}\n\n',
      'event: message.complete\ndata: {"conversation":{"id":1,"provider":"minimax","model":"MiniMax-M2.5"},"assistantMessage":{"content":"Hello"},"llmDebug":{"provider":"minimax","model":"MiniMax-M2.5","requestMessages":[{"role":"system","content":"System prompt"}],"rawCompletion":"Hello"}}\n\n',
    ]))

    const onStatus = vi.fn()
    const onTextDelta = vi.fn()
    const onCue = vi.fn()
    const onMemory = vi.fn()
    const onComplete = vi.fn()

    const completion = await streamAvatarChatMessage('jwt-token', 42, { message: 'Hi' }, {
      onStatus,
      onTextDelta,
      onCue,
      onMemory,
      onComplete,
    })

    expect(onStatus).toHaveBeenCalledWith({ message: 'Preparing avatar context...' })
    expect(onTextDelta).toHaveBeenCalledWith({ delta: 'Hello' })
    expect(onCue).toHaveBeenCalledWith({ cueType: 'emotion', value: 'happy' })
    expect(onCue).toHaveBeenCalledWith({ cueType: 'animation', value: 'Swing Arms', delayMs: 2500 })
    expect(onMemory).toHaveBeenCalledWith({ entry: 'likes jasmine tea', scope: 'relationship' })
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(completion.conversation.model).toBe('MiniMax-M2.5')
    expect(completion.llmDebug.rawCompletion).toBe('Hello')
  })

  it('throws a readable error when the stream sends an error event', async () => {
    apiStreamRequest.mockResolvedValue(createStreamResponse([
      'event: error\ndata: {"message":"Provider request failed."}\n\n',
    ]))

    await expect(streamAvatarChatMessage('jwt-token', 42, { message: 'Hi' })).rejects.toThrow(
      'Provider request failed.',
    )
  })
})
