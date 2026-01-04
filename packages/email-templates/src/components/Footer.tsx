import { Hr, Link, Section, Text } from '@react-email/components';
import * as React from 'react';
import type { EmailBranding } from '../types';

export interface FooterProps {
  branding: EmailBranding;
  unsubscribeUrl?: string;
  preferencesUrl?: string;
}

export function Footer({ branding, unsubscribeUrl, preferencesUrl }: FooterProps) {
  const linkStyle = {
    color: branding.primaryColor,
    textDecoration: 'underline',
    fontSize: '12px',
  };

  return (
    <Section
      style={{
        backgroundColor: '#f6f9fc',
        borderRadius: '0 0 8px 8px',
        padding: '24px 32px',
        textAlign: 'center' as const,
      }}
    >
      <Hr style={{ borderColor: '#eaeaea', margin: '0 0 16px 0' }} />

      {branding.socialLinks && (
        <Text style={{ margin: '0 0 12px 0' }}>
          {branding.socialLinks.twitter && (
            <Link href={branding.socialLinks.twitter} style={{ ...linkStyle, margin: '0 8px' }}>
              Twitter
            </Link>
          )}
          {branding.socialLinks.facebook && (
            <Link href={branding.socialLinks.facebook} style={{ ...linkStyle, margin: '0 8px' }}>
              Facebook
            </Link>
          )}
          {branding.socialLinks.linkedin && (
            <Link href={branding.socialLinks.linkedin} style={{ ...linkStyle, margin: '0 8px' }}>
              LinkedIn
            </Link>
          )}
          {branding.socialLinks.instagram && (
            <Link href={branding.socialLinks.instagram} style={{ ...linkStyle, margin: '0 8px' }}>
              Instagram
            </Link>
          )}
        </Text>
      )}

      {(unsubscribeUrl || preferencesUrl) && (
        <Text style={{ color: '#666666', fontSize: '12px', margin: '0 0 12px 0' }}>
          {preferencesUrl && (
            <>
              <Link href={preferencesUrl} style={linkStyle}>
                Manage preferences
              </Link>
              {unsubscribeUrl && ' | '}
            </>
          )}
          {unsubscribeUrl && (
            <Link href={unsubscribeUrl} style={linkStyle}>
              Unsubscribe
            </Link>
          )}
        </Text>
      )}

      {branding.footerText && (
        <Text style={{ color: '#999999', fontSize: '11px', margin: 0 }}>
          {branding.footerText}
        </Text>
      )}
    </Section>
  );
}
