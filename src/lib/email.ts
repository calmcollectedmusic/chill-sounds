const STUDIO_INBOX = "info@calmandcollectedmusic.com"

type SendResult = { ok: boolean }

function catalogOrigin() {
  return (process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com").replace(/\/$/, "")
}

function sendingDomain() {
  return (process.env.RESEND_EMAIL_DOMAIN || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^.*@/, "")
}

function fromAddress() {
  const domain = sendingDomain()
  if (!domain || !process.env.RESEND_API_KEY) return null
  return `Chill Sounds <hello@${domain}>`
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function layout(content: string, site = catalogOrigin(), preheader = "") {
  const logo = `${site}/email-logo.png`
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#101622;">
    <div style="display:none;max-height:0;overflow:hidden;color:#101622;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#101622;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
            <tr>
              <td style="padding:0 8px 22px;">
                <a href="${escapeHtml(site)}" style="text-decoration:none;">
                  <img src="${escapeHtml(logo)}" width="180" alt="chill sounds" style="display:block;border:0;width:180px;height:auto;" />
                </a>
              </td>
            </tr>
            <tr>
              <td style="background:#1c2436;border:1px solid rgba(255,255,255,0.08);border-radius:18px;padding:36px 32px;font-family:Helvetica,Arial,sans-serif;color:#f6f3ee;">
                ${content}
              </td>
            </tr>
            <tr>
              <td style="padding:22px 8px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#8b95a8;">
                Music for focus, film, and quiet rooms.<br />
                <a href="${escapeHtml(site)}" style="color:#FBA89B;text-decoration:none;">${escapeHtml(site.replace(/^https?:\/\//, ""))}</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(site)}/terms" style="color:#FBA89B;text-decoration:none;">Terms</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
    <tr>
      <td style="border-radius:999px;background:#FBA89B;">
        <a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;font-family:Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#1c2436;text-decoration:none;">${escapeHtml(label)}</a>
      </td>
    </tr>
  </table>`
}

function heading(text: string) {
  return `<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:500;line-height:1.2;color:#f6f3ee;">${escapeHtml(text)}</h1>`
}

function paragraph(html: string) {
  return `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#d5dbe6;">${html}</p>`
}

function plainLink(href: string) {
  const safe = escapeHtml(href)
  return `<p style="margin:8px 0 0;font-size:12px;line-height:1.5;color:#8b95a8;">Or copy this link<br /><a href="${safe}" style="color:#FBA89B;word-break:break-all;">${safe}</a></p>`
}

async function deliver(message: {
  to: string[]
  subject: string
  html: string
  text: string
  replyTo?: string
}): Promise<SendResult> {
  const from = fromAddress()
  if (!from) {
    console.error("Resend is not configured. Set RESEND_API_KEY and RESEND_EMAIL_DOMAIN.")
    return { ok: false }
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      reply_to: message.replyTo,
    }),
  })
  if (!response.ok) {
    console.error("Resend rejected an email", response.status)
    return { ok: false }
  }
  return { ok: true }
}

export function sendWelcomeEmail(email: string, confirmUrl: string, site: string) {
  return deliver({
    to: [email],
    subject: "Welcome to Chill Sounds",
    html: layout(
      heading("Welcome") +
        paragraph("Thanks for joining. Confirm this email and you can play full tracks, save songs, and keep projects in one place.") +
        button(confirmUrl, "Confirm email") +
        plainLink(confirmUrl) +
        paragraph("If you didn't create an account, you can ignore this email.")
    , site, "Confirm your email to start listening."),
    text: `Welcome to Chill Sounds. Confirm your email: ${confirmUrl}`,
  })
}

export function sendResetEmail(email: string, resetUrl: string, site: string) {
  return deliver({
    to: [email],
    subject: "Reset your Chill Sounds password",
    html: layout(
      heading("Choose a new password") +
        paragraph("We got a request to reset the password for this address. The button opens a page where you can set a new one.") +
        button(resetUrl, "Set a new password") +
        plainLink(resetUrl) +
        paragraph("If you didn't ask for this, ignore the email. Your password will stay the same.")
    , site, "Set a new Chill Sounds password."),
    text: `Set a new Chill Sounds password: ${resetUrl}`,
  })
}

export async function sendLicenseEmail(input: {
  email: string
  firstName: string
  lastName: string
  songName: string
  use?: string
  details?: string
  site?: string
  utm?: string
}) {
  const email = input.email.trim()
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false }
  const name = `${input.firstName} ${input.lastName}`.trim()
  const song = input.songName || "a track"
  const site = input.site || catalogOrigin()
  const detail = [
    `Song: ${song}`,
    input.use ? `Use: ${input.use}` : "",
    input.details ? `Details: ${input.details}` : "",
    `From: ${name}`,
    email,
    input.utm ? `Campaign: ${input.utm}` : "",
  ]
    .filter(Boolean)
    .join("\n")
  const studio = await deliver({
    to: [STUDIO_INBOX],
    replyTo: email,
    subject: `License request: ${song}`,
    html: layout(
      heading("New license request") +
        paragraph(`<span style="color:#FBA89B;">${escapeHtml(song)}</span>`) +
        paragraph(escapeHtml(input.use || "Use not specified")) +
        paragraph(escapeHtml(input.details || "").replace(/\n/g, "<br />")) +
        paragraph(`${escapeHtml(name)}<br />${escapeHtml(email)}`) +
        (input.utm ? paragraph(escapeHtml(input.utm)) : "")
    , site),
    text: detail,
  })
  const copy = await deliver({
    to: [email],
    subject: "We received your license request",
    html: layout(
      heading("Request received") +
        paragraph(`Thanks for writing. We'll follow up about <strong style="color:#f6f3ee;">${escapeHtml(song)}</strong>.`) +
        paragraph("If you need to add anything, reply to this email.")
    , site),
    text: `We received your license request for ${song}. We'll follow up.`,
  })
  return { ok: studio.ok && copy.ok }
}
