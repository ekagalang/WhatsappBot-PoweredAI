import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import fs from "fs";
import path from "path";
import pino from "pino";
import { config } from "../config";
import { handleMessage } from "./messageHandler";
import { saveDatabase } from "../db/database";
import qrcode from "qrcode-terminal";

const logger = pino({ level: "silent" });


let sock: ReturnType<typeof makeWASocket> | null = null;

export async function connectToWhatsApp(): Promise<void> {
  const sessionDir = path.resolve(config.whatsapp.sessionDir);

  // makeSure folder session exists
  if (!fs.existsSync(sessionDir)) {
    fs.mkdirSync(sessionDir, { recursive: true });
  }

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const { version } = await fetchLatestBaileysVersion();

  console.log(`🔗 Connecting using WA v${version.join(".")}`);

  sock = makeWASocket({
    version,
    auth: state,
    logger,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false,
  });

  // ── EVENT: Connection Update ─────────────────────────────
  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
     console.log("\n📱 Scan QR code ini dengan WhatsApp kamu:");
     console.log("   (Buka WA → Linked Devices → Link a Device)\n");
     qrcode.generate(qr, { small: true });
    }

    if (connection === "close") {
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(
        `🔴 Connection closed. Status: ${statusCode}. Reconnect: ${shouldReconnect}`
      );

      if (shouldReconnect) {
        // Wait 3 seconds before reconnecting to avoid spam
        console.log("⏳ Reconnecting in 3 seconds...");
        setTimeout(() => connectToWhatsApp(), 3000);
      } else {
        // User logged out
        console.log("🚪 Logged out. Deleting session...");
        fs.rmSync(sessionDir, { recursive: true, force: true });
        process.exit(0);
      }
    }

    if (connection === "open") {
      console.log("✅ WhatsApp connected!");
      console.log(`👁️  Watching messages from:`);
      config.whatsapp.allowedJids.forEach((jid) => console.log(`   • ${jid}`));
    }
  });

  // ── EVENT: Save Credentials ──────────────────────────────
  // called every time there is an update to the session (auto re-auth)
  sock.ev.on("creds.update", saveCreds);

  // ── EVENT: Messages Upsert ───────────────────────────────
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    // only process new messages (not from history sync)
    if (type !== "notify") return;

    for (const message of messages) {
      await handleMessage(sock!, message);
    }
  });
}

// Graceful shutdown — make sure DB is saved before exit
export function setupGracefulShutdown(): void {
  const shutdown = async (signal: string) => {
    console.log(`\n⚠️  Received ${signal}. Saving DB and shutting down...`);
    saveDatabase();
    sock?.end(undefined);
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}