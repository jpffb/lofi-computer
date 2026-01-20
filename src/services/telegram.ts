import { Telegraf, Context } from 'telegraf';
import { Message, Update } from 'telegraf/types';
import { config } from '../config';
import { logger } from '../utils/logger';

export interface MusicRequest {
  chatId: number;
  userId: number;
  username?: string;
  theme: string;
  name: string;
  length: number; // in seconds
}

type MessageHandler = (request: MusicRequest, ctx: Context) => Promise<void>;

export class TelegramBot {
  private bot: Telegraf;
  private messageHandler?: MessageHandler;
  private userSessions: Map<number, Partial<MusicRequest>> = new Map();

  constructor() {
    this.bot = new Telegraf(config.telegram.botToken);
    this.setupCommands();
    this.setupMessageHandlers();
  }

  private setupCommands(): void {
    this.bot.command('start', (ctx) => {
      ctx.reply(
        'Welcome to the LoFi Music Generator!\n\n' +
        'Use /generate to create a new LoFi track.\n' +
        'Or simply send me a message with your request in this format:\n\n' +
        '"Create a lofi track called [name] about [theme] that is [length] minutes long"\n\n' +
        'Example: "Create a lofi track called Midnight Rain about rainy nights and coffee that is 3 minutes long"'
      );
    });

    this.bot.command('generate', (ctx) => {
      const userId = ctx.from?.id;
      if (!userId) return;

      this.userSessions.set(userId, {
        chatId: ctx.chat.id,
        userId: userId,
        username: ctx.from?.username,
      });

      ctx.reply(
        'Let\'s create your LoFi track!\n\n' +
        'What theme would you like? (e.g., "rainy day", "late night coding", "cozy cafe")'
      );
    });

    this.bot.command('cancel', (ctx) => {
      const userId = ctx.from?.id;
      if (userId) {
        this.userSessions.delete(userId);
      }
      ctx.reply('Generation cancelled. Use /generate to start again.');
    });

    this.bot.command('help', (ctx) => {
      ctx.reply(
        'LoFi Music Generator Commands:\n\n' +
        '/start - Welcome message\n' +
        '/generate - Start creating a new track\n' +
        '/cancel - Cancel current generation\n' +
        '/help - Show this help message\n\n' +
        'You can also send a direct request like:\n' +
        '"Create a lofi track called [name] about [theme] that is [length] minutes long"'
      );
    });
  }

  private setupMessageHandlers(): void {
    this.bot.on('text', async (ctx) => {
      const userId = ctx.from?.id;
      const text = ctx.message.text;

      if (!userId) return;

      // Check for direct request format
      const directRequest = this.parseDirectRequest(text);
      if (directRequest) {
        const request: MusicRequest = {
          chatId: ctx.chat.id,
          userId: userId,
          username: ctx.from?.username,
          ...directRequest,
        };

        if (this.messageHandler) {
          await this.messageHandler(request, ctx);
        }
        return;
      }

      // Handle step-by-step generation
      const session = this.userSessions.get(userId);
      if (!session) {
        ctx.reply(
          'I didn\'t understand that. Use /generate to start creating a track, or send a direct request like:\n' +
          '"Create a lofi track called Midnight Rain about rainy nights that is 3 minutes long"'
        );
        return;
      }

      if (!session.theme) {
        session.theme = text;
        ctx.reply('Great theme! Now, what would you like to name this track?');
      } else if (!session.name) {
        session.name = text;
        ctx.reply('Perfect! How long should the track be? (in minutes, e.g., "3" for 3 minutes)');
      } else if (!session.length) {
        const minutes = parseFloat(text);
        if (isNaN(minutes) || minutes <= 0 || minutes > 10) {
          ctx.reply('Please enter a valid length between 1 and 10 minutes.');
          return;
        }
        session.length = Math.round(minutes * 60); // Convert to seconds

        const request = session as MusicRequest;
        this.userSessions.delete(userId);

        if (this.messageHandler) {
          await this.messageHandler(request, ctx);
        }
      }
    });
  }

  private parseDirectRequest(text: string): { theme: string; name: string; length: number } | null {
    // Pattern: "Create a lofi track called [name] about [theme] that is [length] minutes long"
    const pattern = /create\s+(?:a\s+)?(?:lofi|lo-fi|lo fi)\s+(?:track|song|music)\s+called\s+["""]?([^"""]+)["""]?\s+about\s+([^"]+?)\s+(?:that\s+is\s+)?(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\s*(?:long)?/i;

    const match = text.match(pattern);
    if (match) {
      return {
        name: match[1].trim(),
        theme: match[2].trim(),
        length: Math.round(parseFloat(match[3]) * 60),
      };
    }

    // Alternative simpler patterns
    const simplePattern = /(?:theme|about)[:\s]+([^,]+),?\s*(?:name|called)[:\s]+([^,]+),?\s*(?:length|duration)[:\s]+(\d+(?:\.\d+)?)/i;
    const simpleMatch = text.match(simplePattern);
    if (simpleMatch) {
      return {
        theme: simpleMatch[1].trim(),
        name: simpleMatch[2].trim(),
        length: Math.round(parseFloat(simpleMatch[3]) * 60),
      };
    }

    return null;
  }

  onMusicRequest(handler: MessageHandler): void {
    this.messageHandler = handler;
  }

  async sendMessage(chatId: number, message: string): Promise<void> {
    await this.bot.telegram.sendMessage(chatId, message);
  }

  async sendAudio(chatId: number, audioPath: string, caption?: string): Promise<void> {
    await this.bot.telegram.sendAudio(chatId, { source: audioPath }, { caption });
  }

  async start(): Promise<void> {
    logger.info('Starting Telegram bot...');
    await this.bot.launch();
    logger.info('Telegram bot started successfully');

    // Graceful shutdown
    process.once('SIGINT', () => this.bot.stop('SIGINT'));
    process.once('SIGTERM', () => this.bot.stop('SIGTERM'));
  }

  async stop(): Promise<void> {
    this.bot.stop();
    logger.info('Telegram bot stopped');
  }
}
