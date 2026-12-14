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

class OpenAISummarizer implements Summarizer {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model = "gpt-4o-mini") {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async summarize({ subject, body }: { subject: string; body: string }): Promise<Summary> {
    const text = body.replace(/\s+/g, " ").trim().slice(0, 12000);

    const response = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You summarize tech newsletter emails into a short, skimmable summary (3-5 sentences). " +
            'Respond with strict JSON: {"en": "<English summary>", "hi": "<Hindi summary>"}. ' +
            "The Hindi summary must be a genuine Hindi translation of the same summary, not transliteration.",
        },
        {
          role: "user",
          content: `Subject: ${subject}\n\nBody:\n${text}`,
        },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("OpenAI returned no content");

    const parsed = JSON.parse(raw) as Partial<Summary>;
    if (!parsed.en || !parsed.hi) throw new Error("OpenAI response missing en/hi fields");

    return { en: parsed.en, hi: parsed.hi };
  }
}

let summarizer: Summarizer | undefined;

export function getSummarizer(): Summarizer {
  if (summarizer) return summarizer;

  const provider = process.env.LLM_PROVIDER?.toLowerCase();
  if (provider === "openai" && process.env.LLM_API_KEY) {
    summarizer = new OpenAISummarizer(process.env.LLM_API_KEY, process.env.LLM_MODEL);
  } else {
    summarizer = new StubSummarizer();
  }

  return summarizer;
}
