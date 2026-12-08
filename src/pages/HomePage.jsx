import { lazy, useRef, useState, useEffect, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import { useCountUp } from 'react-countup'
import {
  Shield, Users, BarChart3, ArrowRight,
  Lock, Calendar, UserX, Wallet,
  CheckCircle, ChevronRight
} from 'lucide-react'
import PageWrapper from '../components/ui/PageWrapper'
import { fadeUp, staggerContainer, transition } from '../utils/animations'
import './HomePage.css'
const LogoScene = lazy(() => import('../components/branding/LogoScene'))


/* ─────────────────────────────────────────
   3D ANIMATED SHIELD
───────────────────────────────────────── */

/* ─────────────────────────────────────────
   HERO CAROUSEL
───────────────────────────────────────── */
const heroSlides = [
  {
    eyebrow: 'For Market Traders',
    heading: 'Health Cover for\nThe Way You Work',
    sub: 'Flexible health contributions for traders, artisans, and people with irregular income.',
    cta: 'Get Started',
    ctaPath: '/choose-insurance',
    bg: 'var(--primary-dark)',
  },
  {
    eyebrow: 'For Cooperatives',
    heading: 'Health Cover for\nOrganised Groups',
    sub: 'Coordinate health contributions through your cooperative or trade union.',
    cta: 'For Cooperatives',
    ctaPath: '/plans',
    bg: 'var(--primary)',
  },
  {
    eyebrow: 'For Students',
    heading: 'Choose a Plan\nThat Suits You',
    sub: 'Review available plans and contribution amounts before you enroll.',
    cta: 'View Plans',
    ctaPath: '/plans',
    bg: 'var(--primary-dark)',
  },
  {
    eyebrow: 'For Transport Workers',
    heading: 'Manage Your Cover\nFrom Your Phone',
    sub: 'View your plan, contribution history, and account updates in one place.',
    cta: 'Learn More',
    ctaPath: '/about',
    bg: 'var(--primary)',
  },
]

function DeferredLogo({ className = '', scale, environment = true, intro = false }) {
  const [enabled, setEnabled] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const start = () => setEnabled(true)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      start()
      return undefined
    }
    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(start, { timeout: 700 })
      return () => window.cancelIdleCallback(idleId)
    }
    const timer = window.setTimeout(start, 120)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className={`logo-visual ${intro ? 'logo-visual--intro' : ''} ${className}`} aria-hidden="true">
      <img
        className={`logo-poster ${ready ? 'logo-poster--hidden' : ''}`}
        src="/logo-white.png"
        alt=""
      />
      {enabled && (
        <div className={`logo-scene ${ready ? 'logo-scene--ready' : ''}`}>
          <Suspense fallback={null}>
            <LogoScene
              scale={scale}
              environment={environment}
              onReady={() => setReady(true)}
            />
          </Suspense>
        </div>
      )}
    </div>
  )
}

function HeroSection() {
  const [current, setCurrent] = useState(0)
  const navigate = useNavigate()
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -88])
  const contentOpacity = useTransform(scrollYProgress, [0, .72, 1], [1, .9, 0])
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, .96])
  const canvasY = useTransform(scrollYProgress, [0, 1], [0, 120])
  const canvasRotate = useTransform(scrollYProgress, [0, 1], [0, 4])
  const canvasOpacity = useTransform(scrollYProgress, [0, .8, 1], [1, .8, 0])
  useEffect(() => {
    const id = setInterval(() => {
      setCurrent(c => (c + 1) % heroSlides.length)
    }, 5500)
    return () => clearInterval(id)
  }, [current])

  const slide = heroSlides[current]

  const goTo = (i) => {
    setCurrent(i)
  }

  return (
    <section
      className="hero"
      ref={heroRef}
      style={{ background: slide.bg, transition: 'background 1.2s ease' }}
    >
      {/* Animated background blobs */}
      <div className="hero__blobs" aria-hidden="true">
        <motion.div
          className="hero__blob hero__blob--1"
          animate={{ scale: [1, 1.25, 1], rotate: [0, 120, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="hero__blob hero__blob--2"
          animate={{ scale: [1.2, 1, 1.2], rotate: [60, 0, 60] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="hero__blob hero__blob--3"
          animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        />
      </div>

      <div className="container hero__inner">

        {/* Left — Text content */}
        <motion.div className="hero__content" style={{ y: contentY, opacity: contentOpacity, scale: contentScale }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: .65, ease: [.22, 1, .36, 1] }}
            >
              {/* Eyebrow */}
              <div className="hero__eyebrow">
                <motion.span
                  className="hero__eyebrow-dot"
                  animate={{ scale: [1, 1.4, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                {slide.eyebrow}
              </div>

              {/* Heading */}
              <h1 className="hero__heading">
                {slide.heading.split('\n').map((line, i) => (
                  <span key={i} className="hero__heading-line">
                    {line}
                  </span>
                ))}
              </h1>

              {/* Subheading */}
              <p className="hero__sub">{slide.sub}</p>
            </motion.div>
          </AnimatePresence>

          {/* Buttons — outside AnimatePresence so they don't re-animate on slide change */}
          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: .5, ...transition.smooth }}
          >
            <motion.button
              className="btn btn-teal btn-lg"
              onClick={() => navigate(slide.ctaPath)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: .97 }}
            >
              {slide.cta} <ArrowRight size={18} />
            </motion.button>
            <motion.button
              className="btn btn-outline btn-lg"
              onClick={() => navigate('/plans')}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: .97 }}
            >
              View Plans
            </motion.button>
          </motion.div>

          {/* Slide dots */}
          <div className="hero__dots" role="tablist" aria-label="Hero slides">
            {heroSlides.map((_, i) => (
              <motion.button
                key={i}
                role="tab"
                aria-selected={i === current}
                aria-label={`Slide ${i + 1}`}
                className={`hero__dot ${i === current ? 'hero__dot--active' : ''}`}
                onClick={() => goTo(i)}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: .9 }}
              />
            ))}
          </div>
        </motion.div>

        {/* Right — 3D Canvas */}
        <motion.div
          className="hero__canvas-wrap"
          initial={{ opacity: 0, scale: .75 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [.22, 1, .36, 1], delay: .25 }}
          style={{ position: 'relative', zIndex: 1, y: canvasY, rotate: canvasRotate, opacity: canvasOpacity }}
        >
          <DeferredLogo scale={[0.006, -0.006, 0.006]} />
          <div className="hero__canvas-glow" aria-hidden="true" />
        </motion.div>
      </div>

      {/* Scroll hint */}
      <motion.div
        className="hero__scroll-hint"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      >
        <span>Scroll</span>
        <ChevronRight size={15} style={{ transform: 'rotate(90deg)' }} />
      </motion.div>

      {/* Wave divider */}
      <div className="hero__wave" aria-hidden="true">
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
          <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="var(--bg)" />
        </svg>
      </div>
    </section>
  )
}

function LogoIntro() {
  // The opening animation is intentionally shown on every refresh.
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!visible) return undefined
    document.body.style.overflow = 'hidden'
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => {
      setVisible(false)
    }, reducedMotion ? 500 : 2700)

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = ''
    }
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="logo-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: .55, ease: [.22, 1, .36, 1] }}
          aria-label="Loading PayG Insure"
        >
          <motion.div
            className="logo-intro__mark"
            initial={{ opacity: 0, left: '16%', top: '18%', x: '-50%', y: '-50%', scale: .65, rotate: -10 }}
            animate={{
              opacity: 1,
              left: ['16%', '70%', '30%', '62%', '50%'],
              top: ['18%', '22%', '68%', '64%', '45%'],
              x: '-50%',
              y: '-50%',
              scale: [.65, .56, .6, .56, 1],
              rotate: [-10, 45, -30, 18, 0],
            }}
            transition={{
              duration: 1.75,
              delay: .05,
              times: [0, .18, .4, .64, 1],
              ease: [.16, 1, .3, 1],
            }}
          >
            <DeferredLogo scale={[0.008, -0.008, 0.008]} environment={false} intro />
          </motion.div>
          <motion.span
            className="logo-intro__caption"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .45, delay: 1.15, ease: 'easeOut' }}
          >
            Health cover for the way you work
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ─────────────────────────────────────────
   STATS BAR
───────────────────────────────────────── */
const stats = [
  { value: 1, suffix: 'K+', label: 'People Reached' },
  { value: 12, suffix: '+', label: 'Partner Insurers' },
  { value: 98, suffix: '%', label: 'Claims Satisfaction' },
  { value: 6, suffix: '+', label: 'States Covered' },
]

function StatItem({ value, suffix, label, inView }) {
  const { start } = useCountUp({
    ref: `counter-${label}`,
    end: value,
    duration: 2.2,
    startOnMount: false,
  })

  useEffect(() => {
    if (inView) start()
  }, [inView, start])

  return (
    <div className="stats-bar__item">
      <span className="stats-bar__value">
        <span id={`counter-${label}`} />
        {suffix}
      </span>
      <span className="stats-bar__label">{label}</span>
    </div>
  )
}

function StatsBar() {
  const { ref, inView } = useInView({ threshold: 0.3, triggerOnce: true })

  return (
    <section className="stats-bar" ref={ref}>
      <div className="container stats-bar__inner">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * .1, ...transition.smooth }}
          >
            <StatItem
              value={s.value}
              suffix={s.suffix}
              label={s.label}
              inView={inView}
              delay={i * 0.15}
            />
          </motion.div>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   PROBLEM SECTION
───────────────────────────────────────── */
const problems = [
  {
    icon: Lock,
    title: 'Limited Access',
    desc: 'Millions remain uninsured due to rigid entry barriers and premiums that are out of reach for informal workers.',
    color: '#FEE2E2',
    iconColor: '#DC2626',
  },
  {
    icon: Calendar,
    title: 'Rigid Payments',
    desc: 'Fixed monthly structures exclude the majority whose income is seasonal, daily, or irregular.',
    color: '#FFF7ED',
    iconColor: '#F97316',
  },
  {
    icon: UserX,
    title: 'Exclusion',
    desc: 'Informal workers — the backbone of African economies — are systematically left out of traditional insurance.',
    color: '#F0FDF4',
    iconColor: '#15803D',
  },
]

function ProblemSection() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true })

  return (
    <section className="section problem-section" ref={ref}>
      <div className="container">
        <motion.div
          className="section-header"
          variants={fadeUp}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          transition={transition.smooth}
        >
          <span className="section-eyebrow">⚡ The Problem</span>
          <h2 className="section-title">Why Most Africans Remain Uninsured</h2>
          <p className="section-subtitle">
            Traditional insurance was not built for how most Africans earn and live.
          </p>
        </motion.div>

        <motion.div
          className="problem-cards"
          variants={staggerContainer}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {problems.map((p, i) => (
            <motion.div
              key={p.title}
              className="problem-card"
              variants={fadeUp}
              transition={{ ...transition.smooth, delay: i * .1 }}
              whileHover={{ y: -6 }}
            >
              <div
                className="problem-card__icon"
                style={{ background: p.color, color: p.iconColor }}
              >
                <p.icon size={24} strokeWidth={1.75} />
              </div>
              <h3 className="problem-card__title">{p.title}</h3>
              <p className="problem-card__desc">{p.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   SOLUTION SECTION
───────────────────────────────────────── */
const solutions = [
  {
    icon: Wallet,
    title: 'Flexible Payments',
    desc: 'Choose from the contribution options available for your plan and location.',
  },
  {
    icon: Users,
    title: 'Cooperative Contributions',
    desc: 'Coordinate enrollment and contributions through a cooperative or trade union.',
  },
  {
    icon: Shield,
    title: 'Insurance Access',
    desc: 'Explore the health app and review plan funding options while insurer terms are being confirmed.',
  },
  {
    icon: BarChart3,
    title: 'Easy Tracking',
    desc: 'Monitor your coverage, payments, and claims from one clean dashboard — anytime, anywhere.',
  },
]

function SolutionSection() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true })

  return (
    <section className="section solution-section" ref={ref}>
      <div className="container">
        <motion.div
          className="section-header"
          variants={fadeUp}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          transition={transition.smooth}
        >
            <span className="section-eyebrow">About PayG Insure</span>
          <h2 className="section-title">Built for How Africa Actually Works</h2>
          <p className="section-subtitle">
            PayG connects individuals and organised groups with flexible insurance options.
          </p>
        </motion.div>

        <motion.div
          className="solution-grid"
          variants={staggerContainer}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {solutions.map((s, i) => (
            <motion.div
              key={s.title}
              className="solution-card"
              variants={fadeUp}
              transition={{ ...transition.smooth, delay: i * .1 }}
              whileHover={{ y: -6 }}
            >
              <div className="solution-card__icon">
                <s.icon size={26} strokeWidth={1.75} />
              </div>
              <h3 className="solution-card__title">{s.title}</h3>
              <p className="solution-card__desc">{s.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   HOW IT WORKS
───────────────────────────────────────── */
const steps = [
  {
    n: '01',
    title: 'Create Account',
    desc: 'Sign up as an individual or organisation in under 2 minutes. Phone number is all you need.',
  },
  {
    n: '02',
    title: 'Choose a Plan',
    desc: 'Open the health app to review the available funding tiers.',
  },
  {
    n: '03',
    title: 'Select Payment Method',
    desc: 'Review the contribution methods available for your selected plan.',
  },
  {
    n: '04',
    title: 'Stay Covered',
    desc: 'Review your account and payment history in the health app. Coverage terms require confirmation from the insurer.',
  },
]

function HowItWorks() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true })

  return (
    <section className="section how-section" ref={ref}>
      <div className="container">
        <motion.div
          className="section-header"
          variants={fadeUp}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          transition={transition.smooth}
        >
          <span className="section-eyebrow">→ How It Works</span>
          <h2 className="section-title">Four Steps to Coverage</h2>
        </motion.div>

        <div className="how-steps">
          {steps.map((s, i) => (
            <motion.div
              key={s.n}
              className="how-step"
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * .15, ...transition.smooth }}
            >
              <div className="how-step__num">{s.n}</div>
              {i < steps.length - 1 && (
                <motion.div
                  className="how-step__connector"
                  initial={{ scaleX: 0 }}
                  animate={inView ? { scaleX: 1 } : {}}
                  transition={{ delay: i * .15 + .4, duration: .5, ease: [.22, 1, .36, 1] }}
                />
              )}
              <h3 className="how-step__title">{s.title}</h3>
              <p className="how-step__desc">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── CINEMATIC SCROLL STORY ── */
const storySteps = [
  { kicker: '01 / EARN', title: 'Income is not always predictable.', body: 'PayG starts with the reality of daily, seasonal, and informal work — without forcing it into a monthly box.', tone: 'story-card--green' },
  { kicker: '02 / CONTRIBUTE', title: 'Small contributions add up.', body: 'Choose the available contribution path for your plan and keep a clear view of every payment as you go.', tone: 'story-card--lime' },
  { kicker: '03 / COVER', title: 'Stay connected to your cover.', body: 'Your account keeps your plan, contribution history, and next steps close at hand.', tone: 'story-card--dark' },
]

function StorySection() {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const visualY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const visualRotate = useTransform(scrollYProgress, [0, 1], [-5, 5])
  const progressScale = useTransform(scrollYProgress, [0, 1], [0, 1])

  return (
    <section className="story-section" ref={sectionRef}>
      <div className="story-section__progress" aria-hidden="true"><motion.span style={{ scaleY: progressScale }} /></div>
      <div className="container story-section__grid">
        <div className="story-section__intro">
          <span className="section-eyebrow">The PayG way</span>
          <h2 className="section-title">A better rhythm for staying covered.</h2>
          <p className="section-subtitle">Scroll through the journey from everyday work to everyday protection.</p>
        </div>
        <div className="story-section__visual" aria-hidden="true">
          <motion.div className="story-orb" style={{ y: visualY, rotate: visualRotate }}>
            <div className="story-orb__ring story-orb__ring--outer" />
            <div className="story-orb__ring story-orb__ring--inner" />
            <div className="story-orb__core"><Shield size={54} strokeWidth={1.3} /></div>
            <span className="story-orb__label">PAYG / INSURE</span>
          </motion.div>
        </div>
        <div className="story-section__steps">
          {storySteps.map((step, i) => (
            <StoryCard key={step.kicker} step={step} index={i} scrollYProgress={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  )
}

function StoryCard({ step, index, scrollYProgress }) {
  const y = useTransform(scrollYProgress, [0, 1], [index * 24, -index * 24])

  return (
    <motion.article className={`story-card ${step.tone}`} style={{ y }}>
      <span className="story-card__kicker">{step.kicker}</span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </motion.article>
  )
}

/* ─────────────────────────────────────────
   CTA BANNER
───────────────────────────────────────── */
const checks = ['No fixed premiums', 'Cancel anytime', 'Instant activation']

function CTABanner() {
  const navigate = useNavigate()
  const { ref, inView } = useInView({ threshold: 0.3, triggerOnce: true })

  return (
    <section className="cta-banner" ref={ref}>
      <motion.div
        className="cta-banner__inner container"
        initial={{ opacity: 0, scale: .95 }}
        animate={inView ? { opacity: 1, scale: 1 } : {}}
        transition={transition.slow}
      >
        <motion.h2
          className="cta-banner__heading"
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: .15, ...transition.smooth }}
        >
          Ready for Insurance That Works for You?
        </motion.h2>

        <motion.p
          className="cta-banner__sub"
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: .25, ...transition.smooth }}
        >
          Review the available plans and choose the next step that works for you.
        </motion.p>

        <motion.div
          className="cta-banner__actions"
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: .35, ...transition.smooth }}
        >
          <motion.button
            className="btn btn-teal btn-lg"
            onClick={() => navigate('/choose-insurance')}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: .97 }}
          >
            Get Started <ArrowRight size={18} />
          </motion.button>
          <motion.button
            className="btn btn-outline btn-lg"
            onClick={() => navigate('/plans')}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: .97 }}
          >
            View Plans
          </motion.button>
        </motion.div>

        <motion.div
          className="cta-banner__checks"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: .5, ...transition.smooth }}
        >
          {checks.map(t => (
            <span key={t} className="cta-banner__check-item">
              <CheckCircle size={14} /> {t}
            </span>
          ))}
        </motion.div>
      </motion.div>
    </section>
  )
}

/* ─────────────────────────────────────────
   PAGE EXPORT
───────────────────────────────────────── */
export default function HomePage() {
  return (
    <PageWrapper>
      <LogoIntro />
      <HeroSection />
      <StatsBar />
      <StorySection />
      <ProblemSection />
      <SolutionSection />
      <HowItWorks />
      <CTABanner />
    </PageWrapper>
  )
}
