import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config';
import { logger } from '../utils/logger';

export interface GenerationOptions {
  theme: string;
  name: string;
  lengthSeconds: number;
  style?: string;
}

export interface GenerationResult {
  filePath: string;
  duration: number;
  title: string;
}

interface MusicProvider {
  generate(options: GenerationOptions): Promise<GenerationResult>;
}

/**
 * Suno AI Music Generator
 * Website: https://suno.ai
 * Generates high-quality AI music from text prompts
 */
class SunoProvider implements MusicProvider {
  private apiKey: string;
  private apiUrl: string;

  constructor() {
    if (!config.musicApi.sunoApiKey) {
      throw new Error('SUNO_API_KEY is required for Suno provider');
    }
    this.apiKey = config.musicApi.sunoApiKey;
    this.apiUrl = config.musicApi.sunoApiUrl || 'https://api.suno.ai';
  }

  async generate(options: GenerationOptions): Promise<GenerationResult> {
    const prompt = this.buildPrompt(options);
    logger.info('Generating music with Suno', { prompt, length: options.lengthSeconds });

    try {
      // Note: This is a placeholder for the actual Suno API
      // The actual API endpoints and request format may differ
      const response = await axios.post(
        `${this.apiUrl}/v1/generate`,
        {
          prompt: prompt,
          duration: options.lengthSeconds,
          style: 'lofi',
          instrumental: true,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Poll for completion
      const taskId = response.data.id;
      const audioUrl = await this.pollForCompletion(taskId);

      // Download the file
      const filePath = await this.downloadAudio(audioUrl, options.name);

      return {
        filePath,
        duration: options.lengthSeconds,
        title: options.name,
      };
    } catch (error) {
      logger.error('Suno generation failed', error);
      throw new Error(`Music generation failed: ${error}`);
    }
  }

  private buildPrompt(options: GenerationOptions): string {
    return `Create a lo-fi hip hop instrumental track. Theme: ${options.theme}. ` +
      `The mood should be relaxing and chill, with soft beats, jazzy chords, and ambient textures. ` +
      `Perfect for studying or relaxing.`;
  }

  private async pollForCompletion(taskId: string, maxAttempts = 60): Promise<string> {
    for (let i = 0; i < maxAttempts; i++) {
      const response = await axios.get(
        `${this.apiUrl}/v1/tasks/${taskId}`,
        {
          headers: { 'Authorization': `Bearer ${this.apiKey}` },
        }
      );

      if (response.data.status === 'completed') {
        return response.data.audio_url;
      } else if (response.data.status === 'failed') {
        throw new Error(`Generation failed: ${response.data.error}`);
      }

      // Wait 5 seconds before next poll
      await new Promise(resolve => setTimeout(resolve, 5000));
    }

    throw new Error('Generation timed out');
  }

  private async downloadAudio(url: string, name: string): Promise<string> {
    const outputDir = path.join(process.cwd(), 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const sanitizedName = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filePath = path.join(outputDir, `${sanitizedName}_${Date.now()}.mp3`);

    const response = await axios.get(url, { responseType: 'stream' });
    const writer = fs.createWriteStream(filePath);

    return new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on('finish', () => resolve(filePath));
      writer.on('error', reject);
    });
  }
}

/**
 * Mubert AI Music Generator
 * Website: https://mubert.com
 * Generates royalty-free AI music
 */
class MubertProvider implements MusicProvider {
  private apiKey: string;

  constructor() {
    if (!config.musicApi.mubertApiKey) {
      throw new Error('MUBERT_API_KEY is required for Mubert provider');
    }
    this.apiKey = config.musicApi.mubertApiKey;
  }

  async generate(options: GenerationOptions): Promise<GenerationResult> {
    logger.info('Generating music with Mubert', { theme: options.theme, length: options.lengthSeconds });

    try {
      // Mubert API integration
      const response = await axios.post(
        'https://api-b2b.mubert.com/v2/RecordTrackTTM',
        {
          method: 'RecordTrackTTM',
          params: {
            pat: this.apiKey,
            duration: options.lengthSeconds,
            tags: this.buildTags(options.theme),
            mode: 'track',
            maxit: 1,
          },
        },
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      const trackUrl = response.data.data.tasks[0].download_link;
      const filePath = await this.downloadTrack(trackUrl, options.name);

      return {
        filePath,
        duration: options.lengthSeconds,
        title: options.name,
      };
    } catch (error) {
      logger.error('Mubert generation failed', error);
      throw new Error(`Music generation failed: ${error}`);
    }
  }

  private buildTags(theme: string): string[] {
    // Base lofi tags
    const baseTags = ['lofi', 'chillhop', 'relaxing', 'study', 'ambient'];

    // Add theme-related tags
    const themeWords = theme.toLowerCase().split(/\s+/);
    const themeTags = themeWords.filter(word => word.length > 3);

    return [...baseTags, ...themeTags].slice(0, 10);
  }

  private async downloadTrack(url: string, name: string): Promise<string> {
    const outputDir = path.join(process.cwd(), 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const sanitizedName = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filePath = path.join(outputDir, `${sanitizedName}_${Date.now()}.mp3`);

    const response = await axios.get(url, { responseType: 'stream' });
    const writer = fs.createWriteStream(filePath);

    return new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on('finish', () => resolve(filePath));
      writer.on('error', reject);
    });
  }
}

/**
 * Custom API Provider
 * For self-hosted or alternative music generation APIs
 */
class CustomProvider implements MusicProvider {
  private apiUrl: string;
  private apiKey: string;

  constructor() {
    if (!config.musicApi.customApiUrl) {
      throw new Error('CUSTOM_MUSIC_API_URL is required for custom provider');
    }
    this.apiUrl = config.musicApi.customApiUrl;
    this.apiKey = config.musicApi.customApiKey || '';
  }

  async generate(options: GenerationOptions): Promise<GenerationResult> {
    logger.info('Generating music with custom API', { url: this.apiUrl });

    try {
      const response = await axios.post(
        this.apiUrl,
        {
          theme: options.theme,
          name: options.name,
          duration: options.lengthSeconds,
          style: 'lofi',
        },
        {
          headers: {
            'Authorization': this.apiKey ? `Bearer ${this.apiKey}` : undefined,
            'Content-Type': 'application/json',
          },
        }
      );

      // Assuming the API returns a URL to the generated audio
      const audioUrl = response.data.url || response.data.audio_url;
      const filePath = await this.downloadAudio(audioUrl, options.name);

      return {
        filePath,
        duration: options.lengthSeconds,
        title: options.name,
      };
    } catch (error) {
      logger.error('Custom API generation failed', error);
      throw new Error(`Music generation failed: ${error}`);
    }
  }

  private async downloadAudio(url: string, name: string): Promise<string> {
    const outputDir = path.join(process.cwd(), 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const sanitizedName = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filePath = path.join(outputDir, `${sanitizedName}_${Date.now()}.mp3`);

    const response = await axios.get(url, { responseType: 'stream' });
    const writer = fs.createWriteStream(filePath);

    return new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on('finish', () => resolve(filePath));
      writer.on('error', reject);
    });
  }
}

/**
 * Music Generator Factory
 */
export class MusicGenerator {
  private provider: MusicProvider;

  constructor() {
    this.provider = this.createProvider();
  }

  private createProvider(): MusicProvider {
    switch (config.musicApi.provider) {
      case 'suno':
        return new SunoProvider();
      case 'mubert':
        return new MubertProvider();
      case 'custom':
        return new CustomProvider();
      default:
        throw new Error(`Unknown music provider: ${config.musicApi.provider}`);
    }
  }

  async generate(options: GenerationOptions): Promise<GenerationResult> {
    logger.info('Starting music generation', {
      theme: options.theme,
      name: options.name,
      length: options.lengthSeconds,
    });

    const result = await this.provider.generate(options);

    logger.info('Music generation completed', {
      title: result.title,
      filePath: result.filePath,
    });

    return result;
  }
}
