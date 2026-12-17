// Single source of truth for business facts. Pages, structured data (JSON-LD), llms.txt and the
// footer all read from here, so NAP (name, address, phone) stays identical everywhere.
// Fields marked TODO are optional: when empty they are simply left out of the page and schema.

export const site = {
  name: 'Dental Haring',
  legalName: 'Dental Haring', // TODO: exact registered name of the practice (e.g. "Ordinacija dentalne medicine Vladimir Haring")
  alternateName: 'Dental studio Haring',
  url: 'https://dentalharing.com',
  tagline: 'Stomatološka ordinacija u Osijeku',
  founded: '2012',
  phone: '+385 31 206 402',
  phoneHref: 'tel:+38531206402',
  email: 'info@dentalharing.com',
  street: 'Vukovarska 31',
  postalCode: '31000',
  city: 'Osijek',
  region: 'Osječko-baranjska županija',
  country: 'HR',
  // TODO: exact pin from Google Maps (right-click the pin → copy coordinates). Used for schema geo.
  geo: null as null | { lat: number; lng: number },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Dental+Haring+Vukovarska+31+Osijek',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Dental+Haring+Vukovarska+31+31000+Osijek',
  // TODO: Google Business Profile links once the profile is verified
  gbpUrl: '', // e.g. https://maps.app.goo.gl/...
  reviewUrl: '', // e.g. https://g.page/r/XXXX/review  (GBP → "Ask for reviews")
  // TODO: real opening hours. Format: [days, open, close]; days use schema names.
  hours: [] as Array<{ days: string[]; opens: string; closes: string }>,
  instagram: 'https://www.instagram.com/dentalstudioharing',
  facebook: 'https://www.facebook.com/p/Dental-studio-Haring-100090626032852/',
  languages: ['hr'],
};

export const address = `${site.street}, ${site.postalCode} ${site.city}`;

export const doctor = {
  name: 'Vladimir Haring',
  title: 'dr. med. dent.',
  role: 'Doktor dentalne medicine, osnivač',
  img: '5p2a5832',
  alumniOf: 'Stomatološki fakultet Sveučilišta u Zagrebu',
  graduated: '1999',
  memberOf: 'Hrvatska komora dentalne medicine',
  award: 'NajDoktor — izbor pacijenata',
  experience: '25+',
  knowsAbout: ['Dentalna implantologija', 'All-on-4 i All-on-6', 'Stomatološka protetika', 'Estetska stomatologija', 'Konzervativna stomatologija'],
};

export const team = [
  { img: '13', name: 'Vladimir Haring', role: 'dr. med. dent.' },
  { img: 'mrm_9355-1', name: 'Josipa Batinić', role: 'dr. med. dent.' },
  { img: '11', name: 'Tamara Hrgović', role: 'medicinska sestra' },
  { img: '10-1', name: 'Laura Dembić', role: 'dentalna asistentica' },
];

export const services = [
  {
    slug: 'protetika', title: 'Protetika', num: '01', img: '7xm526675',
    short: 'Krunice, mostovi, ljuskice i proteze.',
    teaser: 'Osmijeh je univerzalni jezik. Zadovoljni pacijenti naša su nagrada, a njihov novi osmijeh naša najbolja preporuka.',
    schemaName: 'Stomatološka protetika (krunice, mostovi, ljuskice)',
  },
  {
    slug: 'implantologija', title: 'Implantologija', num: '02', img: '7xm746411',
    short: 'Neodent implantati, All-on-4 / All-on-6.',
    teaser: 'Izgubljeni zub ne mora značiti izgubljeno samopouzdanje. Implantati trajno vraćaju funkciju i prirodan izgled Vašeg osmijeha.',
    schemaName: 'Ugradnja zubnih implantata',
  },
  {
    slug: 'konzervativa', title: 'Konzervativa', num: '03', img: '7xm261242',
    short: 'Plombe, liječenje korijena, prevencija.',
    teaser: 'Svatko zaslužuje lijep osmijeh, stoga nudimo sveobuhvatnu skrb ključnu za očuvanje vašeg zdravog osmijeha.',
    schemaName: 'Konzervativna stomatologija (ispuni, endodoncija)',
  },
];

export const reviews = [
  { text: 'Definitivno najbolji doktor kod kojeg sam bila. Ljubazan, stručan, uvijek pristupačan. Profesionalno odrađuje svoj posao te ima puno razumijevanja.', who: 'Pacijentica' },
  { text: 'Doktor je pozitivan, vidi se da voli svoj posao, pristupačan za pacijenta i angažiran oko njega, stručan, profesionalan te vrijedan svake hvale. Moja topla preporuka!', who: 'Pacijent' },
  { text: 'Radio sam razne popravke i ugrađivao implantate kod dr. Haringa. Od početka do kraja vrhunska usluga i pristupačnost. Sve preporuke!', who: 'Pacijent' },
  { text: 'Doktor veoma profesionalan, susretljiv prema pacijentu, odgovoran i brižan. Sve preporuke, pogotovo onima koji traže visoke standarde kvalitete rada.', who: 'Pacijent' },
  { text: 'Uvijek sa osmjehom na licu i nema problema koji on ne može riješiti.', who: 'Pacijentica' },
  { text: 'Najbolji stomatolog iz dosadašnjeg iskustva. Brzo, bezbolno i kvalitetno, što više nadodati. Rezervirajte svoj termin, nećete požaliti.', who: 'Pacijentica' },
];


