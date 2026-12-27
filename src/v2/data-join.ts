import type { CarPose } from './contract';

/** Everything on the Join page that changes from year to year. From the team's own "Quick info for prospective new members" page. */
export const LINKS = {
  form: 'https://docs.google.com/forms/d/e/1FAIpQLSd4kkLW02t3VfeseHN1HEjK39t-37ZzeiSCNCL1TcKXihkC3A/viewform',
  slack: 'https://ucla.enterprise.slack.com',
};

/** The weekly workday, during the school year. */
export const VISIT = { day: 'Saturday', time: '10 AM', place: 'Boelter Hall, room 2730A' };

/** What a new member can learn, in the order the car goes together. */
export const SKILLS: {
  skill: string;
  how: string;
  team: string;
  /** Which step of BUILD_ORDER in stage.ts turns solid here. Leave out if it has no part of its own. */
  part?: number;
  /** The screen of sensor readings, which sets its own camera (sections/telemetry.ts). */
  data?: boolean;
  /** Where the camera looks from. */
  view: Partial<CarPose>;
}[] = [
  { skill: 'Design a frame.', how: 'Draw it in SolidWorks, then test how it bends before anyone builds it.', team: 'Chassis', part: 0, view: { az: 60, el: 14, width: 3.5, target: [0.1, 0.45, 0] } },
  { skill: 'Machine metal.', how: 'We make most of our suspension parts ourselves, so you learn to make what you draw.', team: 'Suspension', part: 1, view: { az: 42, el: 16, width: 2.5, target: [0.62, 0.28, 0.15] } },
  { skill: 'Tune a race car.', how: 'Model how the car should handle, then take it to the track and find out.', team: 'Vehicle Dynamics', part: 2, view: { az: 90, el: 5, width: 4, target: [0.1, 0.4, 0] } },
  { skill: 'Build a battery.', how: 'Design the pack that powers the car, the wiring inside it and the cooling that protects it.', team: 'Powertrain and High Voltage', part: 3, view: { az: 112, el: 24, width: 2.6, target: [-0.5, 0.44, 0] } },
  { skill: 'Write its code.', how: 'Design the circuit boards and write the software that controls the motor and the dash.', team: 'Low Voltage and Software', view: { az: 150, el: 50, width: 4.1, target: [-0.05, 0.4, 0] } },
  { skill: 'Read the data.', how: 'Put sensors on the car, then use what they record to make it faster.', team: 'Data acquisition', data: true, view: {} },
  { skill: 'Shape the air.', how: 'Simulate the airflow on a computer, then make the wings and bodywork in carbon fiber.', team: 'Aerodynamics', part: 4, view: { az: 238, el: 13, width: 4.6, target: [-0.1, 0.5, 0] } },
  { skill: 'Get it funded.', how: 'Find the sponsors, design the livery and show people what we made.', team: 'Business and Marketing', part: 5, view: { az: 312, el: 12, width: 4.7, target: [0.16, 0.4, 0] } },
];

export const PATH = [
  { when: 'Early fall', what: 'General meeting', detail: 'Meet every subteam and see the car.' },
  { when: 'Fall and winter', what: 'New member projects', detail: 'Learn by making something, and finish your trainings along the way.' },
  { when: 'End of winter', what: 'You’re a member', detail: 'You get your @bruinracing.org email. That makes it official.' },
];

export const QUESTIONS = [
  ['Do I need experience?', 'No. Come ready to learn and we’ll teach you.'],
  ['Do I have to study engineering?', 'No. Every major and every year is welcome.'],
  ['Is there an application?', 'No. There are no interviews either. Just show up.'],
  ['Which subteam should I pick?', 'Try as many as you like. There’s no limit. <a class="plain" href="subteams.html">See all subteams</a>'],
  ['How much time does it take?', 'That’s up to you. The more you put in, the more you get out.'],
  ['What does it cost?', 'Nothing. We don’t charge membership fees.'],
];

/** The last screen's photo. Add `src` and `alt` to replace the placeholder. It crops to fill, so use a horizontal one. */
export const SHOP: { src?: string; alt?: string } = {};
