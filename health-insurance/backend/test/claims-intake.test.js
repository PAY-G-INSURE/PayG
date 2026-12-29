const test = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const app = require('../server')
const User = require('../models/User')
const Subscription = require('../models/Subscription')
const Claim = require('../models/Claim')

async function withServer(run) {
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try { await run(`http://127.0.0.1:${server.address().port}`) }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) }
}

test('production claim intake stores a valid claim for PAYG review', async () => {
  const oldEnv = process.env.NODE_ENV
  const oldSecret = process.env.JWT_SECRET
  const originals = { findById: User.findById, findOne: Subscription.findOne, create: Claim.create }
  const saved = []
  process.env.NODE_ENV = 'production'
  process.env.JWT_SECRET = 'claims-test-secret-at-least-32-characters-long'
  User.findById = async id => ({ _id: id, email: 'member@example.com', isActive: true })
  Subscription.findOne = async () => ({ status: 'active' })
  Claim.create = async data => { saved.push(data); return { ...data, _id: 'claim-id', ref: 'CLM-TEST-1', status: 'submitted' } }
  try {
    await withServer(async base => {
      const token = jwt.sign({ id: 'member-id' }, process.env.JWT_SECRET)
      const response = await fetch(`${base}/api/claims`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type: 'Outpatient', description: 'Consultation and prescribed medication', hospital: 'Example Clinic', treatmentDate: new Date().toISOString(), amountClaimed: 1200 }),
      })
      assert.equal(response.status, 201)
      const result = await response.json()
      assert.equal(result.claim.ref, 'CLM-TEST-1')
      assert.equal(saved.length, 1)
      assert.equal(saved[0].user, 'member-id')
      assert.equal(saved[0].hospital, 'Example Clinic')
      assert.equal(saved[0].amountClaimed, 1200)
    })
  } finally {
    User.findById = originals.findById
    Subscription.findOne = originals.findOne
    Claim.create = originals.create
    if (oldEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = oldEnv
    if (oldSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = oldSecret
  }
})
