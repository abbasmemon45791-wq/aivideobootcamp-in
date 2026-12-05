'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, Check, Lock, LoaderCircle, Copy,
  Shield, AlertCircle, CheckCircle2, Upload, Image as ImageIcon,
  MessageCircle, FileCheck, CameraOff, XCircle, CheckCircle, Smartphone
} from 'lucide-react'
import { trackMetaEvent, trackMetaButtonClick, trackMetaBoostBeacon, IS_META_BOOST_MODE } from '@/lib/meta-tracking'

declare global {
  interface Window {
    fbq?: any
    gtag?: any
  }
}

const BASE_PRICE = Number(process.env.NEXT_PUBLIC_COURSE_PRICE) || 499
const WHATSAPP_SUPPORT = (process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT ?? '917036524831').replace(/\D/g, '') || '917036524831'
const UPI_DISPLAY_NUMBER = process.env.NEXT_PUBLIC_UPI_PHONE ?? '+91 836 722 7059'
const UPI_COPY_NUMBER = UPI_DISPLAY_NUMBER.replace(/\D/g, '').slice(-10) || '8367227059'
const UPI_ACCOUNT_NAME = process.env.NEXT_PUBLIC_UPI_NAME ?? 'SALMAN SAMI'

function fireGA4Event(eventName: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined' || !window.gtag) return
  window.gtag('event', eventName, params)
}

function StepBar({ step }: { step: number }) {
  const steps = [
    { num: 1, label: 'Details', fullLabel: 'Your Details' },
    { num: 2, label: 'UPI Pay', fullLabel: 'UPI Payment' },
    { num: 3, label: 'Proof', fullLabel: 'Upload Proof' },
  ]
  return (
    <div className="mb-4 sm:mb-5 flex items-center gap-1.5 sm:gap-2">
      {steps.map((s, idx) => {
        const done = s.num < step
        const active = s.num === step
        return (
          <div key={s.num} className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
            <div className={`grid h-6 w-6 sm:h-7 sm:w-7 shrink-0 place-items-center rounded-full text-[11px] sm:text-xs font-bold transition-all
              ${done ? 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white' :
                active ? 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md ring-2 ring-blue-300' :
                'bg-slate-100 text-slate-400'}`}>
              {done ? <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[3]" /> : s.num}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">Step 0{s.num}</div>
              <div className={`truncate text-[11px] sm:text-xs font-bold leading-tight ${active ? 'text-blue-600' : 'text-slate-700'}`}>
                <span className="sm:hidden">{s.label}</span>
                <span className="hidden sm:inline">{s.fullLabel}</span>
              </div>
            </div>
            {idx < steps.length - 1 && <div className="hidden sm:block h-0.5 w-4 bg-slate-200 shrink-0" />}
          </div>
        )
      })}
    </div>
  )
}

export default function EnrollPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [leadId, setLeadId] = useState<string>('')
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    whatsapp: '',
    totalAmount: BASE_PRICE,
  })
  const [submittedProof, setSubmittedProof] = useState<{ transactionId?: string } | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const utm = params.get('utm_source') || params.get('ref')
      const gclid = params.get('gclid')
      const wbraid = params.get('wbraid')
      const gbraid = params.get('gbraid')
      const fbclid = params.get('fbclid')

      if (gclid && !localStorage.getItem('lead_gclid')) localStorage.setItem('lead_gclid', gclid)
      if (wbraid && !localStorage.getItem('lead_wbraid')) localStorage.setItem('lead_wbraid', wbraid)
      if (gbraid && !localStorage.getItem('lead_gbraid')) localStorage.setItem('lead_gbraid', gbraid)
      if (fbclid && !localStorage.getItem('lead_fbclid')) localStorage.setItem('lead_fbclid', fbclid)

      if (utm) {
        localStorage.setItem('lead_source', utm.toLowerCase())
      } else if (gclid || wbraid || gbraid) {
        localStorage.setItem('lead_source', 'google')
      } else if (fbclid) {
        localStorage.setItem('lead_source', 'facebook')
      } else if (!localStorage.getItem('lead_source') && document.referrer) {
        const ref = document.referrer.toLowerCase()
        if (ref.includes('facebook') || ref.includes('fb.com') || ref.includes('instagram')) localStorage.setItem('lead_source', 'facebook')
        else if (ref.includes('google')) localStorage.setItem('lead_source', 'google')
        else if (ref.includes('youtube')) localStorage.setItem('lead_source', 'youtube')
      }

      const utmMedium = params.get('utm_medium')
      if (utmMedium) localStorage.setItem('lead_utm_medium', utmMedium)
      const utmCampaign = params.get('utm_campaign')
      if (utmCampaign) localStorage.setItem('lead_utm_campaign', utmCampaign)
      const utmContent = params.get('utm_content')
      if (utmContent) localStorage.setItem('lead_utm_content', utmContent)

      try {
        const saved = sessionStorage.getItem('ai_bootcamp_in_submitted')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed.submitted) {
            setSubmittedProof({ transactionId: parsed.transactionId })
            if (parsed.userData) setUserData(parsed.userData)
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    trackMetaEvent({
      eventName: 'ViewContent',
      customData: {
        content_name: 'Enrollment Form India',
        value: BASE_PRICE,
        currency: 'INR',
      }
    })
    fireGA4Event('view_item', { value: BASE_PRICE, currency: 'INR' })
  }, [])

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl gradient-brand text-white font-bold text-xs">AI</div>
            <div className="truncate font-['Sora'] text-xs sm:text-sm font-bold tracking-tight text-slate-900">
              AI Video Bootcamp India 🇮🇳
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] sm:text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Lock className="h-3 w-3 shrink-0" />
            <span className="sm:hidden">SSL Secure</span>
            <span className="hidden sm:inline">256-Bit SSL Secure</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-xl px-3 py-4 sm:px-4 sm:py-10">
        {submittedProof ? (
          <SuccessView
            transactionId={submittedProof.transactionId}
            userData={userData}
          />
        ) : (
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-8">
            <StepBar step={step} />

            {step === 1 && (
              <Step1Form
                initialData={userData}
                onComplete={(id, data) => {
                  setLeadId(id)
                  setUserData(data)
                  setStep(2)
                }}
              />
            )}
            {step === 2 && (
              <Step2Payment
                userData={userData}
                onBack={() => setStep(1)}
                onContinue={() => setStep(3)}
              />
            )}
            {step === 3 && (
              <Step3UploadProof
                leadId={leadId}
                userData={userData}
                onBack={() => setStep(2)}
                onSuccess={(txId) => {
                  try {
                    sessionStorage.setItem('ai_bootcamp_in_submitted', JSON.stringify({
                      submitted: true,
                      transactionId: txId,
                      userData,
                    }))
                  } catch {}
                  setSubmittedProof({ transactionId: txId })
                }}
              />
            )}
          </div>
        )}
      </main>
    </div>
  )
}

// ─── Step 1: User Details Form ───────────────────────────────────────────────
function Step1Form({
  initialData,
  onComplete,
}: {
  initialData: { name: string; email: string; whatsapp: string; totalAmount: number }
  onComplete: (leadId: string, data: any) => void
}) {
  const [name, setName] = useState(initialData.name)
  const [email, setEmail] = useState(initialData.email)
  const [whatsapp, setWhatsapp] = useState(initialData.whatsapp)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isSubmittingRef = useRef(false)

  const totalAmount = BASE_PRICE

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)

    if (isSubmittingRef.current) return

    if (!name.trim()) { setErr('Please enter your full name.'); return }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) { setErr('Please enter a valid email address.'); return }

    // Strict Indian mobile validation (10 digits starting with 6,7,8,9)
    const digitsOnly = whatsapp.replace(/\D/g, '')
    const cleanPhone = digitsOnly.length > 10 ? digitsOnly.slice(-10) : digitsOnly
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErr('Please enter a valid 10-digit Indian WhatsApp number (e.g. 9876543210).')
      return
    }

    isSubmittingRef.current = true
    setLoading(true)
    try {
      trackMetaButtonClick('Continue to Payment', { value: totalAmount, currency: 'INR' })

      const source = typeof window !== 'undefined' ? (localStorage.getItem('lead_source') || 'direct') : 'direct'
      const utm_medium = typeof window !== 'undefined' ? localStorage.getItem('lead_utm_medium') : null
      const utm_campaign = typeof window !== 'undefined' ? localStorage.getItem('lead_utm_campaign') : null
      const utm_content = typeof window !== 'undefined' ? localStorage.getItem('lead_utm_content') : null
      const gclid = typeof window !== 'undefined' ? localStorage.getItem('lead_gclid') : null
      const wbraid = typeof window !== 'undefined' ? localStorage.getItem('lead_wbraid') : null
      const gbraid = typeof window !== 'undefined' ? localStorage.getItem('lead_gbraid') : null
      const fbclid = typeof window !== 'undefined' ? localStorage.getItem('lead_fbclid') : null

      const leadEventId = trackMetaEvent({
        eventName: 'Lead',
        customData: {
          value: totalAmount,
          currency: 'INR',
          content_name: 'AI Video Bootcamp India',
        },
        userData: {
          email: email.trim().toLowerCase(),
          phone: cleanPhone,
          name: name.trim(),
        }
      })

      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          whatsapp: cleanPhone,
          total_amount: totalAmount,
          selected_upsells: [],
          source,
          utm_medium,
          utm_campaign,
          utm_content,
          gclid,
          wbraid,
          gbraid,
          fbclid,
          eventId: leadEventId,
        })
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save details.')
      }

      if (!data.existing) {
        fireGA4Event('generate_lead', { value: totalAmount, currency: 'INR' })
      }

      onComplete(data.id, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        whatsapp: cleanPhone,
        totalAmount,
      })
    } catch (e: any) {
      setErr(e.message || 'Something went wrong.')
    } finally {
      isSubmittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h1 className="font-['Sora'] text-xl font-bold text-slate-900 sm:text-2xl">
          Complete Your Enrollment
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your details below to receive instant LMS course access.
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="e.g. rahul@gmail.com"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-[11px] text-slate-400">Course login credentials will be emailed here.</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Number</label>
          <div className="flex">
            <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 px-3 text-xs font-bold text-slate-600">
              🇮🇳 +91
            </span>
            <input
              type="tel"
              required
              maxLength={10}
              value={whatsapp}
              onChange={e => setWhatsapp(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-r-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Valid 10-digit Indian mobile number</p>
        </div>
      </div>

      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="btn-premium flex w-full items-center justify-between rounded-full p-2 pr-5 text-white shadow-md transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 cursor-pointer"
      >
        <div className="rounded-full bg-white/20 px-3.5 py-2 text-xs font-black backdrop-blur-md">
          Total: ₹{totalAmount}
        </div>
        <div className="flex items-center gap-2 text-sm font-bold">
          {loading ? (
            <><LoaderCircle className="h-4 w-4 animate-spin" /> Saving Details...</>
          ) : (
            <>Continue to Payment <ArrowRight className="h-4 w-4" /></>
          )}
        </div>
      </button>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center">
        <Lock className="h-3 w-3 text-emerald-600" />
        <span>Instant WhatsApp &amp; Email Access • 100% Refund Guarantee</span>
      </div>
    </form>
  )
}

// ─── Step 2: Direct Indian UPI Payment (GPay / PhonePe / Paytm) ──────────────
// Razorpay is hidden for now in favor of direct UPI transfer to +91 836 722 7059.
function Step2Payment({
  userData,
  onBack,
  onContinue,
}: {
  userData: { name: string; email: string; whatsapp: string; totalAmount: number }
  onBack: () => void
  onContinue: () => void
}) {
  const [copiedHero, setCopiedHero] = useState(false)
  const initiatedRef = useRef(false)
  const boostFiredRef = useRef(false)

  useEffect(() => {
    if (!initiatedRef.current) {
      initiatedRef.current = true
      trackMetaEvent({
        eventName: 'InitiateCheckout',
        customData: {
          value: userData.totalAmount,
          currency: 'INR',
          content_name: 'AI Video Bootcamp India',
        },
        userData: {
          email: userData.email,
          phone: userData.whatsapp,
          name: userData.name,
        }
      })
      fireGA4Event('begin_checkout', { value: userData.totalAmount, currency: 'INR' })
    }

    if (IS_META_BOOST_MODE && !boostFiredRef.current) {
      boostFiredRef.current = true
      trackMetaBoostBeacon('InitiateCheckout', {
        value: userData.totalAmount,
        currency: 'INR',
        content_name: 'AI Video Bootcamp India',
      })
    }
  }, [userData])

  const copyMainNumber = () => {
    navigator.clipboard?.writeText(UPI_COPY_NUMBER)
    setCopiedHero(true)
    setTimeout(() => setCopiedHero(false), 1800)
  }

  const handleContinue = () => {
    trackMetaButtonClick('Payment Continue', { value: userData.totalAmount, currency: 'INR' })
    onContinue()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-['Sora'] text-xl font-bold text-slate-900">
            Send Your Payment
          </h2>
          <p className="text-xs text-slate-500">
            Send <strong className="text-slate-800">exactly ₹{userData.totalAmount}</strong> via Google Pay, PhonePe, or Paytm.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Edit
        </button>
      </div>

      {/* Summary Box */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="truncate text-sm font-bold text-slate-800">{userData.name}</div>
            <div className="break-all text-[11px] sm:text-xs text-slate-500">{userData.email}</div>
            <div className="text-[11px] sm:text-xs font-medium text-slate-600">+91 {userData.whatsapp}</div>
            <div className="pt-0.5 text-[11px] font-semibold text-blue-700">AI Video Bootcamp India (Lifetime Access)</div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Payable</div>
            <div className="font-['Sora'] text-2xl font-black text-blue-700">₹{userData.totalAmount}</div>
          </div>
        </div>
      </div>

      {/* Single Clean UPI Payment Card (Same Number for GPay, PhonePe & Paytm) */}
      <div className="rounded-2xl border-2 border-blue-500/30 bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            <Smartphone className="h-3 w-3 shrink-0" /> Same Number for All Apps
          </div>
          <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-emerald-700">🇮🇳 India UPI</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-700">Google Pay</span>
          <span className="rounded-full border border-purple-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-purple-700">PhonePe</span>
          <span className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-sky-700">Paytm</span>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Official Payment Number
            </div>
            <div className="mt-0.5 whitespace-nowrap font-['Sora'] text-xl font-extrabold tracking-wide text-slate-900">
              {UPI_DISPLAY_NUMBER}
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Account Name: <strong className="font-bold text-slate-900">{UPI_ACCOUNT_NAME}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={copyMainNumber}
            className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700 cursor-pointer sm:w-auto sm:py-2"
          >
            {copiedHero ? <><Check className="h-3.5 w-3.5" /> Copied!</> : <><Copy className="h-3.5 w-3.5" /> Copy Number</>}
          </button>
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed">
          Open <strong>Google Pay</strong>, <strong>PhonePe</strong>, or <strong>Paytm</strong> → tap <strong>Pay Phone Number</strong> → paste <strong className="font-mono text-slate-900">{UPI_COPY_NUMBER}</strong> (verify name shows <strong className="text-slate-900">{UPI_ACCOUNT_NAME}</strong>) → pay <strong className="text-slate-900">₹{userData.totalAmount}</strong>.
        </p>
      </div>

      <button
        type="button"
        onClick={handleContinue}
        className="btn-premium flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm sm:text-base font-extrabold text-white shadow-lg transition hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
      >
        I&apos;ve Sent ₹{userData.totalAmount} — Upload Screenshot <ArrowRight className="h-5 w-5" />
      </button>

      {/* WhatsApp Help */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-3.5 text-left">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-600 text-white shadow-xs">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-900">Need help paying?</div>
            <p className="mt-0.5 text-xs text-slate-600">
              Message our Indian support team on WhatsApp if you face any issue with GPay, PhonePe, or Paytm.
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_SUPPORT}?text=${encodeURIComponent(`Hi! I am paying ₹${userData.totalAmount} for AI Video Bootcamp India (${userData.email}) and need help.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Image Compression Util ───────────────────────────────────────────────────
function compressImageToBase64(file: File, maxWidth = 1200, quality = 0.72): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const rawBase64 = ((e.target?.result as string) || '').split(',')[1] || ''
      try {
        const img = new Image()
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            let width = img.width
            let height = img.height
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width)
              width = maxWidth
            }
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')
            if (!ctx) return resolve(rawBase64)
            ctx.drawImage(img, 0, 0, width, height)
            const dataUrl = canvas.toDataURL('image/jpeg', quality)
            resolve(dataUrl.split(',')[1] || rawBase64)
          } catch {
            resolve(rawBase64)
          }
        }
        img.onerror = () => resolve(rawBase64)
        img.src = e.target?.result as string
      } catch {
        resolve(rawBase64)
      }
    }
    reader.onerror = () => resolve('')
    reader.readAsDataURL(file)
  })
}

// ─── Step 3: Upload Payment Screenshot ────────────────────────────────────────
function Step3UploadProof({
  leadId,
  userData,
  onBack,
  onSuccess,
}: {
  leadId: string
  userData: { name: string; email: string; whatsapp: string; totalAmount: number }
  onBack: () => void
  onSuccess: (txId?: string) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [verifying, setVerifying] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [verified, setVerified] = useState(false)
  const [allowManual, setAllowManual] = useState(false)
  const [rejectionCode, setRejectionCode] = useState<string | null>(null)
  const [verifyResult, setVerifyResult] = useState<Record<string, unknown> | null>(null)
  const [imageHash, setImageHash] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const handleFile = useCallback(async (f: File | null | undefined) => {
    if (!f) return
    setErr(null)
    setVerified(false)
    setAllowManual(false)
    setRejectionCode(null)
    setVerifyResult(null)
    setImageHash(null)
    setPreview(null)

    if (!f.type.startsWith('image/')) {
      setErr('Please upload an image file (PNG, JPG, HEIC).')
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      setErr('Image must be under 10MB.')
      return
    }

    setFile(f)
    setPreview(URL.createObjectURL(f))
    setVerifying(true)

    try {
      const base64 = await compressImageToBase64(f)
      const res = await fetch('/api/verify-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: base64,
          contentType: f.type || 'image/jpeg',
          localTime: new Date().toString(),
          expectedAmount: userData.totalAmount,
        }),
      })
      const data = await res.json()
      setVerifyResult(data)
      setImageHash(data.imageHash || null)
      setRejectionCode(data.rejection_code || null)
      setAllowManual(Boolean(data.allowManualSubmission))

      if (data.valid) {
        setVerified(true)
        setErr(null)
      } else {
        setVerified(false)
        setErr(data.reason ?? null)
      }
    } catch {
      setVerified(false)
      setAllowManual(true)
      setErr(null)
    } finally {
      setVerifying(false)
    }
  }, [userData.totalAmount])

  const submit = async () => {
    if (!file || (!verified && !allowManual)) return
    trackMetaButtonClick('Submit Payment Proof', { value: userData.totalAmount, currency: 'INR' })
    setSubmitting(true)
    setErr(null)

    try {
      const base64 = await compressImageToBase64(file)
      const purchaseEventId = crypto.randomUUID()
      const txId = (verifyResult as any)?.transactionId || (verifyResult as any)?.aiResult?.transaction_id || undefined

      const res = await fetch('/api/submit-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          fileBase64: base64,
          contentType: 'image/jpeg',
          fileName: file.name,
          imageHash,
          aiResult: (verifyResult as any)?.aiResult || verifyResult,
          transactionId: txId,
          amount: userData.totalAmount,
          recipientNumber: (verifyResult as any)?.recipientNumber || UPI_DISPLAY_NUMBER,
          senderName: (verifyResult as any)?.senderName,
          direction: (verifyResult as any)?.direction || 'sent',
          eventId: purchaseEventId,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Submission failed.')

      if (typeof window !== 'undefined' && window.fbq) {
        window.fbq('track', 'Purchase', { value: userData.totalAmount, currency: 'INR' }, { eventID: purchaseEventId })
      }
      fireGA4Event('purchase', {
        transaction_id: txId || purchaseEventId,
        value: userData.totalAmount,
        currency: 'INR',
      })

      onSuccess(txId)
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Upload failed. Please try again.')
      setSubmitting(false)
    }
  }

  const isHardRejected = !verified && file && !verifying && !allowManual
  const isSelfie = rejectionCode === 'SELFIE_DETECTED'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-['Sora'] text-xl font-bold text-slate-900">
            Upload Payment Screenshot
          </h2>
          <p className="text-xs text-slate-500">
            Upload your ₹{userData.totalAmount} receipt from Google Pay, PhonePe, or Paytm.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-900">
          <FileCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <span className="font-bold">What to upload:</span> Screenshot of your successful ₹{userData.totalAmount} transfer to <span className="font-mono font-bold">{UPI_DISPLAY_NUMBER}</span> (<strong>{UPI_ACCOUNT_NAME}</strong>) from GPay / PhonePe / Paytm.
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs text-rose-900">
          <CameraOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <span className="font-bold text-rose-700">Do NOT upload selfies or personal photos.</span> Only upload your UPI payment receipt.
          </div>
        </div>
      </div>

      {/* Upload Dropzone */}
      <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
        isHardRejected
          ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
          : verified
          ? 'border-emerald-300 bg-emerald-50/30 hover:border-emerald-400'
          : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
      }`}>
        {preview ? (
          <img src={preview} alt="Payment receipt preview" className="max-h-48 rounded-lg object-contain border border-slate-200" />
        ) : (
          <>
            <div className="grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-600">
              <ImageIcon className="h-6 w-6" />
            </div>
            <div className="text-sm font-bold text-slate-700">Choose Screenshot from Gallery</div>
            <div className="text-xs text-slate-400">PNG, JPG, HEIC · up to 10MB</div>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => handleFile(e.target.files?.[0])}
        />
      </label>

      {file && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="truncate max-w-[220px]">Selected: <strong className="text-slate-700">{file.name}</strong></span>
          <label className="text-blue-600 font-semibold cursor-pointer hover:underline">
            Change Photo
            <input type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
          </label>
        </div>
      )}

      {verifying && (
        <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-3 text-xs font-semibold text-blue-800">
          <LoaderCircle className="h-4 w-4 animate-spin text-blue-600 shrink-0" />
          <span>Verifying your UPI payment receipt…</span>
        </div>
      )}

      {verified && !verifying && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-bold text-emerald-800">
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            Receipt Verified Successfully ✓
          </div>
          {Boolean((verifyResult as any)?.transactionId) && (
            <div className="mt-1 text-[11px] text-emerald-700">
              UTR / Transaction ID: <span className="font-mono font-semibold">{(verifyResult as any).transactionId}</span>
            </div>
          )}
        </div>
      )}

      {isHardRejected && (
        <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900">
          <div className="flex items-start gap-2.5">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="space-y-1.5 flex-1">
              <div className="font-extrabold text-rose-900 text-sm">
                {isSelfie ? 'Selfie / Personal Photo Detected' : 'Not a Payment Receipt'}
              </div>
              <div className="text-slate-700 leading-snug">
                {err || 'Please upload a screenshot of your Google Pay, PhonePe, or Paytm payment.'}
              </div>
              <label className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700 cursor-pointer transition">
                <Upload className="h-3.5 w-3.5" /> Select Payment Screenshot
                <input type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
              </label>
            </div>
          </div>
        </div>
      )}

      {!verified && file && !verifying && allowManual && !err && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-bold text-emerald-800">
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            Screenshot Attached ✓ — Ready to Submit
          </div>
          <div className="mt-1 text-slate-600">
            Click <strong>&quot;Submit Payment Proof &amp; Get Access&quot;</strong> below to complete your enrollment.
          </div>
        </div>
      )}

      {!verified && file && !verifying && allowManual && err && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <div className="font-semibold text-amber-900">{err}</div>
              <div className="text-slate-600 leading-relaxed">
                You can still click <strong>&quot;Submit Payment Proof &amp; Get Access&quot;</strong> below for quick verification by our team.
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={submitting || !file || verifying || (!verified && !allowManual)}
        className="btn-premium flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm sm:text-base font-extrabold text-white shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-45 disabled:hover:scale-100 disabled:cursor-not-allowed cursor-pointer"
      >
        {submitting ? (
          <><LoaderCircle className="h-4 w-4 animate-spin" /> Submitting Receipt…</>
        ) : verified || (file && allowManual) ? (
          <><Check className="h-4 w-4" /> Submit Payment Proof &amp; Get Access</>
        ) : isHardRejected ? (
          <><XCircle className="h-4 w-4" /> Upload Payment Receipt to Continue</>
        ) : (
          <><Upload className="h-4 w-4" /> Select Screenshot to Continue</>
        )}
      </button>

      <a
        href={`https://wa.me/${WHATSAPP_SUPPORT}?text=${encodeURIComponent(`Hi! I paid ₹${userData.totalAmount} to ${UPI_DISPLAY_NUMBER} for AI Video Bootcamp India (${userData.email}) and need help uploading my screenshot.`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 py-2.5 px-4 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
      >
        <MessageCircle className="h-4 w-4 text-emerald-600" /> Trouble uploading? Send screenshot on WhatsApp
      </a>

      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
        <Shield className="h-3.5 w-3.5" /> Your screenshot is encrypted and stored securely.
      </p>
    </div>
  )
}

// ─── Success Screen ───────────────────────────────────────────────────────────
function SuccessView({
  transactionId,
  userData,
}: {
  transactionId?: string
  userData: { name: string; email: string; whatsapp: string; totalAmount: number }
}) {
  return (
    <div className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-10 text-center shadow-lg space-y-5">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
        <CheckCircle2 className="h-8 w-8 stroke-[2.5]" />
      </div>

      <div>
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          Payment Screenshot Received
        </span>
        <h1 className="mt-2 font-['Sora'] text-2xl font-extrabold text-slate-900 sm:text-3xl">
          You&apos;re In, {userData.name ? userData.name.split(' ')[0] : 'Creator'}! 🎉
        </h1>
        <p className="mt-2 text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          We received your ₹{userData.totalAmount} UPI payment proof for <span className="font-semibold text-slate-800">AI Video Bootcamp India</span>. Message us on WhatsApp now so we can send your LMS course access immediately!
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-2">
        {transactionId && (
          <div className="flex justify-between border-b border-slate-200/60 pb-2">
            <span className="text-slate-500">Transaction / UTR ID</span>
            <span className="font-mono font-bold text-slate-800">{transactionId}</span>
          </div>
        )}
        <div className="flex justify-between border-b border-slate-200/60 pb-2">
          <span className="text-slate-500">Amount Paid</span>
          <span className="font-bold text-emerald-600">₹{userData.totalAmount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Registered Email</span>
          <span className="font-semibold text-slate-800">{userData.email}</span>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <a
          href={`https://wa.me/${WHATSAPP_SUPPORT}?text=${encodeURIComponent(`Hi! I've submitted my ₹${userData.totalAmount} UPI payment screenshot to ${UPI_DISPLAY_NUMBER} for AI Video Bootcamp India.\nName: ${userData.name || 'Student'}\nEmail: ${userData.email || ''}\nWhatsApp: +91 ${userData.whatsapp || ''}${transactionId ? `\nTransaction ID: ${transactionId}` : ''}\n\nPlease verify and send my course access!`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-premium flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-extrabold text-white shadow-lg transition hover:scale-[1.01]"
        >
          <MessageCircle className="h-5 w-5" /> Message Us on WhatsApp for Access
        </a>
      </div>
    </div>
  )
}
