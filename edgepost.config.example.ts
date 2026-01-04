import { defineConfig } from '@edgepost/config';

export default defineConfig({
  site: {
    name: 'My Newsletter',
    url: 'https://newsletter.example.com',
    fromEmail: 'newsletter@example.com',
    fromName: 'My Newsletter',
  },

  email: {
    provider: 'resend',
    resend: {
      apiKey: process.env.RESEND_API_KEY!,
    },
  },

  features: {
    doubleOptIn: true,
    trackOpens: true,
    trackClicks: true,
  },

  branding: {
    primaryColor: '#0066cc',
    logoUrl: '/logo.png',
  },
});
