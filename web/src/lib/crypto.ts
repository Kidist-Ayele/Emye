// PIN-based encryption with the browser's WebCrypto (no library).
// The PIN is never stored. A key is derived from it, kept only in memory while unlocked,
// and forgotten on lock or quick exit.
//
// Honest limit: a 4–6 digit PIN stops someone who picks up her phone, not a forensic attack.
// That is the threat we design for in the demo (decision #13: a boyfriend checking her phone).

const ITERATIONS = 310_000
const enc = new TextEncoder()
const dec = new TextDecoder()

export type Sealed = { iv: number[]; data: number[] }

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(n))
}

export async function deriveKey(pin: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function seal(key: CryptoKey, value: unknown): Promise<Sealed> {
  const iv = randomBytes(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)))
  return { iv: Array.from(iv), data: Array.from(new Uint8Array(data)) }
}

export async function open<T>(key: CryptoKey, sealed: Sealed): Promise<T> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(sealed.iv) },
    key,
    new Uint8Array(sealed.data),
  )
  return JSON.parse(dec.decode(plain)) as T
}
