export function PromptBox({ value, onChange, onSubmit, onFocusChange, busy, note = "", onReopen }) {
  const submit = (event) => {
    event.preventDefault();
    if (!busy) onSubmit();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) submit(event);
  };

  return (
    <form className={`ask-prompt ${busy ? "is-busy" : ""}`} onSubmit={submit}>
      <div className="ask-prompt-head">
        <label htmlFor="ask-question">Ask the librarian</label>
        {note && <span className="ask-note">{note}</span>}
      </div>
      <textarea
        id="ask-question"
        rows={2}
        maxLength={500}
        value={value}
        disabled={busy}
        placeholder="How many days of annual leave do I get?"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
      />
      <div className="ask-progress" aria-hidden={!busy}>
        <span />
      </div>
      <div className="ask-prompt-foot">
        <span className="ask-hint" role="status">
          {busy ? "Searching the shelves…" : "Press Enter to ask. Shift+Enter adds a new line."}
        </span>
        {onReopen && !busy && (
          <button type="button" className="ask-reopen" onClick={onReopen}>
            Show last answer
          </button>
        )}
        <button className="ask-btn" type="submit" disabled={busy || !value.trim()}>
          {busy ? "Searching…" : "Ask"}
        </button>
      </div>
    </form>
  );
}
