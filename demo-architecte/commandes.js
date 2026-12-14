// Devis, paiement et déblocage des plans (client et admin)
(async () => {
  const admin = !!document.querySelector("#listeCommandes");
  const zone = $(admin ? "#listeCommandes" : "#mesCommandes");
  const p = await API.profil().catch(() => null);
  if (!p) return;
  const ok = r => { if (r.error) throw new Error(r.error.message); return r.data; };
  const noms = { devis: "Devis en attente", a_payer: "À payer", a_verifier: "Paiement à vérifier", valide: "Plan débloqué", refuse: "Paiement refusé" };
  const fcfa = n => n ? `${n.toLocaleString("fr-FR")} FCFA` : "";
  const moyens = () => PAIEMENTS.map(m => {
    const dispo = m.especes || m.numero;
    return `<label class="moyen"><input type="radio" name="moyen" value="${m.id}" required ${dispo ? "" : "disabled"}>
      ${m.logo ? `<img src="images/paiement/${m.logo}.png" alt="">` : ""}<span><b>${m.nom}</b><br>${m.especes ? "Au cabinet" : dispo ? esc([m.banque, m.numero, m.titulaire].filter(Boolean).join(" · ")) : "Bientôt disponible"}</span></label>`;
  }).join("");
  const afficher = async () => {
    const l = ok(await db.from("commandes").select("*").order("created_at", { ascending: false }));
    const clients = admin ? Object.fromEntries((await API.clients()).map(c => [c.id, `${c.nom} · ${c.tel || ""}`])) : {};
    zone.innerHTML = l.map(c => {
      let h = `<div class="commande" data-id="${c.id}"><h3>${esc(c.objet)}</h3>${admin ? `<p>${esc(clients[c.user_id] || "Client")}</p>` : ""}
        <p><span class="etat ${c.statut}">${noms[c.statut]}</span> <b>${fcfa(c.montant)}</b></p>`;
      if (admin) {
        if (c.statut === "devis" || c.statut === "a_payer") h += `<form data-f="devis"><input name="montant" type="number" min="1" placeholder="Montant en FCFA" value="${c.montant || ""}" required><button class="btn vert">Envoyer le devis</button></form>`;
        if (c.statut === "a_verifier") h += `<p>Moyen : ${esc(c.moyen)}<br>Référence : ${esc(c.reference || "aucune")}</p>
          ${c.preuve ? `<button class="btn" data-voir="preuves" data-chemin="${esc(c.preuve)}">Voir la preuve</button>` : ""}
          <form data-f="valider"><label>Fichier du plan à débloquer<input name="plan" type="file" accept="image/*,.pdf" required></label><button class="btn vert">Valider et débloquer</button></form>
          <button class="btn" data-refuser>Refuser</button>`;
      } else {
        if (c.statut === "a_payer" || c.statut === "refuse") h += `<form data-f="payer">${moyens()}<input name="reference" placeholder="Référence de la transaction"><label>Preuve (capture ou PDF)<input name="preuve" type="file" accept="image/*,.pdf"></label><button class="btn vert">Envoyer ma preuve de paiement</button></form>`;
        if (c.statut === "valide") h += `<button class="btn vert" data-voir="plans-prives" data-chemin="${esc(c.fichier)}">Voir mon plan</button>`;
      }
      return h + `<p class="msg" role="status"></p></div>`;
    }).join("") || "<p>Aucune commande. Demandez le plan d’un bâtiment depuis la galerie.</p>";
  };
  const erreur = (el, x) => { const m = el.closest(".commande")?.querySelector(".msg"); m ? m.textContent = x.message : alert(x.message); };

  zone.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, id = +f.closest(".commande").dataset.id, d = new FormData(f), b = f.querySelector("button");
    b.disabled = true;
    try {
      if (f.dataset.f === "devis") ok(await db.from("commandes").update({ montant: +d.get("montant"), statut: "a_payer" }).eq("id", id));
      if (f.dataset.f === "valider") {
        const fichier = await API.importerPlanPrive(d.get("plan"));
        ok(await db.from("commandes").update({ fichier, statut: "valide" }).eq("id", id));
      }
      if (f.dataset.f === "payer") {
        const file = d.get("preuve"); let chemin = null;
        if (file.size) { chemin = `${p.id}/${crypto.randomUUID()}.${file.name.split(".").pop()}`; ok(await db.storage.from("preuves").upload(chemin, file)); }
        ok(await db.rpc("declarer_paiement", { cid: id, p_moyen: d.get("moyen"), p_reference: d.get("reference").trim(), p_preuve: chemin }));
      }
      await afficher();
    } catch (x) { erreur(f, x); b.disabled = false; }
  });
  zone.addEventListener("click", async e => {
    const t = e.target;
    try {
      if (t.dataset.voir) {
        const u = ok(await db.storage.from(t.dataset.voir).createSignedUrl(t.dataset.chemin, 600)).signedUrl;
        const a = document.createElement("a"); a.href = u; a.textContent = "Ouvrir le document (lien valable 10 min)"; a.target = "_blank"; a.rel = "noopener"; t.replaceWith(a);
      }
      if ("refuser" in t.dataset) { ok(await db.from("commandes").update({ statut: "refuse" }).eq("id", +t.closest(".commande").dataset.id)); await afficher(); }
    } catch (x) { erreur(t, x); }
  });
  if (!admin) document.addEventListener("click", async e => {
    const objet = e.target.dataset.devis;
    if (!objet) return;
    if (objet === "Plan sur mesure") { $("#surMesure").hidden = false; return; }
    try { ok(await db.from("commandes").insert({ objet })); location.hash = "paiements"; await afficher(); } catch (x) { alert(x.message); }
  });
  if (!admin) $("#surMesure").onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try {
      if (DEMO) localStorage.setItem("cerce-client", JSON.stringify({ nom: d.nom, tel: d.tel }));
      ok(await db.from("commandes").insert({ objet: `Sur mesure, ${d.nom}, ${d.tel} : ${d.desc}` }));
      e.target.reset(); e.target.hidden = true; await afficher();
    } catch (x) { alert(x.message); }
  };
  window.prete = true;
  const maj = () => afficher().catch(x => zone.textContent = "Paiements indisponibles : " + x.message);
  addEventListener("hashchange", maj); maj();
})();
