// /llms.txt — a plain-language summary for AI assistants (https://llmstxt.org).
import { site, doctor, team, services, address } from '../data/site';
const u = (p: string) => site.url + p;
export const GET = () => {
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.name} je stomatološka ordinacija u Osijeku (${address}), osnovana ${site.founded}. Nudi protetiku (krunice, mostovi, ljuskice), implantologiju (Neodent GM implantati, All-on-4, All-on-6) i konzervativnu stomatologiju (ispuni, liječenje korijena). Ordinaciju vodi ${doctor.name}, ${doctor.title}, s više od 25 godina iskustva.`,
    '',
    '## Ključne činjenice',
    `- Naziv: ${site.name} (također: ${site.alternateName})`,
    `- Adresa: ${address}, Hrvatska`,
    `- Telefon: ${site.phone}`,
    `- E-mail: ${site.email}`,
    `- Narudžba: ${u('/ugovori-termin')}`,
    `- Vodeći doktor: ${doctor.name}, ${doctor.title} — ${doctor.alumniOf} (${doctor.graduated}), član: ${doctor.memberOf}, priznanje: ${doctor.award}`,
    `- Tim: ${team.map(t => `${t.name} (${t.role})`).join(', ')}`,
    '- Implantološki sustav: Neodent GM (Straumann Group)',
    '- Jamstvo: doživotno jamstvo',
    `- Jezik: hrvatski`,
    ...(site.hours.length ? [`- Radno vrijeme: ${site.hours.map(h => `${h.days.join(', ')} ${h.opens}–${h.closes}`).join('; ')}`] : []),
    '',
    '## Stranice',
    `- [Naslovna](${u('/')}): pregled ordinacije, usluga i recenzija`,
    `- [O nama](${u('/o-nama')}): dr. Vladimir Haring, edukacije, tim`,
    ...services.map(s => `- [${s.title}](${u('/' + s.slug)}): ${s.teaser}`),
    `- [Kontakt](${u('/kontakt')})`,
    `- [Ugovori termin](${u('/ugovori-termin')})`,
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
