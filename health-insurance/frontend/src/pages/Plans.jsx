import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import AppLayout from '../components/AppLayout.jsx'
import PageHeader from '../components/PageHeader.jsx'

const plans = [
  { id: 1, name: 'Basic', price: 500, airtimePercentage: 10 },
  { id: 2, name: 'Standard', price: 1000, airtimePercentage: 20 },
  { id: 3, name: 'Premium', price: 2000, airtimePercentage: 40 },
]

export default function Plans() {
  const { subscription, changePlan } = useApp()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const currentId = plans.find(plan => plan.name === subscription?.plan)?.id || 1
  const choice = selectedId || currentId

  async function confirm() {
    if (choice === currentId) return navigate('/dashboard')
    setError('')
    setSaving(true)
    try {
      await changePlan(choice)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Unable to change plan')
    } finally {
      setSaving(false)
    }
  }

  return <AppLayout>
    <PageHeader title="Health plan funding tiers" subtitle="Review the current app amounts before choosing a tier." />
    <main className="min-h-screen px-6 py-8 pb-36" style={{ background: 'var(--bg)', color: '#FFFFFF' }}>
      <div className="max-w-4xl mx-auto">
        <p role="note" className="mb-6 p-4 rounded-xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: '#FFFFFF' }}>
          Airtime deductions use the percentage shown on each plan. Website wallet top-ups use a separate payment calculation. Benefits and policy activation still require confirmation from the insurer.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map(plan => <button key={plan.id} type="button" onClick={() => setSelectedId(plan.id)}
            aria-pressed={choice === plan.id}
            className="text-left p-6 rounded-2xl border"
            style={{ background: 'var(--surface)', borderColor: choice === plan.id ? 'var(--primary-light)' : 'var(--border)', color: '#FFFFFF' }}>
            <strong className="block text-xl mb-2">{plan.name}</strong>
            <span className="block text-2xl font-bold">{plan.airtimePercentage}% <small className="text-sm font-normal">airtime deduction</small></span>
            <span className="block mt-2 text-sm" style={{ color: '#D7E3DB' }}>Website funding target: ₦{plan.price.toLocaleString()}</span>
            {currentId === plan.id && <span className="block mt-4 text-sm" style={{ color: '#A6EDAA' }}>Current tier</span>}
          </button>)}
        </div>
        {error && <p role="alert" className="mt-6" style={{ color: 'var(--orange)' }}>{error}</p>}
        <button type="button" disabled={saving} onClick={confirm} className="mt-8 px-6 py-3 rounded-xl font-bold"
          style={{ background: 'var(--primary)', color: '#fff' }}>
          {saving ? 'Saving…' : choice === currentId ? 'Back to dashboard' : 'Change funding tier'}
        </button>
      </div>
    </main>
  </AppLayout>
}
