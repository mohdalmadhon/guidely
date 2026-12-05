const TIMEOUT_MS = 20000;

export class AskError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function askQuestion(question) {
  if (new URLSearchParams(window.location.search).has("demo")) {
    return demoAnswer(question);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, k: 3 }),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      if ([502, 503, 504].includes(response.status) && typeof body.detail !== "string") {
        throw new AskError("Can't reach the backend. Check that FastAPI is running on port 8000.", response.status);
      }
      const detail = typeof body.detail === "string" ? body.detail : `The server answered with status ${response.status}.`;
      throw new AskError(detail, response.status);
    }
    return body;
  } catch (error) {
    if (error instanceof AskError) throw error;
    if (error.name === "AbortError") {
      throw new AskError("The librarian took too long to answer. Try again in a moment.", 504);
    }
    throw new AskError("Can't reach the backend. Check that FastAPI is running on port 8000.");
  } finally {
    clearTimeout(timer);
  }
}
