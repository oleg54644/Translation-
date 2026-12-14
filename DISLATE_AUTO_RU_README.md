# Dislate Auto RU — source modification

This is a source-level modification of the supplied Dislate Lite project.

## What changed
- Adds an `Automatic incoming translation` switch (enabled by default).
- Subscribes to `MESSAGE_CREATE` and translates new incoming text messages.
- Defaults the target language to Russian.
- Keeps the original message and appends the translation when Immersive Translation is enabled.
- Skips the current user's own messages when the current-user store is available.
- Keeps the existing manual long-press translation and slash command.

## Important limitations
- This is source code, not a prebuilt Bunny/Gist install bundle.
- The auto-translation event hook and MESSAGE_UPDATE behavior must be tested against the exact Bunny/Discord build. The supplied source only demonstrated MESSAGE_UPDATE dispatch from the manual action-sheet feature; it did not demonstrate MESSAGE_CREATE subscription.
- It processes new MESSAGE_CREATE events. It does not backfill the already-loaded chat history.
- Translation sends message text to the selected external translation provider (Google Translate or DeepL).
- The Google Translate endpoint used by the original project is unofficial and may be rate-limited or changed.
- This is not a verified production build. Build with the repository's build toolchain and test in a secondary/test account before relying on it.

## Build
From the repository root, install dependencies with pnpm, then run `pnpm build`.
The built plugin is emitted under `dist/dislate/`. Publish that built output as a public Gist/site using the plugin hosting format expected by Bunny. Do not point Bunny at this source folder directly.
