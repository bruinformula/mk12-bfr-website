# BFR design system

How the site (`src/v2/`) looks, moves and is built. For why, see [PRD.md](PRD.md).

## The idea

A visitor should think "these people are serious" within 10 seconds. The page is black and white, and **the car brings the color**. The car stays on screen while you scroll, and each section shows it differently.

## Color

| Token | Value | Use |
|---|---|---|
| `--ground` / `--ink` | Black / white | Background and text. They swap when `html` has the `on-paper` class |
| `--blue` | `#2774AE` | Car body, details on white |
| `--yellow` | `#FFD100` | Car frame, the underline on Join and Sponsor actions, focus outline on black |
| Secondary grays | `#7D7D7D` to `#A8A8A8` | Quiet labels and tick marks on black, only in `race` and the footer |

- On black, body lines use the lighter `#4F9FDA`, because `#2774AE` is too dark there.
- Never add a gradient, glow, tinted panel or new accent color.
- Black and white swap in one cut. Never fade between them: the middle is an unreadable gray.

## Type

One family: **Mona Sans**. Three sizes, and nothing in between:

| Token | Size | Use |
|---|---|---|
| `--huge` | 2.75 to 7.5rem, weight 600, width 115% | One statement or number per screen |
| `--reading` | about 1.06 to 1.375rem | Sentences |
| `--label` | 0.9375rem (15px), weight 500 | Callouts, captions, navigation |

Exceptions, each used in one place:

- "Your name here" on the sponsors page scales to fit the screen.
- `--poster` (13vw) is only for "Built by students."
- The footer car is a picture made of monospace characters, not text to read.

## Layout

- One idea per screen, with plenty of empty space.
- `--edge` is the margin on every side. Text lines up to it.
- Headline at the bottom left, supporting sentence at the bottom right. They stack on phones.
- Photos overlap text in one place only: `students`.
- A line must connect two things. No decorative lines, crosshairs, coordinates or fake technical labels.
- No cards, rounded panels or shadows.

### Progress bar

A thin bar centered in the right margin, one segment per section, each as long as that section's scroll. It fills as you go. Hovering or tabbing to a segment shows its name; clicking jumps there. On touch screens it only shows progress. Names come from `name` on each section.

## Motion

1. **Scroll drives the car. Time drives the footage.** The footer car is on its own clock, away from the story.
2. **Cut or glide.** Footage cuts. The car glides. Nothing bounces.
3. Text holds still while it is being read. It does not fade up section by section.
4. Drawing lines appear in the order an engineer would draw them: centerlines, extension lines, dimensions.
5. Reduced motion holds each finished pose until the next cut. Preview it with `/?still`.

## Words

- Short, plain sentences. Numbers instead of adjectives: "26th of 89", not "world-class".
- Every fact needs a source. Never invent specs, results, names or quotes.
- Placeholders say they are placeholders.

## The page

| Section | Ground | Length in screens | What happens |
|---|---|---|---|
| `hero` | Video | 1.7 | Track footage, then a cut to black |
| `handoff` | Black | 2 | The car appears whole |
| `design` | White | 3.6 | Side view, then plan view, with dimensions |
| `build` | White | 4 | The car comes apart, with subteam callouts |
| `students` | Covers the car | 5.5 | Team photos drift past "Built by students.", ending on the whole team |
| `race` | Black | 5 | One continuous autocross lap through cones, with three results along the way. The results are overall finishes, not autocross results |
| `people` | Black | 3.6 | Open to every major. Then the car, seen from above, drives up through the names of companies alumni work at, and the letters stream around it like smoke in a wind tunnel |
| `release` | Black | 1 | Join and Sponsor |
| Footer | Black | | Turning car in white text characters, all links |

## The sponsors page

`sponsors.html`, `src/v2/sponsors.ts` and `.css`. A white lineup poster of logos where **size is the only thing that shows the tier**. No "Gold" or "Silver" labels.

- Logos always keep their own colors, because many brands don't allow recoloring. Pointing at one, or tabbing to it, fades the rest, and shows its name and a sentence at the bottom. Clicking opens their site. On touch, a tap picks the logo and the link at the bottom opens the site.
- Every logo in a tier covers about the same area, so a wide logo doesn't beat a tall one.
- The header scrolls away here, so it never sits over logos.
- "Your name here" sets whatever a company types in huge type. The link under it opens the Sponsor us page with that name on the car.
- Sponsors live in `data-sponsors.ts`. Move a line between lists to change its tier.
- **The tiers are stand-ins** until the team says who belongs where.
- Logos are in `public/logos/`, copied from bruinformula.com and trimmed to the artwork. To replace one, prefer an SVG, and set `w` and `h` to its shape. Worth asking for better files: Continental, JLCCNC, Associated Gear and UCLA Samueli have a solid box behind them, and The Sensor Connection, Hawkeye and Precision Industrial are very small.

## The Sponsor us page (in progress)

`sponsor.html`, `src/v2/sponsor.ts` (page, camera, scroll), `src/v2/sections/placing.ts` (the logo step) and `src/v2/logo.ts` (panels and pictures). `src/v2/nightLayer.ts` (the night track) and `src/v2/sections/photo.ts` (the flyby camera, photo, saving and contact). All the scenes are there, some with draft text. Every "Sponsor us" link opens it. On the page itself they say "Contact us" and jump to `#contact`, because a reload would lose the visitor's logo.

- **The reveal.** `revealPose()` in `sponsor.ts`. The camera starts square on to the nose logo, close enough that the letters are only shapes, and pulls back in one move to exactly where the logo step begins. It aims at whatever is really on the car, so a personal link opens on that company's name. Reduced motion and browsers without 3D skip it.
- The header is black over the blue opening (`on-blue`), then white. It only blends on the white screens (`on-white`), because difference mode turns orange on blue.
- **Camera.** Drag to turn the car, shift-drag to slide it. Scrolling on glides from wherever they left it to the next scene's view, and scrolling back returns it. The scroll wheel never zooms: it belongs to the page.
- **Where logos go.** `SPOTS` in `logo.ts` is the one list of panels, with the area a logo may fill. **Set it again for team CAD.** Side panels are always done in pairs, mirrored.
- **Carrying a logo** over a panel that has none moves it there. Dashed outlines show where it can go. It can't leave a panel's area.
- **White panel.** `hardToSee()` turns it on for each panel where the logo is too close to the color behind it. Never recolor the logo.
- `stage.setLogos()` cuts each logo out of the bodywork's own surface, so it follows the curves, takes the same light and moves with its part. The blue contour lines stop at the logo.
- The `fill` value on a pose adds light from the camera's side. Without it, one side of the car is too dark to read a logo.
- **Touch.** A finger on the logo moves it, a sideways swipe turns the car, and up and down scrolls the page.
- **Keyboard.** With a panel's button focused, arrow keys move the logo and plus and minus resize it.
- **The money builds the car** is not on any page. It repeated the main page's build, so it was taken off. The code is kept in `money.ts` and `money.css`. `buildAt()` says how finished each part is, through `build` on a pose. `BUILD_ORDER` in `stage.ts` is which parts go on together. The bodywork lifts off first and slides back last, under logos that never move.
- **Costs** are in `src/v2/data-costs.ts`, listed under "Where your money goes" on the "Ways to help" screen. `null` shows "Cost to come". Never fill in a guess.
- A logo that can't be read on black keeps a piece of blue bodywork behind it while it floats.
- **Ways to help** runs the five words across the full width, with costs along the bottom. A tire rolls along the line between them as the page scrolls (`sections/tire.ts`). It never slips: its turn always matches the distance. The screen holds for 60% of a screen so it can roll past, unless the content is taller than the screen. Reduced motion shows it parked.
- **What you get** is a still white screen, written in `sponsor.ts`. What sponsors get is marked "Draft" until the business team confirms it.
- **The flyby.** `flybyPose()` in `photo.ts`. The camera stands still beside the track and turns to follow the car, with a fixed lens, so the car grows only because it gets closer. `pass` on a pose is the metres still to go. It ends side on, or from the front if only the nose has a logo.
- **Streaks** are stretched lines, not a blur filter. They get longer as the camera swings faster, and with distance behind the car. The car stays sharp. The near row of cones must never cover the logo.
- **The photo** is the same canvas, cropped and shrunk into `.photo__slot`. `stage.snapshot()` draws the saved picture again at 2400 × 1350, always wide, even on a phone. The team name and illustration note are printed on it. Never offer a clean copy.
- **Contact.** The yellow action opens an email with the company name and panels filled in. Emails can't carry the picture, so the text says to attach it. "Share picture" shows only on touch devices that can share files.
- Without 3D, the page leaves out the logo step, flyby and photo, and keeps the contact details.
- `sponsor.html?name=Acme` opens with that name on the car. `?samples` adds buttons to try real logos.

## How it works

- `contract.ts`: shared types. `CarPose` is everything about how the car is shown: angle, zoom, explode, paper.
- `car.ts`: the placeholder car, in metres, as separate named parts. **Not team CAD.** Replace `buildCar()` to change the car everywhere, including the footer. Named points in `stage.ts` (`ANCHORS`), the view points in `design.ts` and the wheel groups must then match the new model.
- `stage.ts`: draws one fixed canvas behind the page.
- `home.ts`: turns scroll position into a car pose and updates the visible sections.
- `sections/*.ts`: each section returns its car poses and its HTML. `cut` jumps to its first pose; `opaque` covers the car.
- `course.ts`, `courseLayer.ts`: the autocross course (path and cone positions, in metres) and how it's drawn. Only shown when a pose has `lap`.
- `paceThroughCorners()` slows the car at the sweeper and hairpin, then returns it to the original distance on the straight. The wheels still finish on a whole turn.
- In short landscape windows, Build displays one part label at a time beside the headline. The sponsor editor keeps the controls to the left of the car.
- The alumni heading stays above the moving names. Join and Sponsor links align the entire closing screen when it fits, retaining focus on the requested choice.
- A section can return `pose()` for one unbroken camera move instead of gliding between `poses()`. `race` does this.
- `sections/airflow.ts`: the wind tunnel text. It traces the car's outline from the model, so it follows a new car automatically. Drawing stops once the letters settle. It's a look, not a simulation, so never present it as aero data.
- `sections/progress.ts`: the progress bar.
- `sections/header.ts`: the nav, on every page. At 700px and under, the links open as a full screen from a Menu button.
- `sections/asciiCar.ts`: renders the same model very small, then picks the character closest in shape to each block of pixels.

Work on sections alone with `/?only=design,build`.

### Swapping in real assets

| Asset | Where |
|---|---|
| Hero video | `public/media/hero.mp4` (picked up automatically; the placeholder disappears) |
| Floating team photos | `src` and `alt` in `PHOTOS`, `students.ts`. Vertical or horizontal both work: each slot takes the photo's shape |
| Hiring photos (building, electronics, code) | `src` and `alt` in `HIRES`, `sponsor.ts`. They crop to fill, so keep faces near the middle |
| Whole-team photo | `src` and `alt` in `FINALE`, `students.ts`. Crops to fill the screen, so use a horizontal one |
| Logo | "BFR" text in `header.ts` |
| Car and Subteams pages | Their links in `header.ts` and `footer.ts`, which open the current live site for now |
| Sponsor logos | `logo` in `data-sponsors.ts` |

## Scroll

- `scroll.ts` smooths the camera by elapsed time on the home and Sponsor us pages. It can trail the page by up to 5% of the viewport height. Jumps over half a screen and reduced motion skip smoothing.
- When a wheel or touch gesture ends between screens, the page settles on the nearer screen. At exactly halfway, it follows the gesture. It waits 200 ms before snapping back so successive wheel ticks can add up. Inside a pinned animation, scrolling stays free. This relies on `scrollend` and skips reduced motion and pinch zoom.
- The sponsor logo editor holds still for 35% of a screen after the reveal. The sponsors directory scrolls freely.

## Known issues

- `poseIn()` eases every step between two poses separately, so the camera slows to a stop at each one. This can feel like stop and go. `race` no longer does this.
- The page is about 27 screens long.

**Other:**

- The header has weak contrast when a mid-gray or mid-tone photo passes under it.
- The wind tunnel text has not been tried in Safari, Firefox or without WebGL.
- Not tested on a real phone. A new page must be added to `input` in `vite.config.ts`, or the production build leaves it out.
