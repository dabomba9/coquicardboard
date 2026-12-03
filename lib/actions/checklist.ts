"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import {
  NUMBERED_CATALOG,
  USER_IMAGE_BUCKET,
  type ChecklistState,
} from "@/lib/checklist-types";

function revalidateChecklist() {
  revalidatePath("/mj-numbered");
  revalidatePath("/collection");
}

/**
 * The checklist belongs to the owner (ADMIN_EMAILS), so every action here checks
 * that — not just that someone is signed in. A Server Action answers a direct
 * POST, so hiding the page is not the authorization boundary; this is.
 */
async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdmin(user.email)) return { supabase, user: null };
  return { supabase, user };
}

// ---------------------------------------------------------------------------
// Ticking a catalog card: a `holdings` row, same as the rest of the app
// ---------------------------------------------------------------------------

/**
 * Tick/untick one of the 122 seeded cards.
 *
 * Unticking only removes copies that look like a checklist tick — raw, qty 1,
 * no purchase price, notes, cert or trade flag. A copy the owner filled in on
 * the card page is left alone and reported back, so a stray tap can't delete a
 * purchase price.
 */
export async function setCardOwned(cardId: string, owned: boolean): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };
  if (!z.string().uuid().safeParse(cardId).success) return { error: "Invalid card." };

  if (owned) {
    const { data: existing } = await supabase
      .from("holdings").select("id").eq("card_id", cardId).limit(1);
    if (!existing || existing.length === 0) {
      const { error } = await supabase.from("holdings").insert({
        user_id: user.id, card_id: cardId, condition_type: "raw", quantity: 1,
      });
      if (error) return { error: error.message };
    }
    revalidateChecklist();
    return { ok: true };
  }

  const { data: rows, error: readErr } = await supabase
    .from("holdings")
    .select("id, condition_type, quantity, purchase_price_cents, notes, cert_number, for_trade, grade")
    .eq("card_id", cardId);
  if (readErr) return { error: readErr.message };

  const plain = (rows ?? []).filter(
    (h) =>
      h.condition_type === "raw" &&
      h.quantity === 1 &&
      h.purchase_price_cents == null &&
      h.grade == null &&
      !h.notes &&
      !h.cert_number &&
      !h.for_trade
  );
  const detailed = (rows ?? []).length - plain.length;

  if (plain.length > 0) {
    const { error } = await supabase.from("holdings").delete().in("id", plain.map((h) => h.id));
    if (error) return { error: error.message };
  }
  revalidateChecklist();
  if (detailed > 0) {
    return {
      ok: true,
      note: `Kept ${detailed} saved cop${detailed === 1 ? "y" : "ies"} with your own details — remove those on the card page.`,
    };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Cards the owner adds themselves
// ---------------------------------------------------------------------------

const userCardSchema = z.object({
  name: z.string().trim().min(1, "Give the card a name.").max(200),
  card_number: z.string().trim().max(40).optional().nullable(),
  year: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  print_run: z.coerce.number().int().min(1).max(1_000_000).optional().nullable(),
  value: z.coerce.number().min(0).max(10_000_000).optional().nullable(), // dollars
  note: z.string().trim().max(500).optional().nullable(),
  ebay_query: z.string().trim().max(200).optional().nullable(),
  owned: z.coerce.boolean().default(false),
});

function userCardRaw(formData: FormData) {
  const blank = (v: FormDataEntryValue | null) => {
    const s = v == null ? "" : String(v).trim();
    return s === "" ? null : s;
  };
  return {
    name: String(formData.get("name") ?? ""),
    card_number: blank(formData.get("card_number")),
    year: blank(formData.get("year")),
    print_run: blank(formData.get("print_run")),
    value: blank(formData.get("value")),
    note: blank(formData.get("note")),
    ebay_query: blank(formData.get("ebay_query")),
    owned: formData.get("owned") === "on",
  };
}

export async function addUserCard(_prev: ChecklistState, formData: FormData): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };

  const parsed = userCardSchema.safeParse(userCardRaw(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const v = parsed.data;

  const { error } = await supabase.from("user_cards").insert({
    user_id: user.id,
    catalog: NUMBERED_CATALOG,
    name: v.name,
    card_number: v.card_number ?? null,
    year: v.year ?? null,
    print_run: v.print_run ?? null,
    value_cents: v.value != null ? Math.round(v.value * 100) : null,
    note: v.note ?? null,
    ebay_query: v.ebay_query ?? null,
    owned: v.owned,
  });
  if (error) return { error: error.message };

  revalidateChecklist();
  return { ok: true };
}

export async function updateUserCard(_prev: ChecklistState, formData: FormData): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };

  const id = String(formData.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) return { error: "Invalid card." };

  const parsed = userCardSchema.safeParse(userCardRaw(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const v = parsed.data;

  const { error } = await supabase
    .from("user_cards")
    .update({
      name: v.name,
      card_number: v.card_number ?? null,
      year: v.year ?? null,
      print_run: v.print_run ?? null,
      value_cents: v.value != null ? Math.round(v.value * 100) : null,
      note: v.note ?? null,
      ebay_query: v.ebay_query ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidateChecklist();
  return { ok: true };
}

export async function setUserCardOwned(id: string, owned: boolean): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };
  if (!z.string().uuid().safeParse(id).success) return { error: "Invalid card." };

  const { error } = await supabase
    .from("user_cards").update({ owned }).eq("id", id).eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidateChecklist();
  return { ok: true };
}

/** Removes the row, its photo records (FK cascade) and their storage objects. */
export async function deleteUserCard(id: string): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };
  if (!z.string().uuid().safeParse(id).success) return { error: "Invalid card." };

  const { data: photos } = await supabase
    .from("user_card_photos").select("storage_path").eq("user_card_id", id);
  const paths = (photos ?? []).map((p) => p.storage_path);
  if (paths.length > 0) {
    await supabase.storage.from(USER_IMAGE_BUCKET).remove(paths);
  }

  const { error } = await supabase.from("user_cards").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidateChecklist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Photos. The browser uploads straight into the `user-images` bucket (storage
// RLS pins the folder to auth.uid(), migration 0009) and then calls this to
// record the row. The public URL is derived HERE from the stored path — never
// taken from the client — and the path is re-checked against the caller's id.
// ---------------------------------------------------------------------------

const photoSchema = z
  .object({
    storage_path: z.string().min(3).max(300),
    card_id: z.string().uuid().nullable().optional(),
    user_card_id: z.string().uuid().nullable().optional(),
    kind: z.enum(["front", "back", "other"]).default("front"),
    caption: z.string().trim().max(200).nullable().optional(),
  })
  .refine((v) => !!v.card_id !== !!v.user_card_id, {
    message: "A photo must hang off exactly one card.",
  });

export async function recordPhoto(input: {
  storagePath: string;
  cardId?: string | null;
  userCardId?: string | null;
  kind?: "front" | "back" | "other";
  caption?: string | null;
}): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };

  const parsed = photoSchema.safeParse({
    storage_path: input.storagePath,
    card_id: input.cardId ?? null,
    user_card_id: input.userCardId ?? null,
    kind: input.kind ?? "front",
    caption: input.caption ?? null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid photo." };
  const v = parsed.data;

  // Defence in depth: storage RLS already blocks writing outside the caller's
  // folder, but the path arrives from the client, so don't record one that
  // points anywhere else.
  if (!v.storage_path.startsWith(`${user.id}/`) || v.storage_path.includes("..")) {
    return { error: "That upload path isn't yours." };
  }

  const publicUrl = supabase.storage.from(USER_IMAGE_BUCKET).getPublicUrl(v.storage_path).data.publicUrl;
  if (!publicUrl) return { error: "Couldn't resolve the uploaded image." };

  const { error } = await supabase.from("user_card_photos").insert({
    user_id: user.id,
    card_id: v.card_id ?? null,
    user_card_id: v.user_card_id ?? null,
    storage_path: v.storage_path,
    public_url: publicUrl,
    kind: v.kind,
    caption: v.caption ?? null,
  });
  if (error) return { error: error.message };

  revalidateChecklist();
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<ChecklistState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Not signed in." };
  if (!z.string().uuid().safeParse(photoId).success) return { error: "Invalid photo." };

  const { data: photo } = await supabase
    .from("user_card_photos").select("storage_path").eq("id", photoId).single();

  const { error } = await supabase
    .from("user_card_photos").delete().eq("id", photoId).eq("user_id", user.id);
  if (error) return { error: error.message };

  if (photo?.storage_path) {
    await supabase.storage.from(USER_IMAGE_BUCKET).remove([photo.storage_path]);
  }

  revalidateChecklist();
  return { ok: true };
}
