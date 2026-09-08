import { getSessionAccessToken, refreshSessionAccessToken } from './authSession'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function buildApiUrl(path) {
  return `${API_BASE_URL}${path}`
}

async function performFetch(path, options) {
  try {
    return await fetch(buildApiUrl(path), options)
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError(`Network error while requesting ${path}`, 0, {
      cause: error?.message || 'Failed to fetch',
    })
  }
}

function applyAuthorizationHeader(headers, token) {
  const requestHeaders = new Headers(headers)

  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  return requestHeaders
}

async function fetchWithAuthRetry(path, options = {}, auth = {}) {
  const { token, skipAuthRefresh = false, anonymous = false } = auth
  const initialToken = anonymous ? '' : token || getSessionAccessToken()

  let response = await performFetch(path, {
    ...options,
    headers: applyAuthorizationHeader(options.headers, initialToken),
  })

  if (response.status !== 401 || !initialToken || skipAuthRefresh) {
    return response
  }

  const latestSessionToken = getSessionAccessToken()
  if (latestSessionToken && latestSessionToken !== initialToken) {
    response = await performFetch(path, {
      ...options,
      headers: applyAuthorizationHeader(options.headers, latestSessionToken),
    })

    if (response.status !== 401) {
      return response
    }
  }

  const refreshedToken = await refreshSessionAccessToken()

  return performFetch(path, {
    ...options,
    headers: applyAuthorizationHeader(options.headers, refreshedToken),
  })
}

function buildApiError(response, data) {
  const validationMessage =
    typeof data === 'object' && data?.errors && typeof data.errors === 'object'
      ? Object.values(data.errors).find((value) => typeof value === 'string')
      : null

  const message =
    (typeof data === 'object' && data?.message) ||
    (typeof data === 'object' && data?.detail) ||
    validationMessage ||
    `Request failed with status ${response.status}`

  return new ApiError(message, response.status, data)
}

async function readResponse(response) {
  if (response.status === 204) return null
  const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  return contentType === 'application/json' || contentType.endsWith('+json')
    ? response.json()
    : response.text()
}

async function requestResponse(path, options, accept) {
  const { token, headers = {}, json, body, skipAuthRefresh = false, anonymous = false, ...rest } = options
  const requestHeaders = new Headers(headers)
  if (!requestHeaders.has('Accept')) requestHeaders.set('Accept', accept)
  if (json !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  const response = await fetchWithAuthRetry(path, {
    ...rest,
    headers: requestHeaders,
    body: json !== undefined ? JSON.stringify(json) : body,
  }, { token, skipAuthRefresh, anonymous })

  if (!response.ok) {
    throw buildApiError(response, await readResponse(response))
  }
  return response
}

export async function apiRequest(path, options = {}) {
  return readResponse(await requestResponse(path, options, 'application/json'))
}

export function apiStreamRequest(path, options = {}) {
  return requestResponse(path, options, 'text/event-stream')
}

export async function downloadFile(path, token, fallbackName) {
  const response = await fetchWithAuthRetry(
    path,
    { headers: new Headers() },
    { token },
  )

  if (!response.ok) {
    throw new ApiError(`Download failed with status ${response.status}`, response.status)
  }

  const blob = await response.blob()
  const contentDisposition = response.headers.get('content-disposition') || ''
  const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/)
  const filename = filenameMatch?.[1] || fallbackName

  return new File([blob], filename, { type: blob.type || 'application/octet-stream' })
}
