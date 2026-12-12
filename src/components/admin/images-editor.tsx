"use client";

import { ImageUp, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { resetImage, saveImageText, saveImageUpload, signImageUpload } from "@/app/admin/actions/images";
import { ALT_MAX, LABEL_MAX, type SlotMeta } from "@/lib/image-slots";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, UPLOAD_MIME_TYPES } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { EditorState } from "@/server/admin/content";
import { uploadToCloudinary } from "./cloudinary-upload";
import { EditorForm } from "./editor";
import { buttonClass, inputClass, labelClass } from "./styles";
import { Field, FormMessage } from "./ui";

export type SlotView = SlotMeta & {
  key: string;
  /** What the site shows now: her upload or the bundled default. */
  src: string;
  isUpload: boolean;
  alt: string;
  /** Gallery caption; undefined for other slots. */
  label?: string;
  /** The category is hidden from the site. */
  hidden?: boolean;
};

export function ImageSection({ title, note, slots }: { title: string; note?: string; slots: SlotView[] }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className={labelClass}>{title}</h2>
        {note && <p className="text-[14px] text-muted">{note}</p>}
      </div>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {slots.map((slot) => (
          <SlotCard key={slot.key} slot={slot} />
        ))}
      </ul>
    </section>
  );
}

function SlotCard({ slot }: { slot: SlotView }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<EditorState>({});
  const [resetting, startReset] = useTransition();
  const busy = progress !== null || resetting;
  const hasText = slot.altEditable || slot.label !== undefined;

  async function onFile(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setMessage({});
    if (!UPLOAD_MIME_TYPES.includes(file.type)) return setMessage({ error: "Use a JPG, PNG or WebP photo." });
    if (file.size > MAX_UPLOAD_BYTES) return setMessage({ error: `That photo is over ${MAX_UPLOAD_LABEL}.` });

    setProgress(0);
    try {
      const signed = await signImageUpload(slot.key);
      if (!signed.upload) return setMessage({ error: signed.error });
      const sent = await uploadToCloudinary(file, signed.upload, setProgress);
      if (!sent.publicId) return setMessage({ error: sent.error });
      setMessage(await saveImageUpload(slot.key, sent.publicId));
    } catch {
      setMessage({ error: "Upload failed. Check your connection and try again." });
    } finally {
      setProgress(null);
    }
  }

  return (
    <li className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-[16px]">
          {slot.title}
          {slot.hidden && <span className="ml-2 text-[13px] tracking-[0.12em] text-muted">HIDDEN</span>}
        </h3>
        <p className="text-[13px] text-muted">{slot.where}</p>
      </div>

      <div
        className="relative w-full max-w-[360px] overflow-hidden border border-line bg-surface-2"
        style={{ aspectRatio: slot.aspect }}
      >
        <Image
          src={slot.src}
          alt=""
          fill
          sizes="(min-width: 640px) 360px, 100vw"
          className="object-cover"
          style={slot.position ? { objectPosition: slot.position } : undefined}
        />
        <span className="absolute left-3 top-3 bg-bg/90 px-2.5 py-1 text-[10px] font-medium tracking-[0.22em]">
          {slot.isUpload ? "YOUR PHOTO" : "DEFAULT PHOTO"}
        </span>
        {progress !== null && (
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-bg/90 p-3" role="status">
            <span className="text-[13px]">{progress < 100 ? `Uploading… ${progress}%` : "Saving…"}</span>
            <span className="h-1 w-full bg-line">
              <span className="block h-full bg-accent transition-[width]" style={{ width: `${progress}%` }} />
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept={UPLOAD_MIME_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className={cn(buttonClass.primary, "px-5")}
          aria-label={`${slot.isUpload ? "Replace" : "Upload"} photo: ${slot.title}`}
        >
          <ImageUp className="size-4" />
          {slot.isUpload ? "REPLACE" : "UPLOAD"}
        </button>
        {slot.isUpload && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!window.confirm("Put the default photo back? Your uploaded photo will be deleted.")) return;
              setMessage({});
              startReset(async () => setMessage(await resetImage(slot.key)));
            }}
            className={cn(buttonClass.quiet, "px-4")}
          >
            <RotateCcw className="size-4" />
            {resetting ? "PUTTING BACK…" : "USE DEFAULT PHOTO"}
          </button>
        )}
      </div>
      <FormMessage error={message.error} success={message.success} />

      {hasText && (
        // Remount when upload ↔ default flips: "use default photo" clears her alt text on the server.
        <EditorForm key={String(slot.isUpload)} action={saveImageText} submitLabel="SAVE TEXT">
          <input type="hidden" name="key" value={slot.key} />
          {slot.label !== undefined && (
            <Field label="Caption" hint="The small tag on the photo, e.g. Glow soap.">
              <input name="label" required maxLength={LABEL_MAX} defaultValue={slot.label} className={inputClass} />
            </Field>
          )}
          {slot.altEditable && (
            <Field label="Description" hint="What's in the photo, in a few words. Read out to blind visitors and used by Google.">
              <input name="alt" required maxLength={ALT_MAX} defaultValue={slot.alt} className={inputClass} />
            </Field>
          )}
        </EditorForm>
      )}
    </li>
  );
}
