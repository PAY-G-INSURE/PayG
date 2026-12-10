/** Transactional email utility using Resend's HTTP API. */
const RESEND_ENDPOINT = 'https://api.resend.com/emails'

async function sendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
      console.log(`\n[EMAIL DEV LOG] To: ${to}\nSubject: ${subject}\n${text || ''}\n`)
      return { success: true, dev: true }
    }
    return { success: false, error: 'Resend is not configured' }
  }
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'PAYG Health <onboarding@resend.dev>',
        to: [to], subject, html, text,
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return { success: false, error: data.message || 'Resend rejected the email' }
    return { success: true, id: data.id }
  } catch (error) {
    console.error('Resend request failed:', error.message)
    return { success: false, error: error.message }
  }
}

async function sendOTPEmail(email, otp) {
  return sendEmail({
    to: email,
    subject: `${otp} is your PAYG verification code`,
    text: `Your PAYG Health verification code is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#102A18"><p style="color:#27833D;font-weight:700;letter-spacing:.08em">PAYG HEALTH</p><h1>Your verification code</h1><p>Use this code to continue signing in:</p><p style="font-size:36px;font-weight:800;letter-spacing:.25em;color:#27833D">${otp}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p></div>`,
  })
}

module.exports = { sendEmail, sendOTPEmail }
