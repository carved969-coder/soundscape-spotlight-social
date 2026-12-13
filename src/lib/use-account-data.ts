import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { loadAccount, saveAccount } from "./account.functions";
import { accountDataSchema, mayImportGuest, type AccountData } from "./account-data";

export function useAccountData(initial: AccountData) {
  const load = useServerFn(loadAccount);
  const save = useServerFn(saveAccount);
  const queryClient = useQueryClient();
  const [value, setValue] = useState(initial);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState("Loading account…");
  const [busy, setBusy] = useState(true);
  const active = useRef<string | null | undefined>(undefined);
  const ready = useRef(false);
  const latest = useRef(initial);
  const dirty = useRef(false);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const guest = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const ownerId = active.current;
    if (!ownerId || !ready.current) return;
    if (!dirty.current) { await chain.current; return; }
    const snapshot = latest.current;
    dirty.current = false;
    setStatus("Saving…");
    const job = chain.current.catch(() => {}).then(async () => {
      await save({ data: { ownerId, value: snapshot } });
      if (active.current === ownerId) setStatus("Saved to your account");
    });
    chain.current = job;
    try { await job; } catch (error) {
      if (active.current === ownerId) { dirty.current = true; setStatus("Couldn't save. Retry"); }
      throw error;
    }
  }, [save]);

  const update = useCallback((next: AccountData | ((old: AccountData) => AccountData)) => {
    if (!ready.current) return;
    const v = typeof next === "function" ? next(latest.current) : next;
    latest.current = v;
    setValue(v);
    if (active.current) {
      dirty.current = true;
      setStatus("Saving…");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { void flush().catch(() => {}); }, 500);
    } else {
      guest.current = v;
      try { localStorage.setItem("sc.guest", JSON.stringify(v)); } catch { setStatus("Device storage is full"); }
    }
  }, [flush]);

  useEffect(() => {
    let disposed = false;
    try {
      const cached = localStorage.getItem("sc.guest");
      const legacy = { ...initial, profile: JSON.parse(localStorage.getItem("sc.profile") ?? "null") ?? initial.profile,
        ...Object.fromEntries(["likes", "reposts", "history", "playlists"].map((key) => [key, JSON.parse(localStorage.getItem(`sc.${key}`) ?? "[]")])) };
      guest.current = accountDataSchema.parse(cached ? JSON.parse(cached) : legacy);
    } catch {}

    const apply = async (u: User | null) => {
      const id = u?.id ?? null;
      if (disposed || active.current === id) return;
      active.current = id;
      ready.current = false;
      dirty.current = false;
      if (timer.current) clearTimeout(timer.current);
      setUser(u);
      setBusy(true);
      latest.current = initial;
      setValue(initial);
      try {
        let next = initial;
        if (u) {
          setStatus("Loading account…");
          const existing = await load({ data: { ownerId: u.id } });
          if (existing) next = existing;
          else {
            next = mayImportGuest(localStorage.getItem("sc.claimed"), u.id) ? guest.current : initial;
            const m = u.user_metadata ?? {};
            next = { ...next, profile: { ...next.profile,
              name: next.profile.name === initial.profile.name ? m["full_name"] ?? m["name"] ?? next.profile.name : next.profile.name,
              avatar: next.profile.avatar || m["avatar_url"] || m["picture"] || "",
              handle: next.profile.handle === initial.profile.handle ? u.email?.split("@")[0] ?? next.profile.handle : next.profile.handle,
            } };
            await save({ data: { ownerId: u.id, value: next } });
          }
          if (disposed || active.current !== id) return;
          localStorage.setItem("sc.claimed", u.id);
          guest.current = initial;
          localStorage.setItem("sc.guest", JSON.stringify(initial));
          ["profile", "likes", "reposts", "history", "playlists"].forEach((k) => localStorage.removeItem(`sc.${k}`));
          setStatus("Saved to your account");
        } else {
          next = guest.current;
          setStatus("Saved on this device");
        }
        if (disposed || active.current !== id) return;
        latest.current = next;
        setValue(next);
        ready.current = true;
        setBusy(false);
      } catch {
        if (active.current === id && !disposed) { setStatus("Couldn't load account. Retry"); setBusy(false); }
      }
    };
    const verify = () => { void supabase.auth.getUser().then(({ data }) => apply(data.user)); };
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) setTimeout(verify, 0);
    });
    verify();
    return () => { disposed = true; listener.subscription.unsubscribe(); if (timer.current) clearTimeout(timer.current); };
    // Account session subscription is installed once; current edits live in refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = async () => {
    await flush();
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };
  return { value, update, user, status, busy, signOut, retry: () => ready.current ? flush().catch(() => {}) : window.location.reload() };
}