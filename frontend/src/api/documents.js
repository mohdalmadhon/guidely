import { SEED_DOCUMENTS } from "./seed_documents";

const STORAGE_KEY = "guidely.documents.v1";
const ALLOWED = [".txt", ".md"];
const MAX_BYTES = 1024 * 1024;

export class DocumentError extends Error {}

function countSections(text) {
  const headings = text.match(/^## /gm);
  return headings ? headings.length : 1;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    return structuredClone(SEED_DOCUMENTS);
  }
  return structuredClone(SEED_DOCUMENTS);
}

function save(docs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    throw new DocumentError("The browser couldn't save the change. Storage may be full.");
  }
}

function summary(doc) {
  const { content, ...rest } = doc;
  return { ...rest, indexed: Boolean(doc.indexedAt) && doc.indexedAt >= doc.updatedAt };
}

export async function listDocuments() {
  return load().map(summary).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getDocument(name) {
  const doc = load().find((d) => d.name === name);
  if (!doc) throw new DocumentError(`${name} isn't on the shelves anymore.`);
  return doc;
}

export async function uploadDocuments(files) {
  const docs = load();
  const added = [];
  const replaced = [];
  const rejected = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (!ALLOWED.some((ext) => lower.endsWith(ext))) {
      rejected.push({ name: file.name, reason: "only .txt and .md files can be added" });
      continue;
    }
    if (file.size > MAX_BYTES) {
      rejected.push({ name: file.name, reason: "it's larger than 1 MB" });
      continue;
    }
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      rejected.push({ name: file.name, reason: "it isn't readable text, so it may be corrupted" });
      continue;
    }
    if (!text.trim()) {
      rejected.push({ name: file.name, reason: "it's empty" });
      continue;
    }
    const doc = {
      name: file.name,
      size: file.size,
      sections: countSections(text),
      content: text,
      updatedAt: new Date().toISOString(),
      indexedAt: null,
    };
    const existing = docs.findIndex((d) => d.name === file.name);
    if (existing >= 0) {
      docs[existing] = doc;
      replaced.push(file.name);
    } else {
      docs.push(doc);
      added.push(file.name);
    }
  }

  if (added.length || replaced.length) save(docs);
  return { added, replaced, rejected };
}

export async function saveDocument(name, content) {
  if (!content.trim()) throw new DocumentError("A document can't be empty. Remove it instead.");
  const docs = load();
  const doc = docs.find((d) => d.name === name);
  if (!doc) throw new DocumentError(`${name} isn't on the shelves anymore.`);
  doc.content = content;
  doc.size = new TextEncoder().encode(content).length;
  doc.sections = countSections(content);
  doc.updatedAt = new Date().toISOString();
  save(docs);
  return summary(doc);
}

export async function deleteDocument(name) {
  const docs = load();
  const index = docs.findIndex((d) => d.name === name);
  if (index < 0) return null;
  const [removed] = docs.splice(index, 1);
  save(docs);
  return removed;
}

export async function restoreDocument(doc) {
  const docs = load().filter((d) => d.name !== doc.name);
  docs.push(doc);
  save(docs);
}

export async function reindex() {
  const docs = load();
  const started = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 900));
  const now = new Date().toISOString();
  let reindexed = 0;
  for (const doc of docs) {
    if (!doc.indexedAt || doc.indexedAt < doc.updatedAt) reindexed += 1;
    doc.indexedAt = now;
  }
  save(docs);
  return {
    reindexed,
    skipped: docs.length - reindexed,
    sections: docs.reduce((sum, d) => sum + d.sections, 0),
    seconds: (performance.now() - started) / 1000,
    at: now,
  };
}

export async function resetDocuments() {
  localStorage.removeItem(STORAGE_KEY);
}
