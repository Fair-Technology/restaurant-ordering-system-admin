import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function directive(name: string): string {
  const config = JSON.parse(
    readFileSync(path.join(__dirname, '../../staticwebapp.config.json'), 'utf8'),
  )
  const csp: string = config.globalHeaders['Content-Security-Policy']
  const found = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `))
  expect(found, `${name} directive present`).toBeDefined()
  return found as string
}

describe('staticwebapp.config.json CSP', () => {
  it('allows direct blob storage uploads in connect-src', () => {
    expect(directive('connect-src')).toContain('blob.core.windows.net')
  })

  it('allows Stripe Connect embedded components in script-src and frame-src', () => {
    for (const name of ['script-src', 'frame-src']) {
      const d = directive(name)
      expect(d).toContain('connect-js.stripe.com')
      expect(d).toContain('js.stripe.com')
    }
  })

  it('does not weaken script-src with unsafe-inline or unsafe-eval', () => {
    const d = directive('script-src')
    expect(d).not.toContain('unsafe-inline')
    expect(d).not.toContain('unsafe-eval')
  })
})
