const express = require('express')
const { body, validationResult } = require('express-validator')
const { protect } = require('../middleware/auth')
const Subscription = require('../models/Subscription')
const { PLANS } = Subscription

const router = express.Router()

router.get('/settings', protect, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user._id })
    if (!subscription) return res.status(404).json({ success: false, message: 'No subscription found' })
    const percentage = PLANS[subscription.plan]?.airtimePercentage || 10
    res.json({ success: true, available: false, settings: { enabled: false, percentage, network: null } })
  } catch  {
    res.status(500).json({ success: false, message: 'Failed to get airtime settings' })
  }
})

router.post('/settings', protect, async (req, res) => {
  try {
    if (req.body.enabled) {
      return res.status(501).json({
        success: false,
        available: false,
        message: 'Airtime deduction cannot be enabled until a carrier-approved billing integration is configured.',
      })
    }
    const subscription = await Subscription.findOne({ user: req.user._id })
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found' })
    const updated = await Subscription.findOneAndUpdate(
      { user: req.user._id },
      { $set: { airtimeDeduction: { enabled: false, percentage: PLANS[subscription.plan]?.airtimePercentage || 10, network: null, updatedAt: new Date().toISOString() } } },
      { new: true },
    )
    res.json({ success: true, available: false, message: 'Airtime deduction is unavailable and remains disabled.', settings: updated.airtimeDeduction })
  } catch  {
    res.status(500).json({ success: false, message: 'Failed to update airtime settings' })
  }
})

// Preview the airtime allocation without charging the user. The actual carrier
// debit remains disabled until a carrier-approved integration is available.
router.post('/estimate', protect, [
  body('amount').isFloat({ min: 1, max: 10000000 }).withMessage('Amount must be between ₦1 and ₦10,000,000'),
], async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() })
  try {
    const subscription = await Subscription.findOne({ user: req.user._id })
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found' })
    const percentage = PLANS[subscription.plan]?.airtimePercentage || 10
    const loaded = Number(Number(req.body.amount).toFixed(2))
    const deduction = Number((loaded * percentage / 100).toFixed(2))
    const userAirtime = Number((loaded - deduction).toFixed(2))
    const split = {
      insurerWallet: Number((deduction * 0.85).toFixed(2)),
      paygBank: Number((deduction * 0.10).toFixed(2)),
      insurerProfit: Number((deduction * 0.05).toFixed(2)),
    }
    res.json({ success: true, available: false, plan: subscription.plan, percentage, loaded, deduction, userAirtime, split })
  } catch {
    res.status(500).json({ success: false, message: 'Failed to estimate airtime deduction' })
  }
})

router.post('/deduct', protect, (req, res) => res.status(501).json({
  success: false,
  available: false,
  message: 'Wallet credits are disabled until a carrier-approved billing integration can verify the user charge.',
}))

router.post('/callback', (req, res) => res.status(410).json({ success: false, message: 'Airtime credit callbacks are not enabled.' }))

module.exports = router
