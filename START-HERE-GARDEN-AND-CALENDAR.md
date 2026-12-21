# Our Little Corner and Calendar

Copy the files from this ZIP into the root of your Testing branch. It includes the previous Build 52 website patch, so it can be applied to the Testing snapshot you shared or over the Build 52 patch. Your weekly and Advent notes, images, music, and existing settings are preserved.

If you already ran `database/palace-shared-notes.sql` for Build 52, it is already set up. Otherwise, run that file in the Supabase project used by Testing before trying Shared Notes. Then deploy Testing and open the Preview site in your phone browser.

- **Our Little Corner** opens the garden. The tree uses August 2, 2026. Tap Espurr, water the tree, or use Scenery and Decor to change the scene. Tap a frame to choose a weekly photo, replace it, or empty it. A placed photo can reopen offline after the device caches it.
- **Calendar → Period tracker** lets you pick a calendar day, log a start or end, edit dates, or record a positive LH test. Four logged starts are needed for the first estimate. The tracker uses up to six recent start-to-start intervals. A possible ovulation window is a calendar estimate and cannot confirm ovulation. Period entries and LH results stay on the device, outside Palace cloud saves.
- **Weekly notes → Shared notes** uses the heading “Notes between Nayleen and Juan.” Testing uses its separate inbox with Juan. Juan’s **Second inbox** opens that exchange. Upload and refresh are still manual.

## Build 53 Preview APK

Install the separately supplied APK as Nayleen’s Palace Preview. It can sit alongside Build 52. Run first tests with your own profile and use the Testing site address from your Vercel Preview deployment. Keep the separate signing backup private and outside the repository.

When moving an established profile later, open Build 52 online, tap **Sync progress**, and check that the save succeeds. Sign into the same profile on Build 53 against the same site and verify that progress loads before using it as the daily app. Device-only cycle entries, garden settings, cached frames, and unsent drafts stay with Build 52. Keep Build 52 installed.
