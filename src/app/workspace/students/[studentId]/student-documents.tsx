"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FileText, FileImage, Upload, Download, Trash2, AlertTriangle, ShieldCheck } from "lucide-react";

type DocumentRow = {
  id: string; category: string; original_name: string; storage_path: string;
  mime_type: string; file_size: number; notes: string | null; created_at: string;
};

const categories = [
  ["passport_photo","Passport photograph"],
  ["birth_certificate","Birth certificate"],
  ["previous_school_record","Previous school record"],
  ["transfer_certificate","Transfer certificate"],
  ["other","Other"],
];

const maxBytes = 5 * 1024 * 1024;
const accepted = ["application/pdf","image/jpeg","image/png","image/webp"];

function readableSize(bytes: number) {
  return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function StudentDocuments({ schoolId, studentId, initialDocuments }: {
  schoolId: string; studentId: string; initialDocuments: DocumentRow[];
}) {
  const router = useRouter();
  const [documents, setDocuments] = useState(initialDocuments);
  const [category, setCategory] = useState("birth_certificate");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function uploadDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setError("Choose a document first."); return; }
    if (!accepted.includes(file.type)) { setError("Only PDF, JPG, PNG and WebP files are accepted."); return; }
    if (file.size <= 0 || file.size > maxBytes) { setError("File must be between 1 byte and 5 MB."); return; }
    setBusy(true); setError(""); setMessage("");
    const db = createClient();
    const safeName = file.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g,"_").slice(-120) || "document";
    const storagePath = schoolId + "/" + studentId + "/" + crypto.randomUUID() + "-" + safeName;
    let uploaded = false;
    try {
      const { error: uploadError } = await db.storage.from("student-documents").upload(storagePath,file,{
        contentType:file.type, upsert:false, cacheControl:"3600",
      });
      if (uploadError) throw uploadError;
      uploaded = true;
      const { data: { user } } = await db.auth.getUser();
      if (!user) throw new Error("Your session has expired. Sign in again.");
      const { data, error: insertError } = await db.from("student_documents").insert({
        school_id:schoolId, student_id:studentId, category, original_name:file.name.slice(0,255),
        storage_path:storagePath, mime_type:file.type, file_size:file.size,
        notes:notes.trim() || null, uploaded_by:user.id,
      }).select("id,category,original_name,storage_path,mime_type,file_size,notes,created_at").single();
      if (insertError) throw insertError;
      setDocuments(old => [data as DocumentRow,...old]);
      setFile(null); setNotes(""); setMessage("Document uploaded securely.");
      const picker = document.getElementById("student-document-file") as HTMLInputElement | null;
      if (picker) picker.value = "";
      router.refresh();
    } catch (e) {
      if (uploaded) await db.storage.from("student-documents").remove([storagePath]);
      setError(e instanceof Error ? e.message : "The document could not be uploaded.");
    } finally { setBusy(false); }
  }

  async function openDocument(doc: DocumentRow) {
    setBusy(true); setError("");
    try {
      const db = createClient();
      const { data, error } = await db.storage.from("student-documents").createSignedUrl(doc.storage_path,60);
      if (error) throw error;
      window.open(data.signedUrl,"_blank","noopener,noreferrer");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open the document."); }
    finally { setBusy(false); }
  }

  async function deleteDocument(doc: DocumentRow) {
    if (!window.confirm("Permanently delete " + doc.original_name + "?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const db = createClient();
      const { error: rowError } = await db.from("student_documents").delete().eq("id",doc.id).eq("school_id",schoolId);
      if (rowError) throw rowError;
      const { error: fileError } = await db.storage.from("student-documents").remove([doc.storage_path]);
      setDocuments(old => old.filter(item => item.id !== doc.id));
      if (fileError) setError("Document record removed, but its stored file could not be deleted. Contact your administrator.");
      else setMessage("Document deleted.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete the document."); }
    finally { setBusy(false); }
  }

  return <div className="student-documents">
    <form className="document-upload-form" onSubmit={uploadDocument}>
      <label>Document type<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
      <label>Choose file<input id="student-document-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0] || null)} required /></label>
      {file && <p className="document-file-selected">{file.name} · {readableSize(file.size)}</p>}
      <label>Notes (optional)<textarea rows={2} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Short description or verification note"/></label>
      {error && <p className="academic-error" role="alert"><AlertTriangle size={14}/>{error}</p>}
      {message && <p className="academic-success" role="status">{message}</p>}
      <button className="academic-submit" disabled={busy || !file}><Upload size={16}/>{busy ? "Please wait…" : "Upload document"}</button>
      <p className="academic-security-note"><ShieldCheck size={14}/> Private school storage. PDF, JPG, PNG or WebP only; maximum 5 MB per file. Only authorised administrators can access these files.</p>
    </form>
    <div className="document-list">
      {documents.length === 0 ? <div className="academic-empty"><FileText size={24}/><b>No documents uploaded</b><span>Admission documents will appear here after upload.</span></div> :
        documents.map(doc=><article className="document-card" key={doc.id}>
          <span className="document-icon">{doc.mime_type === "application/pdf" ? <FileText size={20}/> : <FileImage size={20}/>}</span>
          <div className="document-info"><b>{doc.original_name}</b><span>{categories.find(x=>x[0]===doc.category)?.[1] || "Other"} · {readableSize(doc.file_size)}</span>{doc.notes && <small>{doc.notes}</small>}<small>{new Date(doc.created_at).toLocaleDateString("en-NG")}</small></div>
          <div className="document-actions"><button type="button" onClick={()=>openDocument(doc)} disabled={busy} aria-label="Open document"><Download size={16}/></button><button type="button" onClick={()=>deleteDocument(doc)} disabled={busy} aria-label="Delete document"><Trash2 size={16}/></button></div>
        </article>)}
    </div>
  </div>;
}
