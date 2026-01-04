import { Section, Text } from '@react-email/components';
import * as React from 'react';
import { Layout } from '../components/Layout';
import { Button } from '../components/Button';
import type { WelcomeEmailProps } from '../types';
import { defaultBranding } from '../types';

export function WelcomeEmail({
  name,
  websiteUrl,
  branding: brandingOverride,
}: WelcomeEmailProps) {
  const branding = { ...defaultBranding, ...brandingOverride };
  const greeting = name ? `Welcome, ${name}!` : 'Welcome!';

  return (
    <Layout
      preview="Welcome to our newsletter!"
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
        {greeting}
      </Text>

      <Text
        style={{
          color: branding.textColor,
          fontSize: '16px',
          lineHeight: '24px',
          margin: '0 0 24px 0',
        }}
      >
        Your subscription has been confirmed. You&apos;re now part of our
        community and will receive our latest updates, news, and exclusive
        content directly in your inbox.
      </Text>

      <Section style={{ textAlign: 'center', margin: '32px 0' }}>
        <Button href={websiteUrl} color={branding.primaryColor}>
          Visit Our Website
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
        Thank you for joining us. We&apos;re excited to have you!
      </Text>
    </Layout>
  );
}

export default WelcomeEmail;
