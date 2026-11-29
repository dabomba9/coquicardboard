"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { recordPhoto, deletePhoto } from "@/lib/actions/checklist";
import { USER_IMAGE_BUCKET, type ChecklistPhoto } from "@/lib/checklist-types";
import { cn } from "@/lib/utils";

// Owner's own photos for one checklist row. The file goes straight from the
// browser into the `user-images` bucket under {user_id}/… — storage RLS pins
// that folder to the signed-in user (migration 0009) — and only the resulting
// path is handed to a Server Action, which derives the public URL itself.

const MAX_BYTES = 10 * 1024 * 1024;
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export function ChecklistPhotos({
  cardId,
  userCardId,
  userId,
  photos,
  label,
}: {
  cardId?: string | null;
  userCardId?: string | null;
  userId: string;
  photos: ChecklistPhoto[];
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    setBusy(true);
    const supabase = createClient();
    let added = 0;

    for (const file of files) {
      const ext = EXT_BY_TYPE[file.type];
      if (!ext) {
        toast.error(`${file.name}: use a JPEG, PNG, WebP or AVIF image.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} is over 10MB.`);
        continue;
      }

      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(USER_IMAGE_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) {
        toast.error(`${file.name}: ${upErr.message}`);
        continue;
      }

      const res = await recordPhoto({
        storagePath: path,
        cardId: cardId ?? null,
        userCardId: userCardId ?? null,
        kind: photos.length + added === 0 ? "front" : "other",
      });
      if (res?.error) {
        // Don't leave an orphan object behind if the row couldn't be written.
        await supabase.storage.from(USER_IMAGE_BUCKET).remove([path]);
        toast.error(res.error);
        continue;
      }
      added++;
    }

    setBusy(false);
    if (added > 0) {
      toast.success(added === 1 ? "Photo added" : `${added} photos added`);
      router.refresh();
    }
  }

  function remove(id: string) {
    start(async () => {
      const res = await deletePhoto(id);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Photo removed");
      router.refresh();
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {photos.map((p) => (
        <div key={p.id} className="group/photo relative">
          {/* Owner-uploaded images aren't in next.config's remotePatterns and are
              already thumbnail-sized, so a plain img is right here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.url}
            alt={p.caption ?? `${label} photo`}
            loading="lazy"
            className="h-16 w-12 rounded-md border border-border/50 object-cover"
          />
          <button
            type="button"
            onClick={() => remove(p.id)}
            disabled={pending}
            aria-label={`Remove this photo of ${label}`}
            className={cn(
              "absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full",
              "border border-border/60 bg-background text-muted transition-opacity hover:text-red-500",
              "opacity-0 group-hover/photo:opacity-100 focus-visible:opacity-100"
            )}
          >
            <X size={11} />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          "flex h-16 w-12 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border/60",
          "text-[9px] uppercase tracking-wide text-muted transition-colors hover:border-accent hover:text-accent",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        )}
        aria-label={`Add a photo of ${label}`}
      >
        {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
        Photo
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={onPick}
      />
    </div>
  );
}
