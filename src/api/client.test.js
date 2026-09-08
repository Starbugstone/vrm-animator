import { describe, expect, it, vi, afterEach } from 'vitest'
import { clearAuthSession, registerAuthHandlers, syncAuthSession } from './authSession'
import { apiRequest, ApiError, downloadFile } from './client'

afterEach(() => {
  vi.restoreAllMocks()
  clearAuthSession()
  registerAuthHandlers({ refresh: null, logout: null })
})

describe('downloadFile', () => {
  it('creates a File from an authenticated backend response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({
        'content-disposition': 'attachment; filename="avatar.vrm"',
      }),
      blob: async () => new Blob(['avatar-bytes'], { type: 'application/octet-stream' }),
    })

    const file = await downloadFile('/api/avatars/1/file', 'jwt-token', 'fallback.vrm')

    expect(file).toBeInstanceOf(File)
    expect(file.name).toBe('avatar.vrm')
    expect(file.size).toBeGreaterThan(0)
  })
})

describe('apiRequest', () => {
  it('does not attach a saved JWT to public requests or attempt refresh', async () => {
    syncAuthSession({ token: 'expired-token', refreshToken: 'refresh-token' })
    const refresh = vi.fn()
    registerAuthHandlers({ refresh, logout: vi.fn() })
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ items: [] }),
    })
    await apiRequest('/api/library/avatars', { anonymous: true })
    expect(fetchMock.mock.calls[0][1].headers.has('Authorization')).toBe(false)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('decodes problem JSON errors and preserves cancellation', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false, status: 400,
      headers: new Headers({ 'content-type': 'application/problem+json' }),
      json: async () => ({ detail: 'Invalid avatar.' }),
    }).mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'))
    await expect(apiRequest('/api/avatars')).rejects.toMatchObject({ message: 'Invalid avatar.', status: 400 })
    await expect(apiRequest('/api/avatars')).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('handles empty responses and keeps an explicitly requested JSON content type', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, status: 204 })
    await expect(apiRequest('/api/avatars/1', {
      method: 'PATCH', headers: { 'Content-Type': 'application/merge-patch+json' }, json: { name: 'Updated' },
    })).resolves.toBeNull()
    expect(fetchMock.mock.calls[0][1].headers.get('Content-Type')).toBe('application/merge-patch+json')
  })

  it('refreshes an expired access token and retries once', async () => {
    const refresh = vi.fn().mockResolvedValue({
      token: 'fresh-access-token',
      refreshToken: 'fresh-refresh-token',
    })

    registerAuthHandlers({ refresh, logout: vi.fn() })
    syncAuthSession({ token: 'expired-access-token', refreshToken: 'stale-refresh-token' })

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ message: 'Expired access token.' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ id: 1, email: 'user@example.com' }),
      })

    const data = await apiRequest('/api/me', { token: 'expired-access-token' })

    expect(refresh).toHaveBeenCalledWith('stale-refresh-token')
    expect(data).toEqual({ id: 1, email: 'user@example.com' })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const secondHeaders = fetchMock.mock.calls[1][1].headers
    expect(secondHeaders.get('Authorization')).toBe('Bearer fresh-access-token')
  })

  it('surfaces validation errors from the backend', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 422,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        errors: {
          email: 'This email is already registered.',
        },
      }),
    })

    await expect(apiRequest('/api/register', {
      method: 'POST',
      json: {
        email: 'duplicate@example.com',
        password: 'password123',
      },
    })).rejects.toEqual(new ApiError('This email is already registered.', 422, {
      errors: {
        email: 'This email is already registered.',
      },
    }))
  })
})
