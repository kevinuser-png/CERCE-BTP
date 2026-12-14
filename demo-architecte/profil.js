// Profil du cabinet, repris du prospectus CERCE-BTP
const PROFIL = {
  nom: "CERCE-BTP Ingénieurs-Conseils",
  devise: "La qualité, le travail bien fait et la satisfaction du client.",
  bio: "Cabinet d’études, de recherche, de réalisations, de contrôles et d’expertises en bâtiments et travaux publics, créé en août 2015 à Pala (Tchad). Autorisation N° 056/MCI/SG/DI/015.",
  domaines: ["Routes et ponts", "Bâtiments", "Assainissement", "Aménagement du territoire", "Études topographiques", "Adduction d’eau : forages, équipements hydrauliques, canalisations", "Aménagements hydro-agricoles et barrages", "Études économiques et de rentabilité", "Expertises et évaluations", "Plans de circulation", "Études d’impact environnemental", "Vente et transport de matériaux de construction", "Études de prix et dossiers d’appels d’offres", "Plans architecturaux et d’exécution", "Sous-traitance de marchés BTP"],
  competences: ["Études préliminaires, de faisabilité et d’avant-projet", "Dossiers de consultation et études d’exécution", "Supervision, contrôle qualité et réception des travaux", "Calcul et modélisation de structures", "Gestion de projets", "Formation et encadrement, conseil technique"],
  logiciels: ["ArchiCAD", "AutoCAD", "Robot", "RDM6", "Piste 5.0", "Microsoft Project"],
  images: ["images/etage1.png", "images/etage2.png", "images/etage3.png"],
  contact: { siege: "Pala, quartier Badadji, à côté de l’agence Abou-Salam", tels: ["+235 69 50 60 55", "+237 697 78 50 90"], email: "walirafils@gmail.com" }
};

(() => {
  const z = document.querySelector("#profil");
  if (!z) return;
  const liste = (l, c) => `<ul class="${c}">${l.map(x => `<li>${x}</li>`).join("")}</ul>`, p = PROFIL;
  z.innerHTML = `<div class="entete"><img src="images/logo.png" alt="Logo CERCE-BTP"><h2>${p.nom}</h2><p><em>${p.devise}</em></p></div>
    <h3>L’ingénieur Walira</h3><p>Bâtir juste, bâtir durable : l’ingénieur Walira met la rigueur du calcul et le sens du détail au service de chaque projet. De l’étude du terrain à la réception des travaux, il accompagne ses clients avec exigence et proximité, pour que chaque ouvrage soit solide, beau et fidèle à leurs attentes.</p>
    <p>${p.bio}</p>
    <div class="etages">${p.images.map(s => `<img src="${s}" alt="Bâtiment à étages">`).join("")}</div>
    <h3>Domaines d’intervention</h3>${liste(p.domaines, "puces")}
    <h3>Compétences</h3>${liste(p.competences, "puces")}
    <h3>Logiciels maîtrisés</h3>${liste(p.logiciels, "badges")}
    <h3>Contact</h3><p>${p.contact.siege}<br>${p.contact.tels.map(t => `<a href="tel:${t.replace(/ /g, "")}">${t}</a>`).join(" · ")}<br><a href="mailto:${p.contact.email}">${p.contact.email}</a></p>`;
})();
