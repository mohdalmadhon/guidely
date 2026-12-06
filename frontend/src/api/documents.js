const TIMEOUT_MS = 20000;
const REINDEX_TIMEOUT_MS = 180000;

export class DocumentError extends Error {}

async function request(path, options = {}, timeout = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response;
  try {
    response = await fetch(`/api${path}`, { ...options, signal: controller.signal });
  } catch (error) {
    if (error.name === "AbortError") throw new DocumentError("The server took too long to answer. Try again.");
    throw new DocumentError("Can't reach the backend. Check that uvicorn is running on port 8000.");
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof data?.detail === "string" ? data.detail : null;
    if (detail) throw new DocumentError(detail);
    if ([502, 503, 504].includes(response.status)) {
      throw new DocumentError("Can't reach the backend. Check that uvicorn is running on port 8000.");
    }
    throw new DocumentError(`The server answered with an error (${response.status}).`);
  }
  return data;
}

function toDocument(info) {
  return {
    name: info.file,
    size: info.bytes,
    sections: info.sections,
    updatedAt: new Date(info.updated).toISOString(),
    indexed: info.indexed,
  };
}

export async function listDocuments() {
  const data = await request("/documents");
  return data.documents.map(toDocument);
}

export async function getDocument(name) {
  const data = await request(`/documents/${encodeURIComponent(name)}`);
  return { ...toDocument(data), content: data.content };
}

export async function uploadDocuments(files) {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const data = await request("/documents", { method: "POST", body: form });
  return { added: data.uploaded.map((info) => info.file), replaced: [], rejected: [] };
}

export async function saveDocument(name, content) {
  const data = await request(`/documents/${encodeURIComponent(name)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  return toDocument(data);
}

export async function deleteDocument(name) {
  const data = await request(`/documents/${encodeURIComponent(name)}`, { method: "DELETE" });
  return { name: data.file, content: data.content };
}

export async function restoreDocument(doc) {
  const file = new File([doc.content], doc.name, { type: "text/plain" });
  await uploadDocuments([file]);
}

export async function reindex() {
  const data = await request("/reindex", { method: "POST" }, REINDEX_TIMEOUT_MS);
  return {
    files: data.files,
    chunks: data.chunks,
    seconds: data.seconds,
    at: new Date(data.at).toISOString(),
  };
}
