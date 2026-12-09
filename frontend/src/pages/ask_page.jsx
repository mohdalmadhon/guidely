import { useEffect, useRef, useState } from "react";
import { askQuestion } from "../api/ask";
import { listDocuments } from "../api/documents";
import { AnswerDialog } from "../components/answer_dialog";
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
  const [lastOutcome, setLastOutcome] = useState(null);
  const [shelfCount, setShelfCount] = useState(null);
  const requestId = useRef(0);

  useEffect(() => {
    listDocuments()
      .then((docs) => setShelfCount(docs.length))
      .catch(() => setShelfCount(null));
  }, []);

  const busy = status === "searching";
  const sceneState = status === "searching" ? "searching" : status === "found" ? "found" : "idle";
  const listening = !busy && status !== "found" && focused && question.trim().length > 0;

  const shownBubble = listening ? "I'm listening…" : bubble;

  const submit = async (text = question) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setBubble("Write your question on the slip first.");
      return;
    }

    const id = ++requestId.current;
    setAsked(trimmed);
    setResult(null);
    setLastOutcome(null);
    setError("");
    setCitedDoc(null);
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
        setLastOutcome("found");
        setBubble(`Found it in ${file.split("/").pop()}.`);
      } else {
        setStatus("empty");
        setLastOutcome("empty");
        setBubble("I couldn't find that in any book.");
      }
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err.message);
      setStatus("error");
      setBubble("Hmm, something went wrong.");
    }
  };

  const close = () => {
    setStatus("idle");
    setCitedDoc(null);
    setBubble("Anything else?");
  };

  const reopen = () => {
    if (lastOutcome === "found" && result?.sources?.length) setCitedDoc(result.sources[0].file);
    setStatus(lastOutcome);
  };

  const askAgain = () => {
    close();
    setQuestion("");
    setTimeout(() => document.getElementById("ask-question")?.focus(), 0);
  };

  const handleChange = (value) => {
    setQuestion(value);
    if (status === "idle") setBubble("");
  };

  return (
    <main id="ask" className="ask-page">
      <LibraryScene state={sceneState} citedDoc={citedDoc} listening={listening} bubble={shownBubble}>
        <div className="ask-slot ask-slot-prompt">
          <PromptBox
            value={question}
            onChange={handleChange}
            onSubmit={() => submit()}
            onFocusChange={setFocused}
            busy={busy}
            note={shelfCount === null ? "" : `${shelfCount} ${shelfCount === 1 ? "document" : "documents"} on the shelves`}
            onReopen={status === "idle" && lastOutcome ? reopen : undefined}
          />
        </div>
      </LibraryScene>
      <AnswerDialog
        open={status === "found" || status === "empty" || status === "error"}
        status={status}
        question={asked}
        result={result}
        error={error}
        onClose={close}
        onRetry={() => submit(asked)}
        onAskAgain={askAgain}
      />
    </main>
  );
}
