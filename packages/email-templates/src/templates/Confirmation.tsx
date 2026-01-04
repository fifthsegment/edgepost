import { Section, Text } from '@react-email/components';
import * as React from 'react';
import { Layout } from '../components/Layout';
import { Button } from '../components/Button';
import type { ConfirmationEmailProps } from '../types';
import { defaultBranding } from '../types';

export function ConfirmationEmail({
  confirmUrl,
  branding: brandingOverride,
}: ConfirmationEmailProps) {
  const branding = { ...defaultBranding, ...brandingOverride };

  return (
    <Layout
      preview="Please confirm your email address to complete your subscription"
      branding={branding}
    >
      <Text
        style={{
          color: branding.textColor,
          fontSize: '24px',
          fontWeight: 'bold',
          margin: '0 0 16px 0',
        }}
      >
        Confirm your subscription
      </Text>

      <Text
        style={{
          color: branding.textColor,
          fontSize: '16px',
          lineHeight: '24px',
          margin: '0 0 24px 0',
        }}
      >
        Thank you for subscribing! Please click the button below to confirm your
        email address and start receiving our newsletter.
      </Text>

      <Section style={{ textAlign: 'center', margin: '32px 0' }}>
        <Button href={confirmUrl} color={branding.primaryColor}>
          Confirm Subscription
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
        If you didn&apos;t subscribe to this newsletter, you can safely ignore
        this email.
      </Text>
    </Layout>
  );
}

export default ConfirmationEmail;
