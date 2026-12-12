import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { logout } from "../api/auth";
import {
  createFolder,
  deleteFolder,
  getDocument,
  listLibrary,
  reindex,
  removeDocument,
  saveDocument,
  uploadDocuments,
} from "../api/documents";
import { useConfirm } from "../components/confirm_dialog";
import { PixelBook } from "../components/pixel_book";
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

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function typeOf(name) {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toUpperCase() : "FILE";
}

function parentOf(path) {
  const cut = path.lastIndexOf("/");
  return cut >= 0 ? path.slice(0, cut) : "";
}

function lastPart(path) {
  return path.split("/").pop();
}

function folderLabel(path) {
  return path ? path.split("/").join(" / ") : "the library";
}

function formatDate(iso) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function AdminPage() {
  const [docs, setDocs] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const current = searchParams.get("folder") ?? "";
  const [newFolder, setNewFolder] = useState(null);
  const [creating, setCreating] = useState(false);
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
      const library = await listLibrary();
      setDocs(library.documents);
      setFolders(library.folders);
      setLoaded(true);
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
      setDocs((list) => list.filter((doc) => doc.name !== name));
      showToast(`Removed ${name}.`);
      refresh();
    } else {
      showToast(`Couldn't remove ${name}. Try again.`, "error");
    }
  };

  const submitFiles = async (event) => {
    event.preventDefault();
    if (!chosen.length) return;
    setUploading(true);
    try {
      const { added } = await uploadDocuments(chosen, current);
      await refresh();
      setChosen([]);
      showToast(`Added ${added.map(lastPart).join(", ")} to ${folderLabel(current)}. Answers can use them now.`);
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

  const openFolder = (path) => {
    setNewFolder(null);
    setFilter("");
    setSearchParams(path ? { folder: path } : {});
  };

  const submitFolder = async (event) => {
    event.preventDefault();
    const name = (newFolder ?? "").trim();
    if (!name) return;
    setCreating(true);
    try {
      const created = await createFolder(current ? `${current}/${name}` : name);
      await refresh();
      setNewFolder(null);
      showToast(`Created the folder ${folderLabel(created.path)}.`);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setCreating(false);
    }
  };

  const removeFolder = async (path) => {
    const info = folders.find((folder) => folder.path === path);
    const count = info?.documents ?? 0;
    const sure = await confirm({
      title: `Delete the folder ${lastPart(path)}?`,
      message: count
        ? `The ${plural(count, "document")} inside it and any folders in it are deleted from the server too. This can't be undone.`
        : "The folder is empty. Any folders inside it are deleted too.",
      confirmLabel: "Delete folder",
      danger: true,
    });
    if (!sure) return;
    try {
      await deleteFolder(path);
      if (current === path || current.startsWith(`${path}/`)) openFolder(parentOf(path));
      await refresh();
      showToast(`Deleted ${folderLabel(path)}${count ? ` and ${plural(count, "document")}` : ""}.`);
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const needle = filter.trim().toLowerCase();
  const missing = loaded && current !== "" && !folders.some((folder) => folder.path === current);
  const children = folders.filter((folder) => parentOf(folder.path) === current);
  const crumbs = current ? current.split("/").map((part, i, all) => ({ part, path: all.slice(0, i + 1).join("/") })) : [];
  const shown = needle
    ? docs.filter((d) => d.name.toLowerCase().includes(needle))
    : docs.filter((d) => d.folder === current);
  const pending = docs.filter((d) => !d.indexed).length;
  const sections = docs.reduce((sum, d) => sum + d.sections, 0);

  return (
    <main id="admin" className="admin-page">
      <div className="admin-inner">
        <header className="admin-head">
          <div>
            <h1>The shelves</h1>
            <p className="admin-ledger">
              {plural(docs.length, "document")}, {plural(sections, "section")}.{" "}
              {pending > 0
                ? `${pending} waiting to be re-indexed.`
                : `Everything is indexed${lastIndex ? `, last at ${formatDate(lastIndex)}` : ""}.`}
            </p>
          </div>
          <div className="admin-actions">
            <button
              className="admin-btn admin-btn-ghost admin-logout"
              type="button"
              disabled={leaving}
              onClick={async () => {
                setLeaving(true);
                await logout();
                navigate("/login", { replace: true });
              }}
            >
              {leaving ? "Logging out…" : "Log out"}
            </button>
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
              accept=".txt,.md,.pdf"
              multiple
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        </header>

        <section className="admin-folders" aria-labelledby="admin-folders-title">
          <div className="admin-folders-head">
            <nav className="admin-crumbs" aria-label="Folder path">
              <h2 id="admin-folders-title" className="admin-hidden">Folders</h2>
              <button
                type="button"
                className={`admin-crumb ${current === "" ? "is-here" : ""}`}
                onClick={() => openFolder("")}
                aria-current={current === "" ? "location" : undefined}
              >
                Library
              </button>
              {crumbs.map((crumb) => (
                <span key={crumb.path} className="admin-crumb-step">
                  <span className="admin-crumb-sep" aria-hidden="true">/</span>
                  <button
                    type="button"
                    className={`admin-crumb ${crumb.path === current ? "is-here" : ""}`}
                    onClick={() => openFolder(crumb.path)}
                    aria-current={crumb.path === current ? "location" : undefined}
                  >
                    {crumb.part}
                  </button>
                </span>
              ))}
            </nav>
            <div className="admin-folder-actions">
              {newFolder === null && !missing && (
                <button className="admin-btn admin-btn-small admin-btn-ghost" type="button" onClick={() => setNewFolder("")}>
                  New folder
                </button>
              )}
              {current !== "" && !missing && (
                <button className="admin-btn admin-btn-small admin-btn-danger" type="button" onClick={() => removeFolder(current)}>
                  Delete this folder
                </button>
              )}
            </div>
          </div>

          {newFolder !== null && (
            <form className="admin-new-folder" onSubmit={submitFolder}>
              <label htmlFor="admin-new-folder">New folder in {folderLabel(current)}</label>
              <div>
                <input
                  id="admin-new-folder"
                  value={newFolder}
                  maxLength={60}
                  placeholder="HR policies"
                  autoFocus
                  onChange={(event) => setNewFolder(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setNewFolder(null);
                  }}
                />
                <button className="admin-btn admin-btn-small" type="submit" disabled={creating || !newFolder.trim()}>
                  {creating ? "Creating…" : "Create"}
                </button>
                <button className="admin-btn admin-btn-small admin-btn-ghost" type="button" onClick={() => setNewFolder(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {missing ? (
            <p className="admin-empty">
              This folder doesn't exist anymore.{" "}
              <button type="button" className="admin-link" onClick={() => openFolder("")}>
                Back to the library
              </button>
            </p>
          ) : (
            children.length > 0 && (
              <ul className="admin-folder-grid">
                {children.map((folder) => (
                  <li key={folder.path}>
                    <button type="button" className="admin-folder" onClick={() => openFolder(folder.path)}>
                      <span className="admin-folder-icon" aria-hidden="true" />
                      <span className="admin-folder-name">{lastPart(folder.path)}</span>
                      <span className="admin-folder-count">{plural(folder.documents, "document")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </section>

        {!missing && (
        <form className="admin-intake" onSubmit={submitFiles} aria-labelledby="admin-intake-title">
          <h2 id="admin-intake-title">New documents in {folderLabel(current)}</h2>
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
            <PixelBook name="new-documents" scale={3} className="admin-drop-icon" />
            <p className="admin-drop-title">Drop files on the shelf</p>
            <p>
              Drop .txt, .md or .pdf files here, or{" "}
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
        )}

        <div className="admin-filter">
          <label htmlFor="admin-search">Find a document in any folder</label>
          <input
            id="admin-search"
            type="search"
            value={filter}
            placeholder="policy"
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>

        {missing ? null : needle && shown.length === 0 ? (
          <p className="admin-empty">No document matches “{filter}”.</p>
        ) : shown.length === 0 ? (
          <p className="admin-empty">
            {docs.length === 0
              ? "The shelves are empty. Add your first document above."
              : `No documents in ${folderLabel(current)} yet.`}
          </p>
        ) : (
          <ul className="admin-list">
            {shown.map((doc) => (
              <li key={doc.name} className="admin-doc" style={{ "--band": bandFor(doc.name) }}>
                <span className="admin-spine" aria-hidden="true" />
                <div className="admin-doc-text">
                  <p className="admin-doc-name">{needle ? doc.name : doc.file}</p>
                  <p className="admin-doc-meta">
                    {plural(doc.sections, "section")}, {formatSize(doc.size)}, edited {formatDate(doc.updatedAt)}
                  </p>
                </div>
                <span className="admin-type">{typeOf(doc.name)}</span>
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
