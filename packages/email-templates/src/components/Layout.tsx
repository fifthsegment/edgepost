import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
} from '@react-email/components';
import * as React from 'react';
import type { EmailBranding } from '../types';
import { defaultBranding } from '../types';
import { Header } from './Header';
import { Footer } from './Footer';

export interface LayoutProps {
  /** Preview text shown in email clients */
  preview: string;
  /** Branding configuration */
  branding?: Partial<EmailBranding>;
  /** Child content */
  children: React.ReactNode;
  /** Hide footer */
  hideFooter?: boolean;
  /** Unsubscribe URL for footer */
  unsubscribeUrl?: string;
  /** Preferences URL for footer */
  preferencesUrl?: string;
}

export function Layout({
  preview,
  branding: brandingOverride,
  children,
  hideFooter = false,
  unsubscribeUrl,
  preferencesUrl,
}: LayoutProps) {
  const branding = { ...defaultBranding, ...brandingOverride };

  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: branding.backgroundColor,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #eaeaea',
            borderRadius: '8px',
            margin: '40px auto',
            maxWidth: '600px',
            padding: '0',
          }}
        >
          <Header branding={branding} />
          <Section style={{ padding: '24px 32px' }}>{children}</Section>
          {!hideFooter && (
            <Footer
              branding={branding}
              unsubscribeUrl={unsubscribeUrl}
              preferencesUrl={preferencesUrl}
            />
          )}
        </Container>
      </Body>
    </Html>
  );
}
