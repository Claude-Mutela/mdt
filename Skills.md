# SKILLS.md — Routage global des compétences (Multi-agents)

Ce fichier définit comment les agents IA (**Codex**, **Claude Code**, **Gemini**) doivent utiliser vos compétences installées globalement dans **`C:\Users\claud\.agents\skills`** (et liées vers vos répertoires d'agents si nécessaire)[cite: 12, 13].

## 1. Règles absolues (non négociables)
- **Source unique** : ne pas dupliquer le contenu des skills dans le dépôt. Toujours lire le `SKILL.md` pertinent depuis `C:\Users\claud\.agents\skills/<nom-du-skill>/SKILL.md`[cite: 12, 13].
- **Charte & specs d'abord** : avant toute modification UI ou base de données, lire le cahier des charges, le plan actif et le dossier de charte validé du projet (les tokens validés priment sur les valeurs indicatives).
- **Anti-« AI slop »** : éviter les mises en page génériques, les textes creux et les écarts visuels non contrôlés.
- **Preuve avant clôture** : aucune tâche n'est terminée sans vérification réelle (build, tests ciblés, revue de code, captures multi-écrans quand l'UI change).
- **Interdictions explicites** :
  - Ne jamais exposer de secrets, clés API ou fichiers sensibles dans le dépôt.
  - Ne jamais stocker de pièces jointes privées/DAO dans un dossier public.
  - Ne jamais masquer un bug par un contournement silencieux sans test de non-régression.

## 2. Matrice de routage par phase
| Phase / Tâche | Skills prioritaires | MCP / Outils |
| --- | --- | --- |
| Cadrage & architecture | `using-superpowers`, `brainstorming`, `writing-plans` | — |
| Exécution structurée | `executing-plans` | — |
| UI, refonte & design system | `frontend-design`, `ui-ux-pro-max`, `apple-design` | `shadcn` |
| Tableaux de bord & back-office | `dashboard-design`, `ui-ux-pro-max` | `shadcn` |
| Copywriting & conversion | `marketing-psychology`, `humanizer` | — |
| Implémentation & tests | `test-driven-development`, `systematic-debugging` | — |
| Audit UI, revue & livraison | `web-design-guidelines`, `requesting-code-review`, `code-reviewer`, `verification-before-completion`, `finishing-a-development-branch` | `playwright`, `agent-browser` |
| Vidéo & visuels sociaux | `social-media-graphic`, `hyperframes`, `hyperframes-cli`, `captions-overlay`, `media-use` | `canva` |

## 3. Protocole d'exécution par agent
- **Codex** : charger explicitement ce `SKILLS.md` au début de la session, suivre l'ordre de la matrice ci-dessus, écrire le plan dans `.scratch/` si le périmètre est large, puis exécuter avec tests et revue.
- **Claude Code** : combiner les skills globaux avec les MCP actifs (`shadcn`, `playwright`, etc.) et respecter le même cycle test -> implémentation -> revue.
- **Gemini** : comme l'auto-découverte de `~/.agents/skills` peut varier selon l'environnement, ouvrir explicitement les chemins de `C:\Users\claud\.agents\skills` indiqués dans la matrice avant de proposer du code[cite: 12, 13].

## 4. Checklist de fin de lot
- [ ] Critères d'acceptation du ticket / issue vérifiés.
- [ ] Build et tests pertinents exécutés et réussis.
- [ ] Revue de code (`code-reviewer`) et contrôles responsives / accessibilité effectués si UI touchée.
- [ ] Écarts, hypothèses et limites documentés clairement.