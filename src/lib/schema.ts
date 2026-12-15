// JSON-LD builders. Every page outputs one @graph that links the practice (Dentist), the
// doctor (Person), the website and the page itself by @id, which is how Google and AI
// assistants build a reliable "entity" for the business.
import { site, doctor, services, address } from '../data/site';

const U = (p = '/') => new URL(p, site.url).href;
export const ids = {
  dentist: U('/#dentist'),
  website: U('/#website'),
  doctor: U('/o-nama#vladimir-haring'),
};

const dayMap: Record<string, string> = { Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday', Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday' };

export function dentist() {
  const d: Record<string, unknown> = {
    '@type': ['Dentist', 'MedicalBusiness', 'LocalBusiness'],
    '@id': ids.dentist,
    name: site.name,
    alternateName: site.alternateName,
    legalName: site.legalName,
    description: 'Stomatološka ordinacija u Osijeku: protetika (krunice, mostovi, ljuskice), implantologija (Neodent GM, All-on-4, All-on-6) i konzervativna stomatologija. Više od 25 godina iskustva i doživotno jamstvo.',
    slogan: 'Novi osmijeh, novi ja.',
    url: U('/'),
    logo: U('/logo.png'),
    image: [U('/images/hero-image-p-1600.webp'), U('/images/5p2a5918-p-1600.webp'), U('/og.jpg')],
    telephone: site.phone,
    email: site.email,
    foundingDate: site.founded,
    address: {
      '@type': 'PostalAddress', streetAddress: site.street, postalCode: site.postalCode,
      addressLocality: site.city, addressRegion: site.region, addressCountry: site.country,
    },
    hasMap: site.gbpUrl || site.mapsUrl,
    areaServed: [
      { '@type': 'City', name: 'Osijek' },
      { '@type': 'AdministrativeArea', name: site.region },
    ],
    medicalSpecialty: 'Dentistry',
    knowsLanguage: site.languages,
    currenciesAccepted: 'EUR',
    founder: { '@id': ids.doctor },
    employee: [{ '@id': ids.doctor }],
    award: doctor.award,
    sameAs: [site.instagram, site.facebook, site.gbpUrl].filter(Boolean),
    availableService: services.map(s => ({ '@type': 'MedicalProcedure', name: s.schemaName, url: U(`/${s.slug}`) })),
    makesOffer: services.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, url: U(`/${s.slug}`) } })),
  };
  if (site.geo) d.geo = { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng };
  if (site.hours.length) d.openingHoursSpecification = site.hours.map(h => ({
    '@type': 'OpeningHoursSpecification', dayOfWeek: h.days.map(x => dayMap[x] || x), opens: h.opens, closes: h.closes,
  }));
  return d;
}

export function website() {
  return { '@type': 'WebSite', '@id': ids.website, url: U('/'), name: site.name, alternateName: site.alternateName, inLanguage: 'hr-HR', publisher: { '@id': ids.dentist } };
}

export function person() {
  return {
    '@type': 'Person', '@id': ids.doctor,
    name: doctor.name, honorificSuffix: doctor.title, jobTitle: 'Doktor dentalne medicine',
    image: U(`/images/${doctor.img}-p-1080.webp`),
    worksFor: { '@id': ids.dentist },
    alumniOf: { '@type': 'CollegeOrUniversity', name: doctor.alumniOf },
    memberOf: { '@type': 'Organization', name: doctor.memberOf },
    award: doctor.award,
    knowsAbout: doctor.knowsAbout,
    url: U('/o-nama'),
  };
}

export function breadcrumb(items: Array<[string, string]>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: U(path) })),
  };
}


export function webpage(opts: { type?: string; path: string; name: string; description: string; about?: unknown; mainEntity?: unknown; image?: string }) {
  return {
    '@type': opts.type || 'WebPage',
    '@id': U(opts.path) + '#webpage',
    url: U(opts.path), name: opts.name, description: opts.description, inLanguage: 'hr-HR',
    isPartOf: { '@id': ids.website },
    about: opts.about || { '@id': ids.dentist },
    ...(opts.mainEntity ? { mainEntity: opts.mainEntity } : {}),
    ...(opts.image ? { primaryImageOfPage: U(opts.image) } : {}),
    lastReviewed: new Date().toISOString().slice(0, 10),
    reviewedBy: { '@id': ids.doctor },
  };
}

export function procedure(slug: string, description: string, extra: Record<string, unknown> = {}) {
  const s = services.find(x => x.slug === slug)!;
  return {
    '@type': 'MedicalProcedure', '@id': U(`/${slug}`) + '#procedure',
    name: s.schemaName, alternateName: s.title, description, url: U(`/${slug}`),
    procedureType: 'https://schema.org/TherapeuticProcedure',
    ...extra,
  };
}

export const graph = (...nodes: unknown[]) => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });
export { address };
