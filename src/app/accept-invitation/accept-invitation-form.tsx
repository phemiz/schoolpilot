"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {AlertTriangle,CheckCircle2,ShieldCheck} from "lucide-react";
import {createClient} from "@/lib/supabase/client";

export function AcceptInvitationForm({token}:{token:string}){
 const router=useRouter();const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
 async function accept(){
  setBusy(true);setError("");setSuccess("");
  try{
   const db=createClient();
   const {data:{user},error:authError}=await db.auth.getUser();
   if(authError||!user)throw new Error("Please sign in again before accepting this invitation.");
   if(!user.email_confirmed_at)throw new Error("Confirm your email address before accepting this invitation.");
   const {data,error:claimError}=await db.rpc("accept_staff_invitation",{p_token:token});
   if(claimError)throw claimError;
   setSuccess("Your teacher account is now linked to the school.");
   if(data?.school_id){router.push("/workspace");router.refresh();}
  }catch(reason){setError(reason instanceof Error?reason.message:"Unable to accept this invitation. Ask your school administrator for a new link.");}
  finally{setBusy(false);}
 }
 return <section className="academic-panel invitation-auth-panel"><span className="academic-icon"><ShieldCheck size={20}/></span><h2>Confirm your teacher access</h2><p>This invitation will link your signed-in, verified email account to the staff record prepared by your school. Your school role will be Teacher.</p><button type="button" className="academic-submit" onClick={accept} disabled={busy||!token}>{busy?"Accepting invitation…":"Accept invitation"}</button>{error&&<p className="academic-error" role="alert"><AlertTriangle size={15}/>{error}</p>}{success&&<p className="academic-success" role="status"><CheckCircle2 size={15}/>{success}</p>}</section>;
}
