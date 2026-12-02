// Transcribed verbatim from https://keystonefilms.com/contact-us/ and the homepage (December 2026).
// Do not rewrite wording. Fix only with the client's confirmation.

export type OfficeContact = {
  name: string;
  role: string;
  phone?: string;
  email?: string;
};

export type Office = {
  id: "france" | "czechia" | "korea" | "romania";
  country: string;
  city: string; // used for the live clock label
  timeZone: string; // IANA zone for the live clock
  addressLines: string[];
  phone?: string;
  reel: string; // existing office reel hosted on WordPress
  reelPoster: string; // a frame from the reel (public/reels), shown until the reel plays
  contacts: OfficeContact[];
};

const UPLOADS = "https://keystonefilms.com/wp-content/uploads";

export const offices: Office[] = [
  {
    id: "france",
    reelPoster: "/reels/france.jpg",
    country: "France",
    city: "Paris",
    timeZone: "Europe/Paris",
    addressLines: ["25 Rue des Longs Prés", "92100 Boulogne, France"],
    phone: "+33 1 46 08 00 46",
    reel: `${UPLOADS}/2026/06/France-new.mp4`,
    contacts: [
      { name: "Yoon-Seok Nam", role: "Managing Director & Executive Producer", email: "namys@keystonefilms.com" },
      {
        name: "Nathalie Siegel",
        role: "Line Producer",
        phone: "+33 6 74 97 21 38",
        email: "nathalie@keystonefilms.com",
      },
      // CHECK WITH CLIENT: the live site lists Mogg-In Son with Nathalie's phone and email.
      { name: "Mogg-In Son", role: "Line Producer", phone: "+33 6 74 97 21 38", email: "nathalie@keystonefilms.com" },
    ],
  },
  {
    id: "czechia",
    reelPoster: "/reels/czechia.jpg",
    country: "Czechia",
    city: "Prague",
    timeZone: "Europe/Prague",
    addressLines: ["Pechlatova 5 Praha", "15000, Czech Republic"],
    phone: "+420 776 473 339",
    reel: `${UPLOADS}/2024/09/CZECH-Final.mp4`,
    contacts: [
      {
        name: "Sungwoo (Cema) Kim",
        role: "Partner & Executive Producer",
        phone: "+420 776 463 339",
        email: "cema@keystonefilms.com",
      },
      // No email on the live site.
      { name: "Arina Kim", role: "Business Development Executive", phone: "+420 774 287 794" },
    ],
  },
  {
    id: "korea",
    reelPoster: "/reels/korea.jpg",
    country: "Korea",
    city: "Seoul",
    timeZone: "Asia/Seoul",
    addressLines: ["158 Dosan-daero, Suite #411", "Gangam-gu, Seoul 06040, South Korea"],
    reel: `${UPLOADS}/2026/06/Korea.mp4`,
    contacts: [
      {
        name: "Yoon-Seok Nam",
        role: "Executive Producer",
        phone: "+82 10 4129 1880",
        email: "namys@keystonefilms.com",
      },
      {
        name: "Pascal Siegel",
        role: "Executive Producer",
        phone: "+33 6 67 93 67 05",
        email: "pascal@keystonefilms.com",
      },
    ],
  },
  {
    id: "romania",
    reelPoster: "/reels/romania.jpg",
    country: "Romania",
    city: "Bucharest",
    timeZone: "Europe/Bucharest",
    addressLines: ["George Ionescu Gion Street, no 8A", "030653 Bucharest, Romania"],
    phone: "+40 746 114 423",
    reel: `${UPLOADS}/2024/09/ROMANIA-Final.mp4`,
    contacts: [
      {
        name: "Laura Dulea",
        role: "Partner & Executive Producer",
        phone: "+40 746 114 423",
        email: "laura@keystonefilms.ro",
      },
    ],
  },
];

// Homepage copy, verbatim.
export const siteCopy = {
  intro: [
    "We are world-wide multilingual production team, that consistently delivers inspiring projects that maintain the artistic vision of our partners.",
    "Based on more than 20 years of experience, Keystone Films works all around the world providing the quality crew and production management solutions.",
  ],
  contactHeading: "Global Reach, Local Touch",
  teamHeading: "Meet our team",
};

export const socials = {
  vimeo: "https://vimeo.com/keystonefilms",
  instagram: "https://www.instagram.com/keystonefilmsprod/",
  facebook: "https://www.facebook.com/keystonefilmsparis/",
  twitter: "https://twitter.com/keystonefilms",
};
