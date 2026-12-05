// Holds the in-memory encryption key. Only lock.tsx sets or clears it.
let key: CryptoKey | null = null

export const currentKey = () => key
export const setKey = (k: CryptoKey | null) => {
  key = k
}
