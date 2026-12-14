import OpenAI from "openai";

export interface Summary {
  en: string;
  hi: string;
}

export interface Summarizer {
  summarize(input: { subject: string; body: string }): Promise<Summary>;
}

/**
 * Placeholder summarizer: truncates the source text instead of calling an
 * LLM. Used when no LLM_PROVIDER is configured.
 */
class StubSummarizer implements Summarizer {
  async summarize({ subject, body }: { subject: string; body: string }): Promise<Summary> {
    const snippet = body.replace(/\s+/g, " ").trim().slice(0, 280);
    return {
      en: `[stub summary] ${subject}: ${snippet}`,
      hi: `[स्टब सारांश] ${subject}: ${snippet}`,
    };
  }
}

const SUMMARY_PROMPT =
  "You summarize a tech newsletter email. Ignore boilerplate like 'view this " +
  "email in your browser/HTML client' notices, footers, and unsubscribe text — " +
  "summarize only the actual content. If the email bundles multiple distinct " +
  "news items or headlines (a digest), write one bullet per item in the form " +
  '"- <headline>: <1-2 sentence detail>", one per line — do not blend separate ' +
  "stories into a single vague sentence. If it's about a single topic or story, " +
  'write a short paragraph (3-5 sentences) instead. Respond with strict JSON: ' +
  '{"en": "<English summary>", "hi": "<Hindi summary>"}. The Hindi summary must ' +
  "be a genuine Hindi translation with the same structure (bullets stay bullets), " +
  "not transliteration.";

class OpenAISummarizer implements Summarizer {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new OpenAI({ apiKey });
    this.model = model || "gpt-4o-mini";
  }

  async summarize({ subject, body }: { subject: string; body: string }): Promise<Summary> {
    const text = body.replace(/\s+/g, " ").trim().slice(0, 12000);

    const response = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SUMMARY_PROMPT },
        { role: "user", content: `Subject: ${subject}\n\nBody:\n${text}` },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("OpenAI returned no content");

    const parsed = JSON.parse(raw) as Partial<Summary>;
    if (!parsed.en || !parsed.hi) throw new Error("OpenAI response missing en/hi fields");

    return { en: parsed.en, hi: parsed.hi };
  }
}

/**
 * Local model via Ollama's native /api/chat (not the OpenAI-compat route,
 * so we can pass format: "json" and think: false reliably). Reaches the
 * host's Ollama from inside Docker via host.docker.internal.
 */
class OllamaSummarizer implements Summarizer {
  private baseUrl: string;
  private model: string;

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
  }

  async summarize({ subject, body }: { subject: string; body: string }): Promise<Summary> {
    const text = body.replace(/\s+/g, " ").trim().slice(0, 12000);

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        think: false,
        format: "json",
        messages: [
          { role: "system", content: SUMMARY_PROMPT },
          { role: "user", content: `Subject: ${subject}\n\nBody:\n${text}` },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed (${response.status}): ${await response.text()}`);
    }

    const data = (await response.json()) as { message?: { content?: string } };
    const raw = data.message?.content;
    if (!raw) throw new Error("Ollama returned no content");

    const parsed = JSON.parse(raw) as Partial<Summary>;
    if (!parsed.en || !parsed.hi) throw new Error("Ollama response missing en/hi fields");

    return { en: parsed.en, hi: parsed.hi };
  }
}

let summarizer: Summarizer | undefined;

export function getSummarizer(): Summarizer {
  if (summarizer) return summarizer;

  const provider = process.env.LLM_PROVIDER?.toLowerCase();
  if (provider === "ollama") {
    summarizer = new OllamaSummarizer(
      process.env.OLLAMA_URL || "http://host.docker.internal:11434",
      process.env.LLM_MODEL || "qwen3:8b"
    );
  } else if (provider === "openai" && process.env.LLM_API_KEY) {
    summarizer = new OpenAISummarizer(process.env.LLM_API_KEY, process.env.LLM_MODEL);
  } else {
    summarizer = new StubSummarizer();
  }

  return summarizer;
}
