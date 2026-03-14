// NOTE: For production, configure RESEND_API_KEY and verify a custom sender domain in Resend dashboard
import { Resend } from 'resend'

/**
 * Sends a KYC status change email to the freelancer.
 * Gracefully skips send if RESEND_API_KEY is not configured.
 * Email failures do NOT block the review action — errors are logged and swallowed.
 */
export async function sendKycStatusEmail(
  to: string,
  subject: string,
  htmlBody: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY

  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY not set — skipping email send to:', to)
    return
  }

  const resend = new Resend(apiKey)
  const from = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      html: htmlBody,
    })

    if (error) {
      console.error('[email] Resend API error:', error)
    }
  } catch (err) {
    console.error('[email] Failed to send email to', to, ':', err)
  }
}

/**
 * Build the HTML body for a KYC status email.
 */
export function buildKycEmailHtml(title: string, message: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
      </head>
      <body style="font-family: sans-serif; background: #f5f5f5; padding: 32px;">
        <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 8px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
          <h1 style="font-size: 22px; color: #1a1a2e; margin-bottom: 16px;">${title}</h1>
          <p style="font-size: 16px; color: #444; line-height: 1.6;">${message}</p>
          <a
            href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/freelancer/kyc"
            style="
              display: inline-block;
              margin-top: 24px;
              padding: 12px 24px;
              background: #5BBB7B;
              color: #fff;
              border-radius: 6px;
              text-decoration: none;
              font-weight: 600;
              font-size: 15px;
            "
          >
            View KYC Status
          </a>
          <p style="margin-top: 32px; font-size: 13px; color: #aaa;">
            You received this email because you have an active account on FreelanceHub.
          </p>
        </div>
      </body>
    </html>
  `
}
