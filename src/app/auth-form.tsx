"use client";
import { FormEvent,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
type Mode="login"|"signup";
export function AuthForm({mode}:{mode:Mode}) {
 const router=useRouter(); const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [fullName,setFullName]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   const supabase=createClient();
   const requestedNext=new URLSearchParams(window.location.search).get("next");
   const nextPath=requestedNext&&requestedNext.startsWith("/")&&!requestedNext.startsWith("//")?requestedNext:"/workspace";
   if(mode==="signup"){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:fullName.trim()},emailRedirectTo:`${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`}});
    if(error)throw error;
    if(!data.session){setMessage("Account created. Check your email and follow the confirmation link to continue accepting the invitation.");return;}
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
   }
   router.push(nextPath);router.refresh();
  }catch(x){setError(x instanceof Error?x.message:"Something went wrong. Please try again.");}
  finally{setBusy(false);}
 }
 async function sendReset(){
  setBusy(true);setError("");setMessage("");
  try{const supabase=createClient();const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/auth/callback?next=/reset-password`});if(error)throw error;setMessage("If an account exists for this email, a password-reset link has been sent. Check your inbox and spam folder.");}
  catch(x){setError(x instanceof Error?x.message:"Unable to request a password reset.");}finally{setBusy(false);}
 }
 return <form className="auth-form" onSubmit={submit}>{mode==="signup"&&<label>Full name<input autoComplete="name" required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label>}<label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@school.com"/></label><label>Password<input type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>{mode==="login"&&<button type="button" className="auth-forgot" disabled={busy} onClick={sendReset}>Forgot password? Send reset email</button>}{error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-success" role="status">{message}</p>}<button className="auth-submit" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button><p className="auth-switch">{mode==="login"?"New to SchoolPilot?":"Already have an account?"} <Link href={mode==="login"?"/signup":"/login"}>{mode==="login"?"Create an account":"Sign in"}</Link></p></form>;
}
