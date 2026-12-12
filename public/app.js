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
