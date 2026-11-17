// scripts/demo-data/venues.ts
// The demo account's five fictional venues, in the order the seed creates them.
import { lumiere } from "./lumiere";
import { morningRitual } from "./morning-ritual";
import { oliveEmber } from "./olive-ember";
import { pulse } from "./pulse";
import type { VenueFixture } from "./types";
import { velora } from "./velora";

export const DEMO_VENUES: readonly VenueFixture[] = [
  velora,
  oliveEmber,
  morningRitual,
  lumiere,
  pulse,
];
