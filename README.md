# LoFi Music Generator

A Telegram bot that generates custom LoFi music tracks based on your specifications and saves them to Dropbox.

## Features

- **Telegram Bot Interface**: Request LoFi tracks via Telegram using natural language or step-by-step prompts
- **AI Music Generation**: Supports multiple music generation providers (Suno, Mubert, or custom)
- **Automatic Dropbox Upload**: Generated tracks are automatically saved to your Dropbox
- **Shareable Links**: Get direct links to share your generated tracks

## Prerequisites

- Node.js 18 or higher
- A Telegram Bot Token (from [@BotFather](https://t.me/botfather))
- Dropbox API credentials
- A music generation API key (Suno, Mubert, or custom)

## Setup

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd lofi-music-generator
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your API keys:

```env
# Telegram Bot
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Dropbox
DROPBOX_ACCESS_TOKEN=your_dropbox_token
DROPBOX_FOLDER=/LoFi Music

# Music Generation (choose one provider)
MUSIC_API_PROVIDER=suno
SUNO_API_KEY=your_suno_key
```

### 3. Get API Keys

#### Telegram Bot Token
1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` and follow the prompts
3. Copy the bot token provided

#### Dropbox Access Token
1. Go to [Dropbox Developers](https://www.dropbox.com/developers/apps)
2. Create a new app with "Full Dropbox" access
3. Generate an access token in the app settings

#### Music Generation API

**Option 1: Suno AI** (Recommended)
- Website: [suno.ai](https://suno.ai)
- Create an account and get API access
- Set `MUSIC_API_PROVIDER=suno`

**Option 2: Mubert**
- Website: [mubert.com](https://mubert.com)
- Sign up for API access at [api.mubert.com](https://api.mubert.com)
- Set `MUSIC_API_PROVIDER=mubert`

**Option 3: Custom API**
- Use your own music generation endpoint
- Set `MUSIC_API_PROVIDER=custom` and configure `CUSTOM_MUSIC_API_URL`

### 4. Run the Bot

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

## Usage

### Via Telegram

1. Find your bot on Telegram (by the username you set with BotFather)
2. Send `/start` to see the welcome message
3. Request a track using natural language:

```
Create a lofi track called "Midnight Rain" about rainy nights and coffee that is 3 minutes long
```

Or use the step-by-step flow:

1. Send `/generate`
2. Enter your theme (e.g., "rainy day studying")
3. Enter the track name
4. Enter the duration in minutes

### Commands

- `/start` - Welcome message and instructions
- `/generate` - Start creating a new track
- `/cancel` - Cancel the current generation
- `/help` - Show help message

## Project Structure

```
lofi-music-generator/
├── src/
│   ├── index.ts              # Main entry point
│   ├── config.ts             # Configuration loader
│   ├── services/
│   │   ├── telegram.ts       # Telegram bot service
│   │   ├── music-generator.ts # Music generation service
│   │   └── dropbox.ts        # Dropbox upload service
│   └── utils/
│       └── logger.ts         # Logging utility
├── workflows/                 # N8n workflow exports (for reference)
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## Importing N8n Workflow

If you have an existing N8n workflow, you can place the exported JSON file in the `workflows/` directory for reference. The structure of this application mirrors the N8n workflow:

1. **Trigger**: Telegram message → `src/services/telegram.ts`
2. **Process**: Parse request parameters → `TelegramBot.parseDirectRequest()`
3. **Generate**: Create music → `src/services/music-generator.ts`
4. **Upload**: Save to Dropbox → `src/services/dropbox.ts`
5. **Respond**: Send result to user → `TelegramBot.sendAudio()`

## Extending

### Adding a New Music Provider

1. Create a new class implementing the `MusicProvider` interface in `src/services/music-generator.ts`
2. Add the provider to the `createProvider()` method
3. Add necessary environment variables to `.env.example`

### Customizing the Bot

- Edit `src/services/telegram.ts` to modify bot commands and responses
- Adjust the prompt generation in each music provider's `buildPrompt()` method

## Troubleshooting

### Bot not responding
- Check that `TELEGRAM_BOT_TOKEN` is correct
- Ensure the bot is running (`npm run dev`)

### Music generation fails
- Verify your music API key is valid
- Check the API provider's status page
- Review logs for specific error messages

### Dropbox upload fails
- Ensure `DROPBOX_ACCESS_TOKEN` has not expired
- Verify the token has write permissions
- Check that the folder path is valid

## License

MIT
