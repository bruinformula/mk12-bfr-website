/**
 * The words and photos on each subteam's own page. Names, blurbs and camera views are in data-teams.ts.
 *
 * From bruinformula.com/subteams, shortened. The one-line explanations of what a part does are general car knowledge.
 * The leads should check all of it.
 */
export interface Photo {
  /** What to photograph. Shown on the placeholder. */
  want: string;
  /** Add both to replace the placeholder. It crops to fill its slot. */
  src?: string;
  alt?: string;
}
export interface Lead { name: string; role: string; photo: Photo }
export interface Page {
  /** The first thing you see. Horizontal, and people at work rather than a posed group. */
  photo: Photo;
  /** What it makes, and what each thing is for. */
  parts: [name: string, does: string][];
  /** How the work gets done. Three steps fill the row. */
  steps: { title: string; text: string; photo: Photo }[];
  /** Leave empty until the names are in: the page shows one open spot. */
  leads: Lead[];
  /** Who it works with and how */
  friends?: { team: string; text: string }[];
}

const want = (text: string): Photo => ({ want: text });
const step = (title: string, text: string, photo: string) => ({ title, text, photo: want(photo) });

export const PAGES: Record<string, Page> = {
  aerodynamics: {
    photo: want('Laying up a wing in carbon fiber'),
    parts: [
      ['Front wing', 'Pushes the front tires into the ground, and sets up the air for everything behind it.'],
      ['Rear wing', 'Pushes the rear tires into the ground.'],
      ['Underbody', 'Speeds up the air under the car, which pulls the car down.'],
      ['Bodywork', 'Covers the car and guides the air around it.'],
    ],
    steps: [
      step('Draw it', 'Every wing starts as a model in SolidWorks.', 'A wing on screen in SolidWorks'),
      step('Test the air', 'Star-CCM+ simulates the airflow, and Ansys checks that the part is strong enough.', 'An airflow simulation'),
      step('Make it', 'We lay up the carbon fiber ourselves and machine parts in our own shop.', 'A part coming out of its mold'),
    ],
    leads: [],
  },
  chassis: {
    photo: want('Welding the frame'),
    parts: [
      ['Frame', 'Holds the whole car together and protects the driver.'],
      ['Mounts', 'Give every other subteam’s parts a solid place to bolt on.'],
    ],
    steps: [
      step('Design it', 'The frame has to follow the competition’s safety rules and leave room for everyone’s parts.', 'The frame on screen'),
      step('Test it', 'Simulations show how strong it is and how much it twists. A good frame barely twists.', 'A stress simulation of the frame'),
      step('Build it', 'We make it in our own shop, with outside help where we need it.', 'Tubes being cut and fitted'),
    ],
    leads: [],
  },
  'driver-interface': {
    photo: want('A driver being fitted in the seat'),
    parts: [
      ['Steering wheel', 'How the driver steers.'],
      ['Pedal box', 'Holds the pedals that speed the car up and slow it down.'],
      ['Brakes', 'Stop the car.'],
      ['Seat and safety gear', 'Hold the driver in place and keep them safe.'],
    ],
    steps: [
      step('Fit the driver', 'If they can’t reach something or get sore, they can’t drive their best.', 'Checking the reach to the pedals'),
      step('Design the controls', 'New projects include a custom steering wheel.', 'A steering wheel on the bench'),
      step('Keep the brakes cool', 'We work on how hot the brake discs get, lap after lap.', 'A brake disc and caliper up close'),
    ],
    leads: [],
  },
  suspension: {
    photo: want('Machining an upright'),
    parts: [
      ['Suspension arms', 'Connect the wheels to the frame and let them move over bumps.'],
      ['Uprights', 'Hold each wheel in place at the end of the arms.'],
      ['Steering', 'Turns the driver’s hands into the angle of the front wheels.'],
    ],
    steps: [
      step('Hit the targets', 'Vehicle Dynamics says how the car should handle. We design parts that get it there.', 'Sketching the suspension'),
      step('Take out weight', 'Each part gets as light as it can while still surviving the hardest corner.', 'An upright on screen'),
      step('Machine it', 'We make most of our parts ourselves, so you learn what’s realistic to make.', 'Chips flying off a part'),
    ],
    leads: [],
  },
  'vehicle-dynamics': {
    photo: want('Checking the car at a test day'),
    parts: [
      ['Handling targets', 'Tell the other subteams what the car needs to do.'],
      ['Tires', 'The only parts that touch the road, so everything we do works through them.'],
      ['Setup', 'The adjustments that suit the car to a track.'],
    ],
    steps: [
      step('Model it', 'We predict how the car will handle before it exists.', 'A handling model on screen'),
      step('Test it', 'Then we take it to the track and see if we were right.', 'The car on track with cones'),
      step('Tune it', 'We adjust the car until it’s as fast as it can be at competition.', 'Adjusting the car between runs'),
    ],
    leads: [],
  },
  drivetrain: {
    photo: want('Fitting the chain and sprocket'),
    parts: [
      ['Chain and sprockets', 'Carry power back from the motor, and set the gearing.'],
      ['Differential', 'Lets the two rear wheels turn at different speeds in a corner.'],
      ['Half shafts', 'Carry the power out to each rear wheel.'],
    ],
    steps: [
      step('Pick the gearing', 'More pull off the line means less top speed. We find the best balance.', 'Working out the gearing'),
      step('Waste nothing', 'Power lost on the way to the wheels is speed we don’t get.', 'The differential taken apart'),
      step('Make it last', 'It has to be light and still survive a whole race.', 'The drivetrain fitted in the car'),
    ],
    leads: [],
  },
  powertrain: {
    photo: want('Assembling the battery pack'),
    parts: [
      ['Battery pack', 'Stores the energy for the whole race. The rules call it the accumulator.'],
      ['Inverter', 'Turns the battery’s power into the kind the motor uses.'],
      ['Motor', 'Turns electricity into motion.'],
      ['Cooling', 'Liquid keeps the motor and inverter from overheating.'],
    ],
    steps: [
      step('Fit it in', 'The pack is big and heavy, so where it goes affects the whole car.', 'The pack going into the frame'),
      step('Cool it', 'We design how heat gets out of the battery, the motor and the inverter.', 'Cooling lines and a radiator'),
      step('Wire it up safely', 'We work with High Voltage on everything electrical, inside the pack and out.', 'Two people working on the pack'),
    ],
    leads: [],
  },
  'high-voltage': {
    photo: want('Working on the battery electronics'),
    parts: [
      ['Battery management system', 'Our own circuit board. It watches the battery and keeps it safe.'],
      ['Converters', 'Step the battery’s high voltage down for the smaller electronics.'],
      ['Ready-to-move light', 'Warns everyone nearby that the car can drive.'],
    ],
    steps: [
      step('Map it out', 'We plan how high voltage gets around the car.', 'The wiring plan'),
      step('Design the boards', 'We design our own circuit boards.', 'A circuit board on the bench'),
      step('Keep it simple', 'Fewer things to go wrong makes a safer, more reliable car.', 'Testing with gloves on'),
    ],
    leads: [],
  },
  'low-voltage': {
    photo: want('Soldering a circuit board'),
    parts: [
      ['Shutdown system', 'Cuts the power if something goes wrong.'],
      ['Dashboard board', 'Runs the screen in front of the driver.'],
      ['Control unit board', 'The hardware that Software’s code runs on.'],
      ['Data boards', 'Collect readings from around the car.'],
    ],
    steps: [
      step('Work it out', 'Solve the circuit on paper, then simulate it.', 'A circuit drawn by hand'),
      step('Put it together', 'Build the board from basic parts.', 'Placing parts under a microscope'),
      step('Test it', 'Find the problem on the bench, not on the track.', 'A board hooked up to an oscilloscope'),
    ],
    leads: [],
  },
  software: {
    photo: want('Coding next to the car'),
    parts: [
      ['Vehicle control unit', 'Decides how much torque the motor makes, and checks that the car is safe to drive.'],
      ['Dash display', 'Shows the driver what the car is doing, and records it.'],
      ['Data tools', 'Turn the recordings into graphs the team can use.'],
    ],
    steps: [
      step('Drive the car', 'Our code sits between the driver’s foot and the motor.', 'Code on a laptop by the car'),
      step('Record it', 'The car logs what it does while it runs.', 'The dash lit up'),
      step('Make sense of it', 'We build the tools that show what happened, live and after the race.', 'Graphs after a run'),
    ],
    leads: [],
  },
  'data-acquisition': {
    photo: want('Fitting a sensor to the car'),
    parts: [
      ['Sensors', 'Measure what the car is doing while it drives.'],
      ['Recordings', 'Show where the car is fast, where it isn’t, and why.'],
    ],
    steps: [
      step('Measure', 'Put the right sensors in the right places.', 'A sensor up close'),
      step('Record', 'Collect the data while the car runs.', 'Downloading data at the track'),
      step('Use it', 'Find what to change to make the car faster.', 'Looking at a run together'),
    ],
    leads: [],
  },
  business: {
    photo: want('Talking with a sponsor'),
    parts: [
      ['Sponsorships', 'Find companies that want to back the team, and keep in touch with them.'],
      ['Funding', 'Apply for grants and other money.'],
      ['Budget', 'Make sure each subteam’s spending is planned.'],
      ['Online store', 'Sell team merch to raise money.'],
    ],
    steps: [],
    leads: [],
  },
  marketing: {
    photo: want('Filming the car'),
    parts: [
      ['Livery', 'What the car looks like on race day.'],
      ['Merch', 'What the team and its fans wear.'],
      ['Social media', 'Shows everyone what we’re building.'],
    ],
    steps: [],
    leads: [],
  },
  edi: { photo: want('The team together'), parts: [], steps: [], leads: [] },
};

/** Who works with whom, and on what. Each line shows on both subteams' pages, so write it to make sense on either. */
export const TOGETHER: [string, string, string][] = [
  ['suspension', 'vehicle-dynamics', 'Vehicle Dynamics sets the handling targets. Suspension designs parts that hit them.'],
  ['chassis', 'vehicle-dynamics', 'The two agree early on what the car needs to do and the main measurements that get it there.'],
  ['chassis', 'suspension', 'The suspension bolts to the frame, so the two are designed together.'],
  ['aerodynamics', 'chassis', 'The wings and bodywork mount to the frame.'],
  ['chassis', 'driver-interface', 'The frame is built around the driver, the seat and the pedals.'],
  ['driver-interface', 'suspension', 'Driver Interface makes the steering wheel. Suspension makes what it turns.'],
  ['drivetrain', 'powertrain', 'Powertrain provides the motor. Drivetrain gets its power to the wheels.'],
  ['drivetrain', 'vehicle-dynamics', 'How power reaches the wheels changes how the car handles.'],
  ['powertrain', 'high-voltage', 'Powertrain builds the battery pack. High Voltage designs the electronics inside.'],
  ['high-voltage', 'low-voltage', 'Low Voltage’s shutdown system can cut High Voltage’s power.'],
  ['low-voltage', 'software', 'Low Voltage designs the boards. Software writes the code that runs on them.'],
  ['low-voltage', 'data-acquisition', 'Low Voltage designs the boards that collect the data.'],
  ['software', 'data-acquisition', 'Software builds the tools for looking at the data.'],
  ['data-acquisition', 'vehicle-dynamics', 'The data shows whether the car handles as planned.'],
  ['business', 'marketing', 'Business finds the sponsors. Marketing shows them off.'],
];

type Content = (typeof __SUBTEAMS__)[number]['content'];

/** Where the editor keeps photos. Drafts can have photos that the site doesn't have yet. */
const BUCKET = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/photos/`;
/** The built site has its own copy of every published photo. See vite.config.ts. */
const COPIES = import.meta.env.PROD ? '/photos/' : BUCKET;

/** What a lead wrote, in place of the words, photos and people in the code. The editor uses it too. */
export function withContent(page: Page, content: Content, folder = BUCKET): Page {
  const photo = (saved: Content['photo'], frame: Photo): Photo => (saved
    ? { ...frame, src: folder + saved.src, alt: saved.alt }
    : { want: frame.want });
  return {
    photo: photo(content.photo, page.photo),
    parts: content.parts.map(({ name, text }) => [name, text]),
    steps: content.steps.map((s, i) => ({
      title: s.title,
      text: s.text,
      photo: photo(s.photo, page.steps[i]?.photo ?? want('This step')),
    })),
    leads: content.leads?.map((l) => ({ name: l.name, role: l.role, photo: photo(l.photo, want('This person')) })) ?? page.leads,
    friends: content.friends,
  };
}

// What leads published replaces what's above.
for (const [id, page] of Object.entries(PAGES)) {
  const content = __SUBTEAMS__.find((row) => row.id === id)?.content;
  if (content) Object.assign(page, withContent(page, content, COPIES));
  else {
    page.friends = TOGETHER.flatMap(([a, b, text]) => {
      if (a === id) return [{ team: b, text }];
      return b === id ? [{ team: a, text }] : [];
    });
  }
}
