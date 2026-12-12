async function refreshPilot(){
 const status=document.getElementById("status");
 const dot=document.getElementById("status-dot");
 try{
  const response=await fetch("/api/status",{cache:"no-store"});
  const data=await response.json();
  if(!response.ok)throw new Error("status_unavailable");
  status.textContent=data.database==="connected"?"Serveur actif · Neon connecté · schéma "+data.schema:"Serveur actif · base de données "+data.database;
  if(data.database==="connected")dot.classList.add("ok");
  const overview=await fetch("/api/overview",{cache:"no-store"});
  if(overview.ok){
   const stats=await overview.json();
   document.getElementById("opportunities").textContent=stats.opportunities;
   document.getElementById("tasks").textContent=stats.active_tasks;
   document.getElementById("approvals").textContent=stats.pending_approvals;
  }
 }catch(error){status.textContent="Connexion aux services indisponible · nouvelle vérification au prochain chargement";}
}
refreshPilot();
