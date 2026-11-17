// scripts/demo-data/names.ts
// Fictional reviewer names typical of Dubai's mix, first name and initial only.

const ARAB_LATIN_COUNT = 20; // the first 20 names below are Arab names

const LATIN_FIRST = [
  // Arab
  "Ahmed",
  "Mohammed",
  "Omar",
  "Khalid",
  "Fatima",
  "Mariam",
  "Noura",
  "Hessa",
  "Sultan",
  "Rashid",
  "Layla",
  "Yousef",
  "Hamdan",
  "Aisha",
  "Salma",
  "Faisal",
  "Reem",
  "Abdullah",
  "Hind",
  "Tariq",
  // South Asian
  "Priya",
  "Rahul",
  "Arjun",
  "Ananya",
  "Imran",
  "Sana",
  "Vikram",
  "Neha",
  "Faraz",
  "Ayesha",
  "Rohan",
  "Divya",
  "Bilal",
  "Zainab",
  "Karthik",
  "Meera",
  // Filipino
  "Maricel",
  "Joyce",
  "Mark",
  "Jericho",
  "Kristine",
  "Paolo",
  "Angelica",
  "Rhea",
  "Jun",
  "Carla",
  "Bea",
  "Nico",
  // European and others
  "Sophie",
  "James",
  "Elena",
  "Lukas",
  "Chloe",
  "Marco",
  "Hannah",
  "Oliver",
  "Isabella",
  "Pierre",
  "Anna",
  "Tom",
  "Katarzyna",
  "Daniel",
  "Freya",
  "Mateo",
] as const;

const ARABIC_FIRST = [
  "أحمد",
  "محمد",
  "فاطمة",
  "مريم",
  "خالد",
  "نورة",
  "سلطان",
  "عائشة",
  "يوسف",
  "ريم",
  "عبدالله",
  "حصة",
  "سارة",
  "راشد",
  "هند",
  "منصور",
  "شيخة",
  "علي",
] as const;

const LATIN_INITIALS = "ABDEFHJKMNPRSTW";
const ARABIC_INITIALS = ["م", "ع", "س", "ك", "ح", "ر", "ش", "ب"] as const;

/**
 * A reviewer name. An Arabic review comes from an Arab name, written in Arabic script
 * when `arabicScript` is set; an English review from anyone in the mix.
 */
export function reviewerName(
  pick: () => number,
  arabicReview: boolean,
  arabicScript: boolean,
): string {
  if (arabicReview && arabicScript) {
    const first = ARABIC_FIRST[Math.floor(pick() * ARABIC_FIRST.length)];
    const initial =
      ARABIC_INITIALS[Math.floor(pick() * ARABIC_INITIALS.length)];
    return `${first} ${initial}.`;
  }
  const pool = arabicReview ? ARAB_LATIN_COUNT : LATIN_FIRST.length;
  const first = LATIN_FIRST[Math.floor(pick() * pool)];
  const initial = LATIN_INITIALS[Math.floor(pick() * LATIN_INITIALS.length)];
  return `${first} ${initial}.`;
}
