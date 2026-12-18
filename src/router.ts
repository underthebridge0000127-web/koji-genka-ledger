import { useEffect, useState } from 'react'

export function useHashRoute(): string[] {
  const parse = () => (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/')
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (path: string) => {
  location.hash = `#/${path}`
}
