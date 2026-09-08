import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import useWorkspace from './useWorkspace.js'

afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

it('keeps context loaders stable after filling their caches and shares concurrent requests', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const data = url.endsWith('/personas') ? { personas: [{ id: 2, isPrimary: true }] } : []
    return { ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => data }
  })
  const { result } = renderHook(() => useWorkspace('token'))
  await waitFor(() => expect(result.current.isBootstrapping).toBe(false))
  const load = result.current.ensurePersonas
  await act(async () => { await Promise.all([load(1), load(1)]) })
  expect(result.current.ensurePersonas).toBe(load)
  await act(async () => { await result.current.ensurePersonas(1) })
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/personas'))).toHaveLength(1)
  expect(result.current.personasByAvatar[1]).toEqual([{ id: 2, isPrimary: true }])
})
