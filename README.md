# WA Bot AI

A smart WhatsApp bot powered by **Google Gemini AI** and **Baileys**. This bot acts as an intelligent conversational assistant on WhatsApp, capable of maintaining context across messages and providing natural-sounding responses.

## Features

- 🧠 **Google Gemini Integration**: Uses the `gemini-2.5-flash` model for fast and intelligent text generation.
- 💬 **Context-Aware**: Remembers the last few messages in a conversation to provide contextually relevant responses. Chat history is stored locally using `sql.js` (SQLite).
- 🔒 **Access Control**: Responds only to specific, whitelisted phone numbers for security and privacy.
- ⏱️ **Natural Delays**: Implements randomized delays before sending messages to mimic human typing speed and behavior.
- 📱 **QR Code Authentication**: Easy login via terminal QR code scanning.

## Prerequisites

- **Node.js**: v18 or higher recommended.
- **Google Gemini API Key**: You need an API key from Google AI Studio.
- **WhatsApp Account**: A WhatsApp account to link the bot.

## Setup Instructions

1. **Clone the repository or navigate to the project directory:**
   ```bash
   cd WABOT
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Copy the example environment file to create your own configuration:
   ```bash
   cp .env.example .env
   ```

4. **Edit the `.env` file:**
   Open the `.env` file and fill in your details:
   ```env
   # ── Gemini AI ──────────────────────────────────────────
   GEMINI_API_KEY=your_gemini_api_key_here

   # ── WhatsApp Bot ───────────────────────────────────────
   # Comma-separated list of allowed phone numbers in international format without '+' or spaces.
   # Example: 628123456789,628987654321
   ALLOWED_PHONE_NUMBERS=628xxxxxxxxx

   # ── AI Behavior ────────────────────────────────────────
   # How many recent messages to remember as context
   HISTORY_LIMIT=20

   # Minimum & Maximum delay before bot reply (in milliseconds)
   REPLY_DELAY_MIN=2000
   REPLY_DELAY_MAX=6000

   # ── App ────────────────────────────────────────────────
   NODE_ENV=production
   LOG_LEVEL=info
   ```
   *Note: Ensure the key is `ALLOWED_PHONE_NUMBERS` as expected by the application config.*

## Usage

### Development Mode
To run the bot in development mode with automatic reloading (via `tsx`):
```bash
npm run dev
```

### Production Build
1. Build the TypeScript files into JavaScript:
   ```bash
   npm run build
   ```
2. Start the bot:
   ```bash
   npm start
   ```

### First Time Login
When you run the bot for the first time, it will generate a QR code in your terminal. 
1. Open WhatsApp on your phone.
2. Go to **Linked Devices** -> **Link a Device**.
3. Scan the QR code displayed in the terminal.

Once linked, the bot will save its session in the `./data/session` folder and will automatically reconnect on future startups.

## Project Structure

- `src/index.ts`: The main entry point of the application.
- `src/bot/connection.ts`: Manages the WhatsApp Web (Baileys) connection and session.
- `src/bot/messageHandler.ts`: Handles incoming messages and triggers AI generation.
- `src/ai/gemini.ts`: Contains the logic to interact with the Google Gemini API.
- `src/db/database.ts` & `history.ts`: Manages the SQLite database for storing conversational context.
- `src/config/index.ts`: Centralized configuration loading and validation.
- `data/`: Directory where the SQLite database (`chat_history.db`) and WhatsApp session files are stored.
