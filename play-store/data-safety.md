# Data safety answers (Play Console)

Match these to what the app actually does. If you add analytics or crash reporting, update
both the app and this file.

## Does your app collect or share any of the required user data types?
Yes — limited.

## Data types
1. **Personal info → Other info** — collected, not shared.
   The text of document regions you choose to edit or translate is sent to a model provider
   through the app's server so a reply can be generated. Purpose: app functionality. Not
   used for advertising. Not used to train models.
2. **Files and docs** — collected, not shared.
   A file is sent to the server only while you are reading or editing it, and is not
   retained afterwards. Edits stay in your browser storage.
3. **App activity → Other actions** — collected, not shared.
   Chat messages you send pass through the server to produce the reply.

## Not collected
Location, contacts, calendar, health, financial info, photos library scanning, device ids
for advertising, browsing history.

## Security practices
- Data is encrypted in transit (HTTPS only).
- Users can request deletion by emailing visahobe@gmail.com; local data is removed by
  clearing site data.
- No data is sold.

## Ads and tracking
No ads. No third-party advertising SDK. No cross-app tracking.
