import '@testing-library/jest-dom'

// Node 25+ ships its own localStorage global, which is undefined without --localstorage-file and shadows jsdom's.
if (!window.localStorage) {
  const values = new Map<string, string>()
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  })
}
