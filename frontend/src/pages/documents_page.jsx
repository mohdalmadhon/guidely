import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { downloadUrl, listLibrary, readDocument } from "../api/documents";
import { PixelBook } from "../components/pixel_book";
import "../styles/documents.css";

function formatSize(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function parentOf(path) {
  const cut = path.lastIndexOf("/");
  return cut >= 0 ? path.slice(0, cut) : "";
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function typeOf(name) {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toUpperCase() : "FILE";
}

function titleOf(name) {
  return name.replace(/\.(txt|md|pdf)$/i, "");
}

function plainText(text) {
  return text.replace(/^#{1,6}\s+/gm, "").replace(/^\s*[-*]\s+/gm, "").replace(/\s+/g, " ");
}

function snippetAround(raw, query) {
  const text = plainText(raw);
  const at = text.toLowerCase().indexOf(query);
  if (at < 0) return null;
  const start = Math.max(0, at - 40);
  const end = Math.min(text.length, at + query.length + 60);
  return {
    before: `${start > 0 ? "…" : ""}${text.slice(start, at)}`,
    match: text.slice(at, at + query.length),
    after: `${text.slice(at + query.length, end)}${end < text.length ? "…" : ""}`,
  };
}

function renderText(text) {
  const blocks = [];
  let list = [];
  const flush = () => {
    if (list.length) {
      blocks.push(<ul key={`l${blocks.length}`}>{list}</ul>);
      list = [];
    }
  };

  text.split(/\r?\n/).forEach((line, i) => {
    const trimmed = line.trim();
    if (/^[-*] /.test(trimmed) || /^\d+\. /.test(trimmed)) {
      list.push(<li key={i}>{trimmed.replace(/^([-*]|\d+\.) /, "")}</li>);
      return;
    }
    flush();
    if (!trimmed) return;
    if (trimmed.startsWith("## ")) blocks.push(<h3 key={i}>{trimmed.slice(3)}</h3>);
    else if (trimmed.startsWith("# ")) blocks.push(<h2 key={i}>{trimmed.slice(2)}</h2>);
    else blocks.push(<p key={i}>{trimmed}</p>);
  });
  flush();
  return blocks;
}

export function DocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [texts, setTexts] = useState({});
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState(null);
  const [folders, setFolders] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const current = searchParams.get("folder") ?? "";
  const dialog = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const library = await listLibrary();
        if (cancelled) return;
        const list = library.documents;
        setDocs(list);
        setFolders(library.folders);
        setStatus("ready");
        const loaded = await Promise.all(
          list.map(async (doc) => [doc.name, await readDocument(doc.name).catch(() => null)]),
        );
        if (!cancelled) setTexts(Object.fromEntries(loaded.filter(([, text]) => text !== null)));
      } catch (err) {
        if (cancelled) return;
        setError(err.message);
        setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const needle = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!needle) return docs.map((doc) => ({ doc, snippet: null }));
    return docs.flatMap((doc) => {
      if (doc.name.toLowerCase().includes(needle)) return [{ doc, snippet: null }];
      const snippet = texts[doc.name] ? snippetAround(texts[doc.name], needle) : null;
      return snippet ? [{ doc, snippet }] : [];
    });
  }, [docs, texts, needle]);

  const openFolder = (path) => setSearchParams(path ? { folder: path } : {});
  const missing = status === "ready" && current !== "" && !folders.some((folder) => folder.path === current);
  const children = folders.filter((folder) => parentOf(folder.path) === current);
  const crumbs = current ? current.split("/").map((part, i, all) => ({ part, path: all.slice(0, i + 1).join("/") })) : [];
  const shelf = needle ? results : results.filter(({ doc }) => doc.folder === current);

  const openBook = async (doc) => {
    setReading({ doc, text: texts[doc.name] ?? null, error: "" });
    dialog.current?.showModal();
    if (texts[doc.name] !== undefined) return;
    try {
      const text = await readDocument(doc.name);
      setTexts((current) => ({ ...current, [doc.name]: text }));
      setReading((current) => (current?.doc.name === doc.name ? { ...current, text } : current));
    } catch (err) {
      setReading((current) => (current?.doc.name === doc.name ? { ...current, error: err.message } : current));
    }
  };

  const closeBook = () => dialog.current?.close();

  return (
    <main className="docs-page">
      <div className="docs-inner">
        <header className="docs-head">
          <div>
            <h1>The reading room</h1>
            <p>
              {status === "ready"
                ? `${docs.length} ${docs.length === 1 ? "book" : "books"} on the shelf. Open one to read it, or take a copy home.`
                : "Every document the assistant answers from."}
            </p>
          </div>
          <div className="docs-search">
            <label htmlFor="docs-search">Search titles and text</label>
            <input
              id="docs-search"
              type="search"
              value={query}
              placeholder="annual leave"
              onChange={(event) => setQuery(event.target.value)}
              disabled={status !== "ready"}
            />
          </div>
        </header>

        {status === "loading" && <p className="docs-note">Pulling the books off the shelf…</p>}

        {status === "error" && (
          <p className="docs-note is-error" role="alert">
            {error}
          </p>
        )}

        {status === "ready" && docs.length === 0 && (
          <p className="docs-note">The shelf is empty. Documents added on the admin page show up here.</p>
        )}

        {status === "ready" && docs.length > 0 && (
          <>
            {needle && (
              <p className="docs-count" aria-live="polite">
                {results.length === 0
                  ? `No book mentions “${query.trim()}”.`
                  : `${results.length} of ${docs.length} ${docs.length === 1 ? "book matches" : "books match"} “${query.trim()}”.`}
              </p>
            )}
            {!needle && (
              <nav className="docs-crumbs" aria-label="Folder path">
                <button
                  type="button"
                  className={`docs-crumb ${current === "" ? "is-here" : ""}`}
                  onClick={() => openFolder("")}
                  aria-current={current === "" ? "location" : undefined}
                >
                  Library
                </button>
                {crumbs.map((crumb) => (
                  <span key={crumb.path} className="docs-crumb-step">
                    <span className="docs-crumb-sep" aria-hidden="true">/</span>
                    <button
                      type="button"
                      className={`docs-crumb ${crumb.path === current ? "is-here" : ""}`}
                      onClick={() => openFolder(crumb.path)}
                      aria-current={crumb.path === current ? "location" : undefined}
                    >
                      {crumb.part}
                    </button>
                  </span>
                ))}
              </nav>
            )}

            {!needle && missing && (
              <p className="docs-note">
                This folder doesn't exist anymore.{" "}
                <button type="button" className="docs-link" onClick={() => openFolder("")}>
                  Back to the library
                </button>
              </p>
            )}

            {!needle && !missing && children.length > 0 && (
              <ul className="docs-folders">
                {children.map((folder) => (
                  <li key={folder.path}>
                    <button type="button" className="docs-folder" onClick={() => openFolder(folder.path)}>
                      <span className="docs-folder-icon" aria-hidden="true" />
                      <span className="docs-folder-name">{folder.path.split("/").pop()}</span>
                      <span className="docs-folder-count">{plural(folder.documents, "book")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {!needle && !missing && shelf.length === 0 && children.length === 0 && (
              <p className="docs-note">This folder is empty.</p>
            )}

            {shelf.length > 0 && !missing && (
              <ul className="docs-shelf">
                {shelf.map(({ doc, snippet }) => (
                  <li key={doc.name} className="docs-item">
                    <button type="button" className="docs-book" onClick={() => openBook(doc)}>
                      <PixelBook name={doc.name} />
                      <span className="docs-title">{titleOf(doc.file)}</span>
                      {needle && doc.folder && <span className="docs-path">{doc.folder.split("/").join(" / ")}</span>}
                      <span className="docs-meta">
                        {typeOf(doc.file)}, {formatSize(doc.size)}, {formatDate(doc.updatedAt)}
                      </span>
                    </button>
                    {snippet && (
                      <p className="docs-snippet">
                        {snippet.before}
                        <mark>{snippet.match}</mark>
                        {snippet.after}
                      </p>
                    )}
                    <a className="docs-download" href={downloadUrl(doc.name)} download={doc.file}>
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <dialog
        ref={dialog}
        className="docs-reader"
        onClose={() => setReading(null)}
        onClick={(event) => {
          if (event.target === dialog.current) closeBook();
        }}
        aria-labelledby="docs-reader-title"
      >
        {reading && (
          <div className="docs-reader-inner">
            <header>
              <PixelBook name={reading.doc.name} scale={2} />
              <div>
                <h2 id="docs-reader-title">{titleOf(reading.doc.file)}</h2>
                <p>
                  {reading.doc.name}, {formatSize(reading.doc.size)}
                </p>
              </div>
              <a className="docs-btn" href={downloadUrl(reading.doc.name)} download={reading.doc.file}>
                Download
              </a>
              <button type="button" className="docs-close" onClick={closeBook} aria-label="Close book">
                ×
              </button>
            </header>
            <article className="docs-pages">
              {reading.error ? (
                <p className="docs-note is-error" role="alert">
                  {reading.error}
                </p>
              ) : reading.text === null ? (
                <p>Opening the book…</p>
              ) : (
                renderText(reading.text)
              )}
            </article>
          </div>
        )}
      </dialog>
    </main>
  );
}
