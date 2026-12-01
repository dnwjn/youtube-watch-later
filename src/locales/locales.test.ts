import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const flatten = (
  value: Record<string, unknown>,
  prefix = '',
): [string, unknown][] =>
  Object.entries(value).flatMap(([key, item]) => {
    const full = prefix ? `${prefix}.${key}` : key

    return item !== null && typeof item === 'object'
      ? flatten(item as Record<string, unknown>, full)
      : [[full, item]]
  })

const load = (file: string) =>
  flatten(parse(readFileSync(path.join(__dirname, file), 'utf8')) ?? {})

const files = readdirSync(__dirname).filter((file) => file.endsWith('.yml'))
const english = new Set(load('en.yml').map(([key]) => key))

// Translations come from Weblate. Untranslated strings are left out of a
// locale file and fall back to English at runtime, so a locale may miss keys,
// but it must not have keys en.yml lacks or empty values (those render blank).
describe('locales', () => {
  it.each(files)('%s has only non-empty string values', (file) => {
    const invalid = load(file)
      .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
      .map(([key]) => key)

    expect(invalid).toEqual([])
  })

  it.each(files.filter((file) => file !== 'en.yml'))(
    '%s only has keys that exist in en.yml',
    (file) => {
      const extra = load(file)
        .map(([key]) => key)
        .filter((key) => !english.has(key))

      expect(extra).toEqual([])
    },
  )
})
