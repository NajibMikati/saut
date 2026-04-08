import { Html, Head, Body, Text, Hr, Img } from '@react-email/components'
import { BODY_STYLE, BLACK, PRIMARY, DIVIDER, FAINT } from './styles'

export function ContactReplyEmail({ name }: { name: string }) {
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
          Thanks for reaching out
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          Hi {name}, we received your message and will get back
          to you within 24 hours.
        </Text>
        <Text style={{ fontSize: 15, color: PRIMARY, lineHeight: '1.7' }}>
          In the meantime, you can explore what Saut offers at
          saut.app/enterprise.
        </Text>
        <Hr style={{ borderColor: DIVIDER, margin: '28px 0' }} />
        <Text style={{ fontSize: 13, color: FAINT }}>
          Saut — Real-Time Public Opinion Intelligence
        </Text>
        <Text style={{ fontSize: 13, color: FAINT, marginTop: 2 }}>
          saut.app
        </Text>
      </Body>
    </Html>
  )
}
