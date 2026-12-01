// Tests hors ligne : l'API est simulée, on vérifie la situation envoyée et la lecture des résultats.
import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetEmbauche, coutEmployeur, heuresSupplementaires, netVersBrut, RULES } from "../src/index.js";

function fakeFetch(values, calls = []) {
  return async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    const v = typeof values === "function" ? values(body) : values;
    return { ok: true, json: async () => ({ evaluate: body.expressions.map((e) => ({ nodeValue: v[e] })) }) };
  };
}
const V = { [RULES.brut]: 3000, [RULES.net]: 2352.851, [RULES.cout]: 4007.18, [RULES.cotisationsPatronales]: 1007.18, [RULES.cotisationsSalariales]: 647.15, [RULES.reductions]: 299.7 };

test("coût employeur : situation CDI et lecture arrondie", async () => {
  const calls = [];
  const r = await coutEmployeur(3000, { fetch: fakeFetch(V, calls), date: "01/12/2026" });
  assert.equal(r.cout, 4007.18);
  assert.equal(r.net, 2352.85);
  assert.equal(calls[0].situation[RULES.brut], "3000 €/mois");
  assert.equal(calls[0].situation["salarié . contrat"], "'CDI'");
  assert.equal(calls[0].situation.date, "01/12/2026");
});

test("net vers brut et budget : la bonne règle porte la saisie", async () => {
  const calls = [];
  await netVersBrut(2000, { fetch: fakeFetch(V, calls) });
  await budgetEmbauche(3000, { fetch: fakeFetch(V, calls), cadre: true, effectif: 60 });
  assert.equal(calls[0].situation[RULES.net], "2000 €/mois");
  assert.equal(calls[1].situation[RULES.cout], "3000 €/mois");
  assert.equal(calls[1].situation["salarié . contrat . statut cadre"], "oui");
  assert.equal(calls[1].situation["entreprise . salariés . effectif"], 60);
});

test("heures supplémentaires : différence avec et sans", async () => {
  const f = fakeFetch((b) => (b.situation["salarié . temps de travail . heures supplémentaires"]
    ? { [RULES.heuresSupMontant]: 206.04, [RULES.net]: 2143.46, [RULES.cout]: 3426.68 }
    : { [RULES.net]: 1957.05, [RULES.cout]: 3162.65 }));
  const r = await heuresSupplementaires(2500, 10, { fetch: f });
  assert.deepEqual(r, { montantBrut: 206.04, net: 2143.46, netEnPlus: 186.41, cout: 3426.68, coutEnPlus: 264.03 });
});

test("saisies invalides refusées avant tout appel", async () => {
  await assert.rejects(() => coutEmployeur(-5, { fetch: fakeFetch(V) }), RangeError);
  await assert.rejects(() => heuresSupplementaires(2500, 0, { fetch: fakeFetch(V) }), RangeError);
});

test("erreur HTTP remontée clairement", async () => {
  const f = async () => ({ ok: false, status: 429, json: async () => ({}) });
  await assert.rejects(() => coutEmployeur(3000, { fetch: f }), /HTTP 429/);
});
