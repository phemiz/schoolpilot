"use client";
import {FormEvent,useState} from "react";
import {useRouter} from "next/navigation";
import {CheckCircle2,Copy,Link2,Plus,Trash2,Users} from "lucide-react";
import {createClient} from "@/lib/supabase/client";

type Staff={id:string;staff_number:string;first_name:string;last_name:string;job_title:string|null;employment_status:string;profile_id:string|null};
type Invitation={id:string;staff_id:string;email:string;expires_at:string;created_at:string;accepted_at:string|null;revoked_at:string|null};
function getInvitationExpiry(){return new Date(Date.now()+7*24*60*60*1000).toISOString();}
export function StaffManager({schoolId,initialStaff,initialInvitations}:{schoolId:string;initialStaff:Staff[];initialInvitations:Invitation[]}){
 const router=useRouter();
 const [number,setNumber]=useState("");const [first,setFirst]=useState("");const [last,setLast]=useState("");const [title,setTitle]=useState("");const [status,setStatus]=useState("active");
 const [emailByStaff,setEmailByStaff]=useState<Record<string,string>>({});
 const [generatedLinks,setGeneratedLinks]=useState<Record<string,string>>({});
 const [busyStaff,setBusyStaff]=useState<Record<string,boolean>>({});
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
 async function addStaff(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("staff").insert({school_id:schoolId,staff_number:number.trim(),first_name:first.trim(),last_name:last.trim(),job_title:title.trim()||null,employment_status:status});if(error)throw error;setNumber("");setFirst("");setLast("");setTitle("");setStatus("active");setSuccess("Staff record added.");router.refresh();}
  catch(x){setError(x instanceof Error?x.message:"Could not add this staff member. Check that the staff number is unique.");}
  finally{setBusy(false);}
 }
 async function createInvitation(s:Staff){
  const email=(emailByStaff[s.id]||"").trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address for "+s.first_name+" "+s.last_name+".");return;}
  setBusyStaff(old=>({...old,[s.id]:true}));setError("");setSuccess("");
  try{
   const db=createClient();const {data:{user},error:authError}=await db.auth.getUser();
   if(authError||!user)throw new Error("Your session has expired. Sign in again.");
   const random=new Uint8Array(32);crypto.getRandomValues(random);
   const token=btoa(String.fromCharCode(...random)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
   const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
   const tokenHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
   const {error:revokeError}=await db.from("staff_invitations").update({revoked_at:new Date().toISOString()})
    .eq("school_id",schoolId).eq("staff_id",s.id).is("accepted_at",null).is("revoked_at",null);
   if(revokeError)throw revokeError;
   const expiresAt=getInvitationExpiry();
   const {error:insertError}=await db.from("staff_invitations").insert({
    school_id:schoolId,staff_id:s.id,email,role:"teacher",token_hash:tokenHash,
    invited_by:user.id,expires_at:expiresAt
   });
   if(insertError)throw insertError;
   const link=window.location.origin+"/accept-invitation?token="+encodeURIComponent(token);
   setGeneratedLinks(old=>({...old,[s.id]:link}));
   setSuccess("Invitation link created for "+email+". Copy it and send it privately; it expires in seven days.");
   router.refresh();
  }catch(x){setError(x instanceof Error?x.message:"Could not create this invitation. Confirm the staff member is active and not already linked.");}
  finally{setBusyStaff(old=>({...old,[s.id]:false}));}
 }
 async function copyLink(staffId:string){
  const link=generatedLinks[staffId];if(!link)return;
  try{await navigator.clipboard.writeText(link);setSuccess("Invitation link copied. Send it privately to the invited teacher.");}
  catch{setError("Clipboard access was blocked. Select and copy the invitation link shown below.");}
 }
 async function removeStaff(s:Staff){
  if(s.profile_id){setError("A linked staff account cannot be deleted here. Change employment status instead.");return;}
  if(!window.confirm("Delete staff record for "+s.first_name+" "+s.last_name+" ("+s.staff_number+")?"))return;
  setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("staff").delete().eq("id",s.id).eq("school_id",schoolId);if(error)throw error;setSuccess("Staff record deleted.");router.refresh();}
  catch(x){setError(x instanceof Error?x.message:"Could not delete this staff record.");}
 }
 return <div className="academic-page-grid">
  <section className="academic-panel"><div className="academic-panel-heading"><span className="academic-icon"><Plus size={19}/></span><div><h2>Add staff member</h2><p>Register teachers and other school employees.</p></div></div>
   <form className="academic-form" onSubmit={addStaff}>
    <label>Staff number<input required maxLength={40} value={number} onChange={e=>setNumber(e.target.value)} placeholder="e.g. STF/001"/></label>
    <label style={{marginTop:14}}>First name<input required minLength={2} maxLength={80} value={first} onChange={e=>setFirst(e.target.value)} placeholder="First name"/></label>
    <label style={{marginTop:14}}>Last name<input required minLength={2} maxLength={80} value={last} onChange={e=>setLast(e.target.value)} placeholder="Surname"/></label>
    <label style={{marginTop:14}}>Job title (optional)<input maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Mathematics Teacher"/></label>
    <label style={{marginTop:14}}>Employment status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="active">Active</option><option value="on_leave">On leave</option><option value="inactive">Inactive</option></select></label>
    {error&&<p className="academic-error" role="alert">{error}</p>}{success&&<p className="academic-success" role="status">{success}</p>}
    <button className="academic-submit" disabled={busy}><Plus size={16}/>{busy?"Saving…":"Add staff member"}</button>
   </form>
  </section>
  <section className="academic-panel"><div className="academic-panel-heading"><span className="academic-icon"><Users size={19}/></span><div><h2>Staff register</h2><p>{initialStaff.length} staff member{initialStaff.length===1?"":"s"} recorded.</p></div></div>
   {initialStaff.length===0?<div className="academic-empty"><Users size={27}/><b>No staff records yet</b><span>Add your teachers and other employees.</span></div>:
    <div className="academic-session-list">{initialStaff.map(s=>{
     const invite=initialInvitations.find(x=>x.staff_id===s.id);
     return <article className="academic-session-row staff-register-row" key={s.id}><div className="staff-register-main">
      <b>{s.last_name}, {s.first_name}</b><small>{s.staff_number} · {s.job_title||"Job title not set"} · {s.employment_status.replaceAll("_"," ")}</small>
      {s.profile_id?<span className="staff-account-linked"><CheckCircle2 size={13}/> Account linked</span>:
       s.employment_status!=="active"?<small>Activate this staff record before inviting a teacher account.</small>:
       <div className="staff-invite-box">
        {invite?<span className="staff-invite-status">Previous invitation for <b>{invite.email}</b> · expiry {new Date(invite.expires_at).toLocaleDateString()}. You can create a replacement link.</span>:null}
        <label htmlFor={"teacher-email-"+s.id}>Teacher account email</label>
        <input id={"teacher-email-"+s.id} type="email" value={emailByStaff[s.id]??invite?.email??""} onChange={e=>setEmailByStaff(old=>({...old,[s.id]:e.target.value}))} placeholder="teacher@example.com"/>
        <div className="staff-invite-actions"><button type="button" className="primary" disabled={!!busyStaff[s.id]} onClick={()=>createInvitation(s)}><Link2 size={13}/>{busyStaff[s.id]?"Creating…":invite?"Create new link":"Create invitation link"}</button>
         {generatedLinks[s.id]&&<button type="button" onClick={()=>copyLink(s.id)}><Copy size={13}/>Copy link</button>}
        </div>
        {generatedLinks[s.id]&&<span className="staff-invite-status"><a href={generatedLinks[s.id]} target="_blank" rel="noreferrer">Open invitation link</a> · link is shown only until this page is refreshed.</span>}
       </div>}
     </div>
     {!s.profile_id&&<button type="button" className="academic-delete" onClick={()=>removeStaff(s)} title="Delete unlinked staff record"><Trash2 size={16}/></button>}
    </article>;
    })}</div>}
   {error&&<p className="academic-error" role="alert">{error}</p>}{success&&<p className="academic-success" role="status">{success}</p>}
  </section>
 </div>;
}
