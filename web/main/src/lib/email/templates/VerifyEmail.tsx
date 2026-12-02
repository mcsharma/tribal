import { Text } from '@react-email/components'
import { EmailLayout } from './Layout'

/** Sent on sign-up, and again each time an unverified account signs in. */
export function VerifyEmail({ name, url }: { name: string; url: string }) {
  return (
    <EmailLayout
      preview="Confirm your email to finish signing up for Tribal."
      heading="Confirm your email"
      action={{ label: 'Verify my email', href: url }}
      footnote="This link works for 24 hours. If you didn’t sign up for Tribal, you can ignore this email."
    >
      <Text style={{ margin: 0 }}>
        Hi {name.split(' ')[0]}, welcome to Tribal. Confirm this is your email
        to finish setting up your account.
      </Text>
    </EmailLayout>
  )
}
