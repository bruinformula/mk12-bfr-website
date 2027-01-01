# BFR design system

How the site (`src/v2/`) looks, moves and is built. For why, see [PRD.md](PRD.md).

## The idea

A visitor should think "these people are serious" within 10 seconds. The page is black and white, and **the car brings the color**. The car stays on screen while you scroll, and each section shows it differently.

## Color

| Token | Value | Use |
|---|---|---|
| `--ground` / `--ink` | Black / white | Background and text. They swap when `html` has the `on-paper` class |
| `--blue` | `#2774AE` | Car body, details on white |
| `--yellow` | `#FFD100` | Car frame, the solid block on the main action (`.go`), focus outline on black |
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

### Progress

Show progress only when there is a real sequence to count, and always with a way out beside it, like "3 of 8" and "How to join" on the Join page. The main page had a bar down its right margin. It was removed: phones never saw it, few people would know it was clickable, and the footer has the same links.

### The opening video

- **A photo comes first:** the car side on, with a slow push in. The footage loads after the rest of the page and cuts in only once it can play through.
- The photo stays if the visitor saves data, is on 3G or slower, or the footage isn't ready in 8 seconds. Then the download stops.
- The photo is the loop's first frame, so the footage picks up from the same picture. Recut one, recut both.
- An animated drawing of a track edge came before the photo. It was replaced: without a car it looked empty.
- The addresses are in `VIDEO`, so the files can move to another host.
- Preview the photo with `/?novideo`.
- The loop is the whole 37-second video on bruinformula.com, every shot in its original order. It starts 12 seconds in, on the photo's frame, and wraps around, so the end runs straight into the start. It has no sound. About 33 to 35 seconds into our loop, there is a burned-in caption ("They embody the spirit and values we live by.").
- Never crop or zoom the footage itself. Every shot keeps its original framing, and both files match. The page only trims what doesn't fit the shape of the screen.
- One button pauses whichever is showing.
- The footage is darkened by 55%, so white text keeps 4.5:1 over pure white. The header doesn't blend here (`on-footage`), because blending turns gray over mid-tones.

## Motion

1. **Scroll drives the car. Time drives the footage.** The footer car is on its own clock, away from the story.
2. **Cut or glide.** Shots in the footage cut. The car glides. Nothing bounces. The opening lifts off the car like a curtain, at the speed of the scroll, so the car and its words arrive together. It used to cut to black: the car popped in frozen, and its words came most of a screen later.
3. Text holds still while it is being read. It does not fade up section by section.
4. Drawing lines appear in the order an engineer would draw them: centerlines, extension lines, dimensions.
5. **A line marks it, and the line rises into a solid block when you point at it.** This is the one rule for everything clickable. In fast (about 0.2s), nothing bounces. Pressing sinks the block at once (`press.ts`, `.is-pressed`). A new page wipes up over the old one. The classes are in `base.css`:
   - `.plain`: a link. Resting line, solid when pointed at.
   - `.key`: a button in a group. No line, solid while chosen.
   - `.go`: the main action. Solid yellow, and black rises through it. One per choice on a screen.
   - `.marker` with `marker.ts`: one block that slides between the choices in a group, such as the nav and the Car page's names.
   - The blocks flip what is under them with `mix-blend-mode: difference`. On paper drawn by the canvas there is nothing to blend with, so make the link white and add `filter: invert(1)`, as `.build-text a` does.
6. Reduced motion holds each finished pose until the next cut. Preview it with `/?still`.

## Words

- Short, plain sentences. Numbers instead of adjectives: "26th of 89", not "world-class".
- Every fact needs a source. Never invent specs, results, names or quotes.
- Placeholders say they are placeholders.

## The page

| Section | Ground | Length in screens | What happens |
|---|---|---|---|
| `hero` | Video | 1 | Track footage. It lifts away with the scroll |
| `handoff` | Black | 3 | The car, whole and already turning, with its headline. The first screen of it is spent under the footage |
| `design` | White | 3.6 | Side view, then plan view, with dimensions |
| `build` | White | 4 | The car comes apart, with subteam callouts |
| `students` | Covers the car | 5.5 | Team photos drift past "Built by students.", ending on the whole team |
| `race` | Black | 5 | One continuous autocross lap through cones, with three results along the way. The results are overall finishes, not autocross results |
| `people` | Black | 3.6 | Open to every major. Then the car, seen from above, drives up through the names of companies alumni work at, and the letters stream around it like smoke in a wind tunnel |
| `release` | Black | 1 | Join and Sponsor |
| Footer | Black | | Turning car in white text characters, all links |

## One job for the car per page

The same car in the same pose doing the same trick gets old. Each page gives it one new job, and people and photos do the rest.

| Page | The car |
|---|---|
| Main page | Tells the story |
| Sponsor us | Wears your logo |
| Join | Gets built. The page ends on a photo of the shop, not the car |
| Car | You explore it |
| Subteams | A small "you are here" beside real photos |
| About, Donate, History, Gallery | None. Real photos, people and parts |

## Keeping it light

- Pages with no 3D of their own must not load three.js. The footer's text car needs it, so `footer.ts` fetches it only as the footer gets close. Never import `asciiCar.ts` or `stage.ts` directly from a plain page.
- Nothing draws unless something changed. `stage.render()` skips a pose it already drew.
- Our own code takes 1 to 3 ms of a frame. The rest is the browser and the graphics chip, so rewriting it in C or WebAssembly wouldn't help.
- Pictures are saved at about twice the size they're shown, as WebP or AVIF.

## The sponsors page

`sponsors.html`, `src/v2/sponsors.ts` and `.css`. A white lineup poster of logos where **size is the only thing that shows the tier**. No "Gold" or "Silver" labels.

- Logos always keep their own colors, because many brands don't allow recoloring. Pointing at one, or tabbing to it, fades the rest, and shows its name and a sentence at the bottom. Clicking opens their site. On touch, a tap picks the logo and the link at the bottom opens the site.
- Every logo in a tier covers about the same area, so a wide logo doesn't beat a tall one.
- The header scrolls away here, so it never sits over logos.
- "Your name here" sets whatever a company types in huge type. The link under it opens the Sponsor us page with that name on the car.
- Sponsors come from the editor, at `/admin.html`. `data-sponsors.ts` is only the list shown without the database, so changing it doesn't change the site.
- `sponsor-lineup.ts` is the poster's HTML. The public page and the editor's preview both use it.
- **The tiers are stand-ins** until the team says who belongs where.
- The editor cuts the empty space off a logo and saves it up to 1100px. It turns down white logos, which wouldn't show on the white page.
- The first logos are in `public/logos/`, copied from bruinformula.com, trimmed to the artwork and saved as WebP, 640px wide (1100px for the top tier). The published list still points at these files, so don't rename or delete them. To replace one, upload a new one in the editor, as an SVG if you can. Worth asking for better files: Continental, JLCCNC, Associated Gear and UCLA Samueli have a solid box behind them, and The Sensor Connection, Hawkeye and Precision Industrial are very small.

## Car page

`car.html`, `src/v2/explore.ts` and `.css`. Subteams and their camera views are in `data-teams.ts`. Their words come from the editor.

- Picking a subteam lights its parts and fades the rest to gray lines. `focus` in `CarPose` does this, by zone. `zoneOf()` in `stage.ts` says which part is in which zone.
- **Switches:** Bodywork, Wiring, Wind tunnel, Track, Drive, Taken apart. They combine, except that a car in pieces can't do the rest. Each effect eases toward its own target every frame (`aims` in `explore.ts`), so any switch can change its mind halfway. Drive is hidden with reduced motion, and the wind and pulses hold still.
- **Camera:** Turn or Move picks what dragging does, and holding Shift borrows the other one. Arrow buttons do what dragging does. − and +, pinching, and Reset. Keys: arrows turn, Shift and arrows move, + and − zoom, Escape clears the choice. The plain wheel belongs to the page.
- Pointing at a name lights its parts. The camera waits for the click.
- Both columns sit on solid black, so wind and cones pass behind the words. On phones the rows run switches, car, buttons, names, words, all on solid black.
- **Touch:** one finger on the car turns it any way, two fingers zoom and move it, a tap picks a part (with some slack round the fingertip). A finger on the words or names scrolls the page. `pinch.ts` keeps two fingers from zooming the page, unless the page is already zoomed in. Turn/Move is hidden, because two fingers do that.
- `PARTS` in `data-teams.ts` says whose each part is, for the label beside the mouse and for clicks on the car.
- Parts under the bodywork are seen through it (`under`). Wiring shows as pulses (`signal`, `power`).
- The address keeps the choice: `car.html#chassis` opens on Chassis. Other pages can link to it.

## Accessibility

We aim for WCAG 2.2 AA. Check these on every new page:

- **Never color alone.** A state also changes shape, position or words: a solid block, a line, a switch's knob, a number beside the heat colors.
- **Keyboard.** "Skip to content" is the first stop on every page (`mountHeader` adds it). Everything can be reached and shows a focus outline. The nav is only moved out of sight, so tabbing into it brings it back.
- **Dragging is never the only way.** The Car page has arrow, zoom and Reset buttons. Still to do: moving a logo on Sponsor us needs a drag or the arrow keys, with no button for it.
- **Single-key shortcuts** (a letter or symbol) only work while a control near them has focus.
- **Motion can be turned off** from the footer. It is kept in `localStorage`, and `reducedMotion()` covers it, the device's own setting and `?still`. Anything that moves by itself must ask `reducedMotion()`.
- **Contrast** of at least 4.5:1 for words. **Targets** of at least 24px, and 44px on touch screens.
- **High contrast mode** hides the blocks and uses lines instead (`forced-colors` in `base.css`).
- Pages still work at 320px wide, which is what 400% zoom gives.

Patterns we decided against: cards (a line and space already group things, and boxes break the look), breadcrumbs (the site is two levels deep and the nav marks where you are), icons without words, and pop-ups that interrupt. The one modal is the gallery's enlarged photo, which the visitor asks for.

## Subteams list

`subteams.html`, `src/v2/subteams.ts` and `.css`. The plain way in: one row per subteam with its name, what it does and what it makes. The whole row is the link, and one block slides to the row you point at. No 3D car, so nobody has to work a model to find a subteam. Words come from the editor.

## Subteam pages

`subteam.html?team=chassis`, `src/v2/subteam.ts` and `.css`. One template for all 14. An address it doesn't know goes to the Subteams list.

- Words, photos and people come from the editor. What's published replaces the words in `data-subteams.ts` and `data-teams.ts`, so changing those files doesn't change the page. Names and camera views are still in `data-teams.ts`.
- `subteam-page.ts` is the page's HTML. The public page and the editor both use it.
- Photos lead. The car appears once, small, with the subteam's parts lit, and links to the Car page.
- Until a frame has a photo, the gray box says what to photograph. That line is `want` in `data-subteams.ts`. A photo can have empty space around it, where the page shows through.
- The page shows one open spot until someone is added under "Who runs it".
- Who works with whom belongs to each page. Changing a line on one subteam's page doesn't change the other's.
- A section with nothing in it doesn't show.

## The editor

`admin.html`. It changes what a subteam page or the sponsors page says and shows, never how it looks. New layouts and sections go in the code.

- `admin.ts` handles signing in and what each person sees. `admin-home.ts` is the list of pages, `admin-people.ts` the list of people, `admin-page.ts` the subteam editor and `admin-photo.ts` the crop popup. `admin-sponsors.ts` is the sponsor list and `admin-logo.ts` its popup. The sponsor list has no drafts.
- The page being edited is the real one, in a frame. `data-edit` and `data-photo` in `subteam-page.ts` mark what can change. `editing.css` is loaded only inside that frame.
- **Undo and redo** are in `admin-undo.ts`, and both editors use them. Each action is one step, and typing in one place counts as one until a pause of a second. Anything new that changes the content has to go through `change()`, or undo will miss it. The history lasts until the page is reloaded or another draft is opened. Undo never publishes: after publishing, it only makes an unpublished change. Cmd+Z uses this history too, except in popups, where the browser's own undo works.
- What someone sees in the editor is only for convenience. The database decides what they can do, so a new permission always needs a rule in `supabase/migrations/`.
- Limits, such as 200 characters for a description, are in `FIELDS` in `admin-page.ts` and in the newest migration that has `page_fits`. Change both together, and check that the longest text still fits the page.
- Text from the database is never trusted. Put it through `esc()` before it goes into HTML.
- Screens cut the main photo very differently, from wide on a computer to tall on a phone. `safe` in `admin-photo.ts` is the part they all show. Measure it again if a photo frame changes shape.
- `vite.config.ts` reads the published words and copies the published photos when the site builds. If the database can't be reached, the build stops and the live site stays as it is.

## The Gallery page

`gallery.html`, `src/v2/gallery.ts` and `.css`. Photos and captions are in `data-gallery.ts`. A wall of photos that never ends in any direction.

- Every column is its own loop, and the columns loop sideways. Photos keep their own shape and color, and nothing is cropped.
- Drag, scroll, or use the arrow keys. It rolls to a stop and never bounces. The page itself doesn't scroll, so there is no footer.
- Clicking a photo grows it out of its place on the wall. The wall follows as you step through, so closing lands on the photo you were looking at.
- The header and the bottom line sit on solid black, never over photos.
- The keyboard and screen readers get each photo once. The repeats are hidden from them.
- `gallery.html?archive` fills the wall with public domain pictures from pdimagearchive.org, to judge the look. It works only in the dev server and never ships. Archive pictures must always say they aren't ours.

## The Join page (draft)

`join.html`, `src/v2/join.ts` and `.css`. Words, links and camera views are in `data-join.ts`.

- The car starts as a drawing. Each skill turns one step of `BUILD_ORDER` solid, using `build` on a pose. "Write its code" has no part of its own, so nothing changes there.
- **The opening** gives the form, and when and where to show up (`VISIT` in `data-join.ts`). On phones `opening()` lifts the car to make room for it.
- **The line above the skills** says how far along you are ("3 of 8") and has "How to join", which jumps to the membership steps. It sits exactly where the header does, so the header covers it when it comes back. Keep that strip clear of readings and labels.
- Subteam names stay plain text during the skills, so nobody is pulled away partway. The link to Subteams is under "Which subteam should I pick?"
- **The wind tunnel** (`windLayer.ts`) is in "Shape the air". Set `wind` on a pose to use it. The lines are worked out once from simple textbook flows, then the graphics card moves the smoke. It's a look, not a simulation, so never present it as aero data. It keeps moving while the page is still, like the pulses and readings below.
- **The pulses** (`pulseLayer.ts`) run round the battery loop in "Build a battery", then along the sensor wiring in "Write its code". Set `pulse` on a pose to use them. They are drawn through the car like an X-ray. The wiring is a sketch, not the team's harness: set it again for team CAD.
- **The readings** (`sections/telemetry.ts`) are "Read the data": a GNSS track map, IMU and other traces, and a heat strip per tire, each tied by a line to its place on the car. All of it comes from one simulated run of the course in `course.ts`, so the readings agree with each other. The car drives that same run underneath: `patch` on a pose shows only the course near the car, seen from above, with the joints of a concrete lot so you can see it move and turn. The run starts from standstill when the screen arrives and brakes to a stop before it repeats. The screen must always say it is example data. Swap `drive()` for a real log when the team has one. Heat runs black, blue, yellow, white, so it adds no new color.
- The bodywork goes on for the wind tunnel but only gets its color on the last skill, when the livery comes up.
- The two white screens hold still for reading.
- Reduced motion, or no 3D, shows the skills as one list.

## The Sponsor us page (in progress)

`sponsor.html`, `src/v2/sponsor.ts` (page, camera, scroll), `src/v2/sections/placing.ts` (the logo step) and `src/v2/logo.ts` (panels and pictures). `src/v2/nightLayer.ts` (the night track) and `src/v2/sections/photo.ts` (the flyby camera, photo, saving and contact). All the scenes are there, some with draft text. Every "Sponsor us" link opens it. On the page itself they say "Contact us" and jump to `#contact`, because a reload would lose the visitor's logo.

- **The reveal.** `revealPose()` in `sponsor.ts`. The camera starts square on to the nose logo, close enough that the letters are only shapes, and pulls back in one move to exactly where the logo step begins. It aims at whatever is really on the car, so a personal link opens on that company's name. Reduced motion and browsers without 3D skip it.
- The header is black over the blue opening (`on-blue`), then white. It only blends on the white screens (`on-white`), because difference mode turns orange on blue.
- **Camera.** Drag to turn the car, shift-drag to slide it. Pinch, or the − and + buttons, to zoom. View buttons stay solid until the car is turned. Scrolling on glides from wherever they left it to the next scene's view, and scrolling back returns it. The scroll wheel never zooms: it belongs to the page.
- **Where logos go.** `SPOTS` in `logo.ts` is the one list of panels, with the area a logo may fill. **Set it again for team CAD.** Side panels are always done in pairs, mirrored.
- **Carrying a logo** over a panel that has none moves it there. Dashed outlines show where it can go. It can't leave a panel's area.
- **White panel.** `hardToSee()` turns it on for each panel where the logo is too close to the color behind it. Never recolor the logo.
- `stage.setLogos()` cuts each logo out of the bodywork's own surface, so it follows the curves, takes the same light and moves with its part. The blue contour lines stop at the logo.
- The `fill` value on a pose adds light from the camera's side. Without it, one side of the car is too dark to read a logo.
- **Touch.** A finger on the logo moves it, a sideways swipe turns the car, two fingers zoom and move it, and up and down scrolls the page, because this page is long. On phones the car keeps the top half and the controls sit under it on solid black.
- **On the logo.** The square corner resizes and the round handle rotates, catching at level. The logo under the mouse gets an outline.
- **Spots.** One button per panel, with a square that is filled when a logo is there. The controls below only show once one is picked.
- **Undo** covers every change, including Start over. One drag is one step.
- **Keyboard.** Once a logo has been clicked: arrows move it (shift for further), plus and minus resize, Delete or Backspace takes it off that panel, Escape lets go, Cmd or Ctrl+Z undoes. Until then arrows scroll the page. The first click in the name field selects the whole name.
- **The money builds the car** is not on any page. It repeated the main page's build, so it was taken off. The code is kept in `money.ts` and `money.css`. `buildAt()` says how finished each part is, through `build` on a pose. `BUILD_ORDER` in `stage.ts` is which parts go on together. The bodywork lifts off first and slides back last, under logos that never move.
- **Costs** are in `src/v2/data-costs.ts`, listed under "Where your money goes" on the "Ways to help" screen. `null` shows "Cost to come". Never fill in a guess.
- A logo that can't be read on black keeps a piece of blue bodywork behind it while it floats.
- **Ways to help** runs the five words across the full width, with costs along the bottom. A tire rolls along the line between them as the page scrolls (`sections/tire.ts`). It never slips: its turn always matches the distance. The screen holds for 60% of a screen so it can roll past, unless the content is taller than the screen. Reduced motion shows it parked.
- **What you get** is a still white screen, written in `sponsor.ts`. What sponsors get is marked "Draft" until the business team confirms it.
- **The flyby.** `flybyPose()` in `photo.ts`. The camera stands still beside the track and turns to follow the car, with a fixed lens, so the car grows only because it gets closer. `pass` on a pose is the metres still to go. It ends side on, or from the front if only the nose has a logo.
- **Streaks** are stretched lines, not a blur filter. They get longer as the camera swings faster, and with distance behind the car. The car stays sharp. The near row of cones must never cover the logo.
- **The flyby slows as it arrives.** At a steady speed, one turn of the wheel moved the car half a screen near the end, which looked like stutter.
- **Once something lands, it belongs to the page.** `pinTo()` in `photo.ts` hands the canvas to the browser to scroll. Moving it from scroll events leaves it a frame behind the words.
- The words beside the photo appear only once it's in place, so they never run into it.
- `stage.warm()` draws the night track once, early and unseen, because the first draw is slow.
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
- `sections/header.ts`: the nav, on every page. What we are on the left, what you can do on the right, with Sponsor us as the one solid block. A line rests under the current page, slides to the link you point at and rises into a block. It leaves when you scroll on. When you scroll back it returns on solid black (`is-solid`), so it never lies across a headline. The logo lands exactly where it rests at the top of the page, so `is-solid` must never change the top padding. The page settling onto a screen, or an iPhone bouncing past its end, doesn't bring it back. At 900px and under, the links open as a full screen from a Menu button.
- `shop.ts`, `smoke.ts`: the Shop placeholder. `smoke.ts` works out the air on a coarse grid and draws the threads on a plain 2D canvas, without three.js. The logo is a solid shape in that air, so the smoke parts around it. It's a look, not a measurement, so never present it as aero data.
  - The bouncing logo is the one exception to "nothing bounces", and it switches between white and blue. Both are the DVD screensaver joke, so don't reuse them elsewhere.
  - With reduced motion the picture holds still until Play. The logo can still be moved by hand.
- `arcade.html`, `arcade.ts`, `arcade.css`, `arcade/`: the hidden arcade. It looks like a PS2 game on purpose, and shares no styles with the site.
  - `secret.ts` is the way in: type "bfr" or the Konami code on any page, or tap the logo five times on the Shop page. Nothing links to it.
  - `look.ts` makes the look: 448 lines on the short side, soft glow, shiny paint. `racer.ts` paints the site's own car model. `place.ts` builds the track and the bear, and `room.ts` the arcade. `sound.ts` makes every sound from tones and noise. No outside art, except our own photo on the arcade's wall.
  - `rounds.ts` makes up every round: route, trick, speed, other cars, fog, time of day, film and the score to reach. `heat` sets how fast it gets hard. Other cars that would touch ours or the wall are left out.
  - `photo.ts` plays the rounds. Scoring is in `rate`.
  - `formula/` is FORMULA, a 16-bit racer drawn on a 320 by 224 canvas without three.js. It has its own screens, keys and buttons, so the arcade waits underneath (`inert`) while it runs. `formula/index.ts` lists what each file does. Its styles all start with `.formula`.
  - `pet/` is Pit Pet, a tiny race car to look after, on a blue plastic toy from the capsule machine between the cabinets. `pet/index.ts` lists what each file does. Its screen is 48 by 32 pixels that are only on or off, and never glows. One life takes about three minutes: crate, baby, teenager, full car, competition day, then an ending. `Life` in `pet/life.ts` holds every rule. Answer it quickly for the champion, make mistakes for the cone menace, give an older car tires it didn't ask for to get the diva, and let every heart run out before competition day for the one that slept in. The browser remembers which endings were found (`arcade-pet`).
  - `pocket/` is Pocket Formula, drawn 160 by 144 with four shades at a time, without three.js. Like FORMULA, it has its own keys and buttons and the arcade waits underneath. `pocket/index.ts` lists what each file does, and every scene and line of text is in `pocket/story.ts`. It saves itself in the browser (`arcade-pocket`). Only the opening is built.
- `quiet.ts`: waits for a moment when the browser is idle. Anything slow that the visitor isn't waiting for goes through it, such as the footer's text car, the alumni names and `stage.warm()`, so it never lands mid-scroll. `theCar()` and `sharedShade()` in `car.ts` make the car once per page. Use them for anything that only looks at it.
- `soon.ts`: the empty History page, which links to the current live site until it is built.
- `sections/asciiCar.ts`: renders the same model very small, then picks the character closest in shape to each block of pixels.

Work on sections alone with `/?only=design,build`.

### Swapping in real assets

| Asset | Where |
|---|---|
| Hero photo | `public/media/hero.jpg` (1600×900). The first frame of the hero video, under about 150 KB |
| Hero video | `public/media/hero.mp4` (1080p) and `hero-small.mp4` (720p, for 900px and under). No sound. The full 37 seconds, about 13.5 MB and 6.5 MB |
| Floating team photos | `src` and `alt` in `PHOTOS`, `students.ts`. Vertical or horizontal both work: each slot takes the photo's shape |
| Hiring photos (building, electronics, code) | `src` and `alt` in `HIRES`, `sponsor.ts`. They crop to fill, so keep faces near the middle |
| Shop photo at the end of Join | `src` and `alt` in `SHOP`, `data-join.ts`. Crops to fill, so use a horizontal one |
| Whole-team photo | `src` and `alt` in `FINALE`, `students.ts`. Crops to fill the screen, so use a horizontal one |
| Gallery photos | `src`, `alt`, `w` and `h` in `data-gallery.ts`. Any shape. About 40 keeps the repeats from showing |
| Team logo | `src/v2/bfr-logo.svg`, traced from a 172-pixel picture. Swap in the original file if the team has one, and update `public/favicon.svg` to match. It takes the text color around it, so it can be white or black |
| Subteam words, photos and leads | The editor, at `/admin.html` |
| Sponsor logos | The editor, at `/admin.html` |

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
- The 3D canvas is `100svh` tall, not the full window, so the car holds still while a phone's address bar slides in and out.
- The phone version was tested in Safari on a simulated iPhone 18 Pro, not on a real phone.
- iPhone Safari shows the page behind the clock. Anything hidden above the top has to sit at least 8rem away, or it peeks out there.
- Safari colors the strips behind the clock and its address bar from whatever is pinned to those edges, and holds on to old colors. `edges.ts` sets them. The home and Sponsor us pages do it as they draw. A plain page with white sections calls `followEdges()` and marks those sections `on-paper`.
- The logo editor is pinned, so Safari can't scroll its name field out from behind the keyboard, and shoves the page to the next screen trying. So the field moves above the keys the moment it's tapped (`is-typing`), and the page is held in place until the typing ends or the visitor swipes. `scroll.ts` never snaps while a text field is in use.
- To test that without a phone: use a touch-sized browser window, override `visualViewport.height`, fire its `resize`, and call `scrollBy` while the field has focus. The page must return to where it was.
- Check small phones at 375 × 553 (an iPhone SE with Safari's bars showing), not only 375 × 667.
- On phones, one swipe down through most of the Sponsor us opening carries on to the editor. It never pulls the page back up.
- A new page must be added to `input` in `vite.config.ts`, or the production build leaves it out.
