import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import useRequestGate from './useRequestGate.js'

function deferred() {
  let resolve
  const promise = new Promise((done) => { resolve = done })
  return { promise, resolve }
}

describe('workspace requests', () => {
  it('shares concurrent reads and allows retry after a failure', async () => {
    const { result } = renderHook(() => useRequestGate('user-a'))
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('loaded')
    const commit = vi.fn()
    const first = result.current('avatar', load, commit)
    expect(result.current('avatar', load, commit)).toBe(first)
    await expect(first).rejects.toThrow('offline')
    await result.current('avatar', load, commit)
    expect(load).toHaveBeenCalledTimes(2)
    expect(commit).toHaveBeenCalledExactlyOnceWith('loaded')
  })

  it('does not commit an old session response after logout or unmount', async () => {
    const request = deferred()
    const commit = vi.fn()
    const { result, rerender, unmount } = renderHook(({ session }) => useRequestGate(session), { initialProps: { session: 'user-a' } })
    const pending = result.current('avatar', () => request.promise, commit)
    rerender({ session: 'user-b' })
    await act(async () => { request.resolve('private data'); await pending })
    expect(commit).not.toHaveBeenCalled()
    const next = deferred()
    const pendingNext = result.current('avatar', () => next.promise, commit)
    unmount()
    next.resolve('more private data')
    await pendingNext
    expect(commit).not.toHaveBeenCalled()
  })
})
