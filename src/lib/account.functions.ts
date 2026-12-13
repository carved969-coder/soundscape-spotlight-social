import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountDataSchema, assertAccountOwner } from "./account-data";
import type { Json } from "@/integrations/supabase/types";

export const loadAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ ownerId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    assertAccountOwner(data.ownerId, context.userId);
    const { data: row, error } = await context.supabase.from("profiles").select("profile, library").eq("id", context.userId).maybeSingle();
    if (error) throw new Error("Couldn't load your account. Please try again.");
    if (!row || Object.keys(row.profile ?? {}).length === 0) return null;
    return accountDataSchema.parse({ profile: row.profile, ...((row.library ?? {}) as object) });
  });

export const saveAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ ownerId: z.string().uuid(), value: accountDataSchema }).parse(input))
  .handler(async ({ data, context }) => {
    assertAccountOwner(data.ownerId, context.userId);
    const { profile, ...library } = data.value;
    const { error } = await context.supabase.from("profiles").upsert({
      id: context.userId, profile: profile as NonNullable<Json>, library: library as NonNullable<Json>, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Couldn't save your account. Please try again.");
    return { saved: true };
  });