# Palace Build 55
 
If cloud storage reports it has not been set up, run the included SQL in the Supabase project that the Testing site actually uses. Existing saves are preserved.

1. In the Supabase project used by Testing, run `database/palace-cloud-pages.sql`. If you have never installed Shared Notes, run `database/palace-shared-notes.sql` first.
2. Extract the website ZIP into the root of the GitHub **testing** branch. Commit and deploy the Preview. This patch also includes the earlier Build 53 feature files.
3. Install the Build 55 APK over **Nayleen’s Palace Preview** (Build 53 or 54). It uses the original Preview signing key. Use your Juan or Testing account to try it before merging.
4. In the Android widget, choose **Calendar** and then **Period tracker**, or **Notes** and then **Shared letters**. The private panel opens editing in the app. If the widget launcher holds an old rendering, tap one of its tabs so it redraws.

## Cloud saves

Garden scenery, collectible placements, and frame selections, period history and LH results, and unsent shared-letter drafts are now saved by Palace profile. Weekly photos remain served by the weekly-note website. For those three pages, an online sign-in is needed. Progress and companion features already had cloud sync, and their offline caches still work. Bundled music remains on the device.

If Build 53 Preview already has local entries, open that feature in Build 55 under the same Palace profile and site. Its first cloud save carries over the compatible existing local data. Shared letter drafts are migrated per inbox as you open them. If Build 52 is installed under the old app identity, its device-only records are still separate. Use Build 52 to check them or copy them over manually.

## Built-in safeguards

The cloud-page table is service-role-only. The API uses the verified Palace session for ownership and a revision check to protect against two devices overwriting each other. The home-screen widget shows navigation controls for the private pages, so no cycle dates or letters are displayed there.

The APK uses the existing Build 53 Preview ID and signer. Keep your previous private signing backup for future APKs.
