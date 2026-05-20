import { Html, Head, Preview, Body, Container, Section, Text, Link } from '@react-email/components';

interface PasswordResetEmailProps {
  token: string;
  url: string;
}

export default function PasswordResetEmail({ token, url }: PasswordResetEmailProps) {
  const resetLink = `${url}/reset-password/${token}`;

  return (
    <Html>
      <Head />
      <Preview>Reset your password for SecureGate</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section>
            <Text style={heading}>Reset your password</Text>
            <Text style={text}>
              Someone recently requested a password change for your SecureGate account. If this was you, you can set a new password here:
            </Text>
            <Link href={resetLink} style={button}>
              Reset Password
            </Link>
            <Text style={text}>
              This link will expire in 1 hour. If you don't want to change your password or didn't request this, just ignore and delete this message.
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
