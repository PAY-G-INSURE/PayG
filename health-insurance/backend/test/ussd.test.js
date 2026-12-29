const test = require('node:test')
const assert = require('node:assert/strict')

test('USSD callback practice flow handles menus, account info, and callback authentication', async () => {
  const originalToken = process.env.AT_USSD_CALLBACK_TOKEN
  const originalNodeEnv = process.env.NODE_ENV
  const User = require('../models/User')
  const Subscription = require('../models/Subscription')
  const originalUserFindOne = User.findOne
  const originalSubscriptionFindOne = Subscription.findOne

  const user = { _id: 'ussd-practice-user', phone: '08012345678', firstName: 'Ada', isOnboarded: true }
  const subscription = {
    _id: 'ussd-practice-subscription', plan: 'Basic', status: 'active', walletBalance: 500,
    policyNumber: 'PAYG-2026-TEST1234', coverageEndDate: '2027-01-31T00:00:00.000Z',
    planPrice: 500, remainingBalance: 0,
  }

  process.env.NODE_ENV = 'test'
  process.env.AT_USSD_CALLBACK_TOKEN = 'practice-token'
  User.findOne = async ({ phone }) => phone === user.phone ? user : null
  Subscription.findOne = async ({ user: userId }) => userId === user._id ? subscription : null

  delete require.cache[require.resolve('../server')]
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}/api/ussd`
  const post = async (text, token = 'practice-token') => {
    const body = new URLSearchParams({ phoneNumber: '2348012345678', text })
    return fetch(`${base}?token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
    })
  }

  try {
    const root = await post('')
    assert.equal(root.status, 200)
    assert.match(await root.text(), /^CON PAYG Health - Ada/)

    const coverage = await post('2')
    assert.match(await coverage.text(), /^END PAYG Coverage/)

    const plan = await post('3')
    assert.match(await plan.text(), /Plan: Basic N500/)

    const funding = await post('1')
    assert.match(await funding.text(), /cannot confirm an airtime charge/)

    const invalid = await post('9')
    assert.match(await invalid.text(), /^CON PAYG Health/)
    assert.match(await (await post('0')).text(), /^END Thank you/)

    const denied = await post('', 'wrong-token')
    assert.equal(denied.status, 401)
    assert.match(await denied.text(), /^END Service unavailable/)
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    User.findOne = originalUserFindOne
    Subscription.findOne = originalSubscriptionFindOne
    if (originalToken === undefined) delete process.env.AT_USSD_CALLBACK_TOKEN
    else process.env.AT_USSD_CALLBACK_TOKEN = originalToken
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = originalNodeEnv
    delete require.cache[require.resolve('../server')]
  }
})
