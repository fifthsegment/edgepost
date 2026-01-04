import { render } from '@react-email/components';
import * as React from 'react';
import { ConfirmationEmail } from './templates/Confirmation';
import { MagicLinkEmail } from './templates/MagicLink';
import { CampaignEmail } from './templates/Campaign';
import { WelcomeEmail } from './templates/Welcome';
import type {
  ConfirmationEmailProps,
  MagicLinkEmailProps,
  CampaignEmailProps,
  WelcomeEmailProps,
} from './types';

export interface RenderResult {
  html: string;
  text: string;
}

export async function renderConfirmationEmail(
  props: ConfirmationEmailProps
): Promise<RenderResult> {
  const html = await render(React.createElement(ConfirmationEmail, props));
  const text = await render(React.createElement(ConfirmationEmail, props), {
    plainText: true,
  });
  return { html, text };
}

export async function renderMagicLinkEmail(
  props: MagicLinkEmailProps
): Promise<RenderResult> {
  const html = await render(React.createElement(MagicLinkEmail, props));
  const text = await render(React.createElement(MagicLinkEmail, props), {
    plainText: true,
  });
  return { html, text };
}

export async function renderCampaignEmail(
  props: CampaignEmailProps
): Promise<RenderResult> {
  const html = await render(React.createElement(CampaignEmail, props));
  const text = await render(React.createElement(CampaignEmail, props), {
    plainText: true,
  });
  return { html, text };
}

export async function renderWelcomeEmail(
  props: WelcomeEmailProps
): Promise<RenderResult> {
  const html = await render(React.createElement(WelcomeEmail, props));
  const text = await render(React.createElement(WelcomeEmail, props), {
    plainText: true,
  });
  return { html, text };
}
