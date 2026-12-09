export class DocumentError extends Error { }

const BACKEND_DOWN = "Can't reach the backend. Check that uvicorn is running on port 8000.";

async function request(path, options = {}) {
  let resp;
  try {
    resp = await fetch(`/api${path}`, options);
  } catch {
    throw new DocumentError(BACKEND_DOWN);
  }

  const result = await resp.json().catch(() => null);
  if (!resp.ok) {
    if (typeof result?.detail === "string") throw new DocumentError(result.detail);
    if ([502, 503, 504].includes(resp.status)) throw new DocumentError(BACKEND_DOWN);
    throw new DocumentError(`The server answered with an error (${resp.status}).`);
  }
  return result;
}

function toDocument(info) {
  return {
    name: info.file,
    size: info.bytes,
    sections: info.sections ?? 1,
    updatedAt: new Date(info.updated).toISOString(),
    indexed: info.indexed ?? false,
  };
}

export async function listDocuments() {
  const result = await request("/documents");
  return result.documents.map(toDocument);
}

export async function uploadDocuments(files) {
  const data = new FormData();
  for (const file of files) data.append("files", file);
  const result = await request("/documents", { method: "POST", body: data });
  return { added: result.uploaded, replaced: [], rejected: [] };
}

export async function removeDocument(name) {
  try {
    const resp = await fetch("/api/documents", {
      method: "delete",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })

    if (!resp.ok) {
      return false
    }

  } catch (e) {
    return false
  }
  return true;
}

export function downloadUrl(name) {
  return `/api/documents/${encodeURIComponent(name)}?download=true`;
}

export async function readDocument(name) {
  let resp;
  try {
    resp = await fetch(`/api/documents/${encodeURIComponent(name)}`);
  } catch {
    throw new DocumentError(BACKEND_DOWN);
  }
  if (!resp.ok) {
    const result = await resp.json().catch(() => null);
    if (typeof result?.detail === "string") throw new DocumentError(result.detail);
    if ([502, 503, 504].includes(resp.status)) throw new DocumentError(BACKEND_DOWN);
    throw new DocumentError(`The server answered with an error (${resp.status}).`);
  }
  return resp.text();
}

export async function getDocument(name) {
  const content = await readDocument(name);
  return { name, content };
}

export async function saveDocument(name, content) {
  const result = await request(`/documents/${encodeURIComponent(name)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  return toDocument(result);
}

export async function reindex() {
  const result = await request("/reindex", { method: "POST" });
  return { ...result, at: new Date(result.at).toISOString() };
}
