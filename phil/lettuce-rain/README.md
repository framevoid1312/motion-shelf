# Lettuce rain

Made with Seedance 2.0 (on Higgsfield) from a prompt written with Claude Opus 5.5 · 2 Nov 2026 · AI video · Seedance 2.0 · native audio · 854×480 · 24 fps · 15 s

A Greek neighbourhood street in the rain, yellow taxis stuck in traffic, and then giant romaine lettuces start falling from the sky. They crunch onto taxi roofs, flatten a kiosk and burst across the marble pavement while people scream and run. It's played completely straight, like a real disaster film.

[![Lettuce rain](poster.jpg)](lettuce-rain.mp4)

**[▶ Watch the film](lettuce-rain.mp4)** · [Reference image](reference.png) · [Watch it on the site](https://framevoid1312.github.io/motion-shelf/)

The prompt started out as a rubber-chicken storm over a generic city. It was rewritten for one lettuce reference image (`@image 1`, four angles of a romaine head), then moved to Greek streets with Greek taxis.

## Prompt

The film took a few rounds. The prompt below is the final Seedance version and fixes what went wrong in the takes:

- **The Acropolis kept appearing.** Naming Athens (and even listing the Acropolis as something to avoid) pulled it into wide shots and the aerial ending. The final prompt never names the city or the landmark, keeps the camera at street level and closes every background with buildings. If your tool has a separate negative field, put `Acropolis, Parthenon, ancient ruins, hill, aerial view` there and nowhere else.
- **"TAXI" lettering.** Saying "roof TAXI sign" produced lettering. "Blank unlit roof light" and "plain thermal food boxes" describe the look without asking for text.
- **More delivery scooters.** Riders dodging the lettuces became their own beat.

Attach `reference.png` as image 1.

```text
15-second photorealistic absurd disaster comedy, native synchronized audio, 16:9, multi-shot.

@image 1 is the giant romaine lettuce. Identity locked: tall elongated romaine head, bright green crinkled ruffled leaves, pale yellow-white thick ribs, cream cut base, glossy wet texture. Same lettuce design in every shot. Do not show the reference sheet or white background.

WORLD:
A narrow, enclosed Greek neighborhood street in heavy rain. Tall 1970s concrete apartment blocks close together on both sides: long balconies, beige facades, green striped awnings, AC units, potted plants, tangled overhead wires. Wet marble pavements, a street kiosk, a souvlaki shop, a café with plastic chairs, a pharmacy with a flashing green neon cross, bitter orange trees, scooters parked on the sidewalk. Plain yellow sedan taxis with a blank unlit roof light. Many delivery riders on scooters with rain jackets, helmets and plain thermal food boxes. Only a thin strip of dark storm sky between the rooftops. Every background is buildings.

CAMERA RULE: always at street level, never above the first floor, always framed against nearby buildings. Action already in motion on frame 1.

SHOT 1 (0–3s): Medium-wide street-level shot, slow constant push forward down the street. Yellow taxis stuck in traffic, delivery scooters weaving between them, umbrellas. A giant lettuce @image 1 drops out of frame and slams onto a taxi roof with a huge wet CRUNCH. Everyone freezes for a beat.

SHOT 2 (3–7s): Low-angle handheld shot at road level, tracking alongside a delivery scooter. Lettuces @image 1 pour down and smash into the road right in front of the riders. Scooters brake, lean and zig-zag around them. Lettuces bounce off taxis, knock parked scooters over like dominoes and rip through balcony awnings. Leaves burst and fly through the rain.

SHOT 3 (7–11s): Handheld chest-height shot running backwards in front of the fleeing crowd. People scream and run with umbrellas, shopping bags and café trays over their heads. One person slips on wet leaves. A delivery rider skids sideways, recovers and jumps the curb onto the sidewalk. A taxi driver leaps out of his cab shouting and waving his arms. Lettuces crash down behind them.

SHOT 4 (11–15s): Static low-angle shot from the middle of the street, framed tightly by the apartment buildings on both sides. Lettuces @image 1 keep raining down, bouncing off yellow taxis and rolling down the road, while delivery scooters slalom through and people run in every direction. Torn leaves swirl everywhere. End on unstoppable absurd panic.

AUDIO:
Dominant, loud, layered lettuce impacts on every hit: a deep crisp vegetable CRUNCH plus a heavy wet leafy THWUMP. Under that: heavy rain, panicked screams and shouting in Greek, revving scooter engines, screeching brakes, scooter and taxi horns, car alarms, splashes, fast footsteps, leaves tearing. No music.

TONE: played dead serious like a real disaster film, darkly funny.

AVOID: aerial or drone shots, high angles, rooftop views, distant skyline, hills, landmarks, monuments, ruins; any text, letters, numbers, signs or logos on taxis, cars, scooters or delivery boxes; subtitles, watermarks; cartoon humans or cartoon lettuces; gore.
```
