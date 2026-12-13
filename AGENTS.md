<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Account profile and library persistence uses authenticated server functions with owner-only RLS; the verified caller determines ownership.
- Keep one session listener in the account data hook, load before allowing edits, serialize saves, and flush before sign-out to avoid overwrites and account leakage.
- Import legacy device data once into the first signed-in account and clear the guest copy after success so it cannot leak into a different account.
- Mount the native audio element and playback controller once in the root app provider; route navigation must never reset playback or settings.
- Use native audio only for direct licensed media URLs and retain the YouTube adapter for video IDs; YouTube embeds cannot guarantee background or locked-screen playback.
- Keep playback intent and Media Session controls in the playback controller, with no visibility/blur pause handlers, so navigation and backgrounding do not pause music.
- Artist profiles use real YouTube channel IDs and metadata; label legacy name-only entries as search results rather than verified catalogs.
- Store followed artists in the existing account library JSON through the account hook so owner-only saving and sign-out isolation also apply to follows.
- Keep YouTube response parsing in a server-only helper shared by search and artist functions; never call a server function from another server function.
- Profile badge discovery combines local PNGs with CDN `.png.asset.json` pointers; give non-legacy icons explicit labels in `src/lib/frames.tsx`.
- Spotlight has no profile UI or song-menu action; retain its legacy account field only for saved-profile compatibility.
- Use the saved profile font as the app-wide font token, with a concrete default family; keep the legacy nameFont key for account compatibility.
