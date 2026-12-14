// common.js : garde d'accès commune. Sans session valide, retour à la connexion.
const $ = s => document.querySelector(s);
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const bulles = (l, moi) => l.map(m => `<p class="bulle ${m.sender_id === moi ? "" : "arch"}">${esc(m.texte)}</p>`).join("") || "<p>Aucun message.</p>";
async function exiger(role) {
  if (!MODE_SUPABASE && !DEMO) { document.body.innerHTML = "<p style='padding:24px'>Renseignez config.js (voir LISEZ-MOI.md).</p>"; throw 0; }
  const p = await API.profil().catch(() => null);
  if (!p) { location.replace("connexion.html"); throw 0; }
  if (p.role !== role) { location.replace(p.role === "admin" ? "admin.html" : "client.html"); throw 0; }
  $("#sortir").onclick = async () => { await API.deconnexion(); location.replace("index.html"); };
  return p;
}
function routeur(vues, apres) {   // affiche la section #<nom> selon le hash
  const aller = () => {
    const h = location.hash.slice(1), v = vues.includes(h) ? h : vues[0];
    document.querySelectorAll("section").forEach(s => s.classList.toggle("actif", s.id === v));
    apres && apres(v);
  };
  addEventListener("hashchange", aller); aller();
}
