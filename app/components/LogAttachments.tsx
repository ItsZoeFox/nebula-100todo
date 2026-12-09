"use client";
import { useRef, useState } from "react";
import type { ClipboardEvent } from "react";

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      try {
        const scale = Math.min(1, 800 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be read"));
    };
    image.src = url;
  });
}

export function useLogAttachments() {
  const [images, setImages] = useState<string[]>([]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");

  async function addImages(files: File[]) {
    if (!files.length) return;
    setError("");
    setPending((count) => count + 1);
    try {
      const results = await Promise.allSettled(files.map(compressImage));
      const processed = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
      setImages((previous) => [...previous, ...processed]);
      if (processed.length < files.length) setError("有图片无法读取，请换一张再试。");
    } finally {
      setPending((count) => count - 1);
    }
  }

  function onPaste(event: ClipboardEvent) {
    const files = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith("image/"));
    void addImages(files);
  }

  return {
    images, busy: pending > 0, error, addImages, onPaste,
    removeImage: (index: number) => setImages((previous) => previous.filter((_, i) => i !== index)),
  };
}

export default function LogAttachments({ images, busy, error, addImages, removeImage }: ReturnType<typeof useLogAttachments>) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, index) => (
            <div key={index} className="relative">
              {/* Attachments are already compressed data URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`附件 ${index + 1}`} className="h-14 w-14 border border-[#2a2a6a] object-cover" />
              <button type="button" aria-label={`移除图片 ${index + 1}`} onClick={() => removeImage(index)}
                className="absolute top-0 right-0 h-6 w-6 bg-[#1a0a2a] text-xs text-[#d9b0ff]">×</button>
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={() => fileRef.current?.click()}
        className="border border-[#2a2a6a] px-2 py-2 text-[11px] text-[#aaaadd] hover:bg-[#141432]">
        📎 添加图片
      </button>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(event) => {
        const input = event.currentTarget;
        void addImages(Array.from(input.files ?? []));
        input.value = "";
      }} />
      {busy && <p role="status" className="text-[10px] text-[#aaaadd]">正在处理图片…</p>}
      {error && <p role="alert" className="text-[10px] text-[#fca5a5]">{error}</p>}
    </div>
  );
}
