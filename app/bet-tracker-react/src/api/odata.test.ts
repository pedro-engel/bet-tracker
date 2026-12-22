import { describe, it, expect } from 'vitest'
import { assertUuid, odataString, entityKey, queryString } from './odata'

const UUID = '55555555-0000-0000-0000-000000000001'

describe('assertUuid', () => {
  it('accepts a valid UUID and lowercases it', () => {
    expect(assertUuid('AAAAAAAA-0000-0000-0000-000000000001')).toBe(
      'aaaaaaaa-0000-0000-0000-000000000001'
    )
  })

  it('rejects a malformed id', () => {
    expect(() => assertUuid("abc' or 1=1--")).toThrow(/invalid id/i)
  })

  it('rejects an empty string', () => {
    expect(() => assertUuid('')).toThrow(/invalid id/i)
  })

  it('rejects a non-string', () => {
    expect(() => assertUuid(undefined as unknown as string)).toThrow(/invalid id/i)
  })
})

describe('odataString', () => {
  it('wraps a plain value in single quotes', () => {
    expect(odataString('Pedro Engel')).toBe("'Pedro Engel'")
  })

  it('doubles embedded single quotes to neutralise injection', () => {
    // O'Brien must become 'O''Brien', not break out of the literal
    expect(odataString("O'Brien")).toBe("'O''Brien'")
  })

  it('handles an attempted filter-injection payload safely', () => {
    const payload = "x' or name eq 'y"
    expect(odataString(payload)).toBe("'x'' or name eq ''y'")
  })
})

describe('entityKey', () => {
  it('builds a quoted key predicate for a valid id', () => {
    expect(entityKey('Bets', UUID)).toBe(`/Bets('${UUID}')`)
  })

  it('throws when the id is not a UUID', () => {
    expect(() => entityKey('Bets', 'not-a-uuid')).toThrow(/invalid id/i)
  })
})

describe('queryString', () => {
  it('returns an empty string when there are no options', () => {
    expect(queryString({})).toBe('')
  })

  it('omits undefined and empty values', () => {
    expect(queryString({ $top: 1, $filter: undefined, $skip: '' })).toBe('?$top=1')
  })

  it('percent-encodes values', () => {
    const qs = queryString({ $filter: "name eq 'A B'" })
    // encodeURIComponent encodes spaces (%20) but leaves single quotes intact,
    // which are valid inside an OData query value
    expect(qs).toBe("?$filter=name%20eq%20'A%20B'")
  })

  it('joins multiple options with &', () => {
    const qs = queryString({ $top: 1, $orderby: 'placedAt desc' })
    expect(qs).toContain('&')
  })
})
