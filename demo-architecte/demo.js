// MODE DÉMO : actif seulement si config.js est vide. Données gardées dans ce navigateur.
const DEMO = !SUPABASE_URL && !SUPABASE_ANON_KEY;
if (DEMO) (() => {
  const lire = () => { try { return JSON.parse(localStorage.getItem("cerce-demo")); } catch { return null; } };
  const noms = ["Palmier", "Arche", "Jardin", "Moderne", "Soleil", "Colonnes"];
  const S = lire() || { demandes: [], avis: [], messages: [], commandes: [], fichiers: {},
    plans: noms.map((n, i) => ({ id: i + 1, nom: "Villa " + n, type: "Villa", surface: 150 + i * 5, chambres: 3, etages: 1, texte: "Villa de démonstration.", images: [`images/villa${i + 1}.jpg`] })) };
  const garder = () => { try { localStorage.setItem("cerce-demo", JSON.stringify(S)); } catch { alert("Démo : fichier trop lourd, utilisez une petite image."); } };
  const neuf = (t, o) => { S[t].unshift({ id: Date.now(), created_at: new Date().toISOString(), ...o }); garder(); };
  const maj = (t, id, o) => { Object.assign(S[t].find(x => x.id == id), o); garder(); };
  const retirer = (t, id) => { S[t] = S[t].filter(x => x.id != id); garder(); };
  const url = f => new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(f); });
  const depot = async (chemin, f) => { S.fichiers[chemin] = await url(f); garder(); };
  const fiche = () => JSON.parse(localStorage.getItem("cerce-client") || "null") || { nom: "Client démo", tel: "" };
  const role = () => location.pathname.endsWith("admin.html") ? "admin" : "client";
  Object.assign(API, {
    profil: async () => ({ id: "demo", nom: role() === "admin" ? "Administrateur" : fiche().nom, tel: fiche().tel, role: role() }),
    deconnexion: async () => sessionStorage.removeItem("cerce-co"),
    plans: async () => S.plans,
    ajouterPlan: async (p, f = []) => neuf("plans", { ...p, images: await Promise.all(f.map(url)) }),
    supprimerPlan: async id => retirer("plans", id),
    creerDemande: async o => neuf("demandes", { statut: 0, ...o }),
    demandes: async () => S.demandes,
    changerStatut: async (id, statut) => maj("demandes", id, { statut }),
    avis: async (attente = false) => S.avis.filter(a => a.valide === !attente),
    envoyerAvis: async a => neuf("avis", { ...a, valide: false }),
    validerAvis: async id => maj("avis", id, { valide: true }),
    refuserAvis: async id => retirer("avis", id),
    messages: async () => [...S.messages].reverse(),
    envoyerMessage: async (c, texte) => neuf("messages", { texte, sender_id: role() === "admin" ? "admin" : "demo" }),
    clients: async () => [{ id: "demo", ...fiche() }],
    ecouter: () => null, quitter: () => {},
    importerPlanPrive: async f => { const c = "plan-" + Date.now(); await depot(c, f); return c; }
  });
  db = {
    from: t => ({
      select: () => ({ order: async () => ({ data: S[t] }) }),
      insert: async o => { neuf(t, { statut: "devis", user_id: "demo", ...o }); return {}; },
      update: o => ({ eq: async (k, id) => { maj(t, id, o); return {}; } })
    }),
    rpc: async (n, a) => {
      if (a.p_moyen !== "especes" && !a.p_reference && !a.p_preuve) return { error: { message: "Indiquez une référence ou joignez une preuve" } };
      maj("commandes", a.cid, { statut: "a_verifier", moyen: a.p_moyen, reference: a.p_reference, preuve: a.p_preuve }); return {};
    },
    storage: { from: () => ({
      upload: async (c, f) => { await depot(c, f); return {}; },
      createSignedUrl: async c => ({ data: { signedUrl: URL.createObjectURL(await (await fetch(S.fichiers[c])).blob()) } })
    }) }
  };
})();
