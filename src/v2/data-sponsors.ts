export interface Sponsor {
  name: string;
  href?: string;
  /** One plain sentence, shortened from bruinformula.com/sponsors. Leave it out rather than guess. */
  about?: string;
  logo: Logo;
}

export interface Logo {
  src: string;
  /** Size in pixels. Only the shape matters: the page gives every logo in a tier the same visual weight. */
  w: number;
  h: number;
}

/**
 * STAND-IN: borrows a logo from the team's current site, cropped to its artwork (x, y, w, h in the original's pixels).
 * These stop working if that site goes away. Replace with { src: '/logos/name.svg', w, h } once the team has real files.
 */
function site(id: string, x: number, y: number, w: number, h: number): Logo {
  const scale = Math.min(1, 1100 / w);
  const size = `w_${Math.round(w * scale)},h_${Math.round(h * scale)}`;
  return { src: `https://static.wixstatic.com/media/${id}/v1/crop/x_${x},y_${y},w_${w},h_${h}/fill/${size},al_c,q_90/logo.${id.split('.').pop()}`, w, h };
}

// Names, links and order come from bruinformula.com/sponsors, December 2026.
// STAND-IN: the team has not said who belongs in which tier. Move a line to change its size on the poster.

export const HEADLINERS: Sponsor[] = [
  { name: 'Rivian', logo: site('87c118_8577ed12ef5641f5994527c64fbe1114~mv2.png', 72, 691, 3680, 772), href: 'https://rivian.com/', about: 'Makes electric adventure vehicles.' },
  { name: 'Northrop Grumman', logo: site('87c118_38fe839adc054574beda11d0ef8f006b~mv2.png', 118, 340, 1364, 320), href: 'https://www.northropgrumman.com/', about: 'Works on hard problems in space, aeronautics, defense and cyberspace.' },
];

export const SECOND: Sponsor[] = [
  { name: 'Arnaco Industrial Coatings', logo: site('b04700_b77e75f9d93346f1839f763efd3cd720~mv2.jpg', 0, 2, 328, 151), href: 'https://aicindustrialcoatings.com/', about: 'Powder coats metal, from car parts to patio furniture.' },
  { name: 'The Green Initiative Fund at UCLA', logo: site('b04700_266d4e2d8b804abfaf5aa71590496cde~mv2.png', 0, 0, 1023, 425), href: 'https://www.tgif.ucla.edu/', about: 'Funds sustainability projects at UCLA.' },
  { name: 'UCLA Architecture & Urban Design', logo: site('0bcf08_ad37d019df66449d8df6852cc6943d11~mv2.jpg', 828, 216, 1544, 452), href: 'https://www.aud.ucla.edu/', about: 'Teaches and studies architecture, from affordable housing to climate adaptation.' },
  { name: 'VR3 Engineering', logo: site('b04700_af96b23628784cee807ba1eaa454e66c~mv2.png', 2, 0, 333, 83), href: 'https://vr3.ca/', about: 'Notches, bends and welds tube for custom and prototype projects.' },
  { name: 'Performance Water Jet', logo: site('b04700_84c140f3a1784d66a1d1269ec5a8b0e2~mv2.jpg', 196, 52, 381, 661), href: 'https://www.performancewaterjet.com/', about: 'Cuts precise parts with water jets, mainly for aerospace.' },
  { name: 'David Engineering & Manufacturing', logo: site('b04700_6e77d38cf5cc4f58973f459c0e44ed68~mv2.jpg', 0, 0, 1019, 162), href: 'https://davidengineering.com/', about: 'Laser cuts, stamps, welds and machines metal. Started in 1972.' },
  { name: 'Current Electric Vehicles', logo: site('87c118_b8812d39f4d847d984be7f7d9686c7d2~mv2.png', 0, 0, 676, 291), href: 'https://current-la.com/', about: 'Converts vintage cars to electric in Los Angeles.' },
  { name: 'Precision Industrial Manufacturers', logo: site('b04700_e06c1a741fb8464185df5f63a499fb0d~mv2.png', 80, 101, 168, 125), href: 'https://precisionmanufacturers.com/', about: 'Builds conveyors, equipment and machined parts for food, drink and drug makers.' },
  { name: 'Tektronix', logo: site('87c118_4bc1b9b3812e4689a8471a862b66da4f~mv2.png', 0, 20, 2139, 397), href: 'https://www.tek.com/', about: 'Makes test and measurement equipment.' },
  { name: 'VectorNav', logo: site('6fbd94_24f53a2a6231410cbce86c786dd23daa~mv2.png', 27, 0, 1430, 205), href: 'https://www.vectornav.com/', about: 'Makes inertial navigation systems.' },
  { name: 'TaylorMade Golf', logo: site('6fbd94_57329c60e7eb4984aa1a875da611d4e8~mv2.png', 30, 23, 736, 147), href: 'https://www.taylormadegolf.com/', about: 'Designs and makes golf equipment in Carlsbad, California.' },
  { name: 'SprintRay', logo: site('6fbd94_a134ae20c3b344e988b1d28ea11ab24f~mv2.png', 19, 19, 1042, 209), href: 'https://sprintray.com/', about: 'Makes 3D printers, software and materials for dentists.' },
  { name: 'Amazon Annapurna Labs', logo: site('6fbd94_e66d75bf2e734add931bdf1f7da3aaa1~mv2.png', 40, 27, 736, 142), href: 'https://www.amazon.com/', about: 'Designs the custom chips that power AWS.' },
  { name: 'Humanetics', logo: site('6fbd94_bf7bf2a34d834697a9fa397afa8c80f1~mv2.png', 0, 0, 1561, 248), href: 'https://www.humaneticsgroup.com/', about: 'An industrial technology group that engineers for critical environments.' },
  { name: 'North American Composites', logo: site('6fbd94_88f4a0d66b324be78634d55133a30ea2~mv2.png', 17, 12, 652, 160), href: 'https://nacomposites.com/', about: 'Supplies composite materials and equipment across the U.S. and Canada.' },
  { name: 'Coastal Enterprises', logo: site('6fbd94_927bc641c0c24affa51be4a29e38b55b~mv2.png', 5, 6, 942, 215), href: 'https://precisionboard.com/', about: 'Makes Precision Board, a rigid foam used for molds, tooling and composite layups.' },
  { name: 'UCLA Undergraduate Students Association Council', logo: site('b04700_12e2fb452d3c45c6a563eb48054d33a7~mv2.png', 0, 0, 701, 1302), href: 'https://www.usac.ucla.edu/', about: 'UCLA’s undergraduate student government.' },
  { name: 'Tesla', logo: site('b04700_e81e899a9caf459bbdf38280003f811a~mv2.png', 103, 40, 420, 546), href: 'https://www.tesla.com/', about: 'Makes electric cars and solar energy products.' },
];

export const THIRD: Sponsor[] = [
  { name: 'Going Rapid', logo: site('87c118_6fe53e471ee54d999b58483d9da57a15~mv2.png', 11, 17, 627, 100), href: 'https://grprototypes.com/' },
  { name: 'RapidHarness', logo: site('0bcf08_447d8421b64448ccba272bce4a8525cb~mv2.png', 112, 68, 2945, 460), href: 'https://rapidharness.com/' },
  { name: 'Nominal', logo: site('6fbd94_9ae6360485144d9eab63d55333b4fb72~mv2.png', 62, 14, 1924, 286) }, // bruinformula.com has no link for this one.
  { name: 'SendCutSend', logo: site('87c118_bbf8e3b5263e48389dd55b4519bcdd15~mv2.png', 0, 0, 2382, 433), href: 'https://sendcutsend.com/' },
  { name: 'Wilwood', logo: site('b04700_3390db849e6c4bd792ae1e2704c85faa~mv2.png', 4, 8, 601, 123), href: 'https://www.wilwood.com/' },
  { name: 'AISLER', logo: site('87c118_baf1230d0d7d4516a88cd22a034bf5e1~mv2.png', 0, 0, 800, 181), href: 'https://aisler.net/' },
  { name: 'General Matter', logo: site('6fbd94_23da65467cac4b4f941eb4d247a90cba~mv2.png', 34, 27, 1285, 169), href: 'https://generalmatter.com/' },
  { name: 'SolidWorks', logo: site('0bcf08_3ac4768e15214c409beb14c2b7fded64~mv2.jpg', 46, 47, 607, 128), href: 'https://www.solidworks.com/' },
  { name: 'Axiom Materials', logo: site('6ce29c_24a5bf61137842b5b0c7761a2be05eab~mv2.png', 4, 92, 781, 231), href: 'https://axiommaterials.com/' },
  { name: 'Siemens', logo: site('6fbd94_b94da5b2721b45628b4ac94b8ee61728~mv2.png', 13, 28, 1042, 169), href: 'https://www.siemens.com/' },
  { name: 'P5 Graphics & Displays', logo: site('6fbd94_2991931dd5434f12b98cc6747890595c~mv2.png', 1, 4, 1579, 390), href: 'https://p5graphics.net/' },
  { name: 'PCB Power', logo: site('87c118_5ec9321d49034609b55f05930dbdc9ed~mv2.png', 17, 16, 905, 441), href: 'https://www.pcbpower.com/' },
  { name: 'Continental Heat Treating', logo: site('87c118_79fcd58d973a449ab1c158a35abfe4d7~mv2.png', 0, 0, 888, 390), href: 'https://continentalht.com/' },
  { name: 'Sensirion', logo: site('6fbd94_096787586f4042aeaa4785f8750a7409~mv2.png', 47, 172, 502, 57), href: 'https://sensirion.com/' },
  { name: 'Wescom Credit Union', logo: site('6fbd94_a75495f8346e49ecb622df741c182afc~mv2.png', 14, 13, 1029, 225), href: 'https://www.wescom.org/' },
  { name: 'RapidDirect', logo: site('87c118_ca29051be5484f3eb436e00349f5d452~mv2.png', 12, 11, 922, 311), href: 'https://www.rapiddirect.com/' },
  { name: 'Insta360', logo: site('6fbd94_f2e2baaaf01d4ee0bc9952ddcbdc1b48~mv2.webp', 215, 220, 3410, 723), href: 'https://www.insta360.com/' },
  { name: 'Tiodize', logo: site('87c118_691fdbbbba4c4b7ebcac21071b3f4c80~mv2.png', 119, 0, 866, 595), href: 'https://www.tiodize.com/' },
  { name: 'General Sealants', logo: site('b04700_a4d64caa02b14a7e8a4956d4700a4d69~mv2.png', 0, 0, 546, 339), href: 'https://generalsealants.com/' },
  { name: 'Ansys', logo: site('87c118_b66666a82be8421a9ee07f70b4d6a270~mv2.png', 20, 30, 759, 389), href: 'https://www.ansys.com/' },
  { name: 'VI-grade', logo: site('87c118_bbc7944a04e24216bf1188a397cf91d8~mv2.png', 0, 0, 982, 312), href: 'https://www.vi-grade.com/' },
  { name: 'Chem-Trend', logo: site('b04700_9d90cbfa5eb14057a45a03bbcae2c561~mv2.png', 8, 8, 1008, 418), href: 'https://chemtrend.com/' },
  { name: 'FK Rod Ends', logo: site('b04700_1dbe54c4d4254ff99b41a4dcbe777ac6~mv2.jpg', 0, 0, 413, 203), href: 'https://www.fkrodends.com/' },
  { name: 'JLCCNC', logo: site('87c118_d99a659ef1d54eb687613599d42bce9c~mv2.png', 0, 0, 928, 618), href: 'https://jlccnc.com/' },
  { name: 'Hawkeye Industries', logo: site('b04700_c8a668f4e2fd44babdb692021f6f5961~mv2.png', 19, 52, 162, 85), href: 'https://hawkeyeind.com/' },
  { name: 'Filazoo', logo: site('6fbd94_947ebf50c8dd4c829554566277ec2a62~mv2.png', 18, 13, 636, 541), href: 'https://filazoo.com/' },
  { name: 'DigiKey', logo: site('b04700_bb3887b781b7470b9fdf1cfa8984f038~mv2.jpg', 0, 281, 2396, 695), href: 'https://www.digikey.com/' },
  { name: 'Camptech II Circuits', logo: site('87c118_a26d7e148bf54d4bacfa9f33688a316c~mv2.png', 0, 5, 894, 237), href: 'https://camptechii.com/' },
  { name: 'Associated Gear', logo: site('87c118_2d122bc1c2334287985c49f5aeb1986c~mv2.png', 0, 0, 405, 117), href: 'https://www.associatedgearusa.com/' },
  { name: 'SKF', logo: site('b04700_80e918d233f6408a80fd76c43697a3a5~mv2.png', 15, 602, 3810, 923), href: 'https://www.skf.com/' },
  { name: 'AIL Immigration Law', logo: site('6fbd94_9894ea738fcf4f3692843e525dd636e5~mv2.png', 105, 77, 4801, 2692), href: 'https://www.ail.law/' },
  { name: 'The Sensor Connection', logo: site('87c118_14d73711eca94658ba16926fc263144a~mv2.png', 0, 0, 214, 80), href: 'https://thesensorconnection.com/' },
  { name: 'Anduril', logo: site('6fbd94_d9439314bdd347b192201a4b84fac977~mv2.png', 365, 373, 3901, 726), href: 'https://www.anduril.com/' },
  { name: 'Gene Haas Foundation', logo: site('87c118_c041ecb47d7d4c318a46696a8ec78664~mv2.png', 0, 0, 1546, 1464), href: 'https://www.ghaasfoundation.org/' },
  { name: 'UCLA Samueli School of Engineering', logo: site('0bcf08_62044d47da384d11a927b9a4687a56d6~mv2.png', 0, 0, 929, 180), href: 'https://samueli.ucla.edu/' },
];

export const DONORS = [
  'Jay LeBoff', 'Lori Janssen', 'Noah Truong', 'Jonathan Huang', 'Armaan Chopra',
  'The Kasmalkar Family', 'The Venkitesh Family', 'The Yang Family', 'Joseph Beggs Foundation for Kinematics',
];
