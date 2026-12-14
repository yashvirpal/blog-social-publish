export interface Summary {
  en: string;
  hi: string;
}

export interface Summarizer {
  summarize(input: { subject: string; body: string }): Promise<Summary>;
}

/**
 * Placeholder summarizer: truncates the source text instead of calling an
 * LLM. Swapped out once a provider (Anthropic/OpenAI/etc.) is chosen —
 * nothing else in the pipeline needs to change, it only depends on this
 * interface.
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

let summarizer: Summarizer | undefined;

export function getSummarizer(): Summarizer {
  if (!summarizer) {
    summarizer = new StubSummarizer();
  }
  return summarizer;
}
