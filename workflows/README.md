# N8n Workflow Exports

Place your exported N8n workflow JSON files in this directory for reference.

## How to Export from N8n

1. Open your N8n instance
2. Go to your LoFi Music Generator workflow
3. Click the three dots menu (⋮) in the top right
4. Select "Download"
5. Save the JSON file in this directory

## File Naming Convention

Use descriptive names like:
- `lofi-generator-v1.json`
- `telegram-music-bot.json`

## Using the Export

The exported workflow can be used as a reference to understand:
- API endpoints and authentication methods
- Data transformation logic
- Error handling patterns
- Node connections and flow

Compare the N8n nodes to the corresponding TypeScript services:

| N8n Node | TypeScript Service |
|----------|-------------------|
| Telegram Trigger | `src/services/telegram.ts` |
| HTTP Request (Music API) | `src/services/music-generator.ts` |
| Dropbox Upload | `src/services/dropbox.ts` |
