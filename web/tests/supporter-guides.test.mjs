// Supporter guide data checks. Run: npm test (node --test, no extra dependencies).
// The supporter home page links to /supporter/<id> for every guide, and the static export
// pre-renders exactly SUPPORTER_GUIDES ids (app/(platform)/supporter/[moduleId]/page.tsx),
// so every id must be unique, URL-safe and resolvable, with content to show.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SUPPORTER_GUIDES, getSupporterGuide } from '../src/data/supporterGuides.ts'

test('there are four core guides with unique, URL-safe ids', () => {
  const ids = SUPPORTER_GUIDES.map((g) => g.id)
  assert.deepEqual(ids, ['listen', 'avoid', 'care', 'steady'])
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/)
})

test('every guide has the content its card and detail page render', () => {
  for (const g of SUPPORTER_GUIDES) {
    assert.ok(g.title.trim(), `${g.id}: title`)
    assert.ok(g.summary.trim(), `${g.id}: summary`)
    assert.ok(g.description.trim(), `${g.id}: description`)
    assert.match(g.readTime, /^\d+ min read$/, `${g.id}: readTime`)
    assert.ok(['sage', 'blush'].includes(g.tone), `${g.id}: tone`)
    assert.ok(g.steps.length >= 1 && g.steps.every((s) => s.trim()), `${g.id}: steps`)
    assert.ok(g.reassurance.trim(), `${g.id}: reassurance`)
  }
})

test('getSupporterGuide resolves every card link and rejects unknown ids', () => {
  for (const g of SUPPORTER_GUIDES) assert.equal(getSupporterGuide(g.id), g)
  assert.equal(getSupporterGuide('yourself'), undefined)
  assert.equal(getSupporterGuide(''), undefined)
})

test('supporter home view only uses data it defines (regression: merge left undefined variables)', () => {
  const src = readFileSync(new URL('../src/components/supporter/SupporterHomeView.tsx', import.meta.url), 'utf8')
  for (const leftover of ['progress.readModuleIds', 'modules.filter', "status === 'loading'"]) {
    assert.ok(!src.includes(leftover), `SupporterHomeView still references ${leftover}`)
  }
  assert.ok(src.includes('SUPPORTER_GUIDES.map'), 'cards must come from SUPPORTER_GUIDES')
})
