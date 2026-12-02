// Transcribed verbatim from https://keystonefilms.com/about/ (December 2026).
// Photos: copy each <img> src from the live About page in Phase 6 (three are filled in already).

export type TeamMember = {
  name: string;
  role: string;
  quote: string;
  photo: string | null;
};

const U = "https://keystonefilms.com/wp-content/uploads/2024/09";

export const team: TeamMember[] = [
  {
    name: "Yoon Seok Nam",
    role: "Managing Director & Executive Producer",
    quote: "Why need weather insurance when you have God on your side?",
    photo: `${U}/yoon-seok-nam.webp`,
  },
  {
    name: "Pascal Siegel",
    role: "Executive Producer",
    quote: "Don’t light a fire that you can’t pay.",
    photo: `${U}/Pascal-Siegel.webp`,
  },
  { name: "Nathalie Siegel", role: "Line Producer", quote: "Playback from catering!", photo: `${U}/Rectangle-1.webp` },
  { name: "Mogg-In Son", role: "Project Manager", quote: "no soul = no problem", photo: null },
  {
    name: "Sungwoo (Cema) Kim",
    role: "Partner & Executive Producer",
    quote: "Well done is better than well said.",
    photo: null,
  },
  { name: "Laura Dulea", role: "Partner & Executive Producer", quote: "Speaks fluent sarcasm.", photo: null },
  { name: "Tena Lee", role: "Production Coordinator", quote: "My sleep is deeper than yours", photo: null },
  {
    name: "Dongsik Kim",
    role: "Production Assistant & Accountant",
    quote: "Pain that doesn't kill you is deadly painful!",
    photo: null,
  },
  { name: "Seunghui Choi", role: "Accountant", quote: "Please keep your receipts.", photo: null },
  { name: "Daniel Choi", role: "Videographer", quote: "Every cloud has a silver lining.", photo: null },
  { name: "Noisette Siegel", role: "Office Guard", quote: "I bark, you bleed!", photo: null },
  { name: "Luna Kim", role: "Office Guard", quote: "I bark, you don't bleed!", photo: null },
];
