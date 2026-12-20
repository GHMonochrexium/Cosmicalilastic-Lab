import { SimulationMeta } from '../types';

export const SIMULATIONS: SimulationMeta[] = [
  {
    id: 'matter-antimatter',
    indexLabel: '01',
    title: 'Matter vs Antimatter',
    category: 'Particle Physics',
    shortDescription:
      'Collide electrons and positrons to observe pair annihilation, gamma-ray photon bursts, and mass-energy conservation.',
    accentHex: '#22d3ee',
    secondaryHex: '#a855f7',
    equation: 'E = 2mₑc² + K₁ + K₂ → 2γ',
    explanation:
      'When a matter particle meets its antimatter counterpart, their rest masses convert completely into radiation—typically a pair of gamma-ray photons emitted in opposite directions so momentum is conserved.',
    observations: [
      'Each electron-positron annihilation releases 1.022 MeV of rest-mass energy plus their combined kinetic energy.',
      'Imbalanced ratios leave excess matter or antimatter particles intact after all available pairs annihilate.',
      'Higher collision energy increases the frequency and brightness of the emitted photon pairs.',
    ],
    modelNote:
      'Simplified 2D relativistic collider visualization. Represents electron-positron (e⁻/e⁺) pair annihilation rather than full hadronic quark-gluon jets.',
    has3DCamera: false,
  },
  {
    id: 'volcano',
    indexLabel: '02',
    title: 'Volcano Eruption',
    category: 'Earth Science',
    shortDescription:
      'Inspect a 3D cutaway stratovolcano and adjust magma pressure, temperature, gas content, and viscosity in real time.',
    accentHex: '#f97316',
    secondaryHex: '#ef4444',
    equation: 'P_chamber = ρgh + ΔP_gas',
    explanation:
      'Volcanic eruptions occur when dissolved gases exsolve from rising magma and internal chamber pressure exceeds the strength of the overlying rock conduit.',
    observations: [
      'Low-viscosity basaltic magma flows freely downhill as effusive lava rivers.',
      'High gas concentration combined with viscous magma traps pressure and drives explosive ash plumes.',
      'Lower chamber pressure allows the conduit magma level to recede toward dormancy.',
    ],
    modelNote:
      'Conceptual cutaway stratovolcano model combining idealized fluid flow, pressure-threshold triggering, and buoyant plume kinematics.',
    has3DCamera: true,
  },
  {
    id: 'solar-system',
    indexLabel: '03',
    title: 'Our Solar System in 5 Million Years',
    category: 'Astronomy',
    shortDescription:
      'Scrub across five million years of planetary motion to observe orbital precession, axial cycles, and gravitational stability.',
    accentHex: '#38bdf8',
    secondaryHex: '#f59e0b',
    equation: 'F = G(m₁m₂) / r²',
    explanation:
      'Five million years is a brief interval in astronomical history (~0.1% of the Solar System’s age). All eight planets remain firmly in stable orbits, while subtle secular effects shift perihelions and eccentricities.',
    observations: [
      'Mercury exhibits the fastest perihelion precession, driven by planetary perturbations and General Relativity.',
      'Earth’s eccentricity and axial obliquity oscillate gently on Milankovitch timescales (~41–100 kyr).',
      'Earth’s Moon recedes roughly 190 km over 5 million years via tidal angular-momentum transfer (~3.8 cm/yr).',
    ],
    modelNote:
      'Grounded secular Keplerian approximation illustrating real orbital inclinations and precession rates. Planetary radii and relative distances are compressed for visual clarity.',
    has3DCamera: true,
  },
  {
    id: 'black-hole',
    indexLabel: '04',
    title: 'The Smallest Known Black Hole vs The Sun',
    category: 'Astrophysics',
    shortDescription:
      'Watch a stellar-mass black hole gravitationally pull in and absorb the Sun during a close encounter, growing its horizon and accretion disk.',
    accentHex: '#a78bfa',
    secondaryHex: '#fb923c',
    equation: 'Rₛ = 2GM / c² · M_total = M_BH + M☉',
    explanation:
      'If a black hole approaches closely enough that tidal forces exceed the Sun’s self-gravity (inside the Roche limit), plasma is stripped into an inspiraling accretion stream. As mass transfers across the event horizon, the black hole’s mass and Schwarzschild radius grow proportionally.',
    observations: [
      'A ~3.3 M☉ black hole begins with an event horizon radius of ~9.7 km and grows to ~12.7 km after absorbing 1.0 M☉.',
      'As separation shrinks, gravitational acceleration scales rapidly via the inverse-square law (1/r²).',
      'Total mass-energy is conserved while infalling solar plasma heats and brightens the accretion disk.',
    ],
    modelNote:
      'Interactive hypothetical close-encounter model using Newtonian infall, tidal elongation, and proportional mass conservation. Horizon radii are magnified visually for inspection.',
    has3DCamera: true,
  },
  {
    id: 'weather',
    indexLabel: '05',
    title: "Earth's Weather Cycle",
    category: 'Meteorology',
    shortDescription:
      'Manipulate global temperature, humidity, pressure, and solar radiation on a rotating 3D Earth with live weather systems.',
    accentHex: '#06b6d4',
    secondaryHex: '#3b82f6',
    equation: 'ΔP / Δx → Geostrophic Wind',
    explanation:
      'Earth’s atmosphere acts as a heat engine powered by solar radiation. Uneven heating generates pressure gradients that drive trade winds, ocean currents, evaporation, cloud formation, and precipitation.',
    observations: [
      'Lowering surface pressure strengthens cyclonic cloud rotation and triggers rainfall or thunderstorms.',
      'Global temperatures near or below freezing convert liquid rain bands into polar and mid-latitude snowfall.',
      'Higher solar radiation boosts evaporation and atmospheric humidity when moisture is available.',
    ],
    modelNote:
      'Simplified experimental global weather model intended for learning atmospheric interactions—not a real-world weather forecast or general circulation model (GCM).',
    has3DCamera: true,
  },
  {
    id: 'virus',
    indexLabel: '06',
    title: 'A Virus Entering the Human Body',
    category: 'Biology & Microbiology',
    shortDescription:
      'Explore microscopic viral entry, intracellular replication, macrophage defense, and antibody neutralization in action.',
    accentHex: '#34d399',
    secondaryHex: '#f43f5e',
    equation: 'Rₜ ≈ β · S · τ_infectious',
    explanation:
      'When viral particles encounter susceptible host cells, surface spike proteins bind to membrane receptors to initiate entry and replication. Adaptive immune responses then deploy antibodies and killer cells to halt spread.',
    observations: [
      'Y-shaped antibodies latch onto viral spikes, neutralizing particles before they can attach to healthy cells.',
      'Higher initial immune readiness reduces peak infected cell counts and speeds up tissue clearance.',
      'Aggressive viral replication rates can temporarily outpace low immune cell populations.',
    ],
    modelNote:
      'Illustrative, simplified biological simulation for educational exploration only. It is not a medical diagnostic, clinical simulation, or epidemiological prediction tool.',
    has3DCamera: false,
  },
  {
    id: 'solar-system-end',
    indexLabel: '07',
    title: 'The End of the Solar System',
    category: 'Stellar Evolution',
    shortDescription:
      'Experience a full cosmic timelapse from the swirling protoplanetary disk through the Red Giant, Planetary Nebula, White Dwarf, and Black Dwarf stages.',
    accentHex: '#fb923c',
    secondaryHex: '#6366f1',
    equation: 'L = 4πR²σT⁴ · M☉ → C/O Degenerate Core',
    explanation:
      'Sun-like stars spend ~10 billion years fusing hydrogen in their cores before exhausting central fuel, swelling into a Red Giant, shedding their outer layers as a glowing planetary nebula, and leaving behind an Earth-sized white dwarf that slowly cools over trillions of years.',
    observations: [
      'Planetary accretion forms all eight worlds from dust and gas in less than ~100 million years.',
      'During the Red Giant phase (~10–12 Gyr), the Sun swells over 100× its current radius, engulfing Mercury and Venus.',
      'Because the universe is only ~13.8 billion years old, no black dwarf has had enough time to form anywhere yet.',
    ],
    modelNote:
      'Compressed, non-linear cosmic timescale educational visualization spanning ~4.6 billion years ago to ~10¹⁵ years in the future. Sizes and orbital distances are scaled for visibility.',
    has3DCamera: true,
  },
];

export const BACKGROUND_SCENES = [
  { id: 'atom', label: 'Atom' },
  { id: 'black-hole', label: 'Black Hole' },
  { id: 'star-planet', label: 'Star & Planet' },
  { id: 'molecule', label: 'Molecule' },
  { id: 'galaxy', label: 'Nebula Galaxy' },
  { id: 'virus', label: 'Virus Virion' },
] as const;
