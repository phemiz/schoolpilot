"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
 const [password,setPassword]=useState("");
 const [confirm,setConfirm]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function submit(event:React.FormEvent<HTMLFormElement>) {
  event.preventDefault(); setError(""); setMessage("");
  if(password!==confirm){setError("The passwords do not match.");return;}
  setBusy(true);
  try {
   const supabase=createClient();
   const result=await supabase.auth.updateUser({password});
   if(result.error) throw result.error;
   setMessage("Your password has been updated. You can now sign in.");
  } catch(e) {setError(e instanceof Error?e.message:"Unable to update password. Request a fresh reset link.");}
  finally {setBusy(false);}
 }
 return <form className="auth-form" onSubmit={submit}>
  <label>New password<input type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
  <label>Confirm new password<input type="password" minLength={8} required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Enter it again"/></label>
  {error&&<p className="auth-error" role="alert">{error}</p>}
  {message&&<p className="auth-success" role="status">{message}</p>}
  <button className="auth-submit" disabled={busy}>{busy?"Updating…":"Update password"}</button>
 </form>;
}
