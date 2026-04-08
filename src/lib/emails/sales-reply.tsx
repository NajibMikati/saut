import { Html, Head, Body, Text, Hr, Img } from '@react-email/components'
import { BODY_STYLE, BLACK, PRIMARY, DIVIDER, MUTED, FAINT } from './styles'

export function SalesReplyEmail({ name, company }: { name: string; company: string }) {
  return (
    <Html>
      <Head />
      <Body style={BODY_STYLE}>
        <Img
          src="https://saut.app/logo-email.png"
          alt="Saut"
          width="80"
          style={{ marginBottom: 32 }}
        />
        <Text style={{ fontSize: 22, fontWeight: 600, color: BLACK, marginBottom: 4 }}>
          Saut Enterprise
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Dear {name},
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Thank you for your interest in Saut. We have received
          your inquiry on behalf of {company} and a member of our
          team will be in touch within one business day to discuss
          your requirements.
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Saut provides real-time public opinion intelligence to
          newsrooms, government agencies, and enterprises across
          140+ countries. Our platform tracks and classifies
          public discourse from X, Reddit, YouTube, and Hacker
          News using AI — delivering structured sentiment data,
          voice-level analysis, and automated alerts.
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          You may find these useful:
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7', paddingLeft: 16 }}>
          — Enterprise overview: saut.app/enterprise
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7', paddingLeft: 16 }}>
          — Live platform: saut.app
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          We look forward to speaking with you.
        </Text>
        <Hr style={{ borderColor: DIVIDER, margin: '32px 0' }} />
        <Text style={{ fontSize: 14, color: BLACK, fontWeight: 600 }}>
          Najib Mikati
        </Text>
        <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
          Founder and CEO
        </Text>
        <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
          Saut — Real-Time Public Opinion Intelligence
        </Text>
        <Text style={{ fontSize: 13, color: FAINT, marginTop: 2 }}>
          najib@saut.app · saut.app
        </Text>
      </Body>
    </Html>
  )
}
