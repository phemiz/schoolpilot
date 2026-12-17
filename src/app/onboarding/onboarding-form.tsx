"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function toSlug(value: string) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function OnboardingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Your session has expired. Please sign in again.");

      const { data, error: insertError } = await supabase.from("schools").insert({
        name: name.trim(), slug: slug.trim(), email: email.trim() || null,
        phone: phone.trim() || null, created_by: user.id,
      }).select("id").single();

      if (insertError) throw insertError;
      if (!data?.id) throw new Error("School workspace was not created. Please try again.");
      router.push("/workspace");
      router.refresh();
    } catch (caught) {
      const details = caught && typeof caught === "object" && "message" in caught ? String((caught as { message: unknown }).message) : caught instanceof Error ? caught.message : "Unknown error"; setError(details);
    } finally { setBusy(false); }
  }

  return <form className="auth-form" onSubmit={submit}>
    <label>School name<input required minLength={2} maxLength={160} value={name} onChange={e => { setName(e.target.value); setSlug(toSlug(e.target.value)); }} placeholder="e.g. Crestview Academy"/></label>
    <label>School workspace address<div className="slug-input"><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e => setSlug(toSlug(e.target.value))} placeholder="crestview-academy"/><span>workspace ID</span></div><small className="field-hint">Use lowercase letters, numbers and hyphens.</small></label>
    <label>School email (optional)<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="office@school.com"/></label>
    <label>Contact phone (optional)<input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234…"/></label>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Creating workspace…" : "Create school workspace"}</button>
  </form>;
}
