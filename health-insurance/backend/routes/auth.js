const express = require('express')
const crypto = require('crypto')
const rateLimit = require('express-rate-limit')
const { body, validationResult } = require('express-validator')


const User = require('../models/User')
const Subscription = require('../models/Subscription')
const { signToken, protect } = require('../middleware/auth')
const { sendOTPEmail } = require('../utils/email')
const notif = require('../utils/notifications')

const router = express.Router()

// Stricter rate limit for OTP endpoints
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  message: { success: false, message: 'Too many OTP requests. Please wait 10 minutes.' },
})

// ─── Helper: generate 4-digit OTP ────────────────────────────────────────────
const generateOTP = () => String(crypto.randomInt(1000, 10000))
const hashOTP = (contact, otp) => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    const error = new Error('JWT_SECRET is not configured for OTP signing')
    error.status = 503
    throw error
  }
  return crypto.createHmac('sha256', process.env.JWT_SECRET)
    .update(`${contact}:${otp}`).digest('hex')
}
const signOtpChallenge = (userId, contact, otpHash, expiresAt) => {
  const payload = Buffer.from(JSON.stringify({ userId, contact, otpHash, expiresAt })).toString('base64url')
  const signature = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('base64url')
  return `${payload}.${signature}`
}
const readOtpChallenge = (token) => {
  if (!token || typeof token !== 'string') return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('base64url')
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) } catch { return null }
}

// ─── POST /api/auth/send-otp ─────────────────────────────────────────────────
router.post(
  '/send-otp',
  otpLimiter,
  [
    body('email').isEmail()
      .withMessage('Invalid email address'),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    const email = String(req.body.email || '').trim().toLowerCase()
    try {
      // Find or create user
      const query = { email }
      let user = await User.findOne(query)
      if (!user) {
        // Phone is collected during onboarding. Email is the only sign-in OTP channel.
        user = await User.create({ email })
      }

      // Check OTP cooldown (prevent spamming)
      if (user.otpExpiresAt && user.otpExpiresAt > new Date()) {
        const remaining = Math.ceil((user.otpExpiresAt - new Date()) / 1000 / 60)
        // Only block if they've tried too many times
        if (user.otpAttempts >= 3) {
          return res.status(429).json({
            success: false,
            message: `Too many attempts. Try again in ${remaining} minute(s).`,
          })
        }
      }

      // Generate OTP
      const otp = generateOTP()
      const configuredMinutes = Number.parseFloat(process.env.OTP_EXPIRES_MINUTES)
      const expiresInMinutes = Number.isFinite(configuredMinutes) && configuredMinutes > 0 ? configuredMinutes : 10
      const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000)

      user.otp = hashOTP(email, otp)
      user.otpExpiresAt = expiresAt
      user.otpAttempts = 0
      await user.save()

      const sent = await sendOTPEmail(email, otp)
      if (!sent.success) return res.status(503).json({ success: false, message: 'Unable to send the email verification code. Please try again later.' })

      res.json({
        success: true,
        message: `Verification code sent to ${email}`,
        expiresAt: expiresAt.toISOString(),
        otpToken: signOtpChallenge(user._id, email, user.otp, expiresAt.toISOString()),
        // Only return OTP in development for easy testing
        ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
      })
    } catch (err) {
      console.error('send-otp error:', err)
      const serviceFailure = err?.status === 503 || /not configured|Supabase|JWT_SECRET|Resend/i.test(err?.message || '')
      res.status(serviceFailure ? 503 : 500).json({
        success: false,
        message: serviceFailure
          ? 'Authentication service is not configured. Please contact support.'
          : 'Failed to send verification code',
      })
    }
  }
)

// ─── POST /api/auth/verify-otp ───────────────────────────────────────────────
router.post(
  '/verify-otp',
  otpLimiter,
  [
    body('otp').isLength({ min: 4, max: 4 }).isNumeric().withMessage('OTP must be 4 digits'),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    const email = String(req.body.email || '').trim().toLowerCase()
    const { otp, otpToken } = req.body
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' })

    try {
      const user = await User.findOne({ email })

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' })
      }

      const challenge = readOtpChallenge(otpToken)
      const challengeContact = email
      const challengeValid = challenge && challenge.userId === user._id && challenge.contact === challengeContact &&
        challenge.expiresAt && new Date(challenge.expiresAt).getTime() > Date.now()

      // Check expiry. The signed challenge keeps verification correct when a
      // serverless region briefly reads a stale Supabase replica after resend.
      const expiryMs = user.otpExpiresAt ? new Date(user.otpExpiresAt).getTime() : NaN
      if (!challengeValid && (!Number.isFinite(expiryMs) || expiryMs <= Date.now())) {
        return res.status(400).json({ success: false, message: 'Verification code has expired. Request a new one.' })
      }

      if (user.otpAttempts >= 3) {
        return res.status(429).json({ success: false, message: 'Too many incorrect codes. Request a new verification code.' })
      }

      // Validate the signing configuration before mutating the attempt counter.
      // A deployment problem must not consume a user's OTP attempts.
      // Keep legacy OTPs valid during the one-time phone-format migration.
      const submittedHash = hashOTP(email, otp)
      const validChallenge = challengeValid && challenge.otpHash === submittedHash

      // Increment attempt counter
      user.otpAttempts = (user.otpAttempts || 0) + 1
      await user.save()

      // Check OTP
      const storedHash = String(user.otp || '')
      const validOTP = /^[a-f0-9]{64}$/i.test(storedHash) &&
        crypto.timingSafeEqual(Buffer.from(storedHash, 'hex'), Buffer.from(submittedHash, 'hex'))
      if (!validChallenge && !validOTP) {
        return res.status(400).json({
          success: false,
          message: `Incorrect code. ${3 - user.otpAttempts} attempt(s) remaining.`,
        })
      }

      // Clear OTP fields
      user.otp = null
      user.otpExpiresAt = null
      user.otpAttempts = 0
      user.isVerified = true
      await user.save()

      // Check if user is new (no name yet = needs onboarding)
      const isNew = !user.isOnboarded

      // Ensure subscription record exists
      let subscription = await Subscription.findOne({ user: user._id })
      if (!subscription) {
        subscription = await Subscription.create({ user: user._id })
      }

      // Welcome notification for new users
      if (isNew) {
        await notif.welcome(user._id, user.firstName || 'there')
      }

      const token = signToken(user._id)

      res.json({
        success: true,
        token,
        isNew,
        user: {
          id: user._id,
          phone: user.phone,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          isOnboarded: user.isOnboarded,
        },
      })
    } catch (err) {
      console.error('verify-otp error:', err)
      const serviceFailure = err?.status === 503 || /not configured|Supabase|JWT_SECRET|Resend/i.test(err?.message || '')
      res.status(serviceFailure ? 503 : 500).json({
        success: false,
        message: serviceFailure
          ? 'Authentication service is not configured. Please contact support.'
          : 'Verification failed',
      })
    }
  }
)

// ─── PUT /api/auth/profile — update profile after onboarding ─────────────────
router.put(
  '/profile',
  protect,
  [
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
    body('phone').optional().matches(/^(\+?234|0)[789]\d{9}$/).withMessage('Invalid Nigerian phone number'),
    body('dateOfBirth').isISO8601().withMessage('Invalid date of birth'),
    body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
    body('kinName').notEmpty().withMessage('Next of kin name is required'),
    body('kinPhone')
      .matches(/^(\+?234|0)[789]\d{9}$/)
      .withMessage('Invalid next of kin phone number'),
    body('kinRelation').notEmpty().withMessage('Relationship is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    try {
      const { firstName, lastName, dateOfBirth, gender, kinName, kinPhone, kinRelation } = req.body
      const phone = req.body.phone || req.user.phone
      if (!phone) return res.status(400).json({ success: false, message: 'Phone number is required to finish onboarding.' })
      const phoneDigits = String(phone).replace(/\D/g, '')
      const normalisedPhone = phoneDigits.startsWith('234') ? `+${phoneDigits}` : `+234${phoneDigits.slice(1)}`

      const user = await User.findByIdAndUpdate(
        req.user._id,
        { firstName, lastName, phone: normalisedPhone, dateOfBirth, gender, kinName, kinPhone, kinRelation, isOnboarded: true },
        { new: true, runValidators: true }
      )

      if (!user) return res.status(404).json({ success: false, message: 'User not found' })
      delete user.otp
      delete user.otpExpiresAt
      delete user.otpAttempts

      res.json({ success: true, user })
    } catch (err) {
      console.error('profile update error:', err)
      if (err.status === 409 || err.details?.code === '23505') {
        return res.status(409).json({ success: false, message: 'That phone number is already attached to another account.' })
      }
      res.status(500).json({ success: false, message: 'Failed to update profile' })
    }
  }
)

// ─── GET /api/auth/me — get current user ─────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user })
})

module.exports = router
