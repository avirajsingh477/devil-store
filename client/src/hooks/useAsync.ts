import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '@/lib/api'

type AsyncState<T> = {
  data: T | null
  loading: boolean
  error: string | null
}

/**
 * Loads data for a page and re-runs when the dependencies change. Loaders are
 * kept in a ref so an inline arrow function does not cause a fetch loop.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null })
  const [nonce, setNonce] = useState(0)
  const loaderRef = useRef(loader)
  loaderRef.current = loader
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    let active = true
    setState((previous) => ({ ...previous, loading: true, error: null }))
    loaderRef
      .current()
      .then((data) => {
        if (active && mounted.current) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (active && mounted.current) setState({ data: null, loading: false, error: errorMessage(error) })
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  const reload = useCallback(() => setNonce((value) => value + 1), [])

  return { ...state, reload, setData: (data: T) => setState({ data, loading: false, error: null }) }
}
