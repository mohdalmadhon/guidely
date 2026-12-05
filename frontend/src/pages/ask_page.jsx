import { useEffect, useRef, useState } from "react";
import { askQuestion } from "../api/ask";
import { AnswerPanel } from "../components/answer_panel";
import { LibraryScene } from "../components/library_scene";
import { PromptBox } from "../components/prompt_box";
import "../styles/ask.css";

const MIN_SEARCH_MS = 2600;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function AskPage() {
  const [question, setQuestion] = useState("");
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState("idle");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [citedDoc, setCitedDoc] = useState(null);
  const [bubble, setBubble] = useState("Ask me anything. I know every shelf.");
  const [panelOpen, setPanelOpen] = useState(false);
  const requestId = useRef(0);

  const busy = status === "searching";
  const sceneState = status === "searching" ? "searching" : status === "found" ? "found" : "idle";
  const listening = !busy && status !== "found" && focused && question.trim().length > 0;

  const shownBubble = listening ? "I'm listening…" : bubble;
  const hasResult = status === "found" || status === "empty" || status === "error";

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (event) => {
      if (event.key === "Escape") setPanelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const submit = async (text = question) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setBubble("Write your question on the slip first.");
      return;
    }

    const id = ++requestId.current;
    setAsked(trimmed);
    setResult(null);
    setError("");
    setCitedDoc(null);
    setPanelOpen(false);
    setStatus("searching");
    setBubble("Let me check the shelves…");
    const started = performance.now();

    try {
      const data = await askQuestion(trimmed);
      const wait = MIN_SEARCH_MS - (performance.now() - started);
      if (wait > 0) await sleep(wait);
      if (id !== requestId.current) return;

      if (data.answer && data.sources?.length) {
        const file = data.sources[0].file;
        setResult(data);
        setCitedDoc(file);
        setStatus("found");
        setPanelOpen(true);
        setBubble(`Found it in ${file}.`);
      } else {
        setStatus("empty");
        setPanelOpen(true);
        setBubble("I couldn't find that in any book.");
      }
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err.message);
      setStatus("error");
      setPanelOpen(true);
      setBubble("Hmm, something went wrong.");
    }
  };

  const hidePanel = () => {
    setPanelOpen(false);
    setBubble("Anything else?");
  };

  const togglePanel = () => {
    if (panelOpen) hidePanel();
    else setPanelOpen(true);
  };

  const handleChange = (value) => {
    setQuestion(value);
    if (status === "idle") setBubble("");
  };

  return (
    <main id="ask" className={`ask-page${panelOpen ? " has-panel" : ""}`}>
      <LibraryScene state={sceneState} citedDoc={citedDoc} listening={listening} bubble={shownBubble}>
        <div className="ask-slot ask-slot-prompt">
          <PromptBox
            value={question}
            onChange={handleChange}
            onSubmit={() => submit()}
            onFocusChange={setFocused}
            busy={busy}
          />
        </div>
      </LibraryScene>
      <div className={`ask-drawer${panelOpen ? " is-open" : ""}${hasResult ? "" : " is-empty"}`}>
        <button
          className="ask-drawer-tab"
          type="button"
          onClick={togglePanel}
          aria-controls="ask-sidebar"
          aria-expanded={panelOpen}
        >
          {panelOpen ? "Hide answer" : "Show answer"}
        </button>
        <aside id="ask-sidebar" className="ask-sidebar" aria-label="Answer" inert={!panelOpen}>
          <AnswerPanel
            status={status}
            question={asked}
            result={result}
            error={error}
            onRetry={() => submit(asked)}
            onClose={hidePanel}
          />
        </aside>
      </div>
    </main>
  );
}
