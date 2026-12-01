# yald-payroll-tools

Calculs de paie courants pour la France, **délégués à l'API publique [mon-entreprise](https://mon-entreprise.urssaf.fr/développeur/api) de l'Urssaf** (modèle « modele-social »). La bibliothèque ne code aucune règle de cotisation : elle prépare la situation, appelle l'Urssaf et renvoie des montants arrondis au centime.

Proposé par [YALD Partners](https://yald-partners.org/), cabinet d'externalisation de la paie. Version en ligne de ces calculs : [yald-partners.org/outils](https://yald-partners.org/outils/).

## Fonctions

| Fonction | Entrée | Résultat |
|---|---|---|
| `coutEmployeur(brut)` | Salaire brut mensuel | coût employeur, net, cotisations, réductions |
| `netVersBrut(net)` | Net mensuel avant impôt | brut, coût employeur, cotisations |
| `budgetEmbauche(cout)` | Coût total employeur mensuel | brut et net possibles |
| `heuresSupplementaires(brut, heures)` | Brut mensuel et heures du mois | montant brut des heures, net en plus, coût en plus |

Options communes : `{ cadre: false, effectif: 10, date: "JJ/MM/AAAA", fetch }`.

```js
import { coutEmployeur } from "yald-payroll-tools";
const r = await coutEmployeur(3000, { effectif: 5 });
// { brut: 3000, net: …, cout: …, cotisationsPatronales: …, cotisationsSalariales: …, reductions: … }
```

En ligne de commande :

```bash
node bin/cli.js cout 3000
node bin/cli.js net 2000 --cadre
node bin/cli.js hs 2500 10 --effectif 60
```

## Hypothèses et limites

- CDI à temps plein, sans convention collective particulière ni élément variable. Pour tout le reste, ce sont les valeurs par défaut du modèle de l'Urssaf : versement mobilité à 0 %, taux AT/MP collectif de 2,08 %.
- La législation appliquée est celle de la date passée en option (par défaut, la date du jour).
- Les résultats sont des **estimations**. Ils ne remplacent ni un bulletin de paie, ni un logiciel de paie paramétré, ni un conseil juridique.
- L'API de l'Urssaf limite le nombre de requêtes. Une erreur HTTP (par exemple 429) est renvoyée telle quelle.

## Données transmises

Chaque appel envoie à l'API de l'Urssaf les montants, le statut cadre, l'effectif et la date. Aucune donnée personnelle n'est nécessaire.

## Tests

```bash
npm test   # hors ligne : l'API est simulée
```

## Licence

MIT. Calculs : Urssaf (mon-entreprise).
