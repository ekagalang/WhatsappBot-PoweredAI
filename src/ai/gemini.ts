import { GoogleGenerativeAI, ChatSession } from "@google/generative-ai";
import { config } from "../config";
import { SYSTEM_PROMPT } from "./prompt";
import { getRecentHistory, saveMessage, GeminiMessage } from "../db/history";

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

// Cache active chat sessions per JID
// This is to avoid rebuilding the history for each message
const activeSessions = new Map<string, ChatSession>();

function getModel() {
  return genAI.getGenerativeModel({
    model: config.gemini.model,
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
      // more creative so it doesn't feel too rigid
      temperature: 0.9,
      topP: 0.95,
      // Limit response length — WA is not a novel
      maxOutputTokens: 300,
    },
  });
}

// make or get the session for a specific JID
async function getOrCreateSession(jid: string): Promise<ChatSession> {
  // Kalau session sudah ada di cache, langsung pakai
  if (activeSessions.has(jid)) {
    return activeSessions.get(jid)!;
  }

  // Load history from database as first context
  const history: GeminiMessage[] = getRecentHistory(
    jid,
    config.ai.historyLimit
  );

  const model = getModel();
  const session = model.startChat({
    history: history,
  });

  activeSessions.set(jid, session);
  console.log(
    `💬 New session created for ${jid} with ${history.length} messages history`
  );

  return session;
}

// Generate reply from Gemini
export async function generateReply(
  jid: string,
  incomingMessage: string
): Promise<string> {
  try {
    const session = await getOrCreateSession(jid);

    // Send message to Gemini
    const result = await session.sendMessage(incomingMessage);
    const reply = result.response.text().trim();

    // Save both sides to database
    saveMessage(jid, "user", incomingMessage);
    saveMessage(jid, "model", reply);

    return reply;
  } catch (error: any) {
    // If session error (example context too long), reset and try again
    if (
      error?.message?.includes("context") ||
      error?.message?.includes("token")
    ) {
      console.warn(`⚠️  Session context overflow for ${jid}, resetting...`);
      activeSessions.delete(jid);
      return generateReply(jid, incomingMessage);
    }

    console.error("❌ Gemini error:", error?.message ?? error);
    throw error;
  }
}

// Reset session in-memory (didnt delete DB history)
// useful if you want to "refresh" the AI context
export function resetSession(jid: string): void {
  activeSessions.delete(jid);
  console.log(`🔄 Session reset for ${jid}`);
}