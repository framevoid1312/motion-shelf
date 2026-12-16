# Weekly scan · 16 December 2026

For a motion designer making code-made video (Claude → Blender → Seedance first). Covers 9–16 December. Nothing here was installed; everything is a proposal.

## Tool updates

- **HyperFrames**: latest tag `v0.10.46`.
- **Remotion**: latest release `v4.0.550`; the Remotion plugin in Claude is on 4.0.528.
- **Blender MCP (ahujasid)**: no tagged releases; renamed `mcp-for-blender` on GitHub. The official Blender Lab MCP needs Blender 5.1+.
- No capabilities-check script exists in this repo yet, so package versions on your machine were not checked.

## Free plugins

Nothing new and free this week in the plugin catalog. Already known: Remotion, Tweenkit (kinetic-cut video, native-animation PPTX), video-shotcraft. Adobe, AITOPIA and MuAPI need paid accounts, so they don't count.

## Worth it

1. **[michaelrubloff/splat-walkthrough](https://github.com/michaelrubloff/splat-walkthrough)** · Apache-2.0 · created 3 Dec, pushed 15 Dec · 169★. Turns a Gaussian-splat scan of a real place into a handheld-looking walk-through, rendered with Remotion or HyperFrames. Real material, not generated. Risks: 47 MB repo; its review page makes local API calls; no hooks or MCP server.
2. **[aedev-tools/adobe-agent-skills](https://github.com/aedev-tools/adobe-agent-skills)** · Apache-2.0 · v2.0 pushed 13 Dec · 123★. After Effects skill with 66 scripts: batch layer edits in one undo group, layer and property search, frame previews, contact sheets. Risks: runs scripts inside After Effects; no hooks, no network calls found.
3. **[remi-kailli/blender-procedural-animation-skill](https://github.com/remi-kailli/blender-procedural-animation-skill)** · MIT · pushed 9 Dec · 168★. Ten skills where a small team of agents builds, animates, reviews and delivers a short Blender film in Python; ships two finished films (a lip-syncing robot, a burger commercial). Risks: two example scripts fetch assets from the network.
4. **[EH-bitcoin/true-story-video](https://github.com/EH-bitcoin/true-story-video)** · MIT · pushed 11 Dec · 189★. Turns a primary source (a logbook page, tree rings) into a short documentary, with a local FFmpeg reviewer. A real-material method. Risks: 164 MB repo; no hooks.
5. **[krishnerkar/sagrada-familia](https://github.com/krishnerkar/sagrada-familia)** · no licence (study only) · 13 Dec · 163★. "Casa de Llum": 144 years of the Sagrada Família in two minutes, with every Blender scene, the code and the historical research, frame by frame. Reference, not a tool.

Also seen, not picked: `anomalyco/baku` (headless Blender daemon with CLI + MCP, 855★, licence unclear), `EL4CTEO/rust-blender-mcp` (Apache-2.0, 1.5k★), `CharlieDreemur/Anyone3D` (portrait to rigged Blender head, MIT, but calls a paid 3D generator), `digitalkeed/blender-agent-skills` (licence unclear).

Skipped as unsafe: a cluster of repos created on 13 Dec with ~140 stars each and no real licence, named after commercial software (RealityCapture, Metashape, PFTrack, Material Maker, WebODM, Topcon). They look like bait downloads. `wrong-nebula/sculta` reached 29k stars in two weeks, which also looks inflated.

## New saturated

- Flat 2D characters in a painted 3D world, vertical shorts (three near-identical kits this week)
- Stickman explainers
- "In the style of 100 YouTube channels" explainer packs (Vox / Kurzgesagt clones)
- Paste-a-URL launch videos
