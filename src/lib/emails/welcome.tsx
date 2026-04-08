import { Html, Head, Body, Text, Hr, Img } from '@react-email/components'
import { BODY_STYLE, BLACK, PRIMARY, DIVIDER, MUTED, FAINT } from './styles'

export function WelcomeEmail({ name }: { name: string }) {
  return (
    <Html>
      <Head />
      <Body style={BODY_STYLE}>
        <Img
          src="https://saut.app/logo-email.png"
          alt="Saut"
          width="80"
          style={{ marginBottom: 24 }}
        />
        <Text style={{ fontSize: 22, fontWeight: 600, color: BLACK, marginBottom: 4 }}>
          Welcome to Saut
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Hey {name}, thanks for signing up. Saut uses AI to track
          and classify public discourse in real time — delivering
          structured sentiment intelligence you can act on.
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Start exploring live polls at saut.app or set up your
          dashboard at dashboard.saut.app.
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          If you have any questions, just reply to this email.
        </Text>
        <Hr style={{ borderColor: DIVIDER, margin: '28px 0' }} />
        <Text style={{ fontSize: 14, color: BLACK, fontWeight: 600 }}>
          Najib Mikati
        </Text>
        <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
          Founder, Saut
        </Text>
        <Text style={{ fontSize: 13, color: FAINT, marginTop: 2 }}>
          najib@saut.app
        </Text>
      </Body>
    </Html>
  )
}
