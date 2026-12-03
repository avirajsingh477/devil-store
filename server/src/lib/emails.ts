import { env } from '../env.js'

const brand = '#111111'
const accent = '#D93636'

function shell(title: string, bodyHtml: string, footerNote?: string): string {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f8f8f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Arial,sans-serif;color:${brand}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8f8;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #eaeaea;border-radius:16px;overflow:hidden">
        <tr><td style="padding:28px 32px 0 32px">
          <div style="font-size:13px;letter-spacing:.22em;font-weight:700">DEVIL<span style="color:${accent}">·</span>STORE</div>
          <h1 style="font-size:22px;line-height:1.3;margin:18px 0 8px 0">${title}</h1>
        </td></tr>
        <tr><td style="padding:8px 32px 28px 32px;font-size:15px;line-height:1.65;color:#3a3a3a">${bodyHtml}</td></tr>
        <tr><td style="padding:18px 32px;border-top:1px solid #eaeaea;font-size:12px;color:#8a8a8a">
          ${footerNote ?? `You received this email because of activity on your Devil Store account.`}
          <br/>Devil Store · <a href="${env.appUrl}/support" style="color:${accent};text-decoration:none">Support</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:${brand};color:#fff;padding:13px 22px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px">${label}</a></p>
  <p style="font-size:12px;color:#8a8a8a;word-break:break-all;margin:0">${href}</p>`
}

export function verificationEmail(name: string, url: string) {
  return {
    subject: 'Confirm your Devil Store email',
    html: shell(
      'Confirm your email address',
      `<p>Hi ${name},</p><p>Confirm your email to finish setting up your Devil Store account and keep your order history and deliveries in one place.</p>${button(url, 'Confirm email')}<p style="font-size:13px;color:#8a8a8a">This link expires in 24 hours. If you did not create an account you can ignore this email.</p>`,
    ),
    text: `Hi ${name}, confirm your Devil Store email: ${url} (expires in 24 hours).`,
  }
}

export function resetPasswordEmail(name: string, url: string) {
  return {
    subject: 'Reset your Devil Store password',
    html: shell(
      'Reset your password',
      `<p>Hi ${name},</p><p>We received a request to reset the password for your Devil Store account.</p>${button(url, 'Choose a new password')}<p style="font-size:13px;color:#8a8a8a">This link expires in 60 minutes and can be used once. If you did not request it, no action is needed — your current password still works.</p>`,
    ),
    text: `Reset your Devil Store password: ${url} (expires in 60 minutes).`,
  }
}

export function orderReceivedEmail(input: {
  name: string
  orderNumber: string
  total: string
  items: { name: string; quantity: number; total: string }[]
  url: string
  manualInstructions?: string
}) {
  const rows = input.items
    .map(
      (item) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f0f0f0">${item.name} × ${item.quantity}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #f0f0f0">${item.total}</td></tr>`,
    )
    .join('')
  return {
    subject: `Order ${input.orderNumber} received — Devil Store`,
    html: shell(
      'We received your order',
      `<p>Hi ${input.name},</p><p>Order <strong>${input.orderNumber}</strong> is registered. Total <strong>${input.total}</strong>.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}</table>
      ${input.manualInstructions ? `<p style="background:#f8f8f8;border:1px solid #eaeaea;border-radius:10px;padding:14px;font-size:14px">${input.manualInstructions}</p>` : ''}
      ${button(input.url, 'View order')}`,
    ),
    text: `Order ${input.orderNumber} received. Total ${input.total}. View it at ${input.url}`,
  }
}

export function deliveryEmail(input: {
  name: string
  orderNumber: string
  items: { name: string; hasFile: boolean }[]
  url: string
}) {
  const list = input.items
    .map((item) => `<li style="margin:6px 0">${item.name}${item.hasFile ? ' — with downloadable file' : ''}</li>`)
    .join('')
  return {
    subject: `Your Devil Store delivery — ${input.orderNumber}`,
    html: shell(
      'Your order is ready',
      `<p>Hi ${input.name},</p><p>Your delivery for order <strong>${input.orderNumber}</strong> is available in your account.</p><ul style="padding-left:18px">${list}</ul><p>Delivery contents are private to you and visible only after you sign in.</p>${button(input.url, 'Open my delivery')}`,
    ),
    text: `Your order ${input.orderNumber} is ready. Open it at ${input.url}`,
  }
}

export function adminInvitationEmail(input: {
  name: string
  role: string
  scope: string
  invitedBy: string
  message?: string | null
  url: string
  expiresHours: number
}) {
  return {
    subject: 'You are invited to administer Devil Store',
    html: shell(
      'Administrator invitation',
      `<p>Hi ${input.name},</p>
      <p><strong>${input.invitedBy}</strong> invited you to join Devil Store administration as <strong>${input.role}</strong> with <strong>${input.scope}</strong> access.</p>
      ${input.message ? `<p style="background:#f8f8f8;border:1px solid #eaeaea;border-radius:10px;padding:14px;font-size:14px">${input.message}</p>` : ''}
      <p>Accept the invitation to activate your administrator account. You will need to verify this email address before owner or administrator privileges become active.</p>
      ${button(input.url, 'Review invitation')}
      <p style="font-size:13px;color:#8a8a8a">This single-use link expires in ${input.expiresHours} hours. If you were not expecting it, you can ignore this email.</p>`,
    ),
    text: `${input.invitedBy} invited you to Devil Store administration as ${input.role} (${input.scope}). Review the invitation: ${input.url} (expires in ${input.expiresHours} hours).`,
  }
}

export function adminMfaEmail(name: string, code: string) {
  return {
    subject: 'Your Devil Store administrator sign-in code',
    html: shell(
      'Administrator sign-in code',
      `<p>Hi ${name},</p><p>Use this single-use code to finish signing in to the Devil Store administration panels.</p>
      <p style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;letter-spacing:8px;font-weight:700;margin:22px 0">${code}</p>
      <p style="font-size:13px;color:#8a8a8a">The code expires in 10 minutes. If you did not try to sign in, change your password immediately.</p>`,
    ),
    text: `Your Devil Store administrator sign-in code is ${code}. It expires in 10 minutes.`,
  }
}

export function ticketReplyEmail(input: { name: string; ticketNumber: string; subject: string; url: string }) {
  return {
    subject: `Reply on ticket ${input.ticketNumber} — Devil Store`,
    html: shell(
      'Support replied to your ticket',
      `<p>Hi ${input.name},</p><p>There is a new reply on <strong>${input.ticketNumber}</strong> — ${input.subject}.</p>${button(input.url, 'View conversation')}`,
    ),
    text: `A new reply is waiting on ticket ${input.ticketNumber}: ${input.url}`,
  }
}
