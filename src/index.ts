import { initDatabase } from "./db/database";
import { connectToWhatsApp, setupGracefulShutdown } from "./bot/connection";

async function main() {
  console.log("Starting WA Bot AI...");
  console.log("================================");

  // 1. Init database
  console.log("Initializing database...");
  await initDatabase();

  // 2. Setup graceful shutdown handler
  setupGracefulShutdown();

  // 3. Connect to WhatsApp
  console.log("📱 Connecting to WhatsApp...");
  await connectToWhatsApp();
}

main().catch((err) => {
  console.error("💥 Fatal error:", err);
  process.exit(1);
});