import { api, API_URL, tokenStore } from "./api";

// The server sends file links as paths (/api/files/...); the API address goes in front.
export const fileHref = (url) => (url && url.startsWith("/") ? API_URL + url : url);

// Keep in step with the server's lib/files.js.
export const MAX_FILE_SIZE = 25 * 1024 * 1024;

const KINDS = {
  "image/jpeg": "image", "image/png": "image", "image/webp": "image", "image/gif": "image",
  "video/mp4": "video", "video/webm": "video", "video/quicktime": "video",
  "audio/mpeg": "audio", "audio/mp4": "audio", "audio/x-m4a": "audio", "audio/ogg": "audio", "audio/webm": "audio", "audio/wav": "audio",
  "application/pdf": "file", "text/plain": "file", "text/csv": "file",
  "application/zip": "file", "application/x-zip-compressed": "file",
  "application/msword": "file", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "file",
  "application/vnd.ms-excel": "file", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "file",
  "application/vnd.ms-powerpoint": "file", "application/vnd.openxmlformats-officedocument.presentationml.presentation": "file",
};

// Some browsers leave the type empty for Office files; fall back to the extension.
const BY_EXT = {
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv", txt: "text/plain", pdf: "application/pdf", zip: "application/zip", m4a: "audio/x-m4a", mp3: "audio/mpeg",
};

export const ACCEPT = Object.keys(KINDS).join(",") + ",.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.m4a";

export const extension = (name) => name.match(/\.([a-z0-9]{1,8})$/i)?.[1]?.toLowerCase() || "";

export function mimeOf(file) {
  if (KINDS[file.type]) return file.type;
  return BY_EXT[extension(file.name)] || file.type || "";
}

// Returns { kind, mime } or { error }.
export function checkFile(file) {
  const mime = mimeOf(file);
  const kind = KINDS[mime];
  if (!kind) return { error: `"${file.name}" can't be shared. Try a photo, video, audio, PDF or Office file.` };
  if (file.size > MAX_FILE_SIZE) return { error: `"${file.name}" is too big. Files can be up to 25 MB.` };
  if (file.size === 0) return { error: `"${file.name}" is empty.` };
  return { kind, mime };
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export function kindLabel(attachment) {
  if (!attachment) return "";
  return { image: "📷 Photo", video: "🎬 Video", audio: "🎵 Audio" }[attachment.kind] || `📄 ${attachment.name}`;
}

// Natural size of an image or video, so its bubble can reserve space before it loads.
export function mediaSize(file, kind) {
  if (kind !== "image" && kind !== "video") return Promise.resolve({});
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const done = (width, height) => {
      URL.revokeObjectURL(url);
      resolve(width && height ? { width, height } : {});
    };
    if (kind === "image") {
      const img = new Image();
      img.onload = () => done(img.naturalWidth, img.naturalHeight);
      img.onerror = () => done();
      img.src = url;
    } else {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight);
      v.onerror = () => done();
      v.src = url;
    }
  });
}

// Uploads the file bytes to the server (stored in MongoDB), reporting progress 0..1.
export function uploadToStorage({ url, method, headers }, file, onProgress, signal) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, fileHref(url));
    Object.entries(headers || {}).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.setRequestHeader("Authorization", `Bearer ${tokenStore.get()}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed. Try again.")));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    signal?.addEventListener("abort", () => xhr.abort());
    xhr.send(file);
  });
}

// A fresh signed link (the one sent with the message lasts a few hours).
export async function freshFileUrl(conversationId, attachmentId) {
  const { attachment } = await api(`/conversations/${conversationId}/attachments/${attachmentId}`);
  return fileHref(attachment.url);
}
