import { Html, Head, Preview, Body, Container, Section, Text, Link } from '@react-email/components';

interface VerificationEmailProps {
  token: string;
  url: string;
}

export default function VerificationEmail({ token, url }: VerificationEmailProps) {
  const verifyLink = `${url}/verify-email/${token}`;

  return (
    <Html>
      <Head />
      <Preview>Verify your email address for SecureGate</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section>
            <Text style={heading}>Verify your email</Text>
            <Text style={text}>
              Welcome to SecureGate! Please verify your email address by clicking the link below.
            </Text>
            <Link href={verifyLink} style={button}>
              Verify Email Address
            </Link>
            <Text style={text}>
              This link will expire in 15 minutes. If you did not request this email, you can safely ignore it.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};
const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};
const heading = {
  fontSize: '24px',
  letterSpacing: '-0.5px',
  lineHeight: '1.3',
  fontWeight: '400',
  color: '#484848',
  padding: '17px 0 0',
};
const text = {
  margin: '0 0 15px',
  fontSize: '15px',
  lineHeight: '1.4',
  color: '#3c4149',
};
const button = {
  backgroundColor: '#2563EB',
  borderRadius: '3px',
  fontWeight: '600',
  color: '#fff',
  fontSize: '15px',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '11px 23px',
  marginTop: '15px',
  marginBottom: '15px',
};
