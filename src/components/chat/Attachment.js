"use client";

import { useEffect, useState } from "react";
import { extension, fileHref, formatSize, freshFileUrl } from "@/lib/files";
import { Icon, Spinner } from "@/components/ui";

// Signed links expire after a few hours; fetch a new one once if loading fails.
function useFileUrl(att, conversationId) {
  const [fresh, setFresh] = useState(null);
  const [failed, setFailed] = useState(false);
  const onError = () => {
    if (att.local || fresh || failed) return setFailed(true);
    freshFileUrl(conversationId, att.id).then(setFresh, () => setFailed(true));
  };
  return { src: fresh || fileHref(att.url), onError, failed };
}

async function download(att, conversationId) {
  const url = att.local ? att.url : await freshFileUrl(conversationId, att.id);
  const a = document.createElement("a");
  a.href = url;
  a.download = att.name;
  // Documents download; photos and media open in a new tab instead of replacing the chat.
  a.target = "_blank";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function Progress({ value, mine }) {
  return (
    <div className={`mt-1.5 h-1 w-full overflow-hidden rounded-full ${mine ? "bg-white/25" : "bg-line"}`} role="progressbar" aria-valuenow={Math.round((value || 0) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Uploading">
      <div className={`h-full rounded-full transition-[width] ${mine ? "bg-white" : "bg-brand"}`} style={{ width: `${Math.max(4, (value || 0) * 100)}%` }} />
    </div>
  );
}

// Fits media into the bubble while keeping its shape.
function fitted(att, maxW = 300, maxH = 340) {
  if (!att.width || !att.height) return { width: maxW };
  const scale = Math.min(1, maxW / att.width, maxH / att.height);
  return { width: Math.round(att.width * scale), height: Math.round(att.height * scale) };
}

function ImageView({ att, conversationId, uploading, onOpen }) {
  const { src, onError, failed } = useFileUrl(att, conversationId);
  const box = fitted(att);
  return (
    <button
      type="button"
      onClick={() => !uploading && !failed && onOpen()}
      className="relative block overflow-hidden rounded-[10px] bg-black/5"
      style={{ width: box.width, maxWidth: "100%", aspectRatio: box.height ? `${box.width} / ${box.height}` : undefined }}
      aria-label={`Open photo ${att.name}`}
    >
      {failed ? (
        <span className="flex h-40 items-center justify-center text-xs text-muted">Photo unavailable</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- signed file links can't go through next/image
        <img src={src} alt={att.name} onError={onError} className="h-full w-full object-cover" loading="lazy" />
      )}
      {uploading && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/30">
          <Spinner />
        </span>
      )}
    </button>
  );
}

function FileCard({ att, conversationId, mine, uploading }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ext = (extension(att.name) || "file").toUpperCase().slice(0, 4);
  async function onDownload() {
    setBusy(true);
    setError("");
    try {
      await download(att, conversationId);
    } catch (err) {
      setError(err.message || "Couldn't download this file.");
    }
    setBusy(false);
  }
  return (
    <div className={`flex w-[min(300px,100%)] items-center gap-3 rounded-[10px] p-2.5 ${mine ? "bg-white/15" : "bg-surface"}`}>
      <div className={`flex h-11 w-10 shrink-0 flex-col items-center justify-center rounded-md text-[10px] font-bold ${mine ? "bg-white text-brand" : "bg-brand text-white"}`}>
        <Icon name="file" size={16} />
        {ext}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium" title={att.name}>{att.name}</div>
        <div className={`text-xs ${mine ? "text-white/75" : "text-muted"}`}>{error || `${formatSize(att.size)} · ${ext}`}</div>
      </div>
      {!uploading && (
        <button
          type="button"
          onClick={onDownload}
          disabled={busy}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mine ? "hover:bg-white/20" : "hover:bg-white"}`}
          aria-label={`Download ${att.name}`}
        >
          {busy ? <Spinner /> : <Icon name="download" size={18} />}
        </button>
      )}
    </div>
  );
}

function MediaPlayer({ att, conversationId }) {
  const { src, onError, failed } = useFileUrl(att, conversationId);
  if (failed) return <p className="text-xs opacity-80">This file is unavailable.</p>;
  if (att.kind === "audio") return <audio controls preload="metadata" src={src} onError={onError} className="w-[min(280px,100%)]" />;
  const box = fitted(att);
  return (
    <video
      controls
      preload="metadata"
      src={src}
      onError={onError}
      className="rounded-[10px] bg-black"
      style={{ width: box.width, maxWidth: "100%", aspectRatio: box.height ? `${box.width} / ${box.height}` : undefined }}
    />
  );
}

export function AttachmentView({ msg, mine, onOpenImage }) {
  const att = msg.attachment;
  const uploading = !!msg.pending && !!msg.file;
  return (
    <div className="mb-1">
      {att.kind === "image" && <ImageView att={att} conversationId={msg.conversationId} uploading={uploading} onOpen={onOpenImage} />}
      {(att.kind === "video" || att.kind === "audio") &&
        (uploading ? <FileCard att={att} mine={mine} uploading /> : <MediaPlayer att={att} conversationId={msg.conversationId} />)}
      {att.kind === "file" && <FileCard att={att} conversationId={msg.conversationId} mine={mine} uploading={uploading} />}
      {uploading && <Progress value={msg.progress} mine={mine} />}
    </div>
  );
}

// Full-screen photo viewer.
export function Lightbox({ msg, onClose }) {
  const att = msg.attachment;
  const { src, onError } = useFileUrl(att, msg.conversationId);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0F0D2A]/95" role="dialog" aria-modal="true" aria-label={att.name} onClick={onClose}>
      <div className="flex items-center gap-2 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <span className="min-w-0 flex-1 truncate text-sm">{att.name}</span>
        <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" onClick={() => download(att, msg.conversationId)} aria-label="Download photo">
          <Icon name="download" />
        </button>
        <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" onClick={onClose} aria-label="Close photo">
          <Icon name="close" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- signed file links can't go through next/image */}
        <img src={src} alt={att.name} onError={onError} onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg object-contain" />
      </div>
    </div>
  );
}
