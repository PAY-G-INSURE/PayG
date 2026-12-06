const test = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const app = require('../server')
const User = require('../models/User')
const Subscription = require('../models/Subscription')
const paystack = require('../utils/paystack')
const { db } = require('../utils/db')

async function withServer(run) {
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try { await run(`http://127.0.0.1:${server.address().port}`) }
  finally { await new Promise(resolve => server.close(resolve)) }
}

test('funded plan changes preserve the wallet', async () => {
  process.env.JWT_SECRET = 'offline-test-secret'
  const originalUser = User.findById
  const originalSubscription = Subscription.findOne
  let saved = false
  User.findById = async () => ({ _id: 'test-user', isActive: true })
  Subscription.findOne = async () => ({ plan: 'Basic', walletBalance: 100, save: async () => { saved = true } })
  try {
    await withServer(async base => {
      const token = jwt.sign({ id: 'test-user' }, process.env.JWT_SECRET)
      const response = await fetch(`${base}/api/subscription/change`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planId: 2 }),
      })
      assert.equal(response.status, 409)
      assert.equal(saved, false)
    })
  } finally {
    User.findById = originalUser
    Subscription.findOne = originalSubscription
  }
})

test('live payment initialization remains closed before insurer approval', async () => {
  process.env.JWT_SECRET = 'offline-test-secret'
  const originalUser = User.findById
  const originalKey = process.env.PAYSTACK_SECRET_KEY
  User.findById = async () => ({ _id: 'test-user', isActive: true })
  process.env.PAYSTACK_SECRET_KEY = 'sk_live_offline_test_only'
  try {
    await withServer(async base => {
      const token = jwt.sign({ id: 'test-user' }, process.env.JWT_SECRET)
      const response = await fetch(`${base}/api/payments/initialize`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: 500 }),
      })
      assert.equal(response.status, 503)
    })
  } finally {
    User.findById = originalUser
    if (originalKey === undefined) delete process.env.PAYSTACK_SECRET_KEY
    else process.env.PAYSTACK_SECRET_KEY = originalKey
  }
})

test('webhook returns a retryable failure when settlement fails', async () => {
  const originalVerify = paystack.verifyWebhookSignature
  const originalSelect = db.select
  const originalRpc = db.rpc
  paystack.verifyWebhookSignature = () => true
  db.select = async () => [{ id: 'txn', userId: 'test-user', status: 'pending' }]
  db.rpc = async () => { throw new Error('database unavailable') }
  try {
    await withServer(async base => {
      const response = await fetch(`${base}/api/payments/webhook`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'test' },
        body: JSON.stringify({ event: 'charge.success', data: { reference: 'test-ref', amount: 10000, fees: 150, currency: 'NGN' } }),
      })
      assert.equal(response.status, 500)
    })
  } finally {
    paystack.verifyWebhookSignature = originalVerify
    db.select = originalSelect
    db.rpc = originalRpc
  }
})
