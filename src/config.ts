import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  telegram: {
    botToken: string;
  };
  dropbox: {
    accessToken: string;
    folder: string;
  };
  musicApi: {
    provider: 'suno' | 'mubert' | 'soundraw' | 'custom';
    sunoApiKey?: string;
    sunoApiUrl?: string;
    mubertApiKey?: string;
    customApiUrl?: string;
    customApiKey?: string;
  };
  openai: {
    apiKey?: string;
  };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, defaultValue = ''): string {
  return process.env[name] || defaultValue;
}

export const config: Config = {
  telegram: {
    botToken: requireEnv('TELEGRAM_BOT_TOKEN'),
  },
  dropbox: {
    accessToken: requireEnv('DROPBOX_ACCESS_TOKEN'),
    folder: optionalEnv('DROPBOX_FOLDER', '/LoFi Music'),
  },
  musicApi: {
    provider: (optionalEnv('MUSIC_API_PROVIDER', 'suno') as Config['musicApi']['provider']),
    sunoApiKey: optionalEnv('SUNO_API_KEY'),
    sunoApiUrl: optionalEnv('SUNO_API_URL', 'https://api.suno.ai'),
    mubertApiKey: optionalEnv('MUBERT_API_KEY'),
    customApiUrl: optionalEnv('CUSTOM_MUSIC_API_URL'),
    customApiKey: optionalEnv('CUSTOM_MUSIC_API_KEY'),
  },
  openai: {
    apiKey: optionalEnv('OPENAI_API_KEY'),
  },
};
