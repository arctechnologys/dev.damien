// Clé publique Web3Forms (https://web3forms.com) : elle fait arriver les messages
// du formulaire dans la boîte e-mail. Si elle est vide, le formulaire ouvre
// la messagerie du visiteur avec le message déjà rempli.
const CLE_WEB3FORMS = "298a1380-a772-432d-bcbd-941259cedc6c";
const EMAIL = "nomenjanaharydamien20@gmail.com";

document.documentElement.classList.add("js");

/* Menu mobile */
const boutonMenu = document.querySelector(".menu-bouton");
const menu = document.querySelector(".menu");
function ouvrirMenu(ouvert) {
  menu.classList.toggle("ouvert", ouvert);
  boutonMenu.setAttribute("aria-expanded", ouvert);
  boutonMenu.textContent = ouvert ? "Fermer" : "Menu";
}
boutonMenu.addEventListener("click", () => ouvrirMenu(!menu.classList.contains("ouvert")));
menu.addEventListener("click", (e) => e.target.closest("a") && ouvrirMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("ouvert")) { ouvrirMenu(false); boutonMenu.focus(); }
});

/* Rubrique en cours dans le menu */
const liens = [...menu.querySelectorAll('a[href^="#"]')];
const suivi = new IntersectionObserver((entrees) => {
  entrees.filter((e) => e.isIntersecting).forEach((e) =>
    liens.forEach((a) => a.classList.toggle("ici", a.hash === "#" + e.target.id)));
}, { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("main section[id]").forEach((s) => suivi.observe(s));

/* Filtre des missions */
const filtres = document.querySelectorAll(".filtres button");
const missions = document.querySelectorAll(".mission");
filtres.forEach((bouton) => bouton.addEventListener("click", () => {
  filtres.forEach((b) => b.setAttribute("aria-pressed", b === bouton));
  const type = bouton.dataset.type;
  missions.forEach((m) => { m.hidden = type !== "tout" && m.dataset.type !== type; });
}));

/* Formulaire de contact */
const form = document.querySelector("#formulaire");
const etat = form.querySelector(".etat");
const envoyer = form.querySelector('button[type="submit"]');
const regles = {
  nom: (v) => v ? "" : "Indiquez votre nom.",
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Indiquez une adresse e-mail valide, par exemple nom@exemple.com.",
  message: (v) => v.length >= 10 ? "" : "Décrivez votre besoin en quelques mots (10 caractères au moins).",
};

function verifier(nom) {
  const champ = form.elements[nom];
  const texte = regles[nom](champ.value.trim());
  champ.setAttribute("aria-invalid", texte ? "true" : "false");
  document.getElementById("erreur-" + nom).textContent = texte;
  return !texte;
}
Object.keys(regles).forEach((nom) => form.elements[nom].addEventListener("input", () => {
  if (form.elements[nom].getAttribute("aria-invalid") === "true") verifier(nom);
}));

function afficher(type, texte, lien) {
  etat.className = "etat " + type;
  etat.textContent = texte;
  if (lien) {
    const a = document.createElement("a");
    a.href = lien;
    a.textContent = "Envoyer par ma messagerie";
    etat.append(" ", a);
  }
}

function lienMessagerie(d) {
  const corps = `${d.message}\n\n${d.nom}\n${d.email}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(d.sujet)}&body=${encodeURIComponent(corps)}`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const invalides = Object.keys(regles).filter((nom) => !verifier(nom));
  if (invalides.length) { form.elements[invalides[0]].focus(); return; }

  const v = (nom) => form.elements[nom].value.trim();
  const d = { nom: v("nom"), email: v("email"), message: v("message"), sujet: `Portfolio : ${v("besoin")}` };

  if (!CLE_WEB3FORMS) {
    afficher("info", `Votre messagerie s'ouvre avec le message prêt à partir. Si rien ne s'ouvre, écrivez à ${EMAIL}.`, lienMessagerie(d));
    window.location.href = lienMessagerie(d);
    return;
  }

  const donnees = new FormData();
  donnees.append("access_key", CLE_WEB3FORMS);
  donnees.append("subject", d.sujet);
  donnees.append("from_name", "Portfolio Damien");
  donnees.append("name", d.nom);
  donnees.append("email", d.email);
  donnees.append("message", d.message);
  if (form.elements.botcheck.checked) donnees.append("botcheck", "true");

  envoyer.disabled = true;
  envoyer.textContent = "Envoi en cours…";
  try {
    const reponse = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { Accept: "application/json" }, body: donnees, signal: AbortSignal.timeout(15000),
    });
    const resultat = await reponse.json();
    if (!reponse.ok || !resultat.success) throw new Error(resultat.message);
    form.reset();
    afficher("ok", `Message envoyé, merci ${d.nom}. Je vous répondrai à ${d.email}.`);
  } catch {
    afficher("non", "Le message n'est pas parti. Votre texte est toujours là : réessayez ou passez par votre messagerie.", lienMessagerie(d));
  } finally {
    envoyer.disabled = false;
    envoyer.textContent = "Envoyer le message";
  }
});

document.querySelector(".note-service").hidden = !CLE_WEB3FORMS;
document.querySelector("#annee").textContent = new Date().getFullYear();
