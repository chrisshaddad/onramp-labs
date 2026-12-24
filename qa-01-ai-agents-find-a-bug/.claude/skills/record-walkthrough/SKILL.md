---
name: record-walkthrough
description: Record a captioned video of browsing the invoices app, with highlights on the details that matter, by driving Chrome live with agent-browser and ffmpeg. Use when asked for a captioned recording, walkthrough video or demo video of the app, or to show on video what the app does against TICKET.md. Not `npm run receipt`, which is a fixed script.
---

# Record a captioned walkthrough

You drive the browser live with the agent-browser CLI and record it with ffmpeg. You add captions, highlight boxes and title cards to the page with `overlay.js`, so they are part of the video. Plan the scenes from what the app actually shows: explore first, then record.

## Why this route

- **The Playwright MCP server can't record.** `.mcp.json` starts `npx playwright run-test-mcp-server`. Your tool list may show `browser_start_video`, `browser_video_chapter`, `browser_highlight` and similar under `playwright-test`, but calling them returns "Tool not found". The server has no option to turn them on: `--help` lists only `--headless`, `--config`, `--host` and `--port`.
- **agent-browser** records the page through Chrome and ffmpeg, with an animated cursor. It has no captions of its own; `overlay.js` supplies them.

## Rules

- **The app is a black box** (see CLAUDE.md). Use the browser at the base URL only. Never read `app/`.
- **Captions say what the page shows in this session, next to what TICKET.md says.** Quote the ticket's wording. Don't caption anything you didn't see, and mark mismatches as mismatches.
- **Explore before recording.** `npm start` serves v1 and `npm run start:v2` serves v2, with different pagination labels. Don't assume which one is running.

## One-time setup

1. agent-browser: `npm i -g agent-browser && agent-browser install`
2. ffmpeg with the libvpx and libx264 encoders: on Windows, `winget install Gyan.FFmpeg`. winget may not put it on PATH; `ab.sh` finds it in the WinGet packages folder anyway.
3. Check it: `bash .claude/skills/record-walkthrough/ab.sh doctor`. The "Recording" section should show two `pass` lines.

## Steps

Run every command through the wrapper. Each Bash call is a new shell, and the wrapper keeps ffmpeg on PATH and every call in the same browser session:

```bash
AB=.claude/skills/record-walkthrough/ab.sh   # repeat at the start of each Bash call
```

1. **Check the app is up:** `curl -s -o /dev/null -w "%{http_code}" http://localhost:3100/health` should print 200. If it doesn't, ask the user to start it. Don't start it yourself, because the choice of v1 or v2 is theirs.
2. **Explore off camera.** Run `bash $AB open http://localhost:3100/login`, then `bash $AB snapshot -i`. Go through the flow you'll record with commands like `bash $AB find role button click --name "Sign in as Acme"`, `bash $AB wait --text "Page 1 of"` and `bash $AB snapshot -u`. Note on each page what to point at and what the ticket says about it.
3. **Write the scene list** before recording. For each scene note: the caption, what to highlight (green `ok`, red `bad`, blue `info`), how long to hold it, and the action that leads to the next scene.
4. **Set up:** run `bash $AB set viewport 1280 720`, then go to the starting page. To start signed out, click "Sign out" and open `/login`.
5. **Rehearse the overlay:** run one scene's overlay JS, then `bash $AB screenshot "<absolute path in the scratchpad>"`, and look at it. Check that labels don't cover the text you're pointing at. If they do, change `place`.
6. **Record:**
   ```bash
   bash $AB record start "$(pwd -W 2>/dev/null || pwd)/recordings/<name>.webm" --cursor
   ```
   Use an absolute path. agent-browser resolves relative paths against its background process's folder, not yours.
7. **Play the scenes.** For each one, run the overlay, then hold it:
   ```bash
   bash $AB overlay <<'EOF'
   __wt.clear();
   __wt.caption("Ticket: a link named <span class=q>“Next page”</span>. The app's link says <span class=bad>“Next”</span>.");
   __wt.hl("link=Next", "bad", "Ticket says “Next page”", "below");
   EOF
   bash $AB wait 5000
   ```
   Then act: `bash $AB find role link click --name "Next"` and `bash $AB wait --text "Page 2 of"`. A page load removes the overlay, so set the caption again on the next page. `ab.sh overlay` re-injects the script automatically.
8. **End and stop:** show a closing card with `__wt.card("What we saw", ["...", "..."])`, hold it about 7 s, then run `bash $AB record stop`.
9. **Verify the video** before reporting. Check its length with `ffprobe` and make a frame grid to look at:
   ```bash
   ffmpeg -v error -y -i recordings/<name>.webm -vf "fps=1/5,scale=640:-1,tile=4x5" -frames:v 1 "<scratchpad>/sheet.png"
   ```
   Read the grid and check that every caption and highlight shows. `ffmpeg` may not be on PATH in your shell: use the folder `ab.sh` finds, `$LOCALAPPDATA/Microsoft/WinGet/Packages/Gyan.FFmpeg_*/ffmpeg-*/bin`.
10. **Close the browser:** `bash $AB close`.

## Overlay reference

Everything is documented at the top of `overlay.js`. In short:

| Call | Does |
|---|---|
| `__wt.caption(html)` / `__wt.caption(null)` | Caption bar at the bottom, or remove it |
| `__wt.card(title, [paragraphs])` / `__wt.card(null)` | Full-screen title card, or remove it |
| `__wt.hl(target, kind, label, place)` | Box around the target, with a label placed `above`, `below`, `left` or `right` |
| `__wt.clear()` | Remove every box and label |

| Target | Selects |
|---|---|
| `button=Sign out`, `link=Next` | A button or link by its exact text |
| `text=Invoices` | The innermost element with exactly this text |
| `match=Page \\d+ of \\d+` | Text matching a regular expression, including bare text nodes |
| `column=Issued` | The table body cells under that header |
| `rows` | The table's data rows |
| anything else | A CSS selector |

`hl` returns `ok`, or `no element for <target>` if nothing matched: read the eval output. In caption HTML, use `<span class=q>` for ticket quotes (yellow), `<span class=ok>` for what matches (green) and `<span class=bad>` for what doesn't (red).

## Pacing and layout

- Hold each caption 4–6 s: about 1 s per 3–4 words, plus time to find the highlight. Hold title and closing cards 5–7 s.
- Captions sit at the bottom, and the invoice table is near the top, so they don't collide at 1280×720.
- Label placements that worked: the Number column `left`, the Issued column `below`, the "Page X of Y" indicator `below`, pagination links `below`, the table `right`, sign-in buttons `right`. Placing them `above` covers the table header or the row above.

## Output

Videos go in `recordings/`, which git ignores. As an example, the first walkthrough was recorded on 2026-12-10 against the v2 UI. Its scenes:
1. a title card
2. sign in as Acme
3. the list, ACM prefixes, newest-first dates, 5 rows, "Page 1 of 2"
4. "Next" in red, against the ticket's "Next page"
5. page 2, with "Back" in red, against the ticket's "Previous page"
6. sign out, then sign in as Globex: GLX prefixes, "Page 1 of 1"
7. a closing summary
