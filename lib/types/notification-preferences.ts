export interface NotificationPreferences {
  // Email preferences
  emailQuoteUpdates: boolean
  emailOrderUpdates: boolean
  emailInvoiceNotices: boolean
  emailQuoteExpiration: boolean
  
  // SMS preferences
  smsCriticalUpdates: boolean
  smsQuoteExpiration: boolean
  smsPaymentOverdue: boolean
  smsEmergency: boolean
}

export const defaultNotificationPreferences: NotificationPreferences = {
  // Email preferences - enabled by default for better communication
  emailQuoteUpdates: true,
  emailOrderUpdates: true,
  emailInvoiceNotices: true,
  emailQuoteExpiration: true,
  
  // SMS preferences - only critical items enabled by default to avoid spam
  smsCriticalUpdates: true,
  smsQuoteExpiration: true,
  smsPaymentOverdue: true,
  smsEmergency: true,
}

// Utility function to validate notification preferences
export function validateNotificationPreferences(
  prefs: Partial<NotificationPreferences>
): NotificationPreferences {
  return {
    emailQuoteUpdates: prefs.emailQuoteUpdates ?? defaultNotificationPreferences.emailQuoteUpdates,
    emailOrderUpdates: prefs.emailOrderUpdates ?? defaultNotificationPreferences.emailOrderUpdates,
    emailInvoiceNotices: prefs.emailInvoiceNotices ?? defaultNotificationPreferences.emailInvoiceNotices,
    emailQuoteExpiration: prefs.emailQuoteExpiration ?? defaultNotificationPreferences.emailQuoteExpiration,
    smsCriticalUpdates: prefs.smsCriticalUpdates ?? defaultNotificationPreferences.smsCriticalUpdates,
    smsQuoteExpiration: prefs.smsQuoteExpiration ?? defaultNotificationPreferences.smsQuoteExpiration,
    smsPaymentOverdue: prefs.smsPaymentOverdue ?? defaultNotificationPreferences.smsPaymentOverdue,
    smsEmergency: prefs.smsEmergency ?? defaultNotificationPreferences.smsEmergency,
  }
}