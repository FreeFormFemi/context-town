# context-town

The context window as a day in a small town, for the Claude desktop and mobile apps.

It starts as a windy meadow. As the window fills it becomes a busy 12th century market in high sun, then a long afternoon, then dusk, then film noir: a watchman smoking under a streetlight in the rain, the cigarette burning down as the window runs out. Compact or clear and the town wakes up again.

- About a dozen villagers, each with their own route, motive and bedtime. They come back at night as lit windows and silhouettes.
- Colour grading is continuous: the picture drains to near greyscale while the lamps, oven, neon and ember keep their colour. Letterbox bars close in over the last stretch.
- Small random events every few minutes: pigeons, a spilled melon cart, a shower, lanterns, a blackout, thunder.
- `/town` opens an optional pane with the villagers' motives and a small log. Nothing opens by itself.
- It makes no model calls and adds nothing to your prompt or context, so it costs no tokens. It reads the context size locally every five seconds.
- The terminal draws no themes, so there it only sets a status line such as `dusk 78%`: how far you are towards auto-compact.

## Install

At the prompt of a terminal session:

```
/plugin install context-town --marketplace FreeFormFemi/context-town
```

From a shell:

```
claude plugin install context-town --marketplace FreeFormFemi/context-town
```

Answer `y` to add the marketplace, then choose the user scope to have it in every session.

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `FreeFormFemi/context-town`, then Add plugin.

## Tuning

The story reaches 100 where auto-compact fires, and noir covers the last tenth before it. The mod remembers where auto-compact last fired for each window size. Until it has seen one, it uses the engine's own figure, or `USUAL_COMPACT` in `hooks/cast.ts` if that is lower. With auto-compact off, 100 is the whole window.
