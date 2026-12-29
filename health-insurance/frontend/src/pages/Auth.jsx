import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../utils/api.js'


/* ─── Shared tokens (inline so this file is self-contained) ─────────────── */
const T = {
  s0: '#0A1F12', s1: '#102A18', s2: '#173A23',
  t4: '#65C37A', t6: '#27833D',
  ink: '#F0F6FC', muted: '#8B949E', border: '#2D4D35',
}

const css = `
  .auth-page {
    min-height: 100vh; position: relative; overflow: hidden;
    background: radial-gradient(circle at 12% 12%, rgba(101,195,122,.18), transparent 30%), radial-gradient(circle at 92% 82%, rgba(157,187,117,.12), transparent 28%), linear-gradient(145deg, #07180e 0%, #0A1F12 48%, #102A18 100%);
  }
  .auth-page::before { content: ''; position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px); background-size: 44px 44px; mask-image: linear-gradient(to bottom, rgba(0,0,0,.7), transparent 80%); }
  .auth-glass-orb { position: fixed; border-radius: 999px; pointer-events: none; filter: blur(2px); opacity: .7; }
  .auth-glass-orb--one { width: 240px; height: 240px; top: 8%; left: -90px; background: rgba(101,195,122,.16); box-shadow: 0 0 100px rgba(101,195,122,.18); }
  .auth-glass-orb--two { width: 300px; height: 300px; right: -120px; bottom: 5%; background: rgba(157,187,117,.12); box-shadow: 0 0 120px rgba(157,187,117,.16); }
  .auth-card { width: min(100%, 480px); min-height: calc(100vh - 64px); margin: 32px auto; padding: 24px clamp(22px, 5vw, 42px) 18px; box-sizing: border-box; background: linear-gradient(145deg, rgba(23,58,35,.78), rgba(10,31,18,.72)); border: 1px solid rgba(190,235,194,.18); border-radius: 30px; box-shadow: 0 28px 90px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.08); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); }
  .auth-card__eyebrow { color: ${T.t4}; font-size: 10px; font-weight: 800; letter-spacing: 1.7px; text-transform: uppercase; margin: 0 0 12px; }
  .auth-card h1 { text-wrap: balance; }
  .auth-card .auth-tab:hover:not(:disabled) { color: ${T.t4}; }
  .auth-card .auth-input:hover, .auth-card .auth-otp:hover { border-color: rgba(101,195,122,.65); }
  .auth-card .teal-btn { box-shadow: 0 12px 26px rgba(39,131,61,.28); }
  .auth-card .teal-btn:not(:disabled) { box-shadow: 0 0 0 1px rgba(166,237,170,.18), 0 14px 32px rgba(39,131,61,.32), 0 0 28px rgba(101,195,122,.12); }
  .auth-card .teal-btn:not(:disabled):hover { box-shadow: 0 0 0 1px rgba(166,237,170,.3), 0 16px 36px rgba(39,131,61,.42), 0 0 36px rgba(101,195,122,.2); }
  @media (max-width: 560px) { .auth-card { min-height: 100vh; margin: 0; border-radius: 0; border-left: 0; border-right: 0; padding-top: 24px; } .auth-glass-orb--one { left: -150px; } .auth-glass-orb--two { right: -180px; } }
  @media (prefers-reduced-motion: reduce) { .auth-card, .auth-input, .auth-otp, .teal-btn { transition: none !important; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .auth-spin { animation: spin 0.8s linear infinite; }
  .auth-input {
    width: 100%; background: ${T.s2}; border: 1.5px solid ${T.border};
    border-radius: 14px; height: 54px; padding: 0 16px;
    color: ${T.ink}; font-size: 16px; font-family: inherit;
    transition: border-color 0.18s;
    outline: none;
  }
  .auth-input:focus { border-color: ${T.t4}; }
  .auth-input::placeholder { color: ${T.muted}; }
  .auth-input-filled { border-color: ${T.t4}; background: rgba(101,195,122,0.06); color: ${T.t4}; }
  .auth-otp {
    width: 58px; max-width: 58px; height: 58px; flex: 0 1 58px; text-align: center;
    background: ${T.s2}; border: 1.5px solid ${T.border};
    border-radius: 16px; font-size: 24px; font-weight: 900;
    color: ${T.ink}; font-family: inherit;
    transition: border-color 0.18s, background 0.18s, box-shadow 0.18s, transform 0.18s;
    outline: none;
  }
  .auth-otp:focus { border-color: ${T.t4}; box-shadow: 0 0 0 4px rgba(101,195,122,.12); transform: translateY(-2px); }
  .auth-otp.filled { border-color: ${T.t4}; background: rgba(101,195,122,0.08); color: ${T.t4}; box-shadow: 0 8px 18px rgba(39,131,61,.16); }
  .auth-otp-row { display: flex; justify-content: center; gap: 12px; margin-bottom: 8px; }
  .auth-step-kicker { display: inline-flex; align-items: center; gap: 7px; color: ${T.t4}; font-size: 11px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; margin-bottom: 14px; }
  .auth-step-kicker::before { content: ''; width: 24px; height: 3px; border-radius: 99px; background: ${T.t4}; box-shadow: 0 0 12px rgba(101,195,122,.5); }
  .auth-code-help { margin: 0 auto 18px; max-width: 300px; text-align: center; color: ${T.muted}; font-size: 12px; line-height: 1.55; }
  .auth-tab { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
    padding: 10px; border-radius: 10px; border: none; cursor: pointer;
    font-family: inherit; font-size: 13px; font-weight: 700; transition: all 0.18s; }
  .auth-tab.active { background: ${T.s1}; color: ${T.ink}; box-shadow: 0 1px 6px rgba(0,0,0,0.4); }
  .auth-tab.inactive { background: transparent; color: ${T.muted}; }
  .auth-tab:disabled { cursor: not-allowed; opacity: .65; }
  .teal-btn {
    width: 100%; background: ${T.t6};
    color: #FFFFFF; font-weight: 800; font-size: 15px; font-family: inherit;
    border: none; border-radius: 14px; height: 52px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: opacity 0.18s, transform 0.1s;
  }
  .teal-btn:hover { opacity: 0.92; }
  .teal-btn:active { transform: scale(0.98); }
  .teal-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
  .teal-btn:focus-visible, .auth-tab:focus-visible, .auth-input:focus-visible, .auth-otp:focus-visible { outline: 3px solid rgba(117,204,134,.38); outline-offset: 2px; }
  .auth-link-button:hover { color: ${T.t4} !important; }
  .label {
    display: block; font-size: 10px; font-weight: 700; letter-spacing: 1.2px;
    text-transform: uppercase; color: ${T.muted}; margin-bottom: 7px;
  }
  @media (max-width: 420px) { .auth-otp { width: 52px; max-width: 52px; height: 52px; flex-basis: 52px; } .auth-otp-row { gap: 9px; } }
`

export default function Auth() {
  const mode = 'email'
  const [step, setStep]       = useState('input')
  const [value, setValue]     = useState('')
  const [otp, setOtp]         = useState(['', '', '', ''])
  const [devCode, setDevCode] = useState(null)
  const [otpToken, setOtpToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [otpExpiresAt, setOtpExpiresAt] = useState(null)
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0)
  const refs = [useRef(), useRef(), useRef(), useRef()]
  const timerRef = useRef(null)
  const expiryTimerRef = useRef(null)
  const navigate = useNavigate()
  const { login } = useApp()

  useEffect(() => {
    document.title = 'Sign in | PAYG Health'
    return () => {
      clearInterval(timerRef.current)
      clearInterval(expiryTimerRef.current)
    }
  }, [])

  useEffect(() => {
    clearInterval(expiryTimerRef.current)
    if (step !== 'otp' || !otpExpiresAt) return undefined
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000))
      setOtpSecondsLeft(seconds)
      if (seconds === 0) {
        clearInterval(expiryTimerRef.current)
        setOtp(['', '', '', ''])
        setError('Your code expired. Request a new one below.')
      }
    }
    tick()
    expiryTimerRef.current = setInterval(tick, 1000)
    return () => clearInterval(expiryTimerRef.current)
  }, [step, otpExpiresAt])

  const validate = () => {
    if (mode === 'phone') {
      if (!/^0[789]\d{9}$/.test(value.replace(/\s/g, '')))
        return 'Enter a valid Nigerian number — e.g. 08012345678'
    }
    if (mode === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return 'Enter a valid email address'
    }
    return null
  }

  const startCountdown = () => {
    clearInterval(timerRef.current)
    setResendTimer(60)
    timerRef.current = setInterval(() => {
      setResendTimer(t => {
        if (t <= 1) { clearInterval(timerRef.current); return 0 }
        return t - 1
      })
    }, 1000)
  }

  const handleSend = async () => {
    if (mode === 'phone') {
      setError('Phone OTP is coming soon. Please use email for now.')
      return
    }
    const err = validate()
    if (err) { setError(err); return }
    setError(''); setLoading(true)
    try {
      const contact = { email: value.trim().toLowerCase() }
      const data = await api.auth.sendOtp(contact)
      setDevCode(data.devOtp || null)
      setOtpToken(data.otpToken || null)
      const expiresAt = data.expiresAt ? new Date(data.expiresAt).getTime() : Date.now() + 10 * 60 * 1000
      setOtpExpiresAt(expiresAt)
      setOtpSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)))
      setStep('otp'); startCountdown()
    } catch (e) {
      setError(e.message || 'Could not send code. Check your connection.')
    } finally { setLoading(false) }
  }

  const handleResend = async () => {
    if (resendTimer > 0) return
    setOtp(['', '', '', '']); setDevCode(null); setError(''); setOtpExpiresAt(null); setOtpSecondsLeft(0)
    await handleSend()
  }

  const handleOtpChange = (i, val) => {
    if (!/^\d*$/.test(val)) return
    const n = [...otp]; n[i] = val; setOtp(n)
    if (val && i < 3) refs[i + 1].current?.focus()
  }
  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (!pasted) return
    e.preventDefault()
    const next = ['', '', '', '']
    pasted.split('').forEach((digit, index) => { next[index] = digit })
    setOtp(next)
    refs[Math.min(pasted.length, 4) - 1]?.current?.focus()
  }
  const handleOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) refs[i - 1].current?.focus()
  }

  const autoFill = () => {
    if (!devCode) return
    setOtp(devCode.split(''))
    refs[3].current?.focus()
  }

  const handleVerify = async () => {
    const code = otp.join('')
    if (code.length < 4) { setError('Enter the 4-digit code'); return }
    setError(''); setLoading(true)
    try {
      const contact = { email: value.trim().toLowerCase() }
      const data = await api.auth.verifyOtp({ ...contact, otpToken }, code)
      if (data.token) localStorage.setItem('payg_token', data.token)
      login({ id: data.user.id, phone: data.user.phone, email: data.user.email,
        firstName: data.user.firstName, lastName: data.user.lastName, isOnboarded: data.user.isOnboarded })
      navigate(data.isNew ? '/onboarding' : '/dashboard')
    } catch (e) {
      const message = e.message || 'Verification failed. Try again.'
      if (/expired/i.test(message)) {
        setOtp(['', '', '', ''])
        setResendTimer(0)
        setOtpExpiresAt(null)
        setOtpSecondsLeft(0)
        setError('Your code expired. Request a new one below.')
        window.setTimeout(() => refs[0].current?.focus(), 0)
      } else {
        setError(message)
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-page" style={{ color: T.ink, display: 'flex', flexDirection: 'column' }}>
      <style>{css}</style>

      <div className="auth-glass-orb auth-glass-orb--one" aria-hidden="true" />
      <div className="auth-glass-orb auth-glass-orb--two" aria-hidden="true" />

      {/* ambient glow */}
      <div style={{
        position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)',
        width: 500, height: 300,
        background: 'radial-gradient(circle, rgba(101,195,122,.13), transparent 68%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      <div className="auth-card" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* Back */}
        <div style={{ paddingTop: 36 }}>
          <Link to="/" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            color: T.muted, fontSize: 14, fontWeight: 600, textDecoration: 'none',
          }}>
            <span className="icon-o" style={{ fontSize: 20 }}>arrow_back</span>
            Back
          </Link>
        </div>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 36 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 11,
            background: 'var(--t6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span className="icon" style={{ color: '#0A1F12', fontSize: 20 }}>shield</span>
          </div>
          <span style={{ fontWeight: 900, fontSize: 20, color: T.t4, letterSpacing: -0.5 }}>PAYG</span>
        </div>

        <p className="auth-card__eyebrow">Secure health cover</p>

        {/* ── STEP 1: Input ───────────────────────────────────────────────── */}
        {step === 'input' && (
          <div style={{ flex: 1 }}>
            <h1 style={{ fontWeight: 900, fontSize: 32, marginBottom: 6, letterSpacing: -1 }}>Welcome! 👋</h1>
            <p style={{ color: T.muted, marginBottom: 28, fontSize: 15 }}>Sign in or create your account</p>

            {/* Tab toggle */}
            <div style={{
              display: 'flex', background: T.s2, border: `1px solid ${T.border}`,
              borderRadius: 13, padding: 4, marginBottom: 24,
            }}>
              {[['email', 'mail', 'Email', false]].map(([m, ic, lb, unavailable]) => (
                <button key={m}
                  disabled={unavailable}
                  onClick={() => { setValue(''); setError('') }}
                  className={`auth-tab ${mode === m ? 'active' : 'inactive'}`}
                  title={unavailable ? 'Phone OTP is coming soon' : undefined}>
                  <span className="icon-o" style={{ fontSize: 16 }}>{ic}</span>
                  {lb}
                  {unavailable && <span style={{ fontSize: 9, color: T.orange || '#9DBB75', marginLeft: 2 }}>Coming soon</span>}
                </button>
              ))}
            </div>

            <label className="label">{mode === 'phone' ? 'Phone Number' : 'Email Address'}</label>

            {mode === 'phone' ? (
              <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: T.s2, border: `1.5px solid ${T.border}`,
                  borderRadius: 14, padding: '0 14px',
                  fontSize: 14, fontWeight: 700, color: T.ink, whiteSpace: 'nowrap', flexShrink: 0,
                }}>
                  🇳🇬 +234
                </div>
                <input
                  type="tel" value={value}
                  onChange={e => { setValue(e.target.value.replace(/\D/g, '')); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="08012345678" maxLength={11} autoFocus
                  aria-label="Nigerian phone number"
                  aria-invalid={Boolean(error)}
                  className="auth-input" style={{ flex: 1 }}
                />
              </div>
            ) : (
              <input
                type="email" value={value}
                onChange={e => { setValue(e.target.value); setError('') }}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="you@example.com" autoFocus
                aria-label="Email address"
                aria-invalid={Boolean(error)}
                className="auth-input" style={{ marginBottom: 4 }}
              />
            )}

            <p style={{ color: T.muted, fontSize: 12, marginTop: 8, lineHeight: 1.5 }}>
              We’ll email you a one-time verification code. We’ll collect your phone number during account setup.
            </p>

            {error && (
              <p role="alert" style={{ color: '#F87171', fontSize: 12, marginTop: 6, marginBottom: 4,
                display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="icon-o" style={{ fontSize: 14 }}>error</span>{error}
              </p>
            )}

            <button type="button" onClick={handleSend} disabled={loading} className="teal-btn" style={{ marginTop: 20 }}>
              {loading
                ? <><span className="auth-spin" style={{ width: 18, height: 18, border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#0A1F12', borderRadius: '50%' }} />Sending code…</>
                : <><span className="icon-o" style={{ fontSize: 18 }}>send</span>Send Verification Code</>}
            </button>

            <div style={{
              marginTop: 16, padding: '12px 16px',
              background: 'rgba(101,195,122,0.07)', border: '1px solid rgba(101,195,122,0.2)',
              borderRadius: 12,
            }}>
              <p style={{ fontSize: 12, color: T.t4, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <span className="icon" style={{ fontSize: 14, marginTop: 1, flexShrink: 0 }}>info</span>
                New to PAYG? We'll create your account automatically — no password needed.
              </p>
            </div>
          </div>
        )}

        {/* ── STEP 2: OTP ─────────────────────────────────────────────────── */}
        {step === 'otp' && (
          <div style={{ flex: 1 }}>
            <p className="auth-step-kicker">Step 2 of 2 · Verify account</p>
            <h1 style={{ fontWeight: 900, fontSize: 30, marginBottom: 6, letterSpacing: -0.8 }}>
              {mode === 'phone' ? 'Check your SMS 📱' : 'Check your inbox 📧'}
            </h1>
            <p style={{ color: T.muted, marginBottom: 24, fontSize: 15 }}>
              We sent a 4-digit code to{' '}
              <span style={{ fontWeight: 700, color: T.ink }}>{value}</span>
            </p>
            <p className="auth-code-help">Enter the four digits in order. We’ll move to the next box automatically.</p>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 999, background: otpSecondsLeft > 0 ? 'rgba(101,195,122,.09)' : 'rgba(248,113,113,.1)', color: otpSecondsLeft > 0 ? T.t4 : '#F87171', fontSize: 11, fontWeight: 800 }}>
                <span className="icon-o" style={{ fontSize: 14 }}>schedule</span>
                {otpSecondsLeft > 0 ? `Code expires in ${Math.floor(otpSecondsLeft / 60)}:${String(otpSecondsLeft % 60).padStart(2, '0')}` : 'Code expired · resend now'}
              </span>
            </div>

            {/* Dev banner */}
            {devCode && (
              <button onClick={autoFill} style={{
                width: '100%', marginBottom: 20,
                background: 'rgba(245,158,11,0.08)', border: '1.5px solid rgba(245,158,11,0.3)',
                borderRadius: 14, padding: '14px 16px', textAlign: 'left', cursor: 'pointer',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="icon" style={{ color: '#F59E0B', fontSize: 16 }}>construction</span>
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#F59E0B' }}>Demo mode — your code is:</p>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#F59E0B', background: 'rgba(245,158,11,0.12)',
                    padding: '2px 8px', borderRadius: 99 }}>Click to auto-fill →</span>
                </div>
                <p style={{ fontWeight: 900, fontSize: 32, color: '#F59E0B', letterSpacing: '0.3em', paddingLeft: 22 }}>
                  {devCode}
                </p>
                <p style={{ fontSize: 10, color: '#D97706', marginTop: 4, paddingLeft: 22 }}>
                  This only appears because no SMS provider is connected yet.
                </p>
              </button>
            )}

            <label className="label" style={{ marginBottom: 12 }}>Verification Code</label>

            <div className="auth-otp-row">
              {otp.map((d, i) => (
                <input
                  key={i} ref={refs[i]} type="text" inputMode="numeric"
                  maxLength={1} value={d}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onPaste={i === 0 ? handleOtpPaste : undefined}
                  onKeyDown={e => handleOtpKey(i, e)}
                  aria-label={`Verification digit ${i + 1}`}
                  className={`auth-otp${d ? ' filled' : ''}`}
                />
              ))}
            </div>

            {error && (
              <p role="alert" style={{ color: '#F87171', fontSize: 12, marginTop: 4, marginBottom: 6,
                display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="icon-o" style={{ fontSize: 14 }}>error</span>{error}
              </p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0 24px' }}>
              <p style={{ fontSize: 12, color: T.muted }}>Didn't receive it?</p>
              {resendTimer > 0 ? (
                <p style={{ fontSize: 12, color: T.muted }}>
                  Resend in <span style={{ fontWeight: 700, color: T.ink }}>{resendTimer}s</span>
                </p>
              ) : (
                <button type="button" onClick={handleResend} className="auth-link-button" style={{
                  fontSize: 12, fontWeight: 700, color: '#9DBB75',
                  background: 'none', border: 'none', cursor: 'pointer',
                }}>
                  Resend Code
                </button>
              )}
            </div>

            <button type="button" onClick={handleVerify} disabled={loading || otp.join('').length < 4} className="teal-btn" style={{ marginBottom: 12 }}>
              {loading
                ? <><span className="auth-spin" style={{ width: 18, height: 18, border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#0A1F12', borderRadius: '50%' }} />Verifying…</>
                : <><span className="icon-o">verified</span>Verify & Continue</>}
            </button>

            <button type="button"
              onClick={() => { setStep('input'); setOtp(['', '', '', '']); setDevCode(null); setError(''); setOtpExpiresAt(null); setOtpSecondsLeft(0); clearInterval(timerRef.current) }}
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer',
                color: T.muted, fontSize: 14, padding: '10px 0' }}>
              ← Change {mode === 'phone' ? 'phone number' : 'email'}
            </button>
          </div>
        )}

        <p style={{ marginTop: 'auto', padding: '24px 0', textAlign: 'center', fontSize: 12, color: T.muted, lineHeight: 1.6 }}>
          By continuing you agree to our{' '}
          <Link to="/terms" style={{ color: T.t4, fontWeight: 700, textDecoration: 'none' }}>Terms of Service</Link>
          {' '}and{' '}
          <Link to="/privacy" style={{ color: T.t4, fontWeight: 700, textDecoration: 'none' }}>Privacy Policy</Link>
        </p>
      </div>
    </div>
  )
}
