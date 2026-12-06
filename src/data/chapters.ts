export type ZoneHighlightKey =
  | 'none'
  | 'aero'
  | 'suspension'
  | 'powertrain'
  | 'chassis'
  | 'electronics';

export interface ChapterMetric {
  label: string;
  value: string;
}

export interface Chapter {
  id: string;
  tabLabel: string;
  title: string;
  description: string;
  zone: ZoneHighlightKey;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  shellOpacity: number;
  wireframeOpacity: number;
  coreIntensity: number;
  airflowOpacity: number;
  metrics: [ChapterMetric, ChapterMetric, ChapterMetric];
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'overview',
    tabLabel: 'Full Car',
    title: 'Mk. XII Electric',
    description:
      'One unified packaging envelope balancing low polar inertia, aerodynamic efficiency, and rapid paddock serviceability.',
    zone: 'none',
    cameraPos: [5.8, 2.55, 6.1],
    lookAt: [0, 0.12, 0],
    shellOpacity: 0.96,
    wireframeOpacity: 0.35,
    coreIntensity: 0.08,
    airflowOpacity: 0,
    metrics: [
      { label: 'Target mass', value: '215 kg' },
      { label: '0–60 mph', value: '2.7 s' },
      { label: 'Wheelbase', value: '1,550 mm' },
    ],
  },
  {
    id: 'aero',
    tabLabel: 'Aero',
    title: 'Aerodynamics',
    description:
      'Multi-element carbon front wing and nose cone condition clean laminar flow into the sidepods and venturi undertray.',
    zone: 'aero',
    cameraPos: [4.8, 1.25, 3.2],
    lookAt: [1.4, 0.05, 0],
    shellOpacity: 0.95,
    wireframeOpacity: 0.4,
    coreIntensity: 0.05,
    airflowOpacity: 0.9,
    metrics: [
      { label: 'Downforce @ 40 mph', value: '420 N' },
      { label: 'L/D ratio', value: '3.15' },
      { label: 'Composite', value: 'Prepreg CF' },
    ],
  },
  {
    id: 'suspension',
    tabLabel: 'Suspension',
    title: 'Suspension',
    description:
      'Pullrod double-wishbone kinematics and CNC 7075-T6 uprights keep all four tires planted under 2.1G cornering loads.',
    zone: 'suspension',
    cameraPos: [3.2, 0.95, 4.1],
    lookAt: [1.25, -0.05, 0.72],
    shellOpacity: 0.94,
    wireframeOpacity: 0.42,
    coreIntensity: 0.1,
    airflowOpacity: 0.08,
    metrics: [
      { label: 'Peak lateral', value: '2.1 G' },
      { label: 'Track width', value: '1,220 mm' },
      { label: 'Uprights', value: '7075-T6 Al' },
    ],
  },
  {
    id: 'powertrain',
    tabLabel: 'Powertrain',
    title: 'Powertrain',
    description:
      'Removing the outer shell reveals the 600V accumulator core, dual-stage cooling loop, and rear inverter packaging.',
    zone: 'powertrain',
    cameraPos: [-5.2, 2.4, 5.6],
    lookAt: [-0.2, 0.05, 0],
    shellOpacity: 0.14,
    wireframeOpacity: 0.78,
    coreIntensity: 0.95,
    airflowOpacity: 0,
    metrics: [
      { label: 'System bus', value: '600 V' },
      { label: 'Peak output', value: '80 kW' },
      { label: 'Pack capacity', value: '6.8 kWh' },
    ],
  },
  {
    id: 'chassis',
    tabLabel: 'Chassis',
    title: 'Chassis',
    description:
      'A high-modulus carbon monocoque paired with a chromoly rear subframe maximizes torsional stiffness around the cockpit.',
    zone: 'chassis',
    cameraPos: [3.4, 5.8, 4.9],
    lookAt: [0, 0, 0],
    shellOpacity: 0.36,
    wireframeOpacity: 0.96,
    coreIntensity: 0.35,
    airflowOpacity: 0,
    metrics: [
      { label: 'Torsional stiffness', value: '2,850 Nm/deg' },
      { label: 'Tub mass', value: '24.5 kg' },
      { label: 'Core', value: 'Al honeycomb' },
    ],
  },
  {
    id: 'electronics',
    tabLabel: 'Electronics',
    title: 'Electronics',
    description:
      'Custom vehicle control boards, dual CAN-FD buses, and live track telemetry translate driver inputs into torque vectoring.',
    zone: 'electronics',
    cameraPos: [2.2, 4.9, 4.6],
    lookAt: [0.2, 0.25, 0],
    shellOpacity: 0.94,
    wireframeOpacity: 0.45,
    coreIntensity: 0.2,
    airflowOpacity: 0,
    metrics: [
      { label: 'Telemetry rate', value: '200 Hz' },
      { label: 'Control loop', value: '1 kHz' },
      { label: 'Network', value: 'Dual CAN-FD' },
    ],
  },
];
