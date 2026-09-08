import { useCallback, useEffect, useMemo, useRef } from 'react'

// Share in-flight reads, and never commit a response from an old auth session.
export default function useRequestGate(sessionKey) {
  const pending = useMemo(() => new Map(), [sessionKey])
  const active = useRef(pending)
  active.current = pending

  useEffect(() => {
    active.current = pending
    return () => { active.current = null }
  }, [pending])

  return useCallback((key, load, commit) => {
    if (pending.has(key)) return pending.get(key)
    const request = Promise.resolve().then(load).then((value) => {
      if (active.current === pending) commit(value)
      return value
    }).finally(() => {
      if (pending.get(key) === request) pending.delete(key)
    })
    pending.set(key, request)
    return request
  }, [pending])
}
