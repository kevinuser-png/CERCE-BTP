// api.js : toute la communication avec Supabase est ici.
// Dans index.html, AVANT api.js :
// <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
// <script src="config.js"></script>   (SUPABASE_URL et SUPABASE_ANON_KEY)
// La clé "anon" est publique par conception : la sécurité vient des règles RLS de schema.sql.
// Ne mettez JAMAIS la clé "service_role" dans ce code.

// Mode démo si config.js est vide ou si la bibliothèque n'a pas pu se charger
let db = (typeof supabase !== "undefined" && SUPABASE_URL && SUPABASE_ANON_KEY)
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const MODE_SUPABASE = !!db;
const fail = ({ error }) => { if (error) throw new Error(error.message); };

const API = {
  // ---------- Authentification ----------
  async inscription({ nom, tel, email, mdp }) {
    const r = await db.auth.signUp({ email, password: mdp, options: { data: { nom, tel } } });
    fail(r); return r.data;
  },
  async connexion(email, mdp) {
    const r = await db.auth.signInWithPassword({ email, password: mdp });
    fail(r); return r.data;
  },
  deconnexion: () => db.auth.signOut(),
  async profil() {            // renvoie {id, nom, tel, role} ou null
    const { data: { user } } = await db.auth.getUser();
    if (!user) return null;
    const r = await db.from("profiles").select("*").eq("id", user.id).single();
    fail(r); return r.data;
  },

  // ---------- Bâtiments ----------
  async plans() {
    const r = await db.from("plans").select("*").order("id"); fail(r); return r.data;
  },
  async ajouterPlan(p, fichiers = []) {       // admin uniquement (RLS)
    const urls = [];
    for (const f of fichiers) {
      const chemin = `${crypto.randomUUID()}.${f.name.split(".").pop().toLowerCase()}`;
      const up = await db.storage.from("photos").upload(chemin, f, { contentType: f.type });
      fail(up);
      urls.push(db.storage.from("photos").getPublicUrl(chemin).data.publicUrl);
    }
    const r = await db.from("plans").insert({ ...p, images: urls }); fail(r);
  },
  async supprimerPlan(id) { fail(await db.from("plans").delete().eq("id", id)); },

  // ---------- Demandes sur mesure ----------
  async creerDemande(d) { fail(await db.from("demandes").insert(d)); },
  async demandes() {                          // client : les siennes ; admin : toutes
    const r = await db.from("demandes").select("*").order("created_at", { ascending: false });
    fail(r); return r.data;
  },
  async changerStatut(id, statut) {           // admin uniquement
    fail(await db.from("demandes").update({ statut }).eq("id", id));
  },

  // ---------- Avis ----------
  async avis(enAttente = false) {
    const r = await db.from("avis").select("*").eq("valide", !enAttente).order("created_at", { ascending: false });
    fail(r); return r.data;
  },
  async envoyerAvis(a) { fail(await db.from("avis").insert({ ...a, valide: false })); },
  async validerAvis(id) { fail(await db.from("avis").update({ valide: true }).eq("id", id)); },
  async refuserAvis(id) { fail(await db.from("avis").delete().eq("id", id)); },

  // ---------- Chat en temps réel ----------
  async messages(conversationId) {
    const r = await db.from("messages").select("*").eq("conversation_id", conversationId).order("created_at");
    fail(r); return r.data;
  },
  async envoyerMessage(conversationId, texte, planId = null) {
    fail(await db.from("messages").insert({ conversation_id: conversationId, texte, plan_id: planId }));
  },
  ecouter(conversationId, quandNouveau) {     // appelle quandNouveau(message) à chaque message reçu
    return db.channel("chat-" + conversationId)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        payload => quandNouveau(payload.new))
      .subscribe();
  },

  async clients() {                           // admin : liste des clients
    const r = await db.from("profiles").select("id,nom,tel").eq("role", "client").order("nom");
    fail(r); return r.data;
  },
  quitter: c => db.removeChannel(c),

  // ---------- Plans privés (admin) ----------
  async importerPlanPrive(fichier) {
    const chemin = `${crypto.randomUUID()}-${fichier.name.replace(/[^\w.-]/g, "_")}`;
    fail(await db.storage.from("plans-prives").upload(chemin, fichier, { contentType: fichier.type }));
    return chemin;
  },
  async lienTemporaire(chemin, secondes = 600) {  // lien valable 10 min, pour montrer un aperçu à un client
    const r = await db.storage.from("plans-prives").createSignedUrl(chemin, secondes);
    fail(r); return r.data.signedUrl;
  }
};
