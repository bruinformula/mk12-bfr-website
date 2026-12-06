import { useEffect, useRef, useState } from 'react';

type VizMode = 'power' | 'aero' | 'traction';
type PowerState = 'accel' | 'endurance' | 'regen';
type CornerPhase = 'braking' | 'apex' | 'exit';

const POWER_STATES: Record<
  PowerState,
  {
    label: string;
    summary: string;
    power: string;
    current: string;
    torque: string;
    efficiency: string;
    direction: 'forward' | 'reverse';
    strokeColor: string;
    packLoad: string;
  }
> = {
  accel: {
    label: 'Acceleration',
    summary: 'Peak 600V discharge delivering full 80 kW tractive power to the rear axle.',
    power: '+80.0 kW',
    current: '142 A',
    torque: '235 Nm',
    efficiency: '94.2 %',
    direction: 'forward',
    strokeColor: '#2774AE',
    packLoad: '92 %',
  },
  endurance: {
    label: 'Endurance',
    summary: 'Thermal-balanced discharge tuned to sustain 22 km lap pace without derating.',
    power: '+38.4 kW',
    current: '68 A',
    torque: '118 Nm',
    efficiency: '96.5 %',
    direction: 'forward',
    strokeColor: '#155382',
    packLoad: '64 %',
  },
  regen: {
    label: 'Regen Braking',
    summary: 'Inverter harvests deceleration torque back into the lithium pouch accumulator.',
    power: '-24.2 kW',
    current: '-41 A',
    torque: '-76 Nm',
    efficiency: '88.4 %',
    direction: 'reverse',
    strokeColor: '#F2BE00',
    packLoad: '71 %',
  },
};

const CORNER_PHASES: Record<
  CornerPhase,
  {
    label: string;
    summary: string;
    latG: number;
    longG: number;
    frontLoad: string;
    slipAngle: string;
  }
> = {
  braking: {
    label: 'Trail Braking',
    summary: 'Front aero and weight transfer maximize front tire grip during corner entry.',
    latG: 1.15,
    longG: -1.42,
    frontLoad: '61 %',
    slipAngle: '5.4 deg',
  },
  apex: {
    label: 'Mid-Corner Apex',
    summary: 'Pullrod kinematics hold both outside contact patches near the 2.1G lateral limit.',
    latG: 2.08,
    longG: 0.04,
    frontLoad: '46 %',
    slipAngle: '6.8 deg',
  },
  exit: {
    label: 'Throttle Exit',
    summary: '1 kHz torque control blends rear longitudinal drive as steering unwinds.',
    latG: 1.32,
    longG: 1.18,
    frontLoad: '37 %',
    slipAngle: '4.9 deg',
  },
};

// Aero physics curve helpers (calibrated to 420 N downforce @ 40 mph, L/D 3.15)
function calcAero(mph: number) {
  const ratio = mph / 40;
  const downforce = 420 * ratio * ratio;
  const drag = downforce / 3.15;
  return {
    downforce: Math.round(downforce),
    drag: Math.round(drag),
    ld: '3.15',
    frontSplit: 44,
    rearSplit: 56,
  };
}

function buildAeroPath(maxMph: number, fn: (mph: number) => number, maxN: number): string {
  const w = 520;
  const h = 230;
  const padL = 48;
  const padT = 22;
  const pts: string[] = [];
  for (let mph = 0; mph <= maxMph; mph += 5) {
    const x = padL + (mph / maxMph) * w;
    const y = padT + h - (Math.min(maxN, fn(mph)) / maxN) * h;
    pts.push(`${mph === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function SystemsViz() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [mode, setMode] = useState<VizMode>('power');
  const [powerState, setPowerState] = useState<PowerState>('accel');
  const [speedMph, setSpeedMph] = useState<number>(40);
  const [cornerPhase, setCornerPhase] = useState<CornerPhase>('apex');

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const currentPower = POWER_STATES[powerState];
  const aeroMetrics = calcAero(speedMph);
  const currentCorner = CORNER_PHASES[cornerPhase];
  const combinedG = Math.hypot(currentCorner.latG, currentCorner.longG).toFixed(2);

  // Aero SVG coordinates (x: 48..568, y: 22..252)
  const maxMph = 70;
  const maxN = 1350;
  const downforcePath = buildAeroPath(maxMph, (m) => calcAero(m).downforce, maxN);
  const dragPath = buildAeroPath(maxMph, (m) => calcAero(m).drag, maxN);
  const cursorX = 48 + (speedMph / maxMph) * 520;
  const dfY = 22 + 230 - (aeroMetrics.downforce / maxN) * 230;
  const dragY = 22 + 230 - (aeroMetrics.drag / maxN) * 230;

  // Traction SVG coordinates (center 310, 148; 1G = 52px)
  const cx = 310;
  const cy = 148;
  const scaleG = 52;
  const dotX = cx + currentCorner.latG * scaleG;
  const dotY = cy - currentCorner.longG * scaleG;

  return (
    <section
      ref={sectionRef}
      id="systems-viz"
      className={`studio-section systems-section ${inView ? 'is-inview' : ''}`}
      aria-label="How Mk. XII works"
    >
      <div className="container-wide">
        <div className="systems-header-row">
          <div>
            <h2 className="section-heading">How Mk. XII works</h2>
            <p className="page-lead" style={{ fontSize: '0.98rem' }}>
              Switch between electrical power flow, aerodynamic load curves, and tire traction envelopes.
            </p>
          </div>

          <div className="segmented-modes" role="tablist" aria-label="System visualization mode">
            {(
              [
                { key: 'power', label: 'Power Flow' },
                { key: 'aero', label: 'Aero Map' },
                { key: 'traction', label: 'Traction Envelope' },
              ] as Array<{ key: VizMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={mode === tab.key}
                className={`segmented-btn ${mode === tab.key ? 'is-active' : ''}`}
                onClick={() => setMode(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="systems-grid">
          <div className="systems-canvas-cell">
            {/* Corner registration crosshairs */}
            <svg className="reg-mark top-left" width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
            </svg>
            <svg className="reg-mark top-right" width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
            </svg>
            <svg className="reg-mark bottom-left" width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
            </svg>
            <svg className="reg-mark bottom-right" width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
            </svg>

            <div key={mode} className="systems-stage-fade">
              {mode === 'power' && (
                <svg
                  className="viz-svg"
                  viewBox="0 0 620 296"
                  role="img"
                  aria-label={`600V powertrain schematic in ${currentPower.label} mode`}
                >
                  {/* Reference bus line */}
                  <line x1="68" y1="138" x2="552" y2="138" stroke="rgba(11,19,30,0.14)" strokeWidth="2" />

                  {/* Animated active power bus */}
                  <line
                    x1="68"
                    y1="138"
                    x2="552"
                    y2="138"
                    stroke={currentPower.strokeColor}
                    strokeWidth="2.5"
                    strokeDasharray="10 8"
                    className={
                      currentPower.direction === 'forward'
                        ? 'bus-flow-forward'
                        : 'bus-flow-reverse'
                    }
                  />

                  {/* Telemetry feedback loop */}
                  <path
                    d="M 192 172 V 222 H 352 V 172"
                    fill="none"
                    stroke="rgba(11,19,30,0.22)"
                    strokeWidth="1.25"
                    strokeDasharray="4 4"
                  />
                  <text x="272" y="240" textAnchor="middle" className="viz-mono-label">
                    DUAL CAN-FD / 1 KHZ VCU
                  </text>

                  {/* Subsystem nodes */}
                  {[
                    { x: 24, w: 102, title: '600V Pack', sub: currentPower.packLoad },
                    { x: 152, w: 84, title: 'BMS / AIR', sub: '600 V' },
                    { x: 264, w: 96, title: 'Inverter', sub: currentPower.current },
                    { x: 388, w: 92, title: 'Motor', sub: currentPower.power },
                    { x: 508, w: 88, title: 'Axle', sub: currentPower.torque },
                  ].map((node, i) => (
                    <g key={node.title} transform={`translate(${node.x}, 98)`}>
                      <rect
                        width={node.w}
                        height="76"
                        rx="4"
                        fill={i === 0 && powerState === 'regen' ? '#FFF8DB' : '#F8FAFC'}
                        stroke={
                          i === 0 || i === 3 ? currentPower.strokeColor : 'rgba(11,19,30,0.22)'
                        }
                        strokeWidth={i === 0 || i === 3 ? '1.5' : '1'}
                      />
                      <text x={node.w / 2} y="32" textAnchor="middle" className="viz-node-title">
                        {node.title}
                      </text>
                      <text x={node.w / 2} y="54" textAnchor="middle" className="viz-node-val">
                        {node.sub}
                      </text>
                    </g>
                  ))}

                  {/* Flow direction indicator */}
                  <text x="310" y="64" textAnchor="middle" className="viz-mono-label">
                    {currentPower.direction === 'forward'
                      ? 'DISCHARGE PATH: ACCUMULATOR → REAR WHEELS'
                      : 'REGEN PATH: REAR WHEELS → ACCUMULATOR'}
                  </text>
                </svg>
              )}

              {mode === 'aero' && (
                <svg
                  className="viz-svg"
                  viewBox="0 0 620 296"
                  role="img"
                  aria-label="Aerodynamic downforce and drag versus vehicle speed"
                >
                  {/* Y gridlines */}
                  {[0, 450, 900, 1350].map((n) => {
                    const y = 22 + 230 - (n / maxN) * 230;
                    return (
                      <g key={n}>
                        <line
                          x1="48"
                          y1={y}
                          x2="568"
                          y2={y}
                          stroke="rgba(11,19,30,0.09)"
                          strokeWidth="1"
                        />
                        <text x="40" y={y + 4} textAnchor="end" className="viz-axis-tick">
                          {n}
                        </text>
                      </g>
                    );
                  })}

                  {/* X ticks */}
                  {[0, 20, 40, 60].map((mph) => {
                    const x = 48 + (mph / maxMph) * 520;
                    return (
                      <text key={mph} x={x} y="274" textAnchor="middle" className="viz-axis-tick">
                        {mph} mph
                      </text>
                    );
                  })}

                  <text x="48" y="14" className="viz-axis-tick">
                    Force (N)
                  </text>

                  {/* Curves */}
                  <path d={downforcePath} fill="none" stroke="#2774AE" strokeWidth="2.5" />
                  <path
                    d={dragPath}
                    fill="none"
                    stroke="#4A5B6E"
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                  />

                  {/* Interactive speed cursor */}
                  <line
                    x1={cursorX}
                    y1="22"
                    x2={cursorX}
                    y2="252"
                    stroke="#0B131E"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={cursorX} cy={dfY} r="5" fill="#2774AE" stroke="#FFFFFF" strokeWidth="1.5" />
                  <circle cx={cursorX} cy={dragY} r="4.5" fill="#4A5B6E" stroke="#FFFFFF" strokeWidth="1.5" />

                  {/* Inline curve legend */}
                  <line x1="408" y1="32" x2="428" y2="32" stroke="#2774AE" strokeWidth="2.5" />
                  <text x="434" y="36" className="viz-axis-tick">
                    Downforce
                  </text>
                  <line
                    x1="502"
                    y1="32"
                    x2="522"
                    y2="32"
                    stroke="#4A5B6E"
                    strokeWidth="1.75"
                    strokeDasharray="4 3"
                  />
                  <text x="528" y="36" className="viz-axis-tick">
                    Drag
                  </text>
                </svg>
              )}

              {mode === 'traction' && (
                <svg
                  className="viz-svg"
                  viewBox="0 0 620 296"
                  role="img"
                  aria-label="Mk. XII combined lateral and longitudinal G-G traction envelope"
                >
                  {/* Axes */}
                  <line x1="160" y1={cy} x2="460" y2={cy} stroke="rgba(11,19,30,0.16)" strokeWidth="1" />
                  <line x1={cx} y1="22" x2={cx} y2="274" stroke="rgba(11,19,30,0.16)" strokeWidth="1" />

                  {/* 1G and 2G reference rings */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={scaleG}
                    fill="none"
                    stroke="rgba(11,19,30,0.12)"
                    strokeDasharray="4 4"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={scaleG * 2}
                    fill="rgba(39, 116, 174, 0.05)"
                    stroke="rgba(39, 116, 174, 0.35)"
                    strokeWidth="1.25"
                  />

                  {/* Mk. XII traction boundary ellipse (slightly wider lateral 2.1G) */}
                  <ellipse
                    cx={cx}
                    cy={cy}
                    rx={scaleG * 2.12}
                    ry={scaleG * 1.78}
                    fill="none"
                    stroke="#2774AE"
                    strokeWidth="2"
                  />

                  {/* Cornering trace arc through braking -> apex -> exit */}
                  <path
                    d={`M ${cx} ${cy - 1.55 * scaleG * -1} Q ${cx + 2.25 * scaleG} ${cy} ${cx} ${cy - 1.35 * scaleG}`}
                    fill="none"
                    stroke="rgba(11, 19, 30, 0.25)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />

                  {/* Active corner vector */}
                  <line x1={cx} y1={cy} x2={dotX} y2={dotY} stroke="#2774AE" strokeWidth="1.75" />
                  <circle cx={dotX} cy={dotY} r="6.5" fill="#F2BE00" stroke="#0B131E" strokeWidth="1.5" />

                  {/* Axis labels */}
                  <text x={cx} y="16" textAnchor="middle" className="viz-axis-tick">
                    +1.8G Accel
                  </text>
                  <text x={cx} y="289" textAnchor="middle" className="viz-axis-tick">
                    -1.8G Braking
                  </text>
                  <text x="472" y={cy + 4} className="viz-axis-tick">
                    +2.1G Lateral
                  </text>
                  <text x="148" y={cy + 4} textAnchor="end" className="viz-axis-tick">
                    -2.1G Lateral
                  </text>
                </svg>
              )}
            </div>
          </div>

          <div className="systems-panel-cell">
            {mode === 'power' && (
              <>
                <div className="panel-controls">
                  <span className="spec-label">Operating Mode</span>
                  <div className="pill-row">
                    {(Object.keys(POWER_STATES) as PowerState[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        className={`panel-btn ${powerState === key ? 'is-active' : ''}`}
                        onClick={() => setPowerState(key)}
                      >
                        {POWER_STATES[key].label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="chapter-description" style={{ marginBottom: 0 }}>
                  {currentPower.summary}
                </p>

                <div className="systems-metrics-grid">
                  <div>
                    <span className="spec-label">Tractive Power</span>
                    <span className="spec-value">{currentPower.power}</span>
                  </div>
                  <div>
                    <span className="spec-label">DC Bus Current</span>
                    <span className="spec-value">{currentPower.current}</span>
                  </div>
                  <div>
                    <span className="spec-label">Axle Torque</span>
                    <span className="spec-value">{currentPower.torque}</span>
                  </div>
                  <div>
                    <span className="spec-label">Efficiency</span>
                    <span className="spec-value">{currentPower.efficiency}</span>
                  </div>
                </div>
              </>
            )}

            {mode === 'aero' && (
              <>
                <div className="panel-controls">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <label className="spec-label" htmlFor="aero-speed-slider">
                      Track Speed
                    </label>
                    <span className="spec-value">{speedMph} mph</span>
                  </div>
                  <input
                    id="aero-speed-slider"
                    className="spec-slider"
                    type="range"
                    min={15}
                    max={65}
                    step={1}
                    value={speedMph}
                    onChange={(e) => setSpeedMph(Number(e.target.value))}
                  />
                </div>

                <div>
                  <span className="spec-label">Front / Rear Aero Balance</span>
                  <div className="balance-bar" aria-label="44% front, 56% rear aerodynamic balance">
                    <div className="balance-front" style={{ width: `${aeroMetrics.frontSplit}%` }} />
                    <div className="balance-rear" style={{ width: `${aeroMetrics.rearSplit}%` }} />
                  </div>
                  <div className="balance-labels">
                    <span className="spec-value">{aeroMetrics.frontSplit}% F</span>
                    <span className="spec-value">{aeroMetrics.rearSplit}% R</span>
                  </div>
                </div>

                <div className="systems-metrics-grid">
                  <div>
                    <span className="spec-label">Total Downforce</span>
                    <span className="spec-value">{aeroMetrics.downforce} N</span>
                  </div>
                  <div>
                    <span className="spec-label">Total Drag</span>
                    <span className="spec-value">{aeroMetrics.drag} N</span>
                  </div>
                  <div>
                    <span className="spec-label">L/D Efficiency</span>
                    <span className="spec-value">{aeroMetrics.ld}</span>
                  </div>
                  <div>
                    <span className="spec-label">Target Trim</span>
                    <span className="spec-value">40 mph</span>
                  </div>
                </div>
              </>
            )}

            {mode === 'traction' && (
              <>
                <div className="panel-controls">
                  <span className="spec-label">Corner Phase</span>
                  <div className="pill-row">
                    {(Object.keys(CORNER_PHASES) as CornerPhase[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        className={`panel-btn ${cornerPhase === key ? 'is-active' : ''}`}
                        onClick={() => setCornerPhase(key)}
                      >
                        {CORNER_PHASES[key].label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="chapter-description" style={{ marginBottom: 0 }}>
                  {currentCorner.summary}
                </p>

                <div className="systems-metrics-grid">
                  <div>
                    <span className="spec-label">Lateral Accel</span>
                    <span className="spec-value">{currentCorner.latG.toFixed(2)} G</span>
                  </div>
                  <div>
                    <span className="spec-label">Longitudinal</span>
                    <span className="spec-value">{currentCorner.longG.toFixed(2)} G</span>
                  </div>
                  <div>
                    <span className="spec-label">Combined Vector</span>
                    <span className="spec-value">{combinedG} G</span>
                  </div>
                  <div>
                    <span className="spec-label">Front Load Share</span>
                    <span className="spec-value">{currentCorner.frontLoad}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
