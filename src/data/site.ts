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
  // Confirmed with the practice (door sign). Days use short schema names.
  hours: [
    { days: ['Mo', 'We', 'Fr'], opens: '07:00', closes: '14:30' },
    { days: ['Tu', 'Th'], opens: '13:00', closes: '20:30' },
  ] as Array<{ days: string[]; opens: string; closes: string }>,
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
  experience: '28',
  knowsAbout: ['Dentalna implantologija', 'All-on-4 i All-on-6', 'Stomatološka protetika', 'Estetska stomatologija', 'Konzervativna stomatologija'],
};

export const team = [
  { img: '13', name: 'Vladimir Haring', role: 'dr. med. dent.' },
  { img: 'mrm_9355-1', name: 'Josipa Batinić', role: 'dr. med. dent.' },
  { img: '11', name: 'Tamara Hrgović', role: 'medicinska sestra' },
];

export const services = [
  {
    slug: 'protetika', title: 'Dentalna protetika', num: '01', img: 'usluga-protetika',
    short: 'Individualno oblikovana protetska rješenja za obnovu funkcije, estetike i prirodnog izgleda zuba.',
    teaser: 'Individualno oblikovana protetska rješenja za obnovu funkcije, estetike i prirodnog izgleda zuba.',
    schemaName: 'Dentalna protetika (krunice, mostovi, ljuskice)',
  },
  {
    slug: 'implantologija', title: 'Implantologija', num: '02', img: 'usluga-implantologija',
    short: 'Suvremena rješenja za nadoknadu jednog, više ili svih izgubljenih zuba.',
    teaser: 'Suvremena rješenja za nadoknadu jednog, više ili svih izgubljenih zuba.',
    schemaName: 'Ugradnja dentalnih implantata',
  },
  {
    slug: 'konzervativa', title: 'Konzervativna stomatologija', num: '03', img: 'usluga-konzervativa',
    short: 'Očuvanje prirodnih zuba, obnova njihove funkcije i estetike te dugoročna briga o oralnom zdravlju.',
    teaser: 'Očuvanje prirodnih zuba, obnova njihove funkcije i estetike te dugoročna briga o oralnom zdravlju.',
    schemaName: 'Konzervativna stomatologija (ispuni, endodontsko liječenje)',
  },
];

// Patient reviews (brief section 17): from the practice's Instagram posts and Facebook comments.
// Not Google reviews: no stars. Name or an anonymous label only.
export const reviews = [
  { who: 'Eduard', text: 'U Dental Studio Haring došao sam iz Njemačke i moje iskustvo bilo je izvrsno! Izuzetno sam zadovoljan rezultatom, profesionalnošću i ljubaznošću dr. Vladimira. Od prvog kontakta do završetka terapije sve je bilo odlično organizirano, a svaki dolazak protekao je u ugodnoj atmosferi. Veliko hvala dr. Vladimiru i cijelom timu na trudu i pažnji. Moje iskrene preporuke!' },
  { who: 'Stjepan', text: 'Kada ideš zubaru postoji neki strah i nelagoda. Ovdje sam doživio izuzetnu ljubaznost, otvorenost, razumijevanje i profesionalnost koja je na visokoj razini. Dr. Vladimir ulijeva povjerenje i pokazuje iskrenu posvećenost. Hvala doktoru i njegovom timu.' },
  { who: 'Kristina', text: 'Kod ovog zubara strah od boli jednostavno nestaje! Uvijek znaš da si u sigurnim rukama [...] Zaista majstor svog zanata!' },
  { who: 'Ana', text: 'Niz godina najbolji doktor, profesionalan, gdje je kvalitet ispred kvantiteta usluge. Preporuka svakako' },
  { who: 'Anonimna pacijentica', text: 'Svim mojim rođacima i prijateljima se sviđa moj osmijeh, a meni je čudno što je ljepši nego što sam imala prirodni. Stvarno ste čarobnjak. Hvala Vam!' },
  { who: 'Anonimna pacijentica', text: 'Doktore, još jednom Vam se želim zahvaliti za svu stručnost, profesionalnost, pažnju, brigu i povjerenje koje ste mi pokazali tijekom ova 4 mj. Prije nego sam krenula u ovaj proces bila sam prilično uplašena. Zahvaljujući Vama, sve je prošlo savršeno, mogu reći i bezbolno, a rezultat je bolji od očekivanog. Od mene imate sve najbolje preporuke.' },
];
