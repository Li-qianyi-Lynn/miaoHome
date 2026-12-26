import { Resend } from 'resend'

let _resend: Resend | null = null
function getResend(): Resend {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY)
  }
  return _resend
}

const FROM_EMAIL = process.env.EMAIL_FROM || 'miaoHome <onboarding@resend.dev>'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'lynnliqianyi1215@gmail.com'

interface BookingEmailData {
  bookingId: string
  userName: string
  userEmail: string
  serviceType: string
  startDate: string
  endDate: string
  nightCount: number
  totalPriceCents: number
  currency: string
}

function formatPrice(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(cents / 100)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const SERVICE_TYPE_LABELS: Record<string, string> = {
  HOME_BOARDING: 'Home Boarding (寄养)',
  HOME_SITTING: 'Home Sitting (上门陪住)',
  DROP_IN_VISIT: 'Drop-in Visit (上门喂养)',
}

function bookingSummaryHtml(data: BookingEmailData): string {
  return `
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px 0;color:#666;">Service</td><td style="padding:8px 0;">${SERVICE_TYPE_LABELS[data.serviceType] || data.serviceType}</td></tr>
      <tr><td style="padding:8px 0;color:#666;">Check-in</td><td style="padding:8px 0;">${formatDate(data.startDate)}</td></tr>
      <tr><td style="padding:8px 0;color:#666;">Check-out</td><td style="padding:8px 0;">${formatDate(data.endDate)}</td></tr>
      <tr><td style="padding:8px 0;color:#666;">Duration</td><td style="padding:8px 0;">${data.nightCount} night${data.nightCount > 1 ? 's' : ''}</td></tr>
      <tr><td style="padding:8px 0;color:#666;">Total</td><td style="padding:8px 0;font-weight:600;">${formatPrice(data.totalPriceCents, data.currency)}</td></tr>
    </table>
  `
}

function wrapHtml(body: string): string {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;">
      <div style="margin-bottom:24px;">
        <span style="font-size:20px;font-weight:600;">miaoHome</span>
        <span style="color:#999;margin-left:8px;">喵屋</span>
      </div>
      ${body}
      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #eee;color:#999;font-size:12px;">
        <p>miaoHome · Cat boarding in Seattle</p>
      </div>
    </div>
  `
}

// ── Email templates by side effect key ──

async function sendNewBookingAdmin(data: BookingEmailData) {
  await getResend().emails.send({
    from: FROM_EMAIL,
    to: ADMIN_EMAIL,
    subject: `New booking from ${data.userName} · #${data.bookingId.slice(-6)}`,
    html: wrapHtml(`
      <h2 style="margin:0 0 8px;">New Booking Received</h2>
      <p style="color:#666;">A new booking request has been submitted by <strong>${data.userName}</strong> (${data.userEmail}).</p>
      ${bookingSummaryHtml(data)}
      <p style="color:#666;">Log in to the admin panel to review this booking.</p>
    `),
  })
}

async function sendBookingConfirmed(data: BookingEmailData) {
  await getResend().emails.send({
    from: FROM_EMAIL,
    to: data.userEmail,
    subject: `Your booking is confirmed! · #${data.bookingId.slice(-6)}`,
    html: wrapHtml(`
      <h2 style="margin:0 0 8px;">Booking Confirmed</h2>
      <p style="color:#666;">Great news! Your booking has been confirmed.</p>
      ${bookingSummaryHtml(data)}
      <p style="color:#666;">We look forward to caring for your cats! If you have any questions, feel free to reach out.</p>
    `),
  })
}

async function sendBookingRejected(data: BookingEmailData, reason?: string) {
  await getResend().emails.send({
    from: FROM_EMAIL,
    to: data.userEmail,
    subject: `Booking update · #${data.bookingId.slice(-6)}`,
    html: wrapHtml(`
      <h2 style="margin:0 0 8px;">Booking Not Available</h2>
      <p style="color:#666;">Unfortunately, we're unable to accommodate your booking at this time.</p>
      ${bookingSummaryHtml(data)}
      ${reason ? `<p style="color:#666;"><strong>Reason:</strong> ${reason}</p>` : ''}
      <p style="color:#666;">Please feel free to submit a new request for different dates, or contact us for more information.</p>
    `),
  })
}

async function sendBookingCancelled(data: BookingEmailData, reason?: string) {
  // Notify both customer and admin
  const html = wrapHtml(`
    <h2 style="margin:0 0 8px;">Booking Cancelled</h2>
    <p style="color:#666;">This booking has been cancelled.</p>
    ${bookingSummaryHtml(data)}
    ${reason ? `<p style="color:#666;"><strong>Reason:</strong> ${reason}</p>` : ''}
  `)

  await Promise.all([
    getResend().emails.send({
      from: FROM_EMAIL,
      to: data.userEmail,
      subject: `Booking cancelled · #${data.bookingId.slice(-6)}`,
      html,
    }),
    getResend().emails.send({
      from: FROM_EMAIL,
      to: ADMIN_EMAIL,
      subject: `Booking cancelled by ${data.userName} · #${data.bookingId.slice(-6)}`,
      html,
    }),
  ])
}

async function sendServiceStarted(data: BookingEmailData) {
  await getResend().emails.send({
    from: FROM_EMAIL,
    to: data.userEmail,
    subject: `Service started · #${data.bookingId.slice(-6)}`,
    html: wrapHtml(`
      <h2 style="margin:0 0 8px;">Service In Progress</h2>
      <p style="color:#666;">Your booking is now in progress. Your cats are in good hands!</p>
      ${bookingSummaryHtml(data)}
    `),
  })
}

async function sendServiceCompleted(data: BookingEmailData) {
  await getResend().emails.send({
    from: FROM_EMAIL,
    to: data.userEmail,
    subject: `Service completed · #${data.bookingId.slice(-6)}`,
    html: wrapHtml(`
      <h2 style="margin:0 0 8px;">Service Completed</h2>
      <p style="color:#666;">Your booking has been completed. Thank you for choosing miaoHome!</p>
      ${bookingSummaryHtml(data)}
      <p style="color:#666;">We hope your cats had a wonderful stay. See you next time!</p>
    `),
  })
}

// ── Fire side effects based on transition ──

export async function fireSideEffects(
  sideEffects: string[],
  bookingData: BookingEmailData,
  note?: string,
) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('[email] RESEND_API_KEY not set, skipping email notifications')
    return
  }

  for (const effect of sideEffects) {
    try {
      switch (effect) {
        case 'email:booking_confirmed':
          await sendBookingConfirmed(bookingData)
          break
        case 'email:booking_rejected':
          await sendBookingRejected(bookingData, note)
          break
        case 'email:booking_cancelled':
          await sendBookingCancelled(bookingData, note)
          break
        case 'email:service_started':
          await sendServiceStarted(bookingData)
          break
        case 'email:service_completed':
          await sendServiceCompleted(bookingData)
          break
        default:
          console.log(`[email] Unknown side effect: ${effect}`)
      }
    } catch (err) {
      console.error(`[email] Failed to execute side effect "${effect}":`, err)
    }
  }
}

// ── Standalone: notify admin of new booking ──

export async function notifyNewBooking(data: BookingEmailData) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('[email] RESEND_API_KEY not set, skipping notification')
    return
  }

  try {
    await sendNewBookingAdmin(data)
  } catch (err) {
    console.error('[email] Failed to notify admin of new booking:', err)
  }
}
