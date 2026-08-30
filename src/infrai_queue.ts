const BASE_URL = "https://api.infrai.cc";

type InfraiEnvelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; hint?: string };
  metadata?: unknown;
};

export class InfraiError extends Error {
  code: string;
  status: number;
  details: InfraiEnvelope<unknown>["error"];

  constructor(code: string, status: number, details: InfraiEnvelope<unknown>["error"]) {
    super(details?.message ?? details?.hint ?? code);
    this.name = "InfraiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function retryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
    const dateDelay = Date.parse(retryAfter) - Date.now();
    if (Number.isFinite(dateDelay)) return Math.max(0, dateDelay);
  }
  return 250 * 2 ** attempt;
}

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function publishQueueMessage(payload: unknown, idempotencyKey: string): Promise<unknown> {
  const apiKey = process.env.INFRAI_API_KEY;
  if (!apiKey) throw new Error("Set INFRAI_API_KEY before publishing");

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(`${BASE_URL}/v1/queue/publish`, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiKey}`,
        "content-type": "application/json",
        "idempotency-key": idempotencyKey
      },
      body: JSON.stringify({ queue: "course-deadlines", payload })
    });

    let envelope: InfraiEnvelope<unknown>;
    try {
      envelope = await response.json() as InfraiEnvelope<unknown>;
    } catch (cause) {
      throw new Error(`Infrai returned an unreadable response with HTTP ${response.status}`, { cause });
    }

    if (!envelope.ok) {
      if (response.status === 429 && attempt < 3) {
        await sleep(retryDelay(response, attempt));
        continue;
      }
      const details = envelope.error;
      throw new InfraiError(details?.code ?? "INFRAI_REQUEST_REJECTED", response.status, details);
    }

    if (response.status >= 500) {
      throw new Error(`Infrai transport response was HTTP ${response.status}`);
    }
    return envelope.data;
  }

  throw new Error("Publish retry budget exhausted");
}
