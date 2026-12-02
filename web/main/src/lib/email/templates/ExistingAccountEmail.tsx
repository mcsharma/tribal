import { Text } from '@react-email/components'
import { EmailLayout } from './Layout'

/**
 * Sent when someone signs up with an email that already has an account (in
 * place of a verification email), so the screen's "we sent you a link" is
 * true without revealing to them that the account exists.
 */
export function ExistingAccountEmail({
  name,
  url,
}: {
  name: string
  url: string
}) {
  return (
    <EmailLayout
      preview="Someone tried to sign up for Tribal with this email."
      heading="You already have an account"
      action={{ label: 'Sign in to Tribal', href: url }}
      footnote="If this wasn’t you, you can ignore this email: nothing has changed on your account."
    >
      <Text style={{ margin: 0 }}>
        Hi {name.split(' ')[0]}, someone just tried to sign up for Tribal with
        this email. It already has an account, so there’s nothing new to set up.
        Just sign in.
      </Text>
    </EmailLayout>
  )
}
