(async () => {
  const moi = await exiger("admin"), STATUTS = ["Contact", "Négociation", "Devis", "Commande"];
  let canal = null;
  const demandes = async () => {
    const d = await API.demandes();
    $("#stats").innerHTML = [["Demandes", d.length], ["En cours", d.filter(x => x.statut < 3).length]].map(([n, v]) => `<div class="carte"><div><h3>${v}</h3>${n}</div></div>`).join("");
    $("#listeDemandes").innerHTML = d.map(x => `<div class="carte"><div><strong>${esc(x.nom)}</strong> · ${esc(x.tel)}<br>${esc(x.lieu)} · ${esc(x.dim)} · ${x.chambres} ch. · ${x.etages} étage(s) · Budget : ${esc(x.budget || "non précisé")}
      <p>${esc(x.description)}</p><select data-id="${x.id}">${STATUTS.map((s, n) => `<option value="${n}" ${n === x.statut ? "selected" : ""}>${s}</option>`).join("")}</select></div></div>`).join("<br>") || "<p>Aucune demande.</p>";
  };
  $("#listeDemandes").onchange = async e => { if (e.target.dataset.id) await API.changerStatut(e.target.dataset.id, +e.target.value); };
  const plans = async () => {
    const p = await API.plans();
    $("#mesPlans").innerHTML = p.map(x => `<p class="bulle">${esc(x.nom)} · ${x.surface} m² <button data-sup="${x.id}">Supprimer</button></p>`).join("") || "<p>Aucun bâtiment.</p>";
  };
  $("#mesPlans").onclick = async e => { const i = e.target.dataset.sup; if (i && confirm("Supprimer ce bâtiment ?")) { await API.supprimerPlan(i); plans(); } };
  $("#formPlan").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), d = Object.fromEntries(f);
    try { await API.ajouterPlan({ nom: d.nom, type: d.type, surface: +d.surface, chambres: +d.chambres, etages: +d.etages, texte: d.texte }, f.getAll("photos").filter(x => x.size));
      e.target.reset(); $("#infoPlan").textContent = "Bâtiment ajouté."; plans(); } catch (x) { $("#infoPlan").textContent = x.message; }
  };
  const moderation = async () => {
    const [att, ok] = await Promise.all([API.avis(true), API.avis(false)]);
    const ligne = (a, bouton) => `<p class="bulle"><strong>${esc(a.nom)}</strong> ${"★".repeat(a.note)}<br>${esc(a.texte)}<br>${bouton}<button data-refus="${a.id}">Supprimer</button></p>`;
    $("#avisListe").innerHTML = att.map(a => ligne(a, `<button data-ok="${a.id}">Publier</button> `)).join("") + ok.map(a => ligne(a, "Publié · ")).join("") || "<p>Aucun avis.</p>";
  };
  $("#avisListe").onclick = async e => {
    const { ok, refus } = e.target.dataset;
    if (ok) await API.validerAvis(ok); else if (refus) await API.refuserAvis(refus); else return;
    moderation();
  };
  const charger = async () => { const c = $("#client").value; if (c) $("#messages").innerHTML = bulles(await API.messages(c), moi.id); };
  const messagerie = async () => {
    if (!$("#client").options.length) {
      const c = await API.clients();
      $("#client").innerHTML = c.map(x => `<option value="${x.id}">${esc(x.nom)}</option>`).join("");
    }
    if (canal) API.quitter(canal);
    const c = $("#client").value; if (c) canal = API.ecouter(c, charger);
    charger();
  };
  $("#client").onchange = messagerie;
  $("#envoi").onsubmit = async e => {
    e.preventDefault(); const c = $("#client").value; if (!c) return;
    try { await API.envoyerMessage(c, $("#texte").value.trim()); $("#texte").value = ""; await charger(); } catch (x) { alert(x.message); }
  };
  routeur(["demandes", "batiments", "moderation", "paiements", "messagerie"], v => ({ demandes, batiments: plans, moderation, messagerie })[v]?.());
})();
