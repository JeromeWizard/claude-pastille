# claude-pastille

Un mod Claude Code qui donne une couleur à chaque projet (dossier) :

- une pastille de couleur au début du titre de chaque conversation, visible dans la barre latérale ;
- une légère teinte du fond de la fenêtre, adaptée au mode clair et au mode sombre ;
- une pastille cliquable au-dessus du champ de saisie pour changer la couleur ;
- la commande `/couleurs` qui liste tous tes projets et leur couleur.

## Installation

Dans une session Claude Code, dans un terminal :

```
/plugin install couleurs-projet --marketplace JeromeWizard/claude-pastille
```

Réponds `y` pour ajouter la marketplace, puis choisis la portée (user).

Depuis un shell :

```bash
claude plugin install couleurs-projet --marketplace JeromeWizard/claude-pastille
```

Dans l'application de bureau, où `/plugin` ne fonctionne pas : clique sur + à côté du champ de saisie, puis Plugins, Add marketplace avec `JeromeWizard/claude-pastille`, puis Add plugin.

## Utilisation

1. Clique la pastille au-dessus du champ de saisie et choisis une couleur parmi les 10.
2. Ou tape `/couleurs` pour choisir la couleur de chaque projet depuis un panneau.
