export interface ManifestoLine {
  text: string;
  accent?: boolean;
}

export interface FlybyPhoto {
  id: string;
  title: string;
  slotPath: string;
  src?: string;
  aspect: '4/3' | '3/4' | '16/10';
  tone: string;
  lane: 'left' | 'right';
  offsetPercent: number;
  speed: number;
}

export const MANIFESTO_LINES: ManifestoLine[] = [
  { text: 'Founded in 2012 inside Boelter Hall at UCLA.' },
  { text: 'Designed, machined, and wired entirely by students.' },
  { text: 'From blank-sheet CAD to 600-volt electric track speed.' },
  { text: 'Open to every major—no prior experience, no dues.' },
  { text: 'Building better engineers, one race car every season.', accent: true },
];

export const FLYBY_PHOTOS: FlybyPhoto[] = [
  {
    id: 'aero-layup',
    title: 'Prepreg carbon front wing layup',
    slotPath: '/media/gallery/01-aero-layup.webp',
    aspect: '4/3',
    tone: '#14202E',
    lane: 'left',
    offsetPercent: 6,
    speed: 1.0,
  },
  {
    id: 'boelter-cnc',
    title: 'CNC machining 7075-T6 uprights',
    slotPath: '/media/gallery/02-boelter-cnc.webp',
    aspect: '3/4',
    tone: '#153654',
    lane: 'right',
    offsetPercent: 18,
    speed: 1.32,
  },
  {
    id: 'accumulator-bench',
    title: '600V accumulator bench validation',
    slotPath: '/media/gallery/03-accumulator-bench.webp',
    aspect: '16/10',
    tone: '#1D2733',
    lane: 'left',
    offsetPercent: 38,
    speed: 1.18,
  },
  {
    id: 'monocoque-cure',
    title: 'Carbon monocoque structural cure',
    slotPath: '/media/gallery/04-monocoque-cure.webp',
    aspect: '4/3',
    tone: '#0E2439',
    lane: 'right',
    offsetPercent: 54,
    speed: 0.94,
  },
  {
    id: 'track-shakedown',
    title: 'Autocross shakedown & telemetry',
    slotPath: '/media/gallery/05-track-shakedown.webp',
    aspect: '3/4',
    tone: '#182433',
    lane: 'left',
    offsetPercent: 70,
    speed: 1.28,
  },
  {
    id: 'michigan-endurance',
    title: '22 km endurance at FSAE Michigan',
    slotPath: '/media/gallery/06-michigan-endurance.webp',
    aspect: '16/10',
    tone: '#1F3A56',
    lane: 'right',
    offsetPercent: 84,
    speed: 1.1,
  },
];

export interface VehicleRecord {
  id: string;
  name: string;
  season: string;
  drivetrain: 'Electric' | 'Internal Combustion';
  milestone: string;
  photoSlot: string;
  src?: string;
  specs: Array<{ label: string; value: string }>;
}

export interface SubteamRecord {
  name: string;
  scope: string;
  leadPlaceholder: string;
}

export interface LeaderRecord {
  role: string;
  name: string;
  majorYear: string;
  photoSlot: string;
  src?: string;
}

export interface SponsorRecord {
  name: string;
  logoSlot: string;
  src?: string;
}

export interface SponsorTier {
  tier: string;
  description: string;
  partners: SponsorRecord[];
}

export const VEHICLES: VehicleRecord[] = [
  {
    id: 'mk11',
    name: 'Mk. 11',
    season: '2025–2026',
    drivetrain: 'Electric',
    milestone:
      'Third electric vehicle. Passed all technical inspections and completed the 22 km endurance event at Formula SAE Michigan Electric.',
    photoSlot: '/media/cars/mk11.webp',
    specs: [
      { label: 'Architecture', value: 'EV' },
      { label: 'Endurance', value: '22 km' },
      { label: 'Competition', value: 'Michigan' },
    ],
  },
  {
    id: 'mk10',
    name: 'Mk. 10',
    season: '2024–2025',
    drivetrain: 'Electric',
    milestone:
      'Second electric iteration focused on high-voltage packaging reliability, thermal management, and serviceable harness routing.',
    photoSlot: '/media/cars/mk10.webp',
    specs: [
      { label: 'Architecture', value: 'EV' },
      { label: 'Iteration', value: 'Gen 2' },
      { label: 'Competition', value: 'Michigan' },
    ],
  },
  {
    id: 'mk9',
    name: 'Mk. 9',
    season: '2023–2024',
    drivetrain: 'Electric',
    milestone:
      'Bruin Formula’s first all-electric Formula SAE race car, establishing our in-house accumulator, tractive system, and VCU platform.',
    photoSlot: '/media/cars/mk9.webp',
    specs: [
      { label: 'Architecture', value: 'EV' },
      { label: 'Milestone', value: 'First EV' },
      { label: 'Competition', value: 'Michigan' },
    ],
  },
  {
    id: 'mk8',
    name: 'Mk. 8',
    season: '2022–2023',
    drivetrain: 'Internal Combustion',
    milestone:
      'Final internal-combustion entry powered by a Yamaha powertrain, capping a decade of combustion development at UCLA.',
    photoSlot: '/media/cars/mk8.webp',
    specs: [
      { label: 'Architecture', value: 'IC' },
      { label: 'Engine', value: 'Yamaha' },
      { label: 'Competition', value: 'Michigan' },
    ],
  },
];

export const SUBTEAMS: SubteamRecord[] = [
  {
    name: 'Aerodynamics',
    scope: 'CFD simulation, prepreg carbon wing and undertray layups, and wind-tunnel correlation.',
    leadPlaceholder: 'Aero Lead — /media/team/aero-lead.webp',
  },
  {
    name: 'Suspension & Vehicle Dynamics',
    scope: 'Lap-time simulation, kinematics, pullrod dampers, and CNC 7075-T6 upright machining.',
    leadPlaceholder: 'Suspension Lead — /media/team/susp-lead.webp',
  },
  {
    name: 'Powertrain & High Voltage',
    scope: 'Custom lithium pouch accumulator, thermal cooling loops, inverter packaging, and HV safety.',
    leadPlaceholder: 'Powertrain Lead — /media/team/pt-lead.webp',
  },
  {
    name: 'Chassis & Composites',
    scope: 'Carbon monocoque structural design, chromoly rear subframe welding, and driver ergonomics.',
    leadPlaceholder: 'Chassis Lead — /media/team/chassis-lead.webp',
  },
  {
    name: 'Electronics & Software',
    scope: 'Custom STM32 PCBs, dual CAN-FD harnesses, torque vectoring firmware, and live telemetry.',
    leadPlaceholder: 'Electronics Lead — /media/team/elec-lead.webp',
  },
  {
    name: 'Business & Operations',
    scope: 'Corporate sponsorships, competition cost/business events, media production, and logistics.',
    leadPlaceholder: 'Business Lead — /media/team/biz-lead.webp',
  },
];

export const LEADERSHIP: LeaderRecord[] = [
  {
    role: 'Project Manager',
    name: 'Roster Slot — Name',
    majorYear: 'Mechanical Engineering',
    photoSlot: '/media/team/pm.webp',
  },
  {
    role: 'Chief Engineer',
    name: 'Roster Slot — Name',
    majorYear: 'Mechanical Engineering',
    photoSlot: '/media/team/chief.webp',
  },
  {
    role: 'Electrical Director',
    name: 'Roster Slot — Name',
    majorYear: 'Electrical Engineering',
    photoSlot: '/media/team/ee-director.webp',
  },
  {
    role: 'Mechanical Director',
    name: 'Roster Slot — Name',
    majorYear: 'Aerospace Engineering',
    photoSlot: '/media/team/me-director.webp',
  },
];

export const SPONSOR_TIERS: SponsorTier[] = [
  {
    tier: 'Industry Partners',
    description: 'Engineering organizations funding materials, machining, and Michigan competition travel.',
    partners: [
      { name: 'Rivian', logoSlot: '/media/sponsors/rivian.svg' },
      { name: 'Northrop Grumman', logoSlot: '/media/sponsors/northrop.svg' },
      { name: 'Open Title Partner', logoSlot: '/media/sponsors/partner-slot-1.svg' },
    ],
  },
  {
    tier: 'Technical & Manufacturing',
    description: 'Suppliers providing precision tubing, coatings, composites, and fabrication support.',
    partners: [
      { name: 'VR3 Engineering', logoSlot: '/media/sponsors/vr3.svg' },
      { name: 'Arnaco Industrial Coatings', logoSlot: '/media/sponsors/arnaco.svg' },
      { name: 'Open Technical Partner', logoSlot: '/media/sponsors/partner-slot-2.svg' },
    ],
  },
  {
    tier: 'UCLA Campus Support',
    description: 'University schools, funds, and facilities supporting student-led research and fabrication.',
    partners: [
      { name: 'UCLA Samueli Engineering', logoSlot: '/media/sponsors/ucla-samueli.svg' },
      { name: 'The Green Initiative Fund (TGIF)', logoSlot: '/media/sponsors/tgif.svg' },
      { name: 'UCLA Architecture & Urban Design', logoSlot: '/media/sponsors/ucla-aud.svg' },
    ],
  },
];

export const RECRUITMENT = {
  location: 'Boelter Hall Racing Shop — UCLA',
  email: 'bfr@bruinracing.org',
  instagram: '@bruinformula',
  policy: 'Open to all UCLA undergraduates regardless of major. No prior engineering experience or membership dues required.',
  timeline: [
    {
      quarter: 'Fall',
      phase: 'Onboarding & Design Reviews',
      detail: 'General meetings, CAD/PCB/shop workshops, and preliminary vehicle architecture reviews.',
    },
    {
      quarter: 'Winter',
      phase: 'Fabrication & Integration',
      detail: 'Composite layups, CNC machining, tube welding, accumulator assembly, and wiring.',
    },
    {
      quarter: 'Spring',
      phase: 'Track Testing & Michigan',
      detail: 'Shakedown testing, driver training, endurance validation, and Formula SAE Electric in Michigan.',
    },
  ],
};
