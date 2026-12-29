/** Africa's Talking USSD callback for PAYG Health. */
const express = require('express')
const crypto = require('crypto')
const router = express.Router()
const User = require('../models/User')
const Subscription = require('../models/Subscription')

function normalisePhone(raw) {
  if (!raw) return null
  const digits = String(raw).replace(/\D/g, '')
  if (digits.startsWith('234')) return `0${digits.slice(3)}`
  return digits.startsWith('0') ? digits : digits
}

function naira(amount) {
  return Number(amount || 0).toLocaleString('en-NG')
}

function planLabel(plan) {
  const prices = { Basic: 500, Standard: 1000, Premium: 2000 }
  return `${plan} N${naira(prices[plan] || 0)}`
}

function mainMenu(user, subscription) {
  if (!user || !user.isOnboarded) {
    return 'CON Welcome to PAYG Health\n1. Register\n2. Check coverage\n3. About PAYG\n0. Exit'
  }
  const status = subscription?.status || 'inactive'
  return `CON PAYG Health - ${user.firstName || 'Member'}\nStatus: ${status.toUpperCase()}\nWallet: N${naira(subscription?.walletBalance)}\n\n1. Wallet funding info\n2. Check coverage\n3. My plan\n4. File a claim\n0. Exit`
}

function coverageMessage(subscription) {
  if (!subscription) return 'END No PAYG plan was found. Visit payg.ng to get started.'
  const endDate = subscription.coverageEndDate
    ? new Date(subscription.coverageEndDate).toLocaleDateString('en-NG')
    : 'Not set'
  return `END PAYG Coverage\nPolicy: ${subscription.policyNumber}\nPlan: ${planLabel(subscription.plan)}\nStatus: ${(subscription.status || 'inactive').toUpperCase()}\nWallet: N${naira(subscription.walletBalance)}\nCoverage ends: ${endDate}`
}

router.post('/', express.urlencoded({ extended: false }), async (req, res) => {
  const expectedToken = process.env.AT_USSD_CALLBACK_TOKEN || ''
  const providedToken = String(req.query.token || '')
  const expectedBytes = Buffer.from(expectedToken)
  const providedBytes = Buffer.from(providedToken)
  if (!expectedToken || expectedBytes.length !== providedBytes.length || !crypto.timingSafeEqual(expectedBytes, providedBytes)) {
    return res.status(401).type('text/plain').send('END Service unavailable.')
  }

  try {
    const phone = normalisePhone(req.body.phoneNumber)
    const inputs = String(req.body.text || '').split('*').filter(Boolean)
    const user = phone ? await User.findOne({ phone }) : null
    const subscription = user ? await Subscription.findOne({ user: user._id }) : null
    let response

    if (inputs.length === 0) {
      response = mainMenu(user, subscription)
    } else if (inputs.at(-1) === '0') {
      // A zero at any level returns to the home menu; zero from home exits.
      response = inputs.length === 1 ? 'END Thank you for using PAYG Health.' : mainMenu(user, subscription)
    } else if (!user || !user.isOnboarded) {
      const choice = inputs[0]
      if (choice === '1') {
        response = 'END To register, visit payg.ng or use the PAYG app. Sign up with this phone number.'
      } else if (choice === '2') {
        response = coverageMessage(null)
      } else if (choice === '3') {
        response = 'END PAYG Health helps you build access to health cover through a monthly plan. Plans start at N500. Visit payg.ng to learn more.'
      } else {
        response = `${mainMenu(null, null)}\nInvalid option. Please choose 1, 2, 3 or 0.`
      }
    } else {
      const choice = inputs[0]
      if (choice === '1') {
        response = 'END Wallet funding is available in the PAYG app using Paystack. This USSD session cannot confirm an airtime charge.'
      } else if (choice === '2') {
        response = coverageMessage(subscription)
      } else if (choice === '3') {
        if (!subscription) {
          response = 'END No plan was found. Visit payg.ng to get started.'
        } else {
          response = `END My Plan\nPlan: ${planLabel(subscription.plan)}\nMonthly amount: N${naira(subscription.planPrice)}\nWallet: N${naira(subscription.walletBalance)}\nStill needed: N${naira(subscription.remainingBalance)}\nStatus: ${(subscription.status || 'inactive').toUpperCase()}`
        }
      } else if (choice === '4') {
        response = 'END To file a claim, use the PAYG app or visit payg.ng and open Claims. Keep your hospital receipt available.'
      } else {
        response = `${mainMenu(user, subscription)}\nInvalid option. Please choose 1, 2, 3, 4 or 0.`
      }
    }

    res.type('text/plain').send(response)
  } catch (error) {
    console.error('USSD error:', error.message)
    res.type('text/plain').send('END Sorry, something went wrong. Please try again later or visit payg.ng.')
  }
})

module.exports = router
