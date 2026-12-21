const test = require('node:test')
const assert = require('node:assert/strict')

test('patched messaging SDK retains its expected local interface', () => {
  const sdk = require('africastalking')({ apiKey: 'offline-fixture', username: 'sandbox' })
  assert.equal(typeof sdk.SMS.send, 'function')
})

test('CORS admits only explicitly listed cross-origin clients', async () => {
  process.env.NODE_ENV = 'test'
  process.env.FRONTEND_URL = 'http://localhost:5174,https://preview.example.com'
  delete require.cache[require.resolve('../server')]
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const allowed = async origin => {
    const response = await fetch(`${base}/missing`, { headers: { Origin: origin } })
    await response.text()
    return response.headers.get('access-control-allow-origin') === origin
  }
  try {
    assert.ok(await allowed('http://localhost:5174'))
    assert.ok(await allowed('https://preview.example.com'))
    assert.ok(!(await allowed('https://evil.com')))
    assert.ok(!(await allowed('https://other.example.com')))
    assert.ok(!(await allowed('https://preview.example.com.evil.com')))
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    delete process.env.FRONTEND_URL
    delete require.cache[require.resolve('../server')]
  }
})

test('health failure hides provider details and private routes reject anonymous requests', async () => {
  process.env.NODE_ENV = 'test'
  const { db } = require('../utils/db')
  const original = db.health
  db.health = async () => { throw new Error('private-provider-details') }
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const health = await fetch(`${base}/health`)
    assert.equal(health.status, 503)
    assert.ok(!(await health.text()).includes('private-provider-details'))
    const response = await fetch(`${base}/api/auth/me`)
    assert.equal(response.status, 401)
    assert.equal((await fetch(`${base}/missing`)).status, 404)
  } finally {
    db.health = original
    await new Promise(resolve => server.close(resolve))
  }
})

test('OTP configuration failures return 503 without consuming attempts', async () => {
  process.env.NODE_ENV = 'test'
  const originalSecret = process.env.JWT_SECRET
  const User = require('../models/User')
  const originalFindOne = User.findOne
  let saved = false
  const user = {
    otp: null,
    otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    otpAttempts: 0,
    save: async () => { saved = true },
  }
  User.findOne = async () => user
  process.env.JWT_SECRET = 'too-short'
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`

  try {
    const send = await fetch(`${base}/api/auth/send-otp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '08012345678' }),
    })
    assert.equal(send.status, 503)
    assert.match((await send.json()).message, /not configured/i)
    assert.equal(saved, false)

    const verify = await fetch(`${base}/api/auth/verify-otp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '08012345678', otp: '1234' }),
    })
    assert.equal(verify.status, 503)
    assert.match((await verify.json()).message, /not configured/i)
    assert.equal(user.otpAttempts, 0)
    assert.equal(saved, false)
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    User.findOne = originalFindOne
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  }
})

test('expired OTPs do not consume verification attempts', async () => {
  process.env.NODE_ENV = 'test'
  const originalSecret = process.env.JWT_SECRET
  const User = require('../models/User')
  const originalFindOne = User.findOne
  let saved = false
  const user = {
    otp: 'not-used',
    otpExpiresAt: new Date(Date.now() - 1000),
    otpAttempts: 0,
    save: async () => { saved = true },
  }
  User.findOne = async () => user
  process.env.JWT_SECRET = 'a-valid-test-secret-that-is-at-least-32-chars'
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`

  try {
    const response = await fetch(`${base}/api/auth/verify-otp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '08012345678', otp: '1234' }),
    })
    assert.equal(response.status, 400)
    assert.match((await response.json()).message, /expired/i)
    assert.equal(user.otpAttempts, 0)
    assert.equal(saved, false)
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    User.findOne = originalFindOne
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  }
})
