<img src=".claude-plugin/icon.png" width="96" alt="claude-pastille icon">

# claude-pastille

A Claude Code mod that gives each project folder its own color.

## What it does

- Adds a color dot to the start of each conversation title, so the sidebar shows the project at a glance.
- Tints the window background lightly, in light and dark mode.
- Offers 10 distinct colors, one per project.

## Install

In a Claude Code session in a terminal:

```
/plugin install couleurs-projet --marketplace JeromeWizard/claude-pastille
```

Answer `y` to add the marketplace, then pick the user scope.

From a shell:

```bash
claude plugin install couleurs-projet --marketplace JeromeWizard/claude-pastille
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `JeromeWizard/claude-pastille`, then Add plugin.

## Use

1. Click the dot above the prompt box and pick a color for the current project.
2. Or type `/couleurs` to set the color of every project from one panel.

New conversations in a colored project get the dot in their title after the first reply.
