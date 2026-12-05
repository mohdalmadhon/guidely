export function PromptBox({ value, onChange, onSubmit, onFocusChange, busy }) {
  const submit = (event) => {
    event.preventDefault();
    if (!busy) onSubmit();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) submit(event);
  };

  return (
    <form className="ask-prompt" onSubmit={submit}>
      <label htmlFor="ask-question">Ask the librarian</label>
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
      <button className="ask-btn" type="submit" disabled={busy}>
        {busy ? "Searching…" : "Ask"}
      </button>
    </form>
  );
}
