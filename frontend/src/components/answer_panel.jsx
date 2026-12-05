const BANDS = {
  "policy.txt": "#7a2e36",
  "security-policy.txt": "#3a4a72",
  "guide.txt": "#3a5a48",
  "faq.txt": "#94703a",
  "troubleshooting.txt": "#563a72",
  "support-runbook.txt": "#6a5a46",
};

function withCitations(text, count) {
  const parts = text.split(/(\s*\[\d+\])/g);
  return parts.map((part, i) => {
    const match = part.match(/\[(\d+)\]/);
    if (!match) return part;
    const n = Number(match[1]);
    if (n < 1 || n > count) return part;
    return (
      <sup key={i}>
        <a href={`#ask-src-${n}`} aria-label={`Source ${n}`}>{n}</a>
      </sup>
    );
  });
}

export function AnswerPanel({ status, question, result, error, onRetry, onClose }) {
  if (status === "error") {
    return (
      <section className="ask-panel ask-notice" role="alert">
        <h2>The search didn't go through</h2>
        <p>{error}</p>
        <div className="ask-panel-actions">
          <button className="ask-btn" type="button" onClick={onRetry}>Try again</button>
          <button className="ask-ghost" type="button" onClick={onClose}>Close</button>
        </div>
      </section>
    );
  }

  if (status === "empty") {
    return (
      <section className="ask-panel" aria-live="polite">
        <header className="ask-panel-head">
          <p className="ask-meta">No matching pages</p>
          <h2>{question}</h2>
        </header>
        <div className="ask-panel-body">
          <p className="ask-answer">
            None of the documents on the shelves answers this. Try different words, or ask an admin to add a document that covers it.
          </p>
          <button className="ask-ghost" type="button" onClick={onClose}>Close</button>
        </div>
      </section>
    );
  }

  if (status !== "found" || !result) return null;

  const sources = result.sources ?? [];

  return (
    <section className="ask-panel" aria-live="polite" aria-labelledby="ask-answer-title">
      <header className="ask-panel-head">
        <p className="ask-meta">
          {result.latency_ms != null && <span>Answered in {(result.latency_ms / 1000).toFixed(2)} s</span>}
          <span>{sources.length} {sources.length === 1 ? "source" : "sources"}</span>
        </p>
        <h2 id="ask-answer-title">{question}</h2>
        <button className="ask-close" type="button" onClick={onClose} aria-label="Close answer">×</button>
      </header>
      <div className="ask-panel-body">
        <p className="ask-answer">{withCitations(result.answer, sources.length)}</p>
        {sources.length > 0 && (
          <>
            <h3>Pulled from the shelves</h3>
            <ol className="ask-sources">
              {sources.map((source, i) => (
                <li
                  key={`${source.file}-${i}`}
                  id={`ask-src-${i + 1}`}
                  className="ask-source"
                  style={{ "--band": BANDS[source.file] ?? "#6a5a46" }}
                >
                  <span className="ask-band">{i + 1}</span>
                  <div>
                    <p className="ask-src-file">{source.file}</p>
                    <p className="ask-src-section">{source.section || "Untitled section"}</p>
                    {source.snippet && <p className="ask-src-snippet">“{source.snippet}”</p>}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
