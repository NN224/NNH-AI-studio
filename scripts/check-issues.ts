import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function check() {
  // Expired tokens
  const { data: expired } = await supabase
    .from("google_accounts")
    .select("id, email, status, token_expires_at")
    .lt("token_expires_at", new Date().toISOString());

  console.log("=== EXPIRED GOOGLE TOKENS ===");
  (expired || []).forEach((acc) => {
    console.log("Email:", acc.email);
    console.log("Status:", acc.status);
    console.log("Expired:", acc.token_expires_at);
    console.log("---");
  });

  // All accounts
  const { data: allAccounts } = await supabase
    .from("google_accounts")
    .select("id, email");

  // Accounts with locations
  const { data: locsData } = await supabase.from("locations").select("account_id");

  const accountIdsWithLocs = new Set((locsData || []).map((l) => l.account_id));
  const empty = (allAccounts || []).filter((a) => !accountIdsWithLocs.has(a.id));

  console.log("");
  console.log("=== EMPTY ACCOUNTS (no locations) ===");
  empty.forEach((acc) => console.log("Email:", acc.email));

  // Locations without Brand DNA
  const { data: allLocs } = await supabase
    .from("locations")
    .select("id, location_name");

  const { data: dnaData } = await supabase.from("business_dna").select("location_id");

  const dnaLocationIds = new Set((dnaData || []).map((d) => d.location_id));
  const noDna = (allLocs || []).filter((l) => !dnaLocationIds.has(l.id));

  console.log("");
  console.log("=== LOCATIONS WITHOUT BRAND DNA ===");
  noDna.forEach((loc) => console.log("Location:", loc.location_name, "| ID:", loc.id));

  // Location without reviews
  const { data: reviewLocs } = await supabase.from("reviews").select("location_id");

  const reviewLocationIds = new Set((reviewLocs || []).map((r) => r.location_id));
  const noReviews = (allLocs || []).filter((l) => !reviewLocationIds.has(l.id));

  console.log("");
  console.log("=== LOCATIONS WITHOUT REVIEWS ===");
  noReviews.forEach((loc) => console.log("Location:", loc.location_name));

  // Reviews without embeddings count
  const { count: noEmbeddingCount } = await supabase
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .is("embedding", null);

  console.log("");
  console.log("=== REVIEWS WITHOUT EMBEDDINGS ===");
  console.log("Count:", noEmbeddingCount);

  // KB without embeddings
  const { count: kbNoEmbeddingCount } = await supabase
    .from("knowledge_base")
    .select("id", { count: "exact", head: true })
    .is("embedding", null);

  console.log("");
  console.log("=== KB WITHOUT EMBEDDINGS ===");
  console.log("Count:", kbNoEmbeddingCount);
}

check().then(() => process.exit(0));
