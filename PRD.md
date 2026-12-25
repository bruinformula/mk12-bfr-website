# Bruin Formula Racing website: PRD

Status: draft 4, 2026-12-25. Items marked **[assumed]** are proposals nobody has agreed to yet.
This replaces the design direction in `DESIGN.md`. The previous design is scrapped. The rules as built are in `DESIGN_SYSTEM.md`.

## 1. The point

After 10 seconds, a visitor should think: **"These people are serious."**

Every section, animation and sentence has to support that. If it doesn't, cut it.

## 2. Who it's for

Students and sponsors, equally. The main page doesn't split them up, because the same proof works on both:

| Proof | What a student hears | What a sponsor hears |
|---|---|---|
| The car, up close | I could build that | They can engineer |
| Competition results | This team is good | They deliver |
| Where alumni work | This gets me hired | This is a hiring pipeline |
| Open to all majors, no application | There's room for me | It's a large, active team |

The split happens only at the end, with two equal actions: **Join** and **Sponsor**.

## 3. Main page story

One continuous scroll through three "rooms": black, white, black. The car connects them. **Join** and **Sponsor** stay in the header the whole time, so nobody has to finish the story to act.

1. **Hero (black).** The existing track video, full-bleed. Team name and one line of text.
2. **Handoff (black).** Video cuts to black. The car appears, whole. One line: UCLA, founded 2012, student-built.
3. **Pinned car, four beats [assumed]:**
   1. *Design (white):* the background becomes drawing paper and the car becomes a line drawing with dimensions. The retro-engineering moment.
   2. *Build (white):* the drawing comes apart, with callouts naming the subteam behind each part. Then "Built by students." in huge type, with photos of the team drifting past it: in the shop, late nights, at competition, having fun. It ends on the whole team.
   3. *Race (black):* hard cut back to black. The car drives one continuous autocross lap, and one huge number at a time comes up along the way, from real results.
   4. *People (black):* open to every major. Then the car drives up through the names of companies alumni work at, and the letters stream around it like smoke in a wind tunnel.
4. **Release.** Join and Sponsor, side by side.

## 4. Design principles

1. **The car brings the color. (Agreed)** The interface is black and white. Blue and yellow come from the car, the footage, and the one thing to click.
2. **One idea per screen.** Empty space shows confidence.
3. **Real beats rendered.** Use our footage and photos first. No stock photos, no AI images.
4. **Motion explains.** Something moves only to reveal, connect or compare.
5. **Show numbers, skip adjectives.** "26th of 89" beats "world-class".
6. **Retro is a seasoning.** It appears in drawings, labels and diagrams, not as a theme on everything.

### What "vibe coded" means here, so we can avoid it

- Pale gray-blue backgrounds, decorative glows and gradients
- Rows of identical rounded cards
- Small technical-looking labels that carry no information
- Several visual styles on one page
- Invented numbers, lorem ipsum, or visible file paths

## 5. Color

Measured from bruinformula.com.

| Color | Value | Job [assumed] |
|---|---|---|
| Black | `#000000` | Main background |
| White | `#FFFFFF` | Text, and backgrounds on reading-heavy pages |
| UCLA blue | `#2774AE` | Links and highlights |
| Yellow | `#FFD100` | One main action per screen |
| Navy | `#003B5C` | Text accents on white pages |

## 6. References

| Reference | Take | Leave |
|---|---|---|
| [iPhone 18 Pro](https://www.apple.com/iphone-18-pro/) | Black room, one lit object, short headline, then precise specs | Its length (about 34 screens) |
| [SpaceX Starship](https://www.spacex.com/vehicles/starship) | One overwhelming image with very few words | Text laid over the busiest part of the image |
| [Furientis](https://furientis.com/) | Muted footage, one plain sentence, one accent color, a chart that makes an argument | Military tone |
| [Anduril](https://www.anduril.com/) | Big type, small technical details, mixed-size image grid | Headline cropping at narrower widths |
| [NASA Graphics Standards Manual, 1976](https://www.nasa.gov/sites/default/files/atoms/files/nasa_graphics_manual_nhb_1430-2_jan_1976.pdf) | Discipline: strict grid, few sizes, diagrams | The NASA logo and insignia, which are restricted |

| [Tesla Cybertruck](https://www.tesla.com/cybertruck) | Whole car in one wide, low shot with open sky around it | Banners and stacked buttons |
| [Lando Norris](https://landonorris.com/) | One surprising 3D reveal, huge type, a racer shown as a person | Mixed fonts, scribbles and background patterns. It sells a personality, we're proving engineering |
| [McLaren Racing](https://www.mclaren.com/racing/) | One team color used with discipline | Carousels and news-site clutter |

| [Colossal](https://colossal.com/) | Switches between dark, atmospheric footage and bright, open white pages. One giant number per screen. Thin lines that lead the eye from one fact to the next. A header that says which section you're in | Tiny text (much of it 10px or smaller), dozens of text sizes, and popups over the hero |

| [Atlas](https://atlasmankind.com/about) | One object holds still while text scrolls past, breaks apart around it and heals behind it | Long all-caps paragraphs |
| [Ornadyne O1](https://ornadyne.com/products/o1) | One white line-drawn world that the camera follows from start to finish, with a short caption per step | Tiny made-up-looking readouts in the corner |
| [Helsing](https://helsing.ai/) | Dark hangar shots where light reveals the machine, with a person for scale | Several products stacked in a row |

### Film and motion graphics

| Reference | Take |
|---|---|
| [*Grand Prix* titles, Saul and Elaine Bass, 1966](https://www.artofthetitle.com/title/grand-prix/) | **Lead reference.** Extreme close-ups of race preparation, small precise type, split-screens, and tension before the start |
| [*Apollo 11*, 2019](https://en.wikipedia.org/wiki/Apollo_11_(2019_film)) | Real footage paired with plain line drawings of the spacecraft, based on the 1970s film *Moonwalk One*. The model for our Design beat |
| [F1 broadcast graphics](https://www.blackbookmotorsport.com/features/dixonbaxi_the_business_behind_formula_ones_broadcast_branding/) | Data that reads instantly, even on a small, poor screen |

Bass later warned that split-screen became an empty trick when overused. We tried one and replaced it with team photos.

### Layout and type rules [assumed]

1. **Three text sizes** on the main page: huge, reading, label. Labels are never smaller than 13px.
2. **Thin lines must connect two things.** No decorative lines, crosshairs or coordinates.
3. **Any label must say something true and useful.** If deleting it loses nothing, delete it.

### Motion rules [assumed]

1. **Build tension, then release.** Close and quiet first, then wide and fast. Follow a loud moment with a still one.
2. **Cut or glide.** Footage uses hard cuts. The 3D car moves in slow, continuous camera moves. No bouncing, and no text that fades up on every section.
3. **Scroll drives the car. Time drives the footage.** Never mix the two in one element.
4. **Lines draw in the order an engineer would draw them:** centerlines, outline, then dimensions.
5. **Text holds still while it's being read.**

## 7. Assets

| Need | Source | Status |
|---|---|---|
| Hero video | bruinformula.com, 1080p, 37 s | Exists. Get the original file and cut a short loop |
| Car and team photos | bruinformula.com gallery | Exist. Get full-size originals |
| 11 candid team photos, plus one of the whole team | Gallery and members' phones first. Vertical or horizontal | Placeholders for now |
| Mk. XII model | Team CAD | Not available yet |
| Placeholder car | Our own simple model, shown as a **line drawing** so it looks deliberate instead of like a fake car. The realistic version waits for team CAD. Alternative: [Formula E Project](https://sketchfab.com/3d-models/formula-e-project-9e269f0eefb246519d9e246732d920da) (CC Attribution, credit required, 220k triangles) | Ours recommended: the alternative is a different type of car |
| Realistic lighting for the 3D car | [Poly Haven](https://polyhaven.com/license) (CC0), e.g. [racetrack at sunset](https://polyhaven.com/a/zwartkops_straight_sunset) | Free to use |

## 8. Content we can prove

From the team's own site. Check with the team before launch.

- Mk. 11: 26th of 89, Formula SAE Michigan Electric 2026. First BFR electric car to pass all technical inspections and finish all four dynamic events, including the 22 km endurance race.
- Mk. 8: 10th of 114, Formula SAE Michigan 2023.
- Mk. 7: 5th of 43, Formula SAE Michigan, June 2022.
- Open to all majors and years. No applications or interviews.

The old prototype's performance numbers (such as 215 kg and 2.7 s) have no source. Don't use them until the team confirms them.

## 9. Requirements [assumed]

- Works on phones as a designed experience, not a shrunken desktop page.
- The hero appears quickly. The 3D loads afterward and never blocks reading.
- Reduced-motion setting: still images replace the scroll animation.
- Text meets WCAG AA contrast, and everything works by keyboard.
- The placeholder car can be replaced without rebuilding the page.

## 10. Scope [assumed]

**First:** the main page only, finished to a high standard.
**Next:** the pages below, using the same system. Build order: Car, one Subteam page as a test, Sponsors, then the rest.
**Later:** a small shop for shirts and stickers, probably print on demand. In-house with Stripe is preferred, with Shopify as the fallback. UCLA name and trademark approval comes first, because it may limit which printer we can use.
**Not planned:** blog, member login.

### Car page (agreed idea, details assumed)

**Why:** a student sees where they'd fit, and a sponsor sees how much engineering is in the car.

- The car fills the screen. Visitors can spin it and take it apart.
- Picking a subteam highlights its parts and fades the rest. Picking a part shows which subteam made it.
- A small panel says what the subteam does and links to its page.
- Subteams without an obvious part still get something true to show: wiring for Software, tires for Vehicle Dynamics, the livery for Marketing, the whole car for Business.

### Subteam pages (agreed idea, details assumed)

**Why:** answer "what would I actually do here?"

- One template for every subteam. It opens on the same view of their parts, so it feels like zooming in from the car page.
- What they do, what they made this year, photos, the tools they use, and what a new member does first.

### Sponsors page (mockup built)

**Why:** thank current sponsors where everyone can see it.

- Every sponsor on one lineup poster. Bigger sponsors get bigger logos, in black and white until you point at one.
- Company descriptions, logos and links, plus individual donors and families.
- It ends with "Your name here", which leads to Sponsor us.
- **[assumed]** Every logo also appears on the main page, near the end.

### Sponsor us page (agreed idea, not built)

**Why:** make the next company want to be on the car. Until it exists, "Sponsor us" goes to the end of the main page.

- **See your logo on the car.** A company adds its logo and sees it on our 3D car right away.
  - The logo never leaves their browser. The page says so.
  - They can save the picture to share with their team.
  - The next step, asking about sponsorship, is right there.
  - It's clearly a preview, not a promise of a spot on the real car.
- **[assumed]** What money buys, as real parts with real costs from the team.

### Other pages [assumed]

- **Garage:** past cars with photos and results.
- **Join:** when and where to show up, and help picking a subteam.
- **Team and alumni.**

## 11. Process

One person makes the final call at each gate. Don't start a step until the one before it gets a yes.

| Gate | What you look at | The question |
|---|---|---|
| 1. Direction | This PRD | Is this the right story and mood? |
| 2. One still | The hero handoff frame, with real type | Does it look serious? |
| 3. Three stills | Black, white and race frames, plus a phone version | Do they belong together? |
| 4. Rough scroll | Gray shapes, real scrolling, no polish | Is the pacing right? |
| 5. Finished page | Real assets, polish, phone, accessibility | Would we put our names on it? |
| 6. Outside test | 3 students who aren't on the team, 2 people from industry | After 10 seconds, what do they say this team is? |

**Giving feedback:** say where you are, what you feel, and why, such as "at the split-screen I feel lost because everything moves". You don't need to know the fix.

**Passing gate 6:** at least 4 of 5 describe something like "serious" without prompting, and all 5 can find Join or Sponsor.

## 12. Open questions

1. Launch date, and is there an event it has to be ready for?
2. Who approves the design and content?
3. Who maintains it after you, and can they edit code?
4. Does this replace bruinformula.com, including fundraising and alumni pages?
5. Can Mk. XII CAD be shown publicly, and at what level of detail?
6. Do sponsors have logo placement requirements?
7. How many subteams are there this year? bruinformula.com lists 12, but our main page says six.
8. Where can logos go on the real car, and does the spot or size depend on how much a sponsor gives?
9. Which sponsors belong in which tier, and do donated parts count the same as cash?
