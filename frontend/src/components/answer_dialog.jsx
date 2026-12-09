import { useEffect, useRef, useState } from "react";
import "../styles/answer_dialog.css";

function answersFrom(result) {
  if (!result) return [];
  if (result.answers?.length) return result.answers;
  const sources = result.sources ?? [];
  return sources.map((source, i) => ({
    file: source.file,
    section: source.section,
    text: i === 0 ? result.answer : source.snippet,
    score: source.score,
  }));
}

function prettyPath(path) {
  return path.split("/").join(" / ");
}

function matchLabel(score) {
  if (score == null) return null;
  return `${Math.round(score * 100)}% match`;
}

export function AnswerDialog({ open, status, question, result, error, onClose, onRetry, onAskAgain }) {
  const dialog = useRef(null);
  const [chosen, setChosen] = useState(0);
  const [showOthers, setShowOthers] = useState(false);

  const answers = answersFrom(result);
  const main = answers[chosen];
  const others = answers.map((answer, i) => ({ answer, i })).filter(({ i }) => i !== chosen);

  useEffect(() => {
    setChosen(0);
    setShowOthers(false);
  }, [result, status]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  const pick = (i) => {
    setChosen(i);
    setShowOthers(false);
    dialog.current?.querySelector(".answer-scroll")?.scrollTo({ top: 0 });
  };

  return (
    <dialog
      ref={dialog}
      className={`answer-dialog is-${status}`}
      aria-labelledby="answer-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="answer-frame">
        <header className="answer-head">
          <p className="answer-kicker">
            {status === "found" && main && `Found in ${prettyPath(main.file)}`}
            {status === "empty" && "Nothing on the shelves"}
            {status === "error" && "The search didn't go through"}
          </p>
          <h2 id="answer-dialog-title">{question}</h2>
          <button type="button" className="answer-close" onClick={onClose} aria-label="Close answer">
            ×
          </button>
        </header>

        <div className="answer-scroll">
          {status === "found" && main && (
            <>
              <section className="answer-main" aria-live="polite">
                <div className="answer-tags">
                  <span className="answer-tag">{main.section}</span>
                  {matchLabel(main.score) && <span className="answer-tag is-soft">{matchLabel(main.score)}</span>}
                  {chosen > 0 && <span className="answer-tag is-soft">Answer {chosen + 1} of {answers.length}</span>}
                </div>
                <p className="answer-text">{main.text}</p>
              </section>

              {others.length > 0 && (
                <section className="answer-others">
                  <button
                    type="button"
                    className="answer-toggle"
                    aria-expanded={showOthers}
                    aria-controls="answer-other-list"
                    onClick={() => {
                      setShowOthers((value) => !value);
                      setTimeout(() => {
                        document.getElementById("answer-other-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }, 0);
                    }}
                  >
                    {showOthers
                      ? "Hide other possible answers"
                      : `View other possible answers (${others.length})`}
                  </button>

                  {showOthers && (
                    <ul id="answer-other-list" className="answer-list">
                      {others.map(({ answer, i }) => (
                        <li key={`${answer.file}-${i}`} className="answer-card">
                          <div className="answer-card-head">
                            <span className="answer-card-file">{prettyPath(answer.file)}</span>
                            <span className="answer-card-section">{answer.section}</span>
                            {matchLabel(answer.score) && <span className="answer-card-score">{matchLabel(answer.score)}</span>}
                          </div>
                          <p className="answer-card-text">{answer.text}</p>
                          <button type="button" className="answer-link" onClick={() => pick(i)}>
                            Show this answer
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </>
          )}

          {status === "empty" && (
            <p className="answer-text">
              None of the documents answers this. Try different words, or ask an admin to add a document that covers it.
            </p>
          )}

          {status === "error" && <p className="answer-text">{error}</p>}
        </div>

        <footer className="answer-foot">
          {result?.latency_ms != null && status === "found" && (
            <span className="answer-time">Found in {(result.latency_ms / 1000).toFixed(2)} s</span>
          )}
          <div className="answer-actions">
            {status === "error" && (
              <button type="button" className="answer-btn is-ghost" onClick={onRetry}>
                Try again
              </button>
            )}
            <button type="button" className="answer-btn" onClick={onAskAgain}>
              Ask another question
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
