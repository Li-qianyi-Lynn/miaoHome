import { BookingStatus, UserRole } from '@prisma/client'

export interface StatusTransition {
  from: BookingStatus
  to: BookingStatus
  allowedRoles: UserRole[]
  sideEffects: string[]
}

export const TRANSITIONS: StatusTransition[] = [
  // Admin review
  {
    from: 'PENDING_REVIEW',
    to: 'CONFIRMED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:booking_confirmed'],
  },
  {
    from: 'PENDING_REVIEW',
    to: 'REJECTED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:booking_rejected'],
  },

  // User/Admin cancel
  {
    from: 'PENDING_REVIEW',
    to: 'CANCELLED',
    allowedRoles: ['CUSTOMER', 'ADMIN'],
    sideEffects: ['email:booking_cancelled'],
  },
  {
    from: 'CONFIRMED',
    to: 'CANCELLED',
    allowedRoles: ['CUSTOMER', 'ADMIN'],
    sideEffects: ['email:booking_cancelled'],
  },

  // Future: payment flow
  {
    from: 'CONFIRMED',
    to: 'PAYMENT_PENDING',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:payment_request'],
  },
  {
    from: 'PAYMENT_PENDING',
    to: 'PAID',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:payment_received'],
  },
  {
    from: 'PAYMENT_PENDING',
    to: 'CANCELLED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:payment_timeout'],
  },

  // Service execution
  {
    from: 'CONFIRMED',
    to: 'IN_PROGRESS',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_started'],
  },
  {
    from: 'PAID',
    to: 'IN_PROGRESS',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_started'],
  },
  {
    from: 'IN_PROGRESS',
    to: 'COMPLETED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_completed'],
  },
]

export function findTransition(from: BookingStatus, to: BookingStatus): StatusTransition | undefined {
  return TRANSITIONS.find(t => t.from === from && t.to === to)
}

export function getAvailableTransitions(from: BookingStatus, role: UserRole): StatusTransition[] {
  return TRANSITIONS.filter(t => t.from === from && t.allowedRoles.includes(role))
}

// Status display labels
export const STATUS_LABELS: Record<BookingStatus, { zh: string; en: string; color: string }> = {
  PENDING_REVIEW:  { zh: '待审核',   en: 'Pending Review',  color: 'text-amber-600 bg-amber-50' },
  CONFIRMED:       { zh: '已确认',   en: 'Confirmed',       color: 'text-blue-600 bg-blue-50' },
  PAYMENT_PENDING: { zh: '待支付',   en: 'Payment Pending', color: 'text-orange-600 bg-orange-50' },
  PAID:            { zh: '已支付',   en: 'Paid',            color: 'text-green-600 bg-green-50' },
  IN_PROGRESS:     { zh: '服务中',   en: 'In Progress',     color: 'text-purple-600 bg-purple-50' },
  COMPLETED:       { zh: '已完成',   en: 'Completed',       color: 'text-emerald-600 bg-emerald-50' },
  CANCELLED:       { zh: '已取消',   en: 'Cancelled',       color: 'text-gray-500 bg-gray-50' },
  REJECTED:        { zh: '已拒绝',   en: 'Rejected',        color: 'text-red-600 bg-red-50' },
}
