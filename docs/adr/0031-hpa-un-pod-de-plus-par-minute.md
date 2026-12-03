# ADR 0031 — HPA de troc-service : un pod de plus par minute au plus

- Statut : acceptée
- Date : 2026-12-03
- Source : décision du Lead Developer du 03/12/2026 ; démonstration de charge D1 du 03/12/2026 à 19:55 UTC ; campagne
  C2 (rapport des campagnes de charge) ; ADR 0005

## Contexte

- Un seul serveur de 4 Go de RAM (ADR 0002) ; le HPA (Horizontal Pod Autoscaler, ajout automatique de pods) de
  `troc-service` va de 1 à 3 pods, cible 50 % du CPU demandé (ADR 0005).
- Sans règle `behavior`, Kubernetes autorise à chaque décision jusqu'à 4 pods ou le double du nombre actuel. Le nombre
  voulu vaut « pods × CPU mesuré ÷ cible » : un seul pod à 157 % donne 1 × 157 ÷ 50 = 4, plafonné à 3. **Le HPA passe
  alors de 1 à 3 pods en une seule décision.**
- Constaté le 03/12/2026 à 19:56 UTC pendant la démonstration de charge : 1 → 3 pods d'un coup, alors que le script
  coupe la charge à 2 pods. À 14:08 UTC le même jour, avec 91 % de CPU, la même démonstration s'arrêtait à 2 pods :
  le résultat dépend du CPU mesuré à l'instant de la décision.
- Un pod Java met environ 70 s à démarrer. Pendant ce temps, il n'absorbe aucune charge : le HPA décide sur un CPU qui
  ne reflète pas encore l'effet du pod en cours de démarrage (C2 : 3e pod demandé avant que le 2e soit prêt).
- Chaque pod de `troc-service` occupe environ 200 à 250 Mio : deux pods qui démarrent en même temps pèsent sur la RAM
  au moment où la charge est la plus forte.

## Décision

Règle de montée du HPA (`deploy/app/troc-service/hpa.yaml`) :

```yaml
behavior:
  scaleUp:
    policies:
      - type: Pods
        value: 1
        periodSeconds: 60
```

Au plus **un pod de plus par période de 60 s**. La descente garde le comportement par défaut (300 s de stabilisation).

## Alternatives écartées

| Alternative | Raison |
|---|---|
| Garder le comportement par défaut | saut de 1 à 3 pods possible, constaté ; démonstration non reproductible |
| `maxReplicas: 2` | perd la capacité de 3 pods prévue par l'ADR 0005 et vérifiée en C2 |
| Fenêtre de stabilisation de la montée (`stabilizationWindowSeconds`) | retarde aussi le 1er ajout ; ne limite pas le nombre de pods ajoutés par décision |
| Charge plus faible pendant la démonstration | dépend toujours du CPU mesuré à l'instant de la décision ; ne protège pas hors démonstration |

## Conséquences

- Le passage de 1 à 3 pods prend au moins 60 s de plus. C'est sans effet réel : le 2e pod met lui-même environ 70 s à
  démarrer, et la 2e décision voit alors une partie de son effet.
- Démonstration : la charge est coupée dès que 2 pods sont créés (relevé toutes les 15 s), donc avant la fin des
  60 s : le 3e pod ne peut plus être ajouté.
- La consommation de RAM monte d'un pod à la fois, plus facile à suivre par la garde des campagnes.
- À vérifier après déploiement : `kubectl -n app get hpa troc-service -o yaml` montre `spec.behavior.scaleUp` avec cette
  règle.
