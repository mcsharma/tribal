import { Text } from '@react-email/components'
import { EmailLayout } from './Layout'

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' })

/** An invitation to a circle, for someone not on Tribal yet. */
export function InviteEmail({
  inviterName,
  circleName,
  url,
  expiresAt,
}: {
  inviterName: string
  circleName: string
  url: string
  expiresAt: Date
}) {
  return (
    <EmailLayout
      preview={`${inviterName} wants you in ${circleName}, a private circle on Tribal.`}
      heading={`Join ${circleName} on Tribal`}
      action={{ label: `Join ${circleName}`, href: url }}
      footnote={`This link works until ${dateFormat.format(expiresAt)}. If you weren’t expecting it, you can ignore this email.`}
    >
      <Text style={{ margin: 0 }}>
        {inviterName} invited you to {circleName}, a private circle on Tribal.
        Only its members can see what’s shared there: no public feeds, no
        algorithms.
      </Text>
    </EmailLayout>
  )
}
