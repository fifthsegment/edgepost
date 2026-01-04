import { Section, Text } from '@react-email/components';
import * as React from 'react';
import { Layout } from '../components/Layout';
import { Button } from '../components/Button';
import type { MagicLinkEmailProps } from '../types';
import { defaultBranding } from '../types';

export function MagicLinkEmail({
  loginUrl,
  expiryMinutes = 15,
  branding: brandingOverride,
}: MagicLinkEmailProps) {
  const branding = { ...defaultBranding, ...brandingOverride };

  return (
    <Layout
      preview="Your login link is ready"
      branding={branding}
      hideFooter
    >
      <Text
        style={{
          color: branding.textColor,
          fontSize: '24px',
          fontWeight: 'bold',
          margin: '0 0 16px 0',
        }}
      >
        Your login link
      </Text>

      <Text
        style={{
          color: branding.textColor,
          fontSize: '16px',
          lineHeight: '24px',
          margin: '0 0 24px 0',
        }}
      >
        Click the button below to log in to your account. This link will expire
        in {expiryMinutes} minutes.
      </Text>

      <Section style={{ textAlign: 'center', margin: '32px 0' }}>
        <Button href={loginUrl} color={branding.primaryColor}>
          Log In
        </Button>
      </Section>

      <Text
        style={{
          color: '#666666',
          fontSize: '14px',
          lineHeight: '20px',
          margin: '24px 0 0 0',
        }}
      >
        If you didn&apos;t request this login link, you can safely ignore this
        email.
      </Text>
    </Layout>
  );
}

export default MagicLinkEmail;
