import type { CarPose, Zone } from './contract';

export interface Team {
  id: string;
  name: string;
  /** What the subteam does, in a sentence or two. */
  blurb: string;
  /** What it makes. */
  makes: string;
  /** How it splits up its work, comes from the db */
  organized?:string;
  /** Parts that light up. Leave out to light the whole car. */
  zones?: Zone[];
  /** Fades the bodywork back, for parts that sit under it. */
  under?: boolean;
  /** Pulses along the wiring: the battery's power, or the sensors' signals. */
  power?: boolean;
  signal?: boolean;
  view: Partial<CarPose>;
  committee?: boolean;
}

/** Its own page. What's on it is in data-subteams.ts. */
export const pageOf = (team: Team) => `subteam.html?team=${team.id}`;

/** Shortened from bruinformula.com/subteams. Data Acquisition is worded as on the Join page. Check all of it with the leads. */
export const TEAMS: Team[] = [
  { id: 'aerodynamics', name: 'Aerodynamics', blurb: 'Uses the air to push the car into the ground, so it grips harder without getting much heavier.', makes: 'Front wing, rear wing, underbody and bodywork', zones: ['aero', 'body'], view: { az: 42, el: 16, width: 4.3, target: [0.12, 0.45, 0] } },
  { id: 'chassis', name: 'Chassis', blurb: 'Designs and builds the frame. It protects the driver, and every other part bolts to it.', makes: 'The frame', zones: ['frame'], under: true, view: { az: 58, el: 16, width: 3.7, target: [0.12, 0.45, 0] } },
  { id: 'driver-interface', name: 'Driver Interface', blurb: 'Makes everything the driver touches, and keeps them safe and comfortable while they use it.', makes: 'Steering wheel, pedal box, brakes and driver safety', zones: ['cockpit'], under: true, view: { az: 62, el: 34, width: 3.2, target: [0.2, 0.4, 0] } },
  { id: 'suspension', name: 'Suspension', blurb: 'Holds the wheels to the car and steers them. Most of the parts are machined by the subteam.', makes: 'Suspension arms, uprights and steering', zones: ['suspension'], under: true, view: { az: 24, el: 30, width: 3, target: [0.55, 0.26, 0] } },
  { id: 'vehicle-dynamics', name: 'Vehicle Dynamics', blurb: 'Works out how the car should handle, then tests and tunes it on track until it does.', makes: 'Handling targets, tires and setup', zones: ['wheels'], view: { az: 72, el: 10, width: 4.2, target: [0.1, 0.4, 0] } },
  { id: 'drivetrain', name: 'Drivetrain', blurb: 'Gets the motor’s power to the wheels. Without it, the car doesn’t move.', makes: 'Differential, chain, sprockets and half shafts', zones: ['shafts', 'motor'], under: true, view: { az: 152, el: 22, width: 2.5, target: [-0.75, 0.32, 0] } },
  { id: 'powertrain', name: 'Powertrain', blurb: 'Handles the mechanical side of storing and delivering power, and keeps all of it cool.', makes: 'Battery pack, inverter, motor and cooling', zones: ['battery', 'motor'], under: true, view: { az: 64, el: 40, width: 2.9, target: [-0.45, 0.4, 0] } },
  { id: 'high-voltage', name: 'High Voltage', blurb: 'Designs the high voltage system that drives the car, and the electronics that watch over the battery.', makes: 'Battery management system, converters and high voltage wiring', zones: ['battery'], under: true, power: true, view: { az: 72, el: 48, width: 2.5, target: [-0.5, 0.36, 0] } },
  { id: 'low-voltage', name: 'Low Voltage', blurb: 'Designs and tests circuit boards all over the car, including the one that shuts it down safely.', makes: 'Shutdown system, dashboard and control unit boards', zones: [], under: true, signal: true, view: { az: 128, el: 46, width: 3.6, target: [0, 0.35, 0] } },
  { id: 'software', name: 'Software', blurb: 'Writes the code that drives the car, controls its torque and checks that it’s safe.', makes: 'Vehicle control code and the dash display', zones: ['cockpit', 'motor'], under: true, signal: true, view: { az: 52, el: 40, width: 3.3, target: [0.05, 0.36, 0] } },
  { id: 'data-acquisition', name: 'Data Acquisition', blurb: 'Puts sensors on the car, then uses what they record to make it faster.', makes: 'Sensors and what they record', zones: ['wheels'], under: true, signal: true, view: { az: 270, el: 72, width: 4.4, target: [0.1, 0.3, 0] } },
  { id: 'business', name: 'Business', blurb: 'Raises the money and finds the sponsors, then makes sure it’s spent well.', makes: 'Sponsorships, funding and the budget', view: { az: 48, el: 12, width: 4.3, target: [0.16, 0.42, 0] }, committee: true },
  { id: 'marketing', name: 'Marketing', blurb: 'Decides how the team looks to everyone else, from the car’s livery to Instagram.', makes: 'Livery, merch and social media', zones: ['body'], view: { az: 312, el: 14, width: 4.2, target: [0.16, 0.42, 0] }, committee: true },
  { id: 'edi', name: 'EDI', blurb: 'Equity, diversity and inclusion. A short description is coming from the team.', makes: '', view: { az: 90, el: 8, width: 4.3, target: [0.12, 0.42, 0] }, committee: true },
];

// what leads wrote in the editor replaces the text above
for (const { id, content } of __SUBTEAMS__) {
  const team = TEAMS.find((t) => t.id === id);
  const { blurb, makes, organized } = content;
  if (team) Object.assign(team, { blurb, makes, organized });
}

/** Makes text safe inside HTML, so nobody's code can run as code */
export const esc = (text: string) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/** What a part is called when you point at it, and whose it is. */
export const PARTS: Record<Zone, { part: string; team: string }> = {
  aero: { part: 'Wings and floor', team: 'aerodynamics' },
  body: { part: 'Bodywork', team: 'aerodynamics' },
  frame: { part: 'Frame', team: 'chassis' },
  cockpit: { part: 'Driver controls', team: 'driver-interface' },
  suspension: { part: 'Suspension', team: 'suspension' },
  wheels: { part: 'Tires', team: 'vehicle-dynamics' },
  shafts: { part: 'Half shafts', team: 'drivetrain' },
  motor: { part: 'Motor', team: 'powertrain' },
  battery: { part: 'Battery pack', team: 'powertrain' },
};
