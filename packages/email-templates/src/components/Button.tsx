import { Button as EmailButton } from '@react-email/components';
import * as React from 'react';

export interface ButtonProps {
  /** Button URL */
  href: string;
  /** Button text */
  children: React.ReactNode;
  /** Primary color (hex) */
  color?: string;
  /** Full width button */
  fullWidth?: boolean;
}

export function Button({
  href,
  children,
  color = '#0066cc',
  fullWidth = false,
}: ButtonProps) {
  return (
    <EmailButton
      href={href}
      style={{
        backgroundColor: color,
        borderRadius: '6px',
        color: '#ffffff',
        display: fullWidth ? 'block' : 'inline-block',
        fontSize: '16px',
        fontWeight: 600,
        padding: '14px 28px',
        textAlign: 'center' as const,
        textDecoration: 'none',
        width: fullWidth ? '100%' : 'auto',
        boxSizing: 'border-box' as const,
      }}
    >
      {children}
    </EmailButton>
  );
}
