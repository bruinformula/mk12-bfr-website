export interface Picture {
  /** Who, where and what year. Shown under the large photo, and on the placeholder. */
  caption: string;
  /** Add `src` and `alt` to replace a placeholder, and set `w` and `h` to the photo's own size. Nothing is cropped. */
  src?: string;
  alt?: string;
  w: number;
  h: number;
  /** Sharper copy for the large view, if there is one. */
  large?: string;
  /** Where the picture came from. */
  source?: string;
}

/** Placeholders until the team sends photos. About 40 real ones keep the repeats from showing. */
const tall = (caption: string): Picture => ({ caption, w: 2, h: 3 });
const wide = (caption: string): Picture => ({ caption, w: 3, h: 2 });
export const PICTURES: Picture[] = [
  wide('Hands on the car'),
  tall('Welding the frame'),
  wide('Whiteboard full of math'),
  wide('Pushing the car at comp'),
  tall('Driver getting ready'),
  wide('Team dinner'),
  tall('Wiring the battery'),
  wide('Asleep at a desk'),
  tall('Carbon fiber layup'),
  wide('First drive'),
  wide('Loading the trailer'),
  tall('Wheel off, late at night'),
  wide('In the paddock'),
  tall('Teaching a new member'),
  wide('Tech inspection'),
  wide('Cones in the parking lot'),
  tall('Celebrating'),
  wide('Machining a part'),
  tall('Something broke'),
  wide('The whole team'),
  wide('Design judging'),
  tall('Bleeding the brakes'),
  wide('Road trip'),
  tall('Mk. 1'),
];
