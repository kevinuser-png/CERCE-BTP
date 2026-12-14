(async () => {
  const moi = await exiger("client"), STATUTS = ["Contact", "Négociation", "Devis", "Commande"];
  let canal = null;
  $("#salut").textContent = `Bonjour ${moi.nom}`;
  const plans = await API.plans();
  $("#liste").innerHTML = plans.map(p => `<article class="carte"><img src="${esc(p.images[0])}" alt="${esc(p.nom)}">
    <div><h3>${esc(p.nom)}</h3><p>${esc(p.type)} · ${p.surface} m² · ${p.chambres} ch. · ${p.etages} étage(s)</p><p>${esc(p.texte)}</p>
    <p><small>Le plan est disponible uniquement auprès de l’architecte.</small></p>
    <button class="btn vert" data-devis="Plan : ${esc(p.nom)}">Demander le plan</button> <a class="btn" href="#chat" data-plan="${esc(p.nom)}">Discuter de ce projet</a></div></article>`).join("") || "<p>Aucun bâtiment pour le moment.</p>";
  $("#liste").onclick = e => { const n = e.target.dataset.plan; if (n) $("#texte").value = `Bonjour, je suis intéressé par « ${n} ».`; };
  const charger = async () => { const m = await API.messages(moi.id); $("#messages").innerHTML = bulles(m, moi.id); };
  const demandes = async () => {
    const d = await API.demandes();
    $("#mesDemandes").innerHTML = d.map(x => `<p class="bulle">${esc(x.lieu)} · ${esc(x.dim)} · ${x.chambres} ch.<br><strong>${STATUTS[x.statut]}</strong></p>`).join("") || "<p>Aucune demande.</p>";
  };
  const avis = async () => { const a = await API.avis(); $("#lesAvis").innerHTML = a.map(x => `<p class="bulle"><strong>${esc(x.nom)}</strong> ${"★".repeat(x.note)}<br>${esc(x.texte)}</p>`).join("") || "<p>Aucun avis publié.</p>"; };
  $("#envoi").onsubmit = async e => { e.preventDefault(); try { await API.envoyerMessage(moi.id, $("#texte").value.trim()); $("#texte").value = ""; await charger(); } catch (x) { alert(x.message); } };
  $("#form").onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try { await API.creerDemande({ ...d, nom: moi.nom, tel: moi.tel || "", chambres: +d.chambres, etages: +d.etages }); e.target.reset(); $("#ok").textContent = "Demande envoyée."; await demandes(); } catch (x) { $("#ok").textContent = x.message; }
  };
  $("#formAvis").onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try { await API.envoyerAvis({ nom: moi.nom, note: +d.note, texte: d.texte }); e.target.reset(); $("#infoAvis").textContent = "Merci. Votre avis sera publié après validation."; } catch (x) { $("#infoAvis").textContent = x.message; }
  };
  routeur(["galerie", "demande", "paiements", "chat", "avis"], v => {
    if (v === "chat") { charger(); canal = canal || API.ecouter(moi.id, charger); }
    if (v === "demande") demandes();
    if (v === "avis") avis();
  });
})();
