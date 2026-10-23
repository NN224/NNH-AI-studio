// One loop per venue, so restaurants, cafés, salons and night clubs each see themselves.
export const VENUES = [
  { key: "restaurant", rating: 4.6, count: 1284, header: "from-[#3b1a0a] via-[#24120a]", thumb: "from-orange-600 via-red-700" },
  { key: "cafe", rating: 4.8, count: 412, header: "from-[#2e2116] via-[#1d1610]", thumb: "from-amber-700 via-stone-700" },
  { key: "salon", rating: 4.9, count: 236, header: "from-[#3a1a2a] via-[#24121b]", thumb: "from-rose-500 via-pink-800" },
  { key: "nightclub", rating: 4.5, count: 867, header: "from-[#1d1340] via-[#130d29]", thumb: "from-violet-600 via-indigo-800" },
] as const;
