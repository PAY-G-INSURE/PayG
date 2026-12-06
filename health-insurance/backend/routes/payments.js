const express = require('express')
const crypto = require('crypto')
const { body, validationResult } = require('express-validator')
const Transaction = require('../models/Transaction')
const { protect } = require('../middleware/auth')
const { db } = require('../utils/db')
const paystack = require('../utils/paystack')
const { sendPaymentReceived } = require('../utils/sms')

const router = express.Router()

async function settle(reference, userId, koboAmount, koboFee, channel) {
  if (!Number.isSafeInteger(Number(koboFee)) || Number(koboFee) < 0 || Number(koboFee) > Number(koboAmount)) {
    throw Object.assign(new Error('Paystack did not return a valid transaction fee'), { status: 400 })
  }
  return db.rpc('finalize_paystack_payment', {
    p_reference: reference,
    p_user_id: userId,
    p_amount: Number((koboAmount / 100).toFixed(2)),
    p_fee: Number((koboFee / 100).toFixed(2)),
    p_channel: channel || 'Paystack',
  })
}

async function sendSettlementMessages(user, settlement, amount) {
  const subscription = settlement.subscription
  if (!subscription) return
  if (!user.phone) return
  await sendPaymentReceived(user.phone, amount, Number(subscription.walletBalance))
}

router.post('/initialize', protect, [
  body('amount').isInt({ min: 100, max: 10000000 }).withMessage('Amount must be between ₦100 and ₦10,000,000'),
], async (req, res) => {
  const paystackMode = process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_test_') ? 'test'
    : process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_live_') ? 'live' : null
  if (!paystackMode) {
    return res.status(503).json({ success: false, message: 'Payments are not configured on the server.' })
  }
  // No insurer-backed policy issuance exists yet. Do not collect live money for coverage.
  if (paystackMode === 'live') {
    return res.status(503).json({ success: false, message: 'Live payments are unavailable until insurer coverage and policy issuance are confirmed.' })
  }
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
  try {
    const amount = Number(req.body.amount)
    const reference = `PAYG_${crypto.randomUUID()}`
    const transaction = await Transaction.create({
      user: req.user._id,
      amount,
      status: 'pending',
      paystackReference: reference,
      description: `Wallet top-up — ${amount}`,
    })
    res.json({ success: true, reference, transactionId: transaction._id, mode: paystackMode })
  } catch (error) {
    console.error('initialize payment error:', error)
    res.status(500).json({ success: false, message: 'Failed to initialize payment' })
  }
})

router.post('/verify', protect, [body('reference').isString().trim().notEmpty()], async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
  try {
    const { reference } = req.body
    const payment = await paystack.verifyTransaction(reference)
    if (!payment.status || payment.data?.status !== 'success' || payment.data?.currency !== 'NGN') {
      return res.status(400).json({ success: false, message: 'Payment verification failed' })
    }
    const settlement = await settle(reference, req.user._id, payment.data.amount, payment.data.fees, payment.data.channel)
    if (settlement.processed) {
      try { await sendSettlementMessages(req.user, settlement, Number(payment.data.amount) / 100) }
      catch (error) { console.error('Payment notification error:', error) }
    }
    res.json({ success: true, message: 'Payment verified', amount: Number(payment.data.amount) / 100,
      allocation: settlement.allocation, subscription: settlement.subscription })
  } catch (error) {
    console.error('verify payment error:', error)
    const status = error.status === 400 ? 400 : error.status === 404 ? 404 : 500
    res.status(status).json({ success: false, message: status === 500 ? 'Payment verification failed' : error.message })
  }
})

router.post('/webhook', async (req, res) => {
  const signature = req.headers['x-paystack-signature']
  if (!paystack.verifyWebhookSignature(req.body, signature)) return res.status(401).send('Unauthorized')
  try {
    const event = JSON.parse(req.body.toString())
    if (event.event !== 'charge.success' || event.data?.currency !== 'NGN') return res.sendStatus(200)
    const { reference, amount, fees, channel } = event.data
    const rows = await db.select('transactions', { paystackReference: `eq.${reference}`, select: 'id,"userId",amount,status', limit: 1 })
    const transaction = rows[0]
    if (!transaction) {
      console.warn(`Paystack webhook: no transaction for ${reference}`)
      return res.sendStatus(200)
    }
    const settlement = await settle(reference, transaction.userId, amount, fees, channel)
    if (settlement.processed) {
      try {
        const users = await db.select('users', { id: `eq.${transaction.userId}`, limit: 1 })
        const user = users[0]
        if (user) await sendSettlementMessages({ ...user, _id: user.id }, settlement, amount / 100)
      } catch (error) { console.error('Payment notification error:', error) }
    }
    return res.sendStatus(200)
  } catch (error) {
    console.error('Paystack webhook processing error:', error)
    return res.sendStatus(500)
  }
})

router.get('/', protect, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20))
    const transactions = await Transaction.find({ user: req.user._id, status: 'success' })
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-__v')
    const total = await Transaction.countDocuments({ user: req.user._id, status: 'success' })
    res.json({ success: true, transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
  } catch (error) {
    console.error('get payments error:', error)
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' })
  }
})

module.exports = router
