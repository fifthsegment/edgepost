import { Section } from '@react-email/components';
import * as React from 'react';
import { Layout } from '../components/Layout';
import type { CampaignEmailProps } from '../types';
import { defaultBranding } from '../types';

export function CampaignEmail({
  subject,
  content,
  unsubscribeUrl,
  preferencesUrl,
  branding: brandingOverride,
}: CampaignEmailProps) {
  const branding = { ...defaultBranding, ...brandingOverride };

  return (
    <Layout
      preview={subject}
      branding={branding}
      unsubscribeUrl={unsubscribeUrl}
      preferencesUrl={preferencesUrl}
    >
      <Section
        dangerouslySetInnerHTML={{ __html: content }}
        style={{
          color: branding.textColor,
          fontSize: '16px',
          lineHeight: '24px',
        }}
      />
    </Layout>
  );
}

export default CampaignEmail;
