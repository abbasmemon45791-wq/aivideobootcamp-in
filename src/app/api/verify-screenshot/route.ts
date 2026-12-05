import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import crypto from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import type { VerificationResult } from '@/types'

const PAYMENT_PHONE_RAW = process.env.NEXT_PUBLIC_UPI_PHONE ?? '8367227059'
const PAYMENT_PHONE_DIGITS = PAYMENT_PHONE_RAW.replace(/\D/g, '').slice(-10) || '8367227059'

const VALID_RECIPIENT_NUMBERS = [
  PAYMENT_PHONE_DIGITS,
  `91${PAYMENT_PHONE_DIGITS}`,
  `+91${PAYMENT_PHONE_DIGITS}`,
  '8367227059',
  '918367227059',
].filter(Boolean)

const VALID_DIGIT_SUFFIXES = [PAYMENT_PHONE_DIGITS.slice(-4), '7059']
const VALID_TITLES = [
  'salman sami',
  'salman',
  'sami',
  'ai video bootcamp',
  'aivideobootcamp',
  'bootcamp',
  ...(process.env.NEXT_PUBLIC_UPI_NAME ? [process.env.NEXT_PUBLIC_UPI_NAME.toLowerCase()] : []),
]

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { fileBase64, contentType, localTime, expectedAmount } = body

    if (!fileBase64 || !contentType?.startsWith('image/')) {
      return NextResponse.json({ valid: false, allowManualSubmission: true, reason: 'Invalid file type.' })
    }

    const defaultPrice = parseInt(process.env.COURSE_PRICE ?? '499', 10) || 499
    const targetPrice = Number(expectedAmount) || defaultPrice
    const toleranceLow = Math.max(1, targetPrice - 100)
    const toleranceHigh = Math.max(1500, targetPrice + 500)

    // ── Layer 1: SHA-256 duplicate check ──────────────────────────────────
    const imageBuffer = Buffer.from(fileBase64, 'base64')
    const imageHash = crypto.createHash('sha256').update(imageBuffer).digest('hex')

    const { data: dupCheck } = await supabaseAdmin
      .from('payments')
      .select('id, lead_id')
      .eq('image_hash', imageHash)
      .maybeSingle()

    if (dupCheck) {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: false,
        reason: 'This screenshot has already been submitted. Please send a fresh payment and upload the new receipt.',
        duplicate: true,
      })
    }

    // Graceful fallback when Gemini key isn't configured in environment
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: true,
        imageHash,
        reason: null,
      })
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

    // ── Layer 2: Gemini Vision AI Verification (India UPI) ────────────────
    const prompt = `You are an automated payment verification system for an Indian online course (AI Video Bootcamp India).
Analyze this uploaded image carefully and extract structured information as JSON.

CRITICAL FIRST CHECK (IMAGE CLASSIFICATION):
- Determine what type of image this is:
  1. "payment_receipt": An Indian UPI / mobile payment / banking app transaction receipt (Google Pay / GPay, PhonePe, Paytm, BHIM, CRED, Amazon Pay, or Indian bank transfer slip) showing money transferred.
  2. "selfie_or_face": A selfie, portrait, photograph of a human face/person, camera selfie, avatar, or passport-style photo.
  3. "id_card_or_document": An Aadhaar card, PAN card, ID card, driving license, passport, certificate, or non-payment document.
  4. "random_photo": A nature photo, meme, screenshot of chats, wallpaper, or irrelevant picture.
  5. "other": Anything else not matching above.

RULES FOR INDIAN UPI PAYMENT RECEIPTS:
- Expected payment apps: Google Pay (GPay), PhonePe, Paytm, BHIM, CRED, Amazon Pay, or Indian Bank UPI apps.
- Expected recipient mobile number (when visible): +91 ${PAYMENT_PHONE_DIGITS} / ${PAYMENT_PHONE_DIGITS} (Account Holder Name: SALMAN SAMI)
- IMPORTANT: Indian UPI apps (especially Google Pay, PhonePe, and Paytm) frequently hide or mask the recipient's mobile number and show only the recipient's bank-registered name or UPI ID. Do NOT mark valid=false solely because ${PAYMENT_PHONE_DIGITS} is not shown.
- Identify the direction: was money SENT/PAID or RECEIVED by the screenshot owner.
- Extract the recipient phone number, UPI ID, or recipient name shown in the "Paid to" / "To" field.
- Extract the exact amount transferred in INR (₹ / Rs).
- Extract the UPI Transaction ID / UTR / Reference ID (e.g., 12-digit UTR or Google/PhonePe/Paytm transaction ID).
- Extract the timestamp of the transaction.
- Determine if this is a genuine successful payment receipt. Set valid=true if it is a genuine sent payment receipt for around ₹${targetPrice} (unless it clearly failed, is a received payment, or shows a mismatched 10-digit phone number).

Return ONLY valid JSON without markdown code fences or explanation:
{
  "image_type": "payment_receipt" | "selfie_or_face" | "id_card_or_document" | "random_photo" | "other",
  "is_human_photo": boolean,
  "is_payment_receipt": boolean,
  "valid": boolean,
  "platform": "gpay" | "phonepe" | "paytm" | "upi" | "bank_transfer" | "unknown",
  "direction": "sent" | "received" | "unknown",
  "recipient_number": "string or null",
  "sender_name": "string or null",
  "amount": number or null,
  "transaction_id": "string or null",
  "date_time": "string or null",
  "status": "successful" | "pending" | "failed" | "unknown",
  "reason": "brief explanation if invalid, null if valid"
}

Expected amount is ₹${targetPrice} INR.
Submitted at local time: ${localTime}`

    const FALLBACK_MODELS = [
      'gemini-2.5-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash',
    ]

    let result
    let lastError

    for (const modelName of FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName })
        result = await model.generateContent([
          prompt,
          { inlineData: { mimeType: contentType, data: fileBase64 } },
        ])
        if (result?.response?.text()) {
          break
        }
      } catch (e) {
        console.warn(`Model ${modelName} failed, trying next...`, e)
        lastError = e
      }
    }

    if (!result) {
      console.error('[AI Verification] All Gemini models failed:', lastError)
      return NextResponse.json({
        valid: false,
        allowManualSubmission: true,
        imageHash,
        reason: null,
      })
    }

    let aiResult: VerificationResult
    try {
      const text = result.response.text().trim()
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      aiResult = JSON.parse(jsonMatch?.[0] ?? text)
    } catch {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: true,
        imageHash,
        reason: null,
      })
    }

    // ── Layer 3: Image Classification Checks ─────────────────────────────
    if (aiResult.is_human_photo || aiResult.image_type === 'selfie_or_face') {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: false,
        imageHash,
        image_type: 'selfie_or_face',
        rejection_code: 'SELFIE_DETECTED',
        reason: 'Personal photo / selfie detected. Please upload your Google Pay, PhonePe, or Paytm payment screenshot instead.',
      })
    }

    if (aiResult.image_type === 'id_card_or_document') {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: false,
        imageHash,
        image_type: 'id_card_or_document',
        rejection_code: 'NOT_A_RECEIPT',
        reason: 'ID card or document detected. Please upload your Google Pay, PhonePe, or Paytm payment receipt.',
      })
    }

    if (aiResult.image_type === 'random_photo' || (aiResult.is_payment_receipt === false && !aiResult.valid)) {
      return NextResponse.json({
        valid: false,
        allowManualSubmission: false,
        imageHash,
        image_type: 'random_photo',
        rejection_code: 'NOT_A_RECEIPT',
        reason: 'The uploaded image is not a payment receipt. Please upload a clear screenshot of your GPay, PhonePe, or Paytm payment.',
      })
    }

    // ── Layer 4: Business Rule Validation ────────────────────────────────
    const validationErrors: string[] = []

    if (aiResult.direction === 'received') {
      validationErrors.push('This screenshot shows money being received, not sent.')
    }

    // Many UPI apps show only the recipient's bank-registered name or a custom UPI ID without the phone number.
    // Only flag a mismatch when an explicit 10+ digit phone number is printed and does not match ours.
    const recipientRaw = (aiResult.recipient_number || '').toLowerCase().trim()
    const recipientDigits = recipientRaw.replace(/\D/g, '')

    if (recipientDigits.length >= 10) {
      const matchesFull = VALID_RECIPIENT_NUMBERS.some(n => {
        const cleanN = n.replace(/\D/g, '')
        return cleanN && (recipientDigits.includes(cleanN) || cleanN.includes(recipientDigits))
      })
      const matchesSuffix = VALID_DIGIT_SUFFIXES.some(suffix => recipientDigits.endsWith(suffix))
      const matchesTitle = VALID_TITLES.some(title => recipientRaw.includes(title))

      if (!matchesFull && !matchesSuffix && !matchesTitle) {
        validationErrors.push(`Payment appears to be sent to a different number (${aiResult.recipient_number}). Please ensure you paid +91 836 722 7059.`)
      }
    }

    if (aiResult.amount !== null && aiResult.amount !== undefined) {
      if (aiResult.amount < toleranceLow) {
        validationErrors.push(`Amount ₹${aiResult.amount} is less than required ₹${targetPrice}. Please send the correct amount.`)
      } else if (aiResult.amount > toleranceHigh) {
        validationErrors.push(`Amount ₹${aiResult.amount} seems higher than expected ₹${targetPrice}.`)
      }
    }

    if (aiResult.status === 'failed') {
      validationErrors.push('This transaction shows as failed. Please complete the payment and upload a successful receipt.')
    }
    if (aiResult.status === 'pending') {
      validationErrors.push('This transaction is still pending. Please wait for it to complete and upload the receipt.')
    }

    if (aiResult.transaction_id) {
      const { data: txDup } = await supabaseAdmin
        .from('payments')
        .select('id')
        .eq('transaction_id', aiResult.transaction_id)
        .maybeSingle()

      if (txDup) {
        validationErrors.push('This transaction ID has already been used. Please contact us on WhatsApp if you think this is an error.')
      }
    }

    const isValid = aiResult.valid && validationErrors.length === 0

    return NextResponse.json({
      valid: isValid,
      allowManualSubmission: !isValid && aiResult.status !== 'failed',
      imageHash,
      aiResult,
      senderName: aiResult.sender_name,
      amount: aiResult.amount,
      transactionId: aiResult.transaction_id,
      recipientNumber: aiResult.recipient_number,
      direction: aiResult.direction,
      reason: validationErrors.length > 0
        ? validationErrors[0]
        : (!isValid ? aiResult.reason : null),
    })
  } catch (err) {
    console.error('[POST /api/verify-screenshot]', err)
    return NextResponse.json({
      valid: false,
      allowManualSubmission: true,
      reason: 'Could not auto-verify right now. You can submit your screenshot directly for manual verification.',
    })
  }
}
