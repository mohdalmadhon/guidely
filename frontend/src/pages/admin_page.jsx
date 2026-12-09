import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  listDocuments,
  reindex,
  removeDocument,
  saveDocument,
  uploadDocuments,
} from "../api/documents";
import { useConfirm } from "../components/confirm_dialog";
import "../styles/admin.css";

const BANDS = ["#7a2e36", "#3a4a72", "#3a5a48", "#94703a", "#563a72", "#6a5a46", "#2f5a5a", "#8a4a2a"];

function bandFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return BANDS[hash % BANDS.length];
}

function formatSize(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function formatDate(iso) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function AdminPage() {
  const [docs, setDocs] = useState([]);
  const [confirm, confirmDialog] = useConfirm();
  const [filter, setFilter] = useState("");
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [lastIndex, setLastIndex] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);
  const dialog = useRef(null);
  const toastTimer = useRef(null);

  const refresh = async () => {
    try {
      setDocs(await listDocuments());
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  useEffect(() => {
    refresh();
    return () => clearTimeout(toastTimer.current);
  }, []);

  const showToast = (message, kind = "info", action = null) => {
    clearTimeout(toastTimer.current);
    setToast({ message, kind, action });
    toastTimer.current = setTimeout(() => setToast(null), action ? 7000 : 5000);
  };

  const addFiles = (fileList) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    setChosen((current) => {
      const names = new Set(files.map((file) => file.name));
      return [...current.filter((file) => !names.has(file.name)), ...files];
    });
  };

  const removeChosen = (name) => {
    setChosen((current) => current.filter((file) => file.name !== name));
  };

  const remove = async (name) => {
    const sure = await confirm({
      title: `Remove ${name}?`,
      message: "The file is deleted from the server. This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!sure) return;
    const removed = await removeDocument(name);
    if (removed) {
      setDocs((current) => current.filter((doc) => doc.name !== name));
      showToast(`Removed ${name}.`);
    } else {
      showToast(`Couldn't remove ${name}. Try again.`, "error");
    }
  };

  const submitFiles = async (event) => {
    event.preventDefault();
    if (!chosen.length) return;
    setUploading(true);
    try {
      const { added } = await uploadDocuments(chosen);
      await refresh();
      setChosen([]);
      showToast(`Added ${added.join(", ")}. Answers can use them now.`);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const openEditor = async (name) => {
    try {
      const doc = await getDocument(name);
      setEditing(doc);
      setDraft(doc.content);
      dialog.current?.showModal();
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const closeEditor = () => {
    dialog.current?.close();
    setEditing(null);
  };

  const saveEdits = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await saveDocument(editing.name, draft);
      await refresh();
      showToast(`Saved ${editing.name}. Answers use the new text now.`);
      closeEditor();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };


  const runReindex = async () => {
    setIndexing(true);
    try {
      const report = await reindex();
      setLastIndex(report.at);
      await refresh();
      showToast(`Re-indexed ${report.files} documents into ${report.chunks} chunks in ${report.seconds.toFixed(1)} s.`);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setIndexing(false);
    }
  };

  const shown = docs.filter((d) => d.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const pending = docs.filter((d) => !d.indexed).length;
  const sections = docs.reduce((sum, d) => sum + d.sections, 0);

  return (
    <main id="admin" className="admin-page">
      <div className="admin-inner">
        <header className="admin-head">
          <div>
            <h1>The shelves</h1>
            <p className="admin-ledger">
              {docs.length} {docs.length === 1 ? "document" : "documents"}, {sections} sections.{" "}
              {pending > 0
                ? `${pending} waiting to be re-indexed.`
                : `Everything is indexed${lastIndex ? `, last at ${formatDate(lastIndex)}` : ""}.`}
            </p>
          </div>
          <div className="admin-actions">
            <button className="admin-btn admin-btn-ghost" type="button" onClick={() => fileInput.current?.click()}>
              Add documents
            </button>
            <button className="admin-btn" type="button" onClick={runReindex} disabled={indexing || docs.length === 0}>
              {indexing ? "Re-indexing…" : pending > 0 ? `Re-index (${pending})` : "Re-index"}
            </button>
            <input
              ref={fileInput}
              className="admin-hidden"
              type="file"
              accept=".txt,.md"
              multiple
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        </header>

        <form className="admin-intake" onSubmit={submitFiles} aria-labelledby="admin-intake-title">
          <h2 id="admin-intake-title">New documents</h2>
          <div
            className={`admin-drop ${dragging ? "is-over" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              addFiles(event.dataTransfer.files);
            }}
          >
            <div className="admin-slot" aria-hidden="true" />
            <p>
              Drop .txt or .md files here, or{" "}
              <button type="button" className="admin-link" onClick={() => fileInput.current?.click()}>
                choose files
              </button>
              . Nothing is added until you submit.
            </p>
          </div>

          {chosen.length > 0 && (
            <ul className="admin-pending" aria-label="Files waiting to be added">
              {chosen.map((file) => (
                <li key={file.name}>
                  <span className="admin-pending-name">{file.name}</span>
                  <span className="admin-pending-size">{formatSize(file.size)}</span>
                  <button
                    type="button"
                    className="admin-pending-remove"
                    onClick={() => removeChosen(file.name)}
                    aria-label={`Take ${file.name} out`}
                    disabled={uploading}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

          <footer className="admin-intake-foot">
            <p>
              {chosen.length === 0
                ? "No files chosen yet."
                : `${chosen.length} ${chosen.length === 1 ? "file" : "files"} ready.`}
            </p>
            <div>
              {chosen.length > 0 && (
                <button
                  className="admin-btn admin-btn-ghost"
                  type="button"
                  onClick={() => setChosen([])}
                  disabled={uploading}
                >
                  Clear
                </button>
              )}
              <button className="admin-btn" type="submit" disabled={uploading || chosen.length === 0}>
                {uploading
                  ? "Adding…"
                  : chosen.length > 1
                    ? `Submit ${chosen.length} documents`
                    : "Submit"}
              </button>
            </div>
          </footer>
        </form>

        <div className="admin-filter">
          <label htmlFor="admin-search">Find a document</label>
          <input
            id="admin-search"
            type="search"
            value={filter}
            placeholder="policy"
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>

        {docs.length === 0 ? (
          <p className="admin-empty">The shelves are empty. Add your first document above.</p>
        ) : shown.length === 0 ? (
          <p className="admin-empty">No document matches “{filter}”.</p>
        ) : (
          <ul className="admin-list">
            {shown.map((doc) => (
              <li key={doc.name} className="admin-doc" style={{ "--band": bandFor(doc.name) }}>
                <span className="admin-spine" aria-hidden="true" />
                <div className="admin-doc-text">
                  <p className="admin-doc-name">{doc.name}</p>
                  <p className="admin-doc-meta">
                    {doc.sections} sections, {formatSize(doc.size)}, edited {formatDate(doc.updatedAt)}
                  </p>
                </div>
                
                <div className="admin-doc-actions">
                  <button
                    className="admin-btn admin-btn-small admin-btn-danger"
                    type="button"
                    onClick={() => remove(doc.name)}
                    aria-label={`Remove ${doc.name}`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dialog ref={dialog} className="admin-dialog" onClose={() => setEditing(null)} aria-labelledby="admin-edit-title">
        {editing && (
          <form className="admin-editor" onSubmit={saveEdits}>
            <header>
              <h2 id="admin-edit-title">Editing {editing.name}</h2>
              <p>Start each section with a line beginning “## ” so answers can cite it.</p>
            </header>
            <label className="admin-hidden" htmlFor="admin-edit-text">Document text</label>
            <textarea id="admin-edit-text" value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck />
            <footer>
              <button className="admin-btn admin-btn-ghost" type="button" onClick={closeEditor}>
                Cancel
              </button>
              <button className="admin-btn" type="submit" disabled={saving || draft === editing.content}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </footer>
          </form>
        )}
      </dialog>

      {confirmDialog}

      {toast && (
        <div className={`admin-toast ${toast.kind === "error" ? "is-error" : ""}`} role={toast.kind === "error" ? "alert" : "status"}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                const run = toast.action.run;
                setToast(null);
                run();
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
