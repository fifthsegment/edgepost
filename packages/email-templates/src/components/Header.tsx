import { Img, Section, Text } from '@react-email/components';
import * as React from 'react';
import type { EmailBranding } from '../types';

export interface HeaderProps {
  branding: EmailBranding;
}

export function Header({ branding }: HeaderProps) {
  return (
    <Section
      style={{
        backgroundColor: branding.primaryColor,
        borderRadius: '8px 8px 0 0',
        padding: '24px 32px',
        textAlign: 'center',
      }}
    >
      {branding.logoUrl ? (
        <Img
          src={branding.logoUrl}
          alt={branding.name}
          height={40}
          style={{ margin: '0 auto' }}
        />
      ) : (
        <Text
          style={{
            color: '#ffffff',
            fontSize: '24px',
            fontWeight: 'bold',
            margin: 0,
          }}
        >
          {branding.name}
        </Text>
      )}
    </Section>
  );
}
