import dotenv from "dotenv";
dotenv.config();

// Helper: take env variable, throw error if not found
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`❌ Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  gemini: {
    apiKey: requireEnv("GEMINI_API_KEY"),
    model: "gemini-2.5-flash", // AI Model
  },

  whatsapp: {
    // Parse number separated by commas, convert all to Baileys JID format
    allowedJids: requireEnv("ALLOWED_PHONE_NUMBERS")
        .split(",")
        .map((num) => `${num.trim()}@s.whatsapp.net`),
    sessionDir: "./data/session",
    },

  ai: {
    // How many recent messages to send to Gemini as context
    historyLimit: parseInt(optionalEnv("HISTORY_LIMIT", "20")),
  },

  reply: {
    // Random delay so the bot doesn't feel like a robot
    minDelay: parseInt(optionalEnv("REPLY_DELAY_MIN", "2000")),
    maxDelay: parseInt(optionalEnv("REPLY_DELAY_MAX", "6000")),
  },

  app: {
    nodeEnv: optionalEnv("NODE_ENV", "production"),
    logLevel: optionalEnv("LOG_LEVEL", "info"),
    dbPath: "./data/chat_history.db",
  },
};

export type Config = typeof config;