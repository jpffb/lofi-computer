import { TelegramBot, MusicRequest } from './services/telegram';
import { MusicGenerator } from './services/music-generator';
import { DropboxService } from './services/dropbox';
import { logger } from './utils/logger';
import { Context } from 'telegraf';
import * as fs from 'fs';

class LofiMusicBot {
  private telegram: TelegramBot;
  private musicGenerator: MusicGenerator;
  private dropbox: DropboxService;

  constructor() {
    this.telegram = new TelegramBot();
    this.musicGenerator = new MusicGenerator();
    this.dropbox = new DropboxService();
  }

  async initialize(): Promise<void> {
    logger.info('Initializing LoFi Music Bot...');

    // Ensure Dropbox folder exists
    await this.dropbox.ensureFolderExists();

    // Set up the music request handler
    this.telegram.onMusicRequest(this.handleMusicRequest.bind(this));

    logger.info('LoFi Music Bot initialized');
  }

  private async handleMusicRequest(request: MusicRequest, ctx: Context): Promise<void> {
    const { theme, name, length, chatId, username } = request;

    logger.info('Received music request', {
      theme,
      name,
      length,
      username,
    });

    try {
      // Acknowledge the request
      await ctx.reply(
        `Got it! Creating your LoFi track:\n\n` +
        `Title: ${name}\n` +
        `Theme: ${theme}\n` +
        `Duration: ${Math.round(length / 60)} minutes\n\n` +
        `This may take a few minutes. I'll send you the track when it's ready!`
      );

      // Generate the music
      await ctx.reply('Generating your LoFi track...');
      const result = await this.musicGenerator.generate({
        theme,
        name,
        lengthSeconds: length,
      });

      // Upload to Dropbox
      await ctx.reply('Uploading to Dropbox...');
      const uploadResult = await this.dropbox.uploadFile(
        result.filePath,
        `${name.replace(/[^a-z0-9\s]/gi, '')}.mp3`
      );

      // Send the audio file to user
      await this.telegram.sendAudio(chatId, result.filePath, `${name} - ${theme}`);

      // Send completion message with Dropbox link
      let completionMessage = `Your LoFi track "${name}" is ready!\n\n`;
      completionMessage += `Saved to Dropbox: ${uploadResult.path}`;

      if (uploadResult.sharedLink) {
        completionMessage += `\n\nDirect link: ${uploadResult.sharedLink}`;
      }

      await ctx.reply(completionMessage);

      // Clean up local file
      try {
        fs.unlinkSync(result.filePath);
        logger.debug('Cleaned up local file', { path: result.filePath });
      } catch (cleanupError) {
        logger.warn('Failed to clean up local file', { error: cleanupError });
      }

      logger.info('Music request completed successfully', {
        name,
        dropboxPath: uploadResult.path,
      });
    } catch (error) {
      logger.error('Failed to process music request', { error, request });

      await ctx.reply(
        `Sorry, there was an error generating your track: ${error}\n\n` +
        `Please try again later or use /help for assistance.`
      );
    }
  }

  async start(): Promise<void> {
    await this.initialize();
    await this.telegram.start();
    logger.info('LoFi Music Bot is running!');
  }
}

// Main entry point
async function main(): Promise<void> {
  try {
    const bot = new LofiMusicBot();
    await bot.start();
  } catch (error) {
    logger.error('Failed to start bot', error);
    process.exit(1);
  }
}

main();
