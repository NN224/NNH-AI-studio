# Profile picker: the customer chooses which Google profiles to import

Status: ready-for-human (built 2026-11-13 by a feature-implementer agent: sync imports only chosen ids or a
single profile at an account's first sync, picker dialog + import action, unimported notice, onboarding to the picker;
migration 0068 not applied; verified by unit tests only).

## Problem

Connecting a Google account imports every profile in it. A plan with a cap (Free 1, Pro = paid
count) takes the first profiles Google returns; the customer cannot choose. An agency account
with dozens of profiles gets all of them.

## Rule

Nothing is imported unless the customer chose it, with one exception: an account whose Google
list holds exactly one profile, on a profile-owner that has room in the plan, imports it at
connect (a single-venue owner must not meet a picker).

## Behaviour

1. **Sync** (`sync-locations`): a full account sync updates the locations it already owns
   (ownership rules of `decideLocationOwnership` unchanged) and inserts a NEW location only when
   its Google id is in `event.data.importGoogleLocationIds`, or when the event carries
   `autoImportIfSingle: true` and Google returned exactly one location for the account. The
   plan cap and the not-live rules still apply inside the job. It records
   `google_accounts.last_sync_unimported_count`: locations Google returned that have no row for
   this profile after the run (owned by another profile = claim conflict is not "unimported").
2. **Connect**: the callback dispatches the account sync with `autoImportIfSingle: true`.
   Client-triggered syncs (`app/sync.all`, cron) never import.
3. **Listing for the picker**: one server-side function calls Google live for one connected
   account (same business account as the sync uses today: the first of `accounts.list`; location
   groups are a separate, later task) and returns every profile with: Google id, title, address,
   primary category, live flag, and a state: `available`, `imported` (already a location of
   this customer, under whichever of their accounts), `managed_elsewhere` (another NNH customer).
   Token loading and error mapping follow `lib/google/api-client.ts`; an expired or failing
   account returns a per-account error, not a failed page.
4. **Picker UI** (dialog on `/dashboard/locations`): one section per connected Google account
   (email shown LTR), rows with a checkbox, title, address, category and a small state badge.
   `imported` and `managed_elsewhere` rows are disabled. Not-live rows can be chosen (they become
   the inactive card decided on 2026-11-13) and never count toward the cap. A line states the
   room left in the plan ("You can add N more"); when the cap is reached further live rows are
   disabled and the existing upgrade / add-to-plan / contact path of `resolveAddLocationAction`
   is offered. Primary button imports the selection; a secondary action connects another Google
   account (existing OAuth start). After import the dialog closes, the page shows the existing
   "fetching" state and refreshes.
5. **Entry points**: (a) "Add location" on the locations page opens the picker when the customer
   has a connected account (it no longer sends them through Google OAuth again); (b) a notice per
   account with `last_sync_unimported_count > 0`: "N profiles in <email> are not imported" with a
   button that opens the picker; (c) `/dashboard/locations?pick=1` opens it on load; onboarding
   sends the customer there when their first sync finished with unimported profiles and nothing
   imported; (d) the empty state of the locations page offers it instead of auto-syncing when an
   account has unimported profiles.
6. **Import action**: validates ownership of each Google account, re-checks every chosen id
   against a fresh listing (state must be `available`), enforces the cap on live choices, removes
   chosen ids from `removed_locations`, then dispatches one `app/sync.account_locations` per
   account with `importGoogleLocationIds`.
7. **Restore of a removed location** (`restoreRemovedLocationAction`, `RemovedLocationsNotice`)
   keeps working: it must lead to an import of that id.
8. **Onboarding** completes when the account's first sync has finished, even with zero imported
   locations (today it waits for locations).

## Not in scope

Location groups / several Google business accounts per login; business type from categories;
the Gemini retry storm; per-account disconnect.

## Existing customers

Their imported locations keep syncing. Nothing is removed. Profiles they have not imported
(none today) would appear in the notice.
