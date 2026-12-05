// Encrypted storage for anything private: journal, profile, API token.
// Works only while the app is unlocked; throws Locked otherwise.
import { idbDel, idbGet, idbKeys, idbSet } from './idb'
import { open, seal, type Sealed } from './crypto'
import { currentKey } from './keyring'

export class Locked extends Error {
  constructor() {
    super('App is locked')
  }
}

const PREFIX = 'secure:'

function key(): CryptoKey {
  const k = currentKey()
  if (!k) throw new Locked()
  return k
}

export async function secureGet<T>(name: string): Promise<T | undefined> {
  const sealed = await idbGet<Sealed>(PREFIX + name)
  return sealed ? open<T>(key(), sealed) : undefined
}

export async function secureSet(name: string, value: unknown): Promise<void> {
  await idbSet(PREFIX + name, await seal(key(), value))
}

export async function secureDel(name: string): Promise<void> {
  await idbDel(PREFIX + name)
}

/** Names of stored items that start with `prefix`, e.g. "journal:" */
export async function secureList(prefix: string): Promise<string[]> {
  const keys = await idbKeys()
  return keys
    .map(String)
    .filter((k) => k.startsWith(PREFIX + prefix))
    .map((k) => k.slice(PREFIX.length))
}
