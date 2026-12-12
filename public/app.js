import { createAuthClient } from "@neon/auth";

const authClient=createAuthClient(import.meta.env.VITE_NEON_AUTH_URL);
const $=id=>document.getElementById(id);
let signupMode=false;
let pendingEmail="";

function message(text,isError=false){$("auth-message").textContent=text;$("auth-message").classList.toggle("error",isError);}
function setSignupMode(value){
 signupMode=value;
 $("auth-title").textContent=value?"Créer le compte propriétaire":"Connexion sécurisée";
 $("name-label").hidden=!value;
 $("auth-name").hidden=!value;
 $("auth-name").required=value;
 $("auth-submit").textContent=value?"Créer mon compte":"Se connecter";
 $("auth-toggle").textContent=value?"J'ai déjà un compte":"Créer le compte propriétaire";
 $("auth-password").autocomplete=value?"new-password":"current-password";
 message("");
}
async function refreshSession(){
 try{
  const {data,error}=await authClient.getSession();
  if(error)throw error;
  const user=data?.user;
  $("auth-forms").hidden=!!user;
  $("signed-in").hidden=!user;
  $("auth-state").textContent=user?"Connecté":"Non connecté";
  $("signed-user").textContent=user?user.email:"";
 }catch(error){message("Impossible de vérifier la session. Réessaie.",true);}
}
$("auth-toggle").addEventListener("click",()=>setSignupMode(!signupMode));
$("auth-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const email=$("auth-email").value.trim();
 const password=$("auth-password").value;
 const submit=$("auth-submit");
 submit.disabled=true;
 try{
  if(signupMode){
   const name=$("auth-name").value.trim();
   const {error}=await authClient.signUp.email({email,password,name});
   if(error)throw error;
   pendingEmail=email;
   $("auth-form").hidden=true;
   $("verify-form").hidden=false;
   message("Compte créé. Vérifie ta boîte e-mail et saisis le code reçu.");
  }else{
   const {error}=await authClient.signIn.email({email,password});
   if(error)throw error;
   message("Connexion réussie.");
   await refreshSession();
  }
 }catch(error){message(error.message||"Échec de l'opération. Vérifie les informations et réessaie.",true);}
 finally{submit.disabled=false;}
});
$("verify-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const otp=$("auth-otp").value.trim();
 try{
  const {error}=await authClient.emailOtp.verifyEmail({email:pendingEmail,otp});
  if(error)throw error;
  $("verify-form").hidden=true;
  message("Adresse vérifiée. Connexion en cours…");
  await refreshSession();
 }catch(error){message(error.message||"Code invalide ou expiré.",true);}
});
$("resend-otp").addEventListener("click",async()=>{
 try{
  const {error}=await authClient.emailOtp.sendVerificationOtp({email:pendingEmail,type:"email-verification"});
  if(error)throw error;
  message("Un nouveau code a été envoyé.");
 }catch(error){message(error.message||"Impossible de renvoyer le code.",true);}
});
$("sign-out").addEventListener("click",async()=>{
 try{const {error}=await authClient.signOut();if(error)throw error;message("Déconnexion effectuée.");await refreshSession();}
 catch(error){message("La déconnexion a échoué. Réessaie.",true);}
});

function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function opportunityCard(item){
 const payout=(item.details?.payout_methods||[]).join(", ");
 const threshold=item.details?.payout_threshold||"Paiement à confirmer";
 const limitations=(item.details?.limitations||[]).slice(0,2).join(" · ");
 const eligibility=item.eligibility_status==="eligible"?"Éligibilité confirmée":item.eligibility_status==="ineligible"?"Non accessible":"À vérifier";
 return `<article class="opportunity-card">
  <div class="opportunity-top"><span class="category-tag">${escapeHtml(item.category)}</span><span class="score">Score ${escapeHtml(item.score??"—")}/100</span></div>
  <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>
  <div class="opportunity-meta"><span>${escapeHtml(eligibility)}</span><span>${escapeHtml(item.risk_level)} risque</span></div>
  <div class="payout"><strong>Paiement :</strong> ${escapeHtml(payout||threshold)}<br><span>${escapeHtml(threshold)}</span></div>
  ${limitations?`<p class="limitations">${escapeHtml(limitations)}</p>`:""}
  <a class="source-link" href="${escapeHtml(item.url||"#")}" target="_blank" rel="noopener noreferrer">Consulter la source</a>
 </article>`;
}
async function refreshOpportunities(){
 const list=$("opportunity-list");
 try{
  const response=await fetch("/api/opportunities",{cache:"no-store"});
  if(!response.ok)throw new Error("unavailable");
  const data=await response.json();
  $("opportunity-count").textContent=data.items.length+" trouvée(s)";
  list.innerHTML=data.items.length?data.items.map(opportunityCard).join(""):'<p class="empty-state">Aucune opportunité pour le moment. La veille sera enrichie progressivement.</p>';
 }catch(error){list.innerHTML='<p class="empty-state">Impossible de charger les opportunités.</p>';}
}
async function refreshSources(){
 const list=$("source-list");
 try{
  const response=await fetch("/api/sources",{cache:"no-store"});
  if(!response.ok)throw new Error("unavailable");
  const data=await response.json();
  list.innerHTML=data.items.length?data.items.map(source=>{
   const label=source.last_scan_status==="success"?"Accessible":source.last_scan_status==="failed"?"Échec du contrôle":"Jamais contrôlée";
   const when=source.last_scanned_at?new Date(source.last_scanned_at).toLocaleString("fr-FR"):"Aucun contrôle effectué";
   return `<article class="source-row"><div><strong>${escapeHtml(source.name)}</strong><small>${escapeHtml(when)}</small></div><span class="source-state">${escapeHtml(label)}</span><a href="${escapeHtml(source.base_url)}" target="_blank" rel="noopener noreferrer">Source officielle</a></article>`;
  }).join(""):'<p class="empty-state">Aucune source enregistrée.</p>';
 }catch(error){list.innerHTML='<p class="empty-state">Impossible de charger les sources.</p>';}
}
async function refreshPilot(){
 try{
  const response=await fetch("/api/status",{cache:"no-store"});
  const data=await response.json();
  if(!response.ok)throw new Error("status_unavailable");
  $("status").textContent=data.database==="connected"?"Serveur actif · Neon connecté · schéma "+data.schema:"Serveur actif · base de données "+data.database;
  if(data.database==="connected")$("status-dot").classList.add("ok");
  const overview=await fetch("/api/overview",{cache:"no-store"});
  if(overview.ok){
   const stats=await overview.json();
   $("opportunities").textContent=stats.opportunities;
   $("tasks").textContent=stats.active_tasks;
   $("approvals").textContent=stats.pending_approvals;
  }
 }catch(error){$("status").textContent="Connexion aux services indisponible · nouvelle vérification au prochain chargement";}
}
setSignupMode(false);
refreshSession();
refreshPilot();
refreshOpportunities();\nrefreshSources();
