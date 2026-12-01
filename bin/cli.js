#!/usr/bin/env node
// Usage : yald-paie cout <brut> | net <net> | budget <cout> | hs <brut> <heures>  [--cadre] [--effectif N]
import { budgetEmbauche, coutEmployeur, heuresSupplementaires, netVersBrut } from "../src/index.js";

const [cmd, a, b, ...rest] = process.argv.slice(2);
const args = [a, b, ...rest];
const opt = { cadre: args.includes("--cadre"), effectif: args.includes("--effectif") ? Number(args[args.indexOf("--effectif") + 1]) : 10 };
const eur = (v) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const run = { cout: () => coutEmployeur(Number(a), opt), net: () => netVersBrut(Number(a), opt), budget: () => budgetEmbauche(Number(a), opt), hs: () => heuresSupplementaires(Number(a), Number(b), opt) }[cmd];
if (!run) {
  console.log("Usage : yald-paie cout <brut> | net <net> | budget <cout> | hs <brut> <heures> [--cadre] [--effectif N]\nCalcul : API publique mon-entreprise (Urssaf). Estimation, CDI à temps plein.");
  process.exit(1);
}
const r = await run();
for (const [k, v] of Object.entries(r)) console.log(`${k.padEnd(22)} ${eur(v)}`);
