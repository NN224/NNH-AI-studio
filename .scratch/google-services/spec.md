# Google services (and maybe menus) in NNH AI Studio

Status: needs-triage

Owner asked on 2026-10-21 to record this and build it later. Today NNH AI Studio has
**nothing** for services: no read, no display, no edit, no write (checked: no `serviceItems`
anywhere in `app/`, `lib/`, `components/`).

The owner's desktop app `/Users/nabel/Projects/NNH` (Swift) already reads, writes and AI-writes
services, and learned several things the hard way on live profiles. Reuse its findings,
not its code. Key files there:
- `App/Services/Google/GoogleServicesReader.swift`
- `App/Sections/BusinessProfiles/ServiceUpload/*`
- `docs/adr/0004-one-write-services-behind-a-fresh-read-and-a-diff.md`
- `docs/business-profiles/07-google-read-and-write-paths.md`

## Google API facts (verified in the NNH app against live profiles)

- **Read**: Business Information v1 `locations.get` with `readMask=serviceItems,categories,metadata`.
- **Write**: v1 `locations.patch` with `updateMask=serviceItems`. This **replaces the whole list**;
  Google does not support updating one service. A stale or partial list deletes live services.
- **Predefined services for a category**: `categories:batchGet?names=gcid:...&view=FULL&languageCode=en`.
  Only `view=FULL` returns `serviceTypes`.
- **v1 field names only.** `ServiceItem` = `price`, `structuredServiceItem {serviceTypeId, description}`,
  `freeFormServiceItem {category, label {displayName, description, languageCode}}`.
  - There is **no `isOffered`** and **no `categoryId`** in v1. Those are v4 names.
  - The NNH app's first real upload was rejected (HTTP 400) for using them.
- **Length limits**: free-form label ≤ 140 (Google's recommendation), description ≤ 250. Structured
  description has a hard limit of 300. Enforce 140 / 250 for both kinds, because one over-long item
  fails the whole write. Drop an over-long AI name; never truncate it.
- **Google omits `serviceItems` when the list is empty.** A missing field means "none" only if we
  never saw services there before; otherwise treat the read as untrustworthy.
- **`metadata.canModifyServiceList` is information, not a verdict.**
  - Owner wrote services via the API to Cavalli and Club One while Google's UI showed no services
    control, and it worked; the control appeared afterwards.
  - So the flag should not block the write. Show it, and let the owner confirm.

## Safety rules for the write (from NNH ADR 0004, adapted to a SaaS)

1. Read Google **fresh** right before preparing, and again right before sending. Never build the
   list from our stored copy.
2. Keep each Google item's **raw JSON** and send it back unchanged, overlaying only what the user
   edited. This preserves fields we don't model, such as `price` and `languageCode`.
3. Show a diff before sending: added / changed / **removed (first, loudest, by name)**.
4. Refuse if Google's list changed between approval and send (fingerprint the list).
   Also refuse an empty final list.
5. Log the attempt before sending, so an interrupted write can be reconciled, not repeated.
6. After the PATCH, **read back** and report one of three outcomes: verified, accepted-but-differs,
   or not-yet-confirmed. Store what the readback says, not what we sent.

## AI writing services (NNH prompt rules worth keeping)

- Write only from the business's own evidence:
  - its category and description;
  - the services it already lists;
  - its posts and customer reviews;
  - its search terms.
  Never infer a service from the business name alone, or because "venues like it usually offer it".
- Up to ~6 services per run. Skip any service already listed. Write fewer if the evidence is thin.
- Where a service matches one of Google's predefined types, use Google's exact wording
  (it becomes a structured item). Otherwise it is free-form.
- Search terms decide what a service is **called**, never that it **exists**. Location lookups
  ("near me", hours) are not services. Repeat a phrase at most 3 times and a word at most 4.
- No prices, phone numbers, discounts, dates, guarantees or opening hours in descriptions.
- The owner's preference in NNH (2026-10-10): the full business name exactly twice per description.
  Confirm this still holds before reusing it.

## Proposed scope in NNH AI Studio

1. A "Services" section in the Profile tab:
   - shows Google's current list;
   - suggests the predefined services for the venue's category;
   - lets the user add custom services with a name, description and optional price;
   - saves through the safe write above.
2. AI-written service descriptions in the venue's tone, Arabic or English.
3. An Audit check for "No services on the profile", with a fix button.
4. An assistant tool that proposes services and waits for approval.
   It must go through the same diff and safe write.

## Open questions

- Menus: restaurants and lounges show a **Menu** on Google (`foodMenus`, Business Profile v4).
  The NNH app does not handle menus at all. Include them, or keep them separate?
- Which predefined services Google offers for "Night club". Check on the XlO test account first.
- Plan limits: is this free for all plans, or is AI service writing Pro-only?

## Comments
- 2026-10-22: no content change. This line exists so a fresh commit reaches main and triggers a Railway build (the live site was still on an older build).
