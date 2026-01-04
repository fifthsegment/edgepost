const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateToken(length: number = 32): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  
  let result = '';
  for (let i = 0; i < length; i++) {
    const byte = bytes[i];
    if (byte !== undefined) {
      result += ALPHABET[byte % ALPHABET.length];
    }
  }
  return result;
}

export function generateId(): string {
  return generateToken(21);
}

export function generateConfirmationToken(): string {
  return generateToken(48);
}

export function generateApiKey(): { key: string; prefix: string } {
  const prefix = `cm_${generateToken(8)}`;
  const secret = generateToken(32);
  return {
    key: `${prefix}_${secret}`,
    prefix,
  };
}

export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateUnsubscribeToken(email: string, secret: string): string {
  const data = `${email}:${secret}`;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
