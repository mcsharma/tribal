import 'server-only'
import type { ReactElement } from 'react'
import { render } from '@react-email/components'
import nodemailer, { type Transporter } from 'nodemailer'
import { Resend } from 'resend'

// Sending email. Production: Resend (RESEND_API_KEY). Development: SMTP to
// Mailpit from docker-compose (SMTP_URL), which catches everything; read it
// at http://localhost:8025. Nothing reaches a real inbox from development.
// Templates are React Email components (./templates), rendered to HTML and
// plain text.

let resend: Resend | undefined
let smtp: Transporter | undefined

export async function sendEmail({
  to,
  subject,
  body,
}: {
  to: string
  subject: string
  /** A template from ./templates. */
  body: ReactElement
}) {
  const from = process.env.EMAIL_FROM
  if (!from) throw new Error('EMAIL_FROM is not set (see web/.env.example).')
  const [html, text] = await Promise.all([
    render(body),
    render(body, { plainText: true }),
  ])

  if (process.env.RESEND_API_KEY) {
    resend ??= new Resend(process.env.RESEND_API_KEY)
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
      text,
    })
    if (error) throw new Error(`Resend: ${error.message}`)
    return
  }
  if (process.env.SMTP_URL) {
    smtp ??= nodemailer.createTransport(process.env.SMTP_URL)
    await smtp.sendMail({ from, to, subject, html, text })
    return
  }
  throw new Error(
    'No email transport: set RESEND_API_KEY (production) or SMTP_URL (development).',
  )
}
