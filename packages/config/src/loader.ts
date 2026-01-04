import { cloudMailConfigSchema, type CloudMailConfigOutput } from './schema';
import type { CloudMailConfig } from './types';

export type LoadConfigResult =
  | { success: true; config: CloudMailConfigOutput }
  | { success: false; errors: string[] };

export function loadConfig(rawConfig: unknown): LoadConfigResult {
  const result = cloudMailConfigSchema.safeParse(rawConfig);
  
  if (!result.success) {
    const errors = result.error.errors.map(
      (err) => `${err.path.join('.')}: ${err.message}`
    );
    return { success: false, errors };
  }
  
  return { success: true, config: result.data };
}

export function validateConfig(config: CloudMailConfig): CloudMailConfigOutput {
  const result = cloudMailConfigSchema.parse(config);
  return result;
}
