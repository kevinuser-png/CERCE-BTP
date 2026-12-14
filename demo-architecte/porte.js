// Démo : la connexion n'est demandée qu'au moment d'une demande ou d'une discussion
if (DEMO) {
  const a = document.querySelector("#versAdmin, #versClient"); if (a) a.hidden = false;
  if (document.querySelector("#versAdmin")) {
    const co = () => sessionStorage.getItem("cerce-co");
    const bloquer = (e, suite) => { e.preventDefault(); e.stopImmediatePropagation(); sessionStorage.setItem("cerce-suite", JSON.stringify(suite)); location.href = "connexion.html"; };
    document.addEventListener("click", e => {
      const t = e.target.closest('[data-devis], [data-plan], a[href="#chat"]');
      if (t && !co()) bloquer(e, { devis: t.dataset.devis, plan: t.dataset.plan });
    }, true);
    document.addEventListener("submit", e => { if (!co()) bloquer(e, {}); }, true);
    const s = JSON.parse(sessionStorage.getItem("cerce-suite") || "null");
    if (s && co()) {
      const attente = setInterval(() => {
        if (!window.prete || !document.querySelector("#liste article")) return;
        clearInterval(attente); sessionStorage.removeItem("cerce-suite");
        if (s.devis) { location.hash = "paiements"; [...document.querySelectorAll("[data-devis]")].find(b => b.dataset.devis === s.devis)?.click(); }
        else { location.hash = "chat"; if (s.plan) document.querySelector("#texte").value = `Bonjour, je suis intéressé par « ${s.plan} ».`; }
      }, 100);
    }
  }
}
