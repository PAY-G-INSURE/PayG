import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useEffect } from 'react'
import Lenis from 'lenis'

import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'

import HomePage            from './pages/HomePage'
import AboutPage           from './pages/AboutPage'
import ProductChoicePage   from './pages/ProductChoicePage'

function LenisProvider() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf) }
    requestAnimationFrame(raf)
    return () => lenis.destroy()
  }, [])
  return null
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function AppShell() {
  const location = useLocation()

  return (
    <>
      <LenisProvider/>
      <ScrollToTop/>
      <Navbar />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/"                  element={<HomePage />} />
          <Route path="/about"             element={<AboutPage />} />
          <Route path="/plans"             element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/choose-insurance"  element={<ProductChoicePage />} />
          <Route path="/join"              element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/signup/individual" element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/signup/organisation" element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/verify"            element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/success"           element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/login"             element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/forgot-password"   element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/dashboard"         element={<Navigate to="/choose-insurance" replace />} />
          <Route path="/coop-dashboard"    element={<Navigate to="/choose-insurance" replace />} />
        </Routes>
      </AnimatePresence>
      <Footer />
    
      
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
