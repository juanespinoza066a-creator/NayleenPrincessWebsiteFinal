# Build 56 · Garden cloud saves and owned inventory

Apply this patch at the root of the GitHub **testing** branch. It was prepared against the Testing export with commit `3fd4a437dc2e1d4bb526f1d0f68f2a4d67c4e401`.

1. If the Testing Supabase project has not yet received the personal page table, run `database/palace-cloud-pages.sql`. It is safe to run again and keeps existing rows.
2. Commit the patch to Testing and wait for its Vercel Preview deployment to finish. Open the app against that deployment's address.
3. Install Build 56 over Build 55 Preview using the separate APK. Tap **Our Little Corner** and use Scenery or Decor.

The garden reads the same owned rooms and collectibles as the Room. It also recognizes recent awards on the same device if they are pending sync. The Decor picker includes a search box and a count. The garden can show a temporary preview while the cloud is unreachable. Only a successful save persists changes.

The cloud client tries the personal-pages API and can use the companion API as a backup. If both routes still report that the cloud update is missing, verify the URL used by the app points to the new Testing deployment. A message about cloud storage setup means the SQL table is missing or inaccessible in that deployment's Supabase project.
