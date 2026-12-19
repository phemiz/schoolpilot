"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2, ShieldCheck, Phone, Mail, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Guardian = {
  id: string; full_name: string; relationship: string; phone: string; email: string | null;
  is_primary: boolean; is_emergency_contact: boolean; is_pickup_authorized: boolean;
};

export function GuardianManager({ schoolId, studentId, initialContacts }: {
  schoolId: string; studentId: string; initialContacts: Guardian[];
}) {
  const router = useRouter();
  const [contacts, setContacts] = useState(initialContacts);
  const [fullName, setFullName] = useState(""); const [relationship, setRelationship] = useState("Parent");
  const [phone, setPhone] = useState(""); const [email, setEmail] = useState("");
  const [primary, setPrimary] = useState(initialContacts.length === 0);
  const [emergency, setEmergency] = useState(true); const [pickup, setPickup] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState("");

  async function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const db = createClient();
      if (primary) {
        const { error: clearError } = await db.from("student_guardians").update({ is_primary: false })
          .eq("school_id", schoolId).eq("student_id", studentId);
        if (clearError) throw clearError;
      }
      const { error: insertError } = await db.from("student_guardians").insert({
        school_id: schoolId, student_id: studentId, full_name: fullName.trim(),
        relationship: relationship.trim(), phone: phone.trim(), email: email.trim() || null,
        is_primary: primary, is_emergency_contact: emergency, is_pickup_authorized: pickup,
      });
      if (insertError) {
        if (insertError.code === "23505") throw new Error("A primary guardian is already set. Refresh and try again.");
        throw insertError;
      }
      setFullName(""); setPhone(""); setEmail(""); setPrimary(false); setEmergency(true); setPickup(false);
      setMessage("Guardian contact saved."); router.refresh();
      const { data } = await db.from("student_guardians").select("id,full_name,relationship,phone,email,is_primary,is_emergency_contact,is_pickup_authorized")
        .eq("school_id", schoolId).eq("student_id", studentId).order("created_at");
      if (data) setContacts(data as Guardian[]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save this contact."); }
    finally { setBusy(false); }
  }

  async function makePrimary(contact: Guardian) {
    setBusy(true); setError(""); setMessage("");
    try {
      const db = createClient();
      const clear = await db.from("student_guardians").update({ is_primary: false })
        .eq("school_id", schoolId).eq("student_id", studentId);
      if (clear.error) throw clear.error;
      const set = await db.from("student_guardians").update({ is_primary: true })
        .eq("id", contact.id).eq("school_id", schoolId).eq("student_id", studentId);
      if (set.error) throw set.error;
      setContacts(old => old.map(item => ({ ...item, is_primary: item.id === contact.id })));
      setMessage("Primary guardian updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update the primary contact."); }
    finally { setBusy(false); }
  }

  async function removeContact(contact: Guardian) {
    if (!window.confirm("Remove " + contact.full_name + " from this student's contacts?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const db = createClient();
      const { error } = await db.from("student_guardians").delete()
        .eq("id", contact.id).eq("school_id", schoolId).eq("student_id", studentId);
      if (error) throw error;
      setContacts(old => old.filter(item => item.id !== contact.id));
      setMessage("Contact removed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not remove this contact."); }
    finally { setBusy(false); }
  }

  return <div className="guardian-manager">
    <div className="guardian-list">
      {contacts.length === 0 ? <div className="academic-empty"><Phone size={24}/><b>No guardian contacts yet</b><span>Add a parent, guardian or emergency contact below.</span></div> :
        contacts.map(contact => <article className="guardian-card" key={contact.id}>
          <div className="guardian-card-head"><div><b>{contact.full_name}</b><span>{contact.relationship}</span></div>
            {contact.is_primary && <span className="guardian-primary"><ShieldCheck size={14}/> Primary</span>}</div>
          <p><Phone size={14}/> {contact.phone}</p>
          {contact.email && <p><Mail size={14}/> {contact.email}</p>}
          <div className="guardian-flags">
            {contact.is_emergency_contact && <span>Emergency contact</span>}
            {contact.is_pickup_authorized && <span>Authorised pick-up</span>}
          </div>
          <div className="guardian-actions">
            {!contact.is_primary && <button type="button" onClick={() => makePrimary(contact)} disabled={busy}>Make primary</button>}
            <button type="button" className="guardian-remove" onClick={() => removeContact(contact)} disabled={busy}><Trash2 size={14}/> Remove</button>
          </div>
        </article>)}
    </div>
    <section className="guardian-add-panel">
      <h3><Plus size={17}/> Add parent / guardian</h3>
      <form className="academic-form" onSubmit={addContact}>
        <label>Full name<input required minLength={2} maxLength={120} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Parent or guardian full name"/></label>
        <label style={{marginTop:12}}>Relationship<input required minLength={2} maxLength={40} value={relationship} onChange={e=>setRelationship(e.target.value)} placeholder="e.g. Mother, Father, Aunt"/></label>
        <label style={{marginTop:12}}>Phone number<input required minLength={7} maxLength={30} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="e.g. +234 800 000 0000"/></label>
        <label style={{marginTop:12}}>Email (optional)<input type="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label>
        <div className="guardian-checks">
          <label><input type="checkbox" checked={primary} onChange={e=>setPrimary(e.target.checked)}/> Primary guardian</label>
          <label><input type="checkbox" checked={emergency} onChange={e=>setEmergency(e.target.checked)}/> Emergency contact</label>
          <label><input type="checkbox" checked={pickup} onChange={e=>setPickup(e.target.checked)}/> Authorised to pick up student</label>
        </div>
        {error && <p className="academic-error" role="alert"><AlertTriangle size={14}/> {error}</p>}
        {message && <p className="academic-success" role="status">{message}</p>}
        <button className="academic-submit" disabled={busy}><Save size={16}/>{busy ? "Saving…" : "Save guardian contact"}</button>
      </form>
      <p className="academic-security-note">Only authorised school administrators can view or change guardian contact details. Confirm pick-up permission with the parent or guardian before enabling it.</p>
    </section>
  </div>;
}
