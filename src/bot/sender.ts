import { WASocket } from "@whiskeysockets/baileys";
import { config } from "../config";

// Random delay between min and max (in ms)
function randomDelay(min: number, max: number): Promise<void> {
  const ms = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Calculate estimated "typing time" based on message length
// Simulate human typing speed ~40-60 WPM
function estimateTypingDuration(text: string): number {
  const wordsPerMinute = 50;
  const wordCount = text.split(" ").length;
  const typingMs = (wordCount / wordsPerMinute) * 60 * 1000;

  // Clamp between 1.5 seconds and 5 seconds
  return Math.min(Math.max(typingMs, 1500), 5000);
}

export async function sendWithTyping(
  sock: WASocket,
  jid: string,
  text: string
): Promise<void> {
  // 1. Wait a bit before starting to "type" — so it doesn't appear immediately
  await randomDelay(config.reply.minDelay, config.reply.maxDelay);

  // 2. Send "composing" status (indicating that you're typing...)
  await sock.sendPresenceUpdate("composing", jid);

  // 3. Simulate typing duration based on message length
  const typingDuration = estimateTypingDuration(text);
  await new Promise((resolve) => setTimeout(resolve, typingDuration));

  // 4. Send message
  await sock.sendMessage(jid, { text });

  // 5. Return to "paused" status after sending
  await sock.sendPresenceUpdate("paused", jid);
}