import { WASocket, proto } from "@whiskeysockets/baileys";
import { config } from "../config";
import { generateReply } from "../ai/gemini";
import { sendWithTyping } from "./sender";
import { clearHistory } from "../db/history";

export async function handleMessage(
  sock: WASocket,
  message: proto.IWebMessageInfo
): Promise<void> {
  try {
    const jid = message.key.remoteJid;
    const isFromMe = message.key.fromMe;

    // ── Guard: ignore messages from self ───────────────
    if (isFromMe) return;

    // ── Guard: ignore if JID is not valid ─────────────────
    if (!jid) return;

    console.log(`📋 Message from JID: ${jid} | fromMe: ${isFromMe}`);

    // WA modern sometime sending messages with format LID (xxxxx@lid) not nomor
    const senderJid =
    message.key.participant || // group sender
    jid;

    // Normalize: take the number from any JID format
    const normalizeJid = (j: string) => j.split("@")[0];
    const senderNumber = normalizeJid(senderJid);

    const isAllowed = config.whatsapp.allowedJids.some(
    (allowedJid) => normalizeJid(allowedJid) === senderNumber
    );

    if (!isAllowed) {
    console.log(`🚫 Ignored message from: ${jid}`);
    return;
    }

    // ── Extract message text ───────────────────────────────────
    const text = extractMessageText(message);

    // Ignore non-text messages (images, stickers, voice notes, etc.)
    if (!text) {
      console.log("⏭️  Skipping non-text message");
      return;
    }

    console.log(`📨 Incoming [${jid}]: "${text}"`);

    if (text.startsWith("!")) {
      await handleCommand(sock, jid, text);
      return;
    }

    // ── Generate & send AI reply ──────────────────────────
    const reply = await generateReply(jid, text);
    await sendWithTyping(sock, jid, reply);

    console.log(`📤 Replied [${jid}]: "${reply}"`);
  } catch (error) {
    console.error("❌ Error handling message:", error);
  }
}

// Extract text from various types of WA messages
function extractMessageText(
  message: proto.IWebMessageInfo
): string | null {
  const msg = message.message;
  if (!msg) return null;

  return (
    // Normal text message
    msg.conversation ||
    // Message with caption / reply / extended
    msg.extendedTextMessage?.text ||
    // Image message with caption
    msg.imageMessage?.caption ||
    // Video message with caption
    msg.videoMessage?.caption ||
    null
  );
}

// Secret command
async function handleCommand(
  sock: WASocket,
  jid: string,
  text: string
): Promise<void> {
  const command = text.toLowerCase().trim();

  if (command === "!reset") {
    // Reset history conversation AI
    clearHistory(jid);
    await sock.sendMessage(jid, {
      text: "🔄 Memory conversation reset!",
    });
    console.log(`🔄 History reset for ${jid}`);
    return;
  }

  if (command === "!ping") {
    await sock.sendMessage(jid, { text: "🏓 pong!" });
    return;
  }

  if (command === "!status") {
    await sock.sendMessage(jid, {
      text: "✅ Bot active!",
    });
    return;
  }
}