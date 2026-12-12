import { authHeaders, sessionEnded } from "./auth";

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
    if (resp.status === 401) sessionEnded();
    if (typeof result?.detail === "string") throw new DocumentError(result.detail);
    if ([502, 503, 504].includes(resp.status)) throw new DocumentError(BACKEND_DOWN);
    throw new DocumentError(`The server answered with an error (${resp.status}).`);
  }
  return result;
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function toDocument(info) {
  return {
    name: info.file,
    file: info.name ?? info.file.split("/").pop(),
    folder: info.folder ?? "",
    size: info.bytes,
    sections: info.sections ?? 1,
    updatedAt: new Date(info.updated).toISOString(),
    indexed: info.indexed ?? false,
  };
}

export async function listLibrary() {
  const result = await request("/documents");
  return { documents: result.documents.map(toDocument), folders: result.folders ?? [] };
}

export async function listDocuments() {
  const { documents } = await listLibrary();
  return documents;
}

export async function createFolder(path) {
  return request("/folders", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ path }),
  });
}

export async function deleteFolder(path) {
  return request("/folders", {
    method: "DELETE",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ path }),
  });
}

export async function uploadDocuments(files, folder = "") {
  const data = new FormData();
  for (const file of files) data.append("files", file);
  data.append("folder", folder);
  const result = await request("/documents", { method: "POST", headers: authHeaders(), body: data });
  return { added: result.uploaded, replaced: [], rejected: [] };
}

export async function removeDocument(name) {
  try {
    const resp = await fetch("/api/documents", {
      method: "delete",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ name }),
    })

    if (resp.status === 401) sessionEnded();
    if (!resp.ok) {
      return false
    }

  } catch (e) {
    return false
  }
  return true;
}

export function downloadUrl(name) {
  return `/api/documents/${encodePath(name)}?download=true`;
}

export async function readDocument(name) {
  let resp;
  try {
    resp = await fetch(`/api/documents/${encodePath(name)}`);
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
  const result = await request(`/documents/${encodePath(name)}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ content }),
  });
  return toDocument(result);
}

export async function reindex() {
  const result = await request("/reindex", { method: "POST", headers: authHeaders() });
  return { ...result, at: new Date(result.at).toISOString() };
}
