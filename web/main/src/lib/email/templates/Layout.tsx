import type { ReactNode } from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

// Shared shell for Tribal's emails: the wordmark, a warm card, one button.
// Inline styles only (email clients ignore stylesheets); colors from the
// app's theme.

const colors = {
  page: '#fff8f6',
  card: '#ffffff',
  border: '#f4e5df',
  brand: '#9f3c16',
  text: '#211a16',
  muted: '#57423b',
}

export function EmailLayout({
  preview,
  heading,
  children,
  action,
  footnote,
}: {
  /** The line inboxes show after the subject. */
  preview: string
  heading: string
  children: ReactNode
  action: { label: string; href: string }
  footnote: string
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: colors.page,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
          margin: 0,
          padding: '32px 16px',
        }}
      >
        <Container style={{ maxWidth: 480, margin: '0 auto' }}>
          <Text
            style={{
              color: colors.brand,
              fontFamily: 'Georgia, serif',
              fontSize: 24,
              fontWeight: 700,
              margin: '0 0 16px',
            }}
          >
            Tribal
          </Text>
          <Section
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
              padding: 28,
            }}
          >
            <Heading
              as="h1"
              style={{
                color: colors.text,
                fontFamily: 'Georgia, serif',
                fontSize: 22,
                fontWeight: 600,
                margin: '0 0 12px',
              }}
            >
              {heading}
            </Heading>
            <div
              style={{ color: colors.muted, fontSize: 15, lineHeight: '24px' }}
            >
              {children}
            </div>
            <Button
              href={action.href}
              style={{
                backgroundColor: colors.brand,
                borderRadius: 10,
                color: '#ffffff',
                display: 'inline-block',
                fontSize: 15,
                fontWeight: 600,
                marginTop: 12,
                padding: '12px 22px',
                textDecoration: 'none',
              }}
            >
              {action.label}
            </Button>
            <Text
              style={{ color: colors.muted, fontSize: 13, margin: '20px 0 0' }}
            >
              {footnote}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
