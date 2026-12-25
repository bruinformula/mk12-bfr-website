export interface Sponsor {
  name: string;
  href?: string;
  /** One plain sentence, shortened from bruinformula.com/sponsors. Leave it out rather than guess. */
  about?: string;
  /** Path to a logo in public/, SVG if possible. Until it exists the page shows an empty logo space. */
  logo?: string;
}

// Names, links and order come from bruinformula.com/sponsors, December 2026.
// STAND-IN: the team has not said who belongs in which tier. Move a line to change its size on the poster.

export const HEADLINERS: Sponsor[] = [
  { name: 'Rivian', href: 'https://rivian.com/', about: 'Makes electric adventure vehicles.' },
  { name: 'Northrop Grumman', href: 'https://www.northropgrumman.com/', about: 'Works on hard problems in space, aeronautics, defense and cyberspace.' },
];

export const SECOND: Sponsor[] = [
  { name: 'Arnaco Industrial Coatings', href: 'https://aicindustrialcoatings.com/', about: 'Powder coats metal, from car parts to patio furniture.' },
  { name: 'The Green Initiative Fund at UCLA', href: 'https://www.tgif.ucla.edu/', about: 'Funds sustainability projects at UCLA.' },
  { name: 'UCLA Architecture & Urban Design', href: 'https://www.aud.ucla.edu/', about: 'Teaches and studies architecture, from affordable housing to climate adaptation.' },
  { name: 'VR3 Engineering', href: 'https://vr3.ca/', about: 'Notches, bends and welds tube for custom and prototype projects.' },
  { name: 'Performance Water Jet', href: 'https://www.performancewaterjet.com/', about: 'Cuts precise parts with water jets, mainly for aerospace.' },
  { name: 'David Engineering & Manufacturing', href: 'https://davidengineering.com/', about: 'Laser cuts, stamps, welds and machines metal. Started in 1972.' },
  { name: 'Current Electric Vehicles', href: 'https://current-la.com/', about: 'Converts vintage cars to electric in Los Angeles.' },
  { name: 'Precision Industrial Manufacturers', href: 'https://precisionmanufacturers.com/', about: 'Builds conveyors, equipment and machined parts for food, drink and drug makers.' },
  { name: 'Tektronix', href: 'https://www.tek.com/', about: 'Makes test and measurement equipment.' },
  { name: 'VectorNav', href: 'https://www.vectornav.com/', about: 'Makes inertial navigation systems.' },
  { name: 'TaylorMade Golf', href: 'https://www.taylormadegolf.com/', about: 'Designs and makes golf equipment in Carlsbad, California.' },
  { name: 'SprintRay', href: 'https://sprintray.com/', about: 'Makes 3D printers, software and materials for dentists.' },
  { name: 'Amazon Annapurna Labs', href: 'https://www.amazon.com/', about: 'Designs the custom chips that power AWS.' },
  { name: 'Humanetics', href: 'https://www.humaneticsgroup.com/', about: 'An industrial technology group that engineers for critical environments.' },
  { name: 'North American Composites', href: 'https://nacomposites.com/', about: 'Supplies composite materials and equipment across the U.S. and Canada.' },
  { name: 'Coastal Enterprises', href: 'https://precisionboard.com/', about: 'Makes Precision Board, a rigid foam used for molds, tooling and composite layups.' },
  { name: 'UCLA Undergraduate Students Association Council', href: 'https://www.usac.ucla.edu/', about: 'UCLA’s undergraduate student government.' },
  { name: 'Tesla', href: 'https://www.tesla.com/', about: 'Makes electric cars and solar energy products.' },
];

export const THIRD: Sponsor[] = [
  { name: 'Going Rapid', href: 'https://grprototypes.com/' },
  { name: 'RapidHarness', href: 'https://rapidharness.com/' },
  { name: 'Nominal' }, // bruinformula.com has no link for this one.
  { name: 'SendCutSend', href: 'https://sendcutsend.com/' },
  { name: 'Wilwood', href: 'https://www.wilwood.com/' },
  { name: 'AISLER', href: 'https://aisler.net/' },
  { name: 'General Matter', href: 'https://generalmatter.com/' },
  { name: 'SolidWorks', href: 'https://www.solidworks.com/' },
  { name: 'Axiom Materials', href: 'https://axiommaterials.com/' },
  { name: 'Siemens', href: 'https://www.siemens.com/' },
  { name: 'P5 Graphics & Displays', href: 'https://p5graphics.net/' },
  { name: 'PCB Power', href: 'https://www.pcbpower.com/' },
  { name: 'Continental Heat Treating', href: 'https://continentalht.com/' },
  { name: 'Sensirion', href: 'https://sensirion.com/' },
  { name: 'Wescom', href: 'https://www.wescom.org/' },
  { name: 'RapidDirect', href: 'https://www.rapiddirect.com/' },
  { name: 'Insta360', href: 'https://www.insta360.com/' },
  { name: 'Tiodize', href: 'https://www.tiodize.com/' },
  { name: 'General Sealants', href: 'https://generalsealants.com/' },
  { name: 'Ansys', href: 'https://www.ansys.com/' },
  { name: 'VI-grade', href: 'https://www.vi-grade.com/' },
  { name: 'Chem-Trend', href: 'https://chemtrend.com/' },
  { name: 'FK Rod Ends', href: 'https://www.fkrodends.com/' },
  { name: 'JLCCNC', href: 'https://jlccnc.com/' },
  { name: 'Hawkeye Industries', href: 'https://hawkeyeind.com/' },
  { name: 'Filazoo', href: 'https://filazoo.com/' },
  { name: 'DigiKey', href: 'https://www.digikey.com/' },
  { name: 'Camptech', href: 'https://camptechii.com/' },
  { name: 'Associated Gear', href: 'https://www.associatedgearusa.com/' },
  { name: 'SKF', href: 'https://www.skf.com/' },
  { name: 'AIL Immigration Law', href: 'https://www.ail.law/' },
  { name: 'The Sensor Connection', href: 'https://thesensorconnection.com/' },
  { name: 'Anduril', href: 'https://www.anduril.com/' },
  { name: 'Gene Haas Foundation', href: 'https://www.ghaasfoundation.org/' },
  { name: 'UCLA Mechanical & Aerospace Engineering', href: 'https://samueli.ucla.edu/' },
];

export const DONORS = [
  'Jay LeBoff', 'Lori Janssen', 'Noah Truong', 'Jonathan Huang', 'Armaan Chopra',
  'The Kasmalkar Family', 'The Venkitesh Family', 'The Yang Family', 'Joseph Beggs Foundation for Kinematics',
];
