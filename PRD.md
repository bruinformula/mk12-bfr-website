# Bruin Formula Racing website: PRD

Status: draft 6, 2026-12-25. Items marked **[assumed]** are proposals nobody has agreed to yet.
The rules as built are in `DESIGN_SYSTEM.md`. The previous design is scrapped, and saved on the `old-site` branch.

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

### Who we picture

Our guesses, not research. Replace them after watching real people use the site.

| Who | Arrives thinking | Needs to leave with | Shortest path |
|---|---|---|---|
| **A new student**, any major, no experience, probably on a phone | "Am I good enough for this?" | What they'd learn, how joining works, the form | Join, then the form |
| **A student who knows what they like**, such as circuits or code | "Where would I fit?" | One subteam, what it makes, who leads it | Subteams, then its page, then Join |
| **Someone at a company**, with a few minutes and a boss to convince | "Is this worth our money?" | Proof, what sponsors get, a person to write to | Sponsor us, then the email |

User stories to test against:

- As a new student, I can find out how to join without reading about the car.
- As a student, I can reach any subteam's page in two clicks from anywhere, without using the 3D car.
- As a sponsor, I can see our logo on the car and send the picture to my boss.
- As anyone, I can do all of it with a keyboard, on a phone, or with motion turned off.

**The test:** five people who have never seen the site, one task each from the stories above, on their own phone. Watch without helping.

## 3. Main page story

One continuous scroll through three "rooms": black, white, black. The car connects them. **Join** and **Sponsor** stay in the header the whole time, so nobody has to finish the story to act.

1. **Hero (black).** The existing track video, full-bleed. Team name and one line of text.
2. **Handoff (black).** The video lifts away as you scroll. Underneath is the car, whole, with its headline. One line: UCLA, founded 2012, student-built.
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
| Hero video | bruinformula.com, 1080p, 37 s | In place as a short loop cut from the site's copy. The original file would look sharper |
| Car and team photos | bruinformula.com gallery | Exist. Get full-size originals |
| 11 candid team photos, plus one of the whole team | Gallery and members' phones first. Vertical or horizontal | Placeholders for now |
| 3 photos for "What you get": students building, wiring electronics, and writing code | Gallery and members' phones first | Placeholders for now |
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
**Next:** the pages below, using the same system. Sponsors has a mockup. Sponsor us is built as a draft. Next up: Car, one Subteam page as a test, and the rest.
**Later:** a small shop for shirts and stickers, probably print on demand. In-house with Stripe is preferred, with Shopify as the fallback. UCLA name and trademark approval comes first, because it may limit which printer we can use.
**Not planned:** blog, member login.

### Car page (agreed)

**Why:** a student sees where they'd fit, and a sponsor sees how much engineering is in the car.

- The car fills the screen. Visitors can turn it, move it, zoom, take it apart, and switch on the wind tunnel, wiring, track and driving.
- Picking a subteam highlights its parts and fades the rest. Picking a part shows which subteam made it.
- A short blurb says what the subteam does, with a link to its full page.
- Subteams without an obvious part still get something true to show: wiring for Software, tires for Vehicle Dynamics, the livery for Marketing, the whole car for Business.

- Built as `car.html`. It is for exploring. The Subteams tab (`subteams.html`) is the direct way to a subteam: a plain list, because finding one shouldn't take working a 3D model.
- Blurbs are shortened from the team's current site. Still needed from the team: words for Data Acquisition and EDI, and a check of the rest.

### Subteam pages (agreed)

**Why:** answer "what would I actually do here?"

- One template for every subteam. Real photos lead: parts, people and the shop. The 3D car is only a small "you are here".
- Who leads it, what each of its parts does, how it was engineered, how the subteam is organized, and which subteams it works with.
- The team's Notion page lists 10 subteams, and Data Acquisition is one too (Aerodynamics, Chassis, Driver Interface, Suspension, Vehicle Dynamics, Drivetrain, Powertrain, High Voltage, Low Voltage, Software) and 3 committees (Business, Marketing, EDI).

- Draft built as `subteam.html`. The words are shortened from the team's current site, plus general car knowledge. Data Acquisition isn't on that site, so its words are ours. The "who works with whom" lines are partly our reading of it. The leads must check all of it.
- Still needed: leads' names and photos, how each subteam splits up its work, about 47 photos, and everything for EDI.

### Join page (draft built)

**Why:** a student learns what they could learn here, and knows exactly where to show up.

- No open roles: there aren't any. It's about what you can learn.
- The first screen has the form, and when and where to show up.
- The car starts as a drawing. Each skill makes one more part of it real. All eight stay on this page, with a count and a "How to join" link always in view, so nobody has to finish them to act.
- Then how you become a member: general meeting, new member projects, and your @bruinracing.org email at the end of winter.
- Then common questions, and the Saturday workday, ending on a photo of the shop.
- Facts come from the team's [Quick info for new members](https://bruinformularacing.notion.site/Quick-Info-For-Prospective-New-Members-fd05314475b14a57b064e322df3b4b70) page. "No membership fees" is from the team's GoFundMe.

### Donate page [proposed]

**Why:** give family, alumni and friends a reason to give, and show where the money goes. Companies still go to Sponsor us.

Borrowed from nonprofits:

- [DonorsChoose](https://www.donorschoose.org/about): you give to a specific thing, then hear how each dollar was spent.
- [GiveDirectly](https://www.givedirectly.org/): a few big numbers, and each amount says what it does.
- [charity: water](https://www.charitywater.org/our-approach/100-percent-model): one clear promise about where the money goes.

Proposed order:

1. **Why BFR.** One line and a photo of the team. No 3D car on this page.
2. **What your money buys.** Photos of real parts with what each one costs. Needs real prices.
3. **What it did last year.** 26th of 89, all four dynamic events, and the first BFR electric car to pass every inspection.
4. **Who it helps.** Students don't pay membership fees. Needs one or two real student quotes.
5. **Where every dollar goes.** Parts, services and travel. Needs the budget.
6. **Donate.** Links to the team's GoFundMe, so we never handle payments.

### Gallery page (built, needs photos)

- An endless wall of team photos you can drag in any direction. Click one to see it large, with who, where and what year.
- Needs about 40 photos. Phone photos are fine, and messy shop shots beat posed ones.

### Shop page (a placeholder, until there is something to sell)

- The logo bounces around a wind tunnel like the old DVD player screensaver, and white smoke streams around it. Visitors can throw the logo and stir the smoke. Then "Shop" and "Coming soon. Shirts and stickers."
- Linked from the footer only. An unfinished page shouldn't compete with Join and Sponsor us in the header.
- No made-up products, prices or launch date, and no AI-generated art.

### Hidden arcade

- An easter egg with small games that nod to classics. It should look nothing like the site.
- **Photo Finish** (built): photograph our car as it comes past. Rounds are random, never end and keep getting harder. You have 3 lives. A nod to Pokémon Snap and Duck Hunt, with a laughing bear when you miss.
- **FORMULA** (built): a race against the clock that nods to the Sega Genesis, with "FORMULA" sung on the boot screen. Braking charges the battery, and the battery powers the boost. Speed is a bar with no number, so it never suggests a real top speed.
- **Pocket Formula** (the opening is built): a Game Boy style adventure. You wake up late, so the only car left is Mk 11, which follows you around. It ends at Route 1 with "To be continued". Still to come: music, Route 1 and Tech Inspection, the first gym.
- **Later:** a top-down driving game, a nod to the first GTA.
- Our own names, art and sounds. No AI-generated art.

### History page (empty for now)

- The team's own history, not the history of electric racing. Until it is built, it links to the past cars on the current live site.
- Founded in 2012. The live site lists results for Mk. 5 and Mk. 7 to 11. The big moment is giving up the best gas car (10th of 114 in 2023) to start over with electric.
- **[assumed]** Overlapping silhouettes, one shape per car, like the NASA booklet covers.
- Missing: Mk. 1 to 4 and Mk. 6. Ask alumni.
- Real photos, no 3D car.

### Sponsors page (mockup built)

**Why:** thank current sponsors where everyone can see it.

- Every sponsor on one lineup poster. Bigger sponsors get bigger logos, always in their own colors.
- Company descriptions, logos and links, plus individual donors and families.
- It ends with "Your name here", which leads to Sponsor us.
- **[assumed]** Every logo also appears on the main page, near the end.

### Sponsor us page (story agreed, details assumed, draft built)

**Why:** make the next company want to be on the car. Every "Sponsor us" link opens it, and so does the Sponsor half at the end of the main page.

**The idea:** a company adds its logo once, and it stays on the car for the rest of the page. Everything they scroll through becomes about them.

If they never add one, "Your logo here" stays on the car instead, and every scene still works.

#### The page at a glance

About twelve screens. Join and Sponsor us stay in the header, so nobody has to finish the show. From any other page, "Sponsor us" opens this page at the top, so people see the reveal. On this page it says "Contact us" and jumps to the contact screen.

**A personal link for each company.** `sponsor.html?name=Acme` opens with "Acme" already on the car, so the business team can send every company its own page.
- The link carries a typed name only, never a logo file. It's shown as plain text, 40 characters at most.
- "Your name here" on the Sponsors page passes its name along the same way.
- Adding a logo replaces the name.

| # | Scene | Ground | Screens | What they should feel |
|---|---|---|---|---|
| 1 | The reveal | Blue, then black | 1.5 | "Wait, that's a car" |
| 2 | Your logo goes on | Black | 1 | "That's us!" |
| | Why this team | Black | 1 | "They deliver" |
| 4 | What you get, and ways to help | White | 2 | "This is worth it" |
| 5 | The flyby | Black | 1.5 | Goosebumps |
| 6 | The photo and contact | Black | 1 | "I'm sending this to my boss" |

#### 1. The reveal

- The screen is filled with UCLA blue and pieces of giant white letters, too close to read. It looks like a flat poster.
- As you scroll, the camera pulls back in one unbroken move. The letters become YOUR LOGO HERE, then curve, and you see they're on the nose cone.
- It ends on the whole car in the dark, and that picture is already scene 2: the headline and the yellow **Choose a logo** appear there. There's no separate stop in between, because both would ask for the same thing.
- A personal link opens on that company's own name instead.
- No text sits over the picture until the car is recognizable, apart from the header and a small "Scroll". Anything more would give it away.

#### 2. Your logo goes on

**Adding it**
- Drop a file, choose one, or type a company name if the logo isn't handy.
- PNG, JPG, SVG or WebP. If a file won't work, say why in plain words and keep whatever was there before.
- Next to the button: "Your logo stays in your browser. We never receive it."

**The sticker moment**
- The logo lands on the nose and smooths down from the middle outward, which is how installers really apply vinyl. About one second, and it only plays when a logo is added.
- Then the controls appear. Not before.

**Moving it**
- Drag the logo over the car. While it's held, dashed outlines show the panels it can go on: nose, sidepods, cockpit sides and rear wing. It can't land on tires, the driver or open frame.
- It starts on the nose and sidepods. Add or remove any panel. Side panels always come as a matching pair.
- Resize by the corner, or use the size and angle sliders. Each panel keeps its own settings.
- If a logo is hard to see on the car, a white panel goes behind it automatically. They can turn it off. Never recolor it for them.
- Start over puts "Your logo here" back.

**Looking around**
- Drag anywhere off the logo to turn the car. Shift-drag slides it. Buttons for Front, Left, Right, Rear and Top.
- Scrolling on always wins: the car glides from wherever they left it to where the next scene needs it.

**Always visible beside the car:** "For illustration only. Actual placement depends on availability and sponsorship level."

#### Why this team

One still screen, right after their logo goes on. The car holds still with their logo on it.

- 26th of 89 at Formula SAE Michigan Electric 2026, including finishing the 22 km endurance race.
- A few current sponsors by name, such as Rivian and Northrop Grumman, linking to the Sponsors page.
- Only facts from section 8.

#### 3. The money builds the car (taken off the page)

Built, then cut. The main page already takes the car apart and puts it back together, and without real costs this repeated it for five screens. The code is still in `src/v2/sections/money.ts` if real costs ever make it worth bringing back.

- Cut: the car drops to a white line drawing on black. Only the logo keeps its color, floating where the bodywork will be.
- The bodywork lifts off, so the frame can be seen.
- As you scroll, parts turn from lines to solid, in the order a car is built: frame, suspension, wheels, battery and motor, floor and wings, bodywork. The bodywork arrives last and slides in under the logo.
- One part at a time is named, with what it costs. One huge number on screen at once.
- It ends on the finished car and one sentence, such as "Without sponsors, it's a drawing."
- **Costs are placeholders for now.** Each part says "Cost to come" until the team sends real numbers. Never fill in a guess.
- It stays on black so it doesn't repeat the white Design scene on the main page.

#### 4. What you get, and ways to help

Two plain, still screens, straight after "Why this team". This is where people read.

- **What you get [draft, for the business team]:** hire people who've already built a car; get your name in front of UCLA engineers; see the car up close. Photos of students building, wiring and coding sit above it.
- **Ways to help:** money, parts, machining, software, or advice.
- **Where your money goes**, beside it: the main parts of the car and what each costs. Every part says "Cost to come" until the team sends real numbers. Never fill in a guess.
- Placeholder text is marked "Draft". No lorem ipsum, no invented benefits or numbers.

#### 5. The flyby

- Black and quiet. Something small is moving, far away.
- It grows, faster than expected. The camera swings with it like a trackside photographer, so the car stays sharp while cones and lights smear into streaks.
- When the logo is square to the camera, everything stops.
- Scroll drives it, so scrolling back rewinds it.
- The camera is planned around wherever they put the logo. It ends side on, which shows the sidepods, cockpit sides and wing. If only the nose has a logo, it ends at the front.

#### 6. The photo and contact

- The frozen frame shrinks slightly and becomes a photo. This is the picture they can keep.
- **Save picture:** a wide image, big enough for a slide, with the team name and the illustration note printed on it. Making a clean copy without the note isn't offered.
- **Email us about sponsoring** is the one yellow action. It opens an email with the company name and chosen spot filled in. An email link can't attach the picture, so the text reminds them to add it.
- **Share picture:** on phones that support it, opens the phone's own share menu with the picture attached. Everywhere else, only Save picture shows.
- **What happens next:** who replies, how soon, and the last date a logo can go on Mk. XII. All three come from the team. Until then they're marked "Draft".
- A real person's name and email, for anyone who'd rather just write. Until we have one, it shows the team address.
- Below: a row of current sponsor logos, linking to the Sponsors page.

#### Inspiration

| Scene | Reference | Take | Leave |
|---|---|---|---|
| Reveal | [*Powers of Ten*, Charles and Ray Eames, 1977](https://en.wikipedia.org/wiki/Powers_of_Ten_(film)) | One unbroken pull-back that keeps changing what you think you're looking at | Its length |
| Reveal, flyby | [*Grand Prix* titles, Saul and Elaine Bass, 1966](https://www.artofthetitle.com/title/grand-prix/) | Extreme close-ups, small exact type, and stretching the last seconds before the start | Split screens |
| Sticker | [How race wraps are applied](https://new.harrisdecals.com/tips/howtoapplyracecarwrap.asp) | Smoothing from the middle to the edges | |
| Moving the logo | [Gran Turismo 7 livery editor](https://www.gran-turismo.com/us/gt7/manual/liveryeditor/03) | Camera buttons per side, logos that follow the surface, copy to the opposite side | Layers, skew, dozens of controls |
| Car in the dark | [Showroom](https://tympanus.net/codrops/discover/showroom/) | A 3D car in a browser that keeps your camera position when something changes | Fancy halls and a soundtrack |
| Money | [*Take On Me*, a-ha, 1985](https://en.wikipedia.org/wiki/Take_On_Me) | A pencil drawing and the real world in one shot, crossing back and forth | The shaky sketch style. Ours is an engineering drawing |
| Money | [Honda *Cog*, 2003](https://en.wikipedia.org/wiki/Cog_(advertisement)) | Parts are the stars, and the whole car is the payoff | The chain reaction |
| Flyby | [Panning shots in motorsport](https://snapshot.asia.canon/en/article/motorsports-photography-techniques-1-panning-techniques) | Sharp car, streaked background | |

#### What it takes to build

What the car can already do: go from drawing to solid, come apart in 17 groups, roll its wheels, and follow one unbroken camera move.

What's new:

| Piece | Notes |
|---|---|
| Logo that wraps the body | three.js has [DecalGeometry](https://threejs.org/docs/pages/DecalGeometry.html) for this. Its docs warn that it stretches around corners, so limit logos to smooth panels and a maximum size, and stop them printing through to the far side |
| One part solid while others are lines | Today the whole car changes together. Each group needs its own setting |
| Clean body under the logo | The blue contour lines on the bodywork have to stop at the logo |
| Dragging on the car | The car is currently a picture behind the page and can't be touched |
| Flyby streaks | Stretch the cones and lights themselves. Cheaper than blurring the whole picture |
| Saving a large picture | Draw one extra-large frame when asked |
| Logo files | Shrink big ones, and draw SVGs as pictures only, so nothing inside the file can run |

#### Phones, access and fallbacks

- **Phone:** dragging the logo moves it, swiping sideways turns the car, and swiping up or down scrolls the page, so nobody gets stuck.
- **Keyboard:** arrow keys move the logo, plus and minus resize it, and each panel has its own button.
- **Reduced motion:** a still for each scene, and the page opens on scene 2. The logo appears in place and the flyby is just the photo.
- **No 3D available:** the words, the ways to help and the contact screen all still work.
- No flashing at the freeze, and no sound.
- Refreshing the page clears the logo. We don't store it.

#### Build order

Each step has a yes or no before the next.

1. **Logo test (passed).** One logo on the nose and one on the side, on today's placeholder car. *Does it look printed on?* This is the riskiest part, so it goes first.
2. **Scene 2 (built, not yet tried on a real phone),** with every control, on desktop and phone.
3. **Scene 1 (built, not yet shown to anyone).** *Do people get the surprise?* Show it to three people without explaining.
4. **Scenes 5 and 6 (built, not yet tried on a real phone or shown to anyone).** *Would you send this picture to someone?*
5. **Scene 4 (built with the draft text).** The business team still has to edit it.
6. **Scene 3 (built, then taken off the page).** See scene 3 for why.

"Why this team" and personal links are small, so they go in with step 2.

The nose shape, panels and camera moves all have to be set again when the team's CAD replaces the placeholder. Keep them in one list so that's a small job.

#### What we need from the team

- What sponsors get at each level, and what each level costs.
- Real costs for the parts in "Where your money goes", and whether the money also pays for things like tools, travel or entry fees.
- Why current sponsors said yes, and whether any have hired members.
- Which panels can really carry a logo, and how big (see question 8).
- Who sponsors should talk to, and how soon they reply.
- The last date a logo can go on Mk. XII.

Individuals, families and alumni get their own Donate page. See above.

### Other pages [assumed]

- **Garage:** past cars with photos and results.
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
7. ~~How many subteams are there this year?~~ Answered: 11 subteams and 3 committees. The main page and the Car page both say so.
8. Where can logos go on the real car, and does the spot or size depend on how much a sponsor gives?
9. Which sponsors belong in which tier, and do donated parts count the same as cash?
