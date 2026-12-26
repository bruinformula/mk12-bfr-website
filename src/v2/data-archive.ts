import type { Picture } from './data-gallery';

// A test, only in the dev server: `gallery.html?archive` fills the wall with old public domain pictures, to judge how
// they look in our style. They load from pdimagearchive.org and are not ours, so none of this ships.

const LEVITT = 'collections/the-woman-and-the-car/120928_';
const by = (n: string) => `${LEVITT}${n}.jpg`;
const book = 'Dorothy Levitt, The Woman and the Car, 1909';
const polo = 'Auto polo, about 1912. Bain News Service';

const LIST: [caption: string, id: string, file: string, w: number, h: number][] = [
  [polo, '9a8a9990-d5bb-443b-9d82-904e2e7a57fd', 'collections/auto-polo/auto-polo-1.jpg', 360, 262],
  [`“This is the switch.” ${book}`, 'd2b43417-6e98-4faa-bd2e-18f31b39020f', by('0122'), 273, 360],
  ['The Great Bear. John Flamsteed, 1795', '9836ffa1-cfb2-4988-8919-69e2337e7bf5', 'collections/the-celestial-atlas-of-flamsteed-1795/7500096372_2a73a19f2e_o.jpg', 360, 284],
  [`“Drive your own car.” ${book}`, '002618cb-3e1a-4016-b611-99ee41677894', by('0036'), 262, 360],
  ['Electrical discharge, 1909', '31ab797e-bba5-495b-b876-1af1ae77fabc', 'shop/pd35-03095-id-431514-jpeg.jpg', 235, 360],
  ['A car straddling railroad tracks during a race from New York, 1908', 'dede1bbd-6959-4cf8-b954-9e7deb9c0cf4', 'essays/american-freedom-sinclair-lewis-and-the-open-road/32759313213_6ab13646ab_c.jpg', 360, 243],
  [`“The useful overall.” ${book}`, '8e9fb3a6-379e-4652-8fcf-115250f56ec2', by('0058'), 250, 360],
  [polo, '05be2948-bd2b-4443-bc07-da728718d426', 'collections/auto-polo/auto-polo-5.jpg', 359, 267],
  [`“The adjustment of the foot-brake is a matter of seconds.” ${book}`, 'c7d48d17-652c-4570-b9ae-1cc457ae3967', by('0078'), 360, 268],
  ['Bear. Edward Topsell, 1658', 'dc935197-7a6d-44ee-9a8c-a7ee87fd8174', 'collections/the-history-of-four-footed-beasts-and-serpents-1658/8616382548_ddc30428de_o.jpg', 360, 248],
  [`“Unscrew the cap and peep in.” ${book}`, '69b5ed40-de59-4e4b-941f-f24e6a18d2c1', by('0066'), 272, 360],
  ['Jack Johnson at the wheel of his 90 horsepower Thomas Flyer, 1910', '83b145b6-b0ea-41ea-8e16-a893b7636496', 'essays/jack-london-jack-johnson-and-the-fight-of-the-century/05-Champion_Jack_Johnson_at_wheel_of_his_90_horse_power_Thomas_Flyer_LCCN2011649816-edit.jpg', 360, 256],
  [polo, '30ccc9d0-1627-45e4-ba4e-9d7540ce3d5c', 'collections/auto-polo/auto-polo-6.jpg', 360, 262],
  [`“It is a simple matter to remove a faulty sparking plug.” ${book}`, '8039a521-5100-405e-a3b5-6eae660dabe5', by('0100'), 276, 360],
  ['Vehicle no. 18, atomic test, 1953. National Nuclear Security Administration', '16a11d4b-2223-4646-bf5a-4129928cdf11', 'collections/operation-doorstep-1953/800px-OperationDoorstep1-Car18.jpg', 360, 225],
  ['Polar bear skeleton, 1866', 'cd1feced-949c-4fd2-b99f-0a1522e79858', 'essays/darwin-s-polar-bear/39017182144_7ebee75b4e_b.jpg', 360, 226],
  [`“In front of your car you will notice a handle.” ${book}`, '8ebed4e3-d59c-4ea5-ac9f-6c7f20ca14c3', by('0084'), 269, 360],
  ['Department of Electricity, World’s Fair, Chicago, 1893', 'f173e491-1fc5-4e24-a12b-0fa3e482710c', 'essays/colonizing-the-cosmos/02-1280px-Electrical_building,_World_s_Columbian_Exposition,_Chicago,_1892.jpeg', 360, 224],
  ['Auto polo, Coney Island, about 1912. Bain News Service', '209b2078-ff5a-472f-8fd2-15f62db4bf04', 'collections/auto-polo/auto-polo-2.jpg', 360, 263],
  [`“Test the quantity of oil in the tank by inserting a piece of stick.” ${book}`, '4d2e4e25-d257-4770-80c9-31dae00afbd4', by('0070'), 270, 360],
  ['Bear blowing a horn, 13th century', '22c139fb-c445-4eb4-9641-94e8bb15f25e', 'collections/music-in-the-margins-the-funeral-of-reynard-the-fox-13th-century/35057412724_20a639e5e5_o.jpg', 276, 360],
  [polo, '8c3e185d-6d6b-4297-abd1-9faac7c3bd85', 'collections/auto-polo/auto-polo-4.jpg', 360, 259],
  [`“The engine will start easily if you first flood the carburettor slightly.” ${book}`, '994db083-9e96-492c-875f-c64599ae2a06', by('0140'), 264, 360],
];

const at = (file: string, size: number) => `https://images.pdimagearchive.org/${file.split('/').map(encodeURIComponent).join('/')}?width=${size}&height=${size}`;
export const ARCHIVE: Picture[] = LIST.map(([caption, id, file, w, h]) => ({
  caption, w, h, alt: caption, src: at(file, 800), large: at(file, 1800), source: `https://pdimagearchive.org/images/${id}`,
}));
