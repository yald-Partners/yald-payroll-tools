// yald-payroll-tools · Calculs de paie courants délégués à l'API publique mon-entreprise de l'Urssaf (modèle « modele-social »).
// Aucune règle de calcul n'est codée ici : la bibliothèque prépare la « situation » et lit les résultats de l'Urssaf.
// Documentation de l'API : https://mon-entreprise.urssaf.fr/développeur/api
// Licence MIT. Proposé par YALD Partners — https://yald-partners.org/outils/

export const API_URL = "https://mon-entreprise.urssaf.fr/api/v1/evaluate";

export const RULES = Object.freeze({
  brut: "salarié . contrat . salaire brut",
  net: "salarié . rémunération . net . à payer avant impôt",
  cout: "salarié . coût total employeur",
  cotisationsPatronales: "salarié . cotisations . employeur",
  cotisationsSalariales: "salarié . cotisations . salarié",
  reductions: "salarié . cotisations . exonérations",
  heuresSupMontant: "salarié . rémunération . heures supplémentaires",
});

const today = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

function check(n, name, min, max) {
  if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max) throw new RangeError(`${name} doit être un nombre entre ${min} et ${max}`);
}

/** Situation commune : CDI à temps plein, valeurs par défaut du modèle pour tout le reste. */
export function baseSituation({ cadre = false, effectif = 10, date = today() } = {}) {
  check(effectif, "effectif", 1, 1_000_000);
  return {
    "salarié . contrat": "'CDI'",
    "salarié . contrat . statut cadre": cadre ? "oui" : "non",
    "entreprise . salariés . effectif": Math.round(effectif),
    date,
  };
}

/** Appel brut à l'API : renvoie { cle: valeur } pour chaque règle demandée. */
export async function evaluate(situation, keys, { fetch: f = globalThis.fetch } = {}) {
  const res = await f(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ situation, expressions: keys.map((k) => RULES[k]) }),
  });
  if (!res.ok) throw new Error(`API Urssaf : HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.evaluate)) throw new Error("API Urssaf : réponse inattendue");
  return Object.fromEntries(keys.map((k, i) => {
    const v = data.evaluate[i]?.nodeValue;
    if (typeof v !== "number") throw new Error(`API Urssaf : valeur absente pour ${k}`);
    return [k, Math.round(v * 100) / 100];
  }));
}

const OUT = ["brut", "net", "cout", "cotisationsPatronales", "cotisationsSalariales"];

/** Salaire brut mensuel → coût employeur, net, cotisations. */
export async function coutEmployeur(brutMensuel, options = {}) {
  check(brutMensuel, "brutMensuel", 1, 1_000_000);
  return evaluate({ ...baseSituation(options), [RULES.brut]: `${brutMensuel} €/mois` }, [...OUT, "reductions"], options);
}

/** Salaire net mensuel avant impôt → brut, coût employeur, cotisations. */
export async function netVersBrut(netMensuel, options = {}) {
  check(netMensuel, "netMensuel", 1, 1_000_000);
  return evaluate({ ...baseSituation(options), [RULES.net]: `${netMensuel} €/mois` }, OUT, options);
}

/** Budget mensuel (coût total employeur) → brut et net possibles. */
export async function budgetEmbauche(coutMensuel, options = {}) {
  check(coutMensuel, "coutMensuel", 1, 1_000_000);
  return evaluate({ ...baseSituation(options), [RULES.cout]: `${coutMensuel} €/mois` }, OUT, options);
}

/** Heures supplémentaires du mois : montant brut, net en plus, coût en plus (deux calculs, avec et sans). */
export async function heuresSupplementaires(brutMensuel, heuresMois, options = {}) {
  check(brutMensuel, "brutMensuel", 1, 1_000_000);
  check(heuresMois, "heuresMois", 0.5, 200);
  const base = { ...baseSituation(options), [RULES.brut]: `${brutMensuel} €/mois` };
  const avec = await evaluate({ ...base, "salarié . temps de travail . heures supplémentaires": `${heuresMois} heures/mois` }, ["heuresSupMontant", "net", "cout"], options);
  const sans = await evaluate(base, ["net", "cout"], options);
  const r2 = (v) => Math.round(v * 100) / 100;
  return { montantBrut: avec.heuresSupMontant, net: avec.net, netEnPlus: r2(avec.net - sans.net), cout: avec.cout, coutEnPlus: r2(avec.cout - sans.cout) };
}
