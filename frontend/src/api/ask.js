const TIMEOUT_MS = 20000;
const MIN_SCORE = 0.3;

export class AskError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

const DEMO_ANSWERS = [
  {
    keywords: ["leave", "vacation", "holiday", "days off"],
    answer: "Full-time employees get 25 working days of paid annual leave per calendar year, plus public holidays [1]. You can carry up to 5 unused days into the next year, but they must be used by 31 March [1]. Book leave in Fennec Hub under Time Off, at least 2 weeks ahead for 3 or more days in a row [2].",
    sources: [
      { file: "policy.txt", section: "Annual leave", snippet: "Full-time employees get 25 working days of paid annual leave per calendar year, plus public holidays.", score: 0.81 },
      { file: "policy.txt", section: "How to request time off", snippet: "Open Fennec Hub and go to Time Off > New request.", score: 0.62 },
      { file: "guide.txt", section: "Probation and check-ins", snippet: "You build up annual leave from your first day and can take it during probation.", score: 0.47 },
    ],
  },
  {
    keywords: ["laptop", "stolen", "lost"],
    answer: "Report it to IT within 1 hour of noticing it is missing, in #it-help or on the 24/7 hotline +1-555-0100 [1]. IT will lock and wipe it remotely. Change your SSO password from another device, and if it was stolen, send IT the police reference number within 48 hours [1].",
    sources: [
      { file: "security-policy.txt", section: "Lost or stolen devices", snippet: "Report a lost or stolen laptop, phone or security key to IT within 1 hour of noticing it is missing.", score: 0.79 },
      { file: "security-policy.txt", section: "Working outside the office", snippet: "Never leave your laptop unattended in a car or a public place.", score: 0.51 },
    ],
  },
  {
    keywords: ["refund", "cancel"],
    answer: "If you cancel within 14 days of buying or renewing an annual plan, you get a full refund [1]. After 14 days there are no refunds, but you keep access until the end of your annual term [1].",
    sources: [
      { file: "faq.txt", section: "Refunds", snippet: "Yes, if you cancel within 14 days of buying or renewing an annual plan, we refund the full amount.", score: 0.84 },
    ],
  },
];

function demoAnswer(question) {
  const q = question.toLowerCase();
  const match = DEMO_ANSWERS.find((entry) => entry.keywords.some((word) => q.includes(word)));
  const latency_ms = Math.round(500 + Math.random() * 700);
  return new Promise((resolve) => {
    setTimeout(() => resolve(match ? { ...match, latency_ms } : { answer: null, sources: [], latency_ms }), 1500);
  });
}

function sectionOf(result) {
  const heading = result.text.split(/\r?\n/).find((line) => /^#{1,6}\s/.test(line.trim()));
  return heading ? heading.trim().replace(/^#{1,6}\s+/, "") : `Part ${result.chunk_index + 1}`;
}

function cleanText(text) {
  return text.replace(/^\s*#{1,6}\s+.*$/m, "").trim() || text.trim();
}

function toAnswer(results, latency_ms) {
  const answers = results
    .filter((result) => result.score >= MIN_SCORE)
    .map((result) => ({
      file: result.source,
      section: sectionOf(result),
      text: cleanText(result.text),
      snippet: result.text.replace(/^#{1,6}\s+/gm, "").replace(/\s+/g, " ").trim().slice(0, 220),
      score: Math.round(result.score * 1000) / 1000,
    }));
  if (!answers.length) return { answer: null, sources: [], answers: [], latency_ms };
  return { answer: answers[0].text, sources: answers, answers, latency_ms };
}

export async function askQuestion(question) {
  if (new URLSearchParams(window.location.search).has("demo")) {
    return demoAnswer(question);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const started = performance.now();
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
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
    return toAnswer(body.results ?? [], Math.round(performance.now() - started));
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
