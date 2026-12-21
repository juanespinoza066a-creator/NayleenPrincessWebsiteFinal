# Build 57 · Room garden, frames, and shared letters

Deploy the website files in this ZIP to the root of the GitHub **testing** branch first. Wait for the Vercel Preview to finish, then install Build 57 over the existing Palace Preview app. It uses the same signing key as Builds 53–56.

If not already set up in the Supabase project used by Testing, run:
- `database/palace-cloud-pages.sql` for garden, period dates, and cloud drafts.
- `database/palace-shared-notes.sql` for sent letters and drawings.

## Widget

The widget now has one visible action row above the five tabs. On Room it reads **Our Little Corner**, on Calendar it reads **Period tracker**, and on Notes it reads **Shared letters**. Tap that action to open its editor in the app. Expanded widget pages have the same shortcuts. If an existing launcher widget does not redraw, switch its tab once or remove and re-add that widget. The app and its saves can stay installed.

The tracker’s Calendar button and the letter editor’s Notes button now return to the corresponding native widget section. The corner’s Palace button returns to Room.

## Garden

Decor placement is removed. Photo frames remain, and every profile receives the same five free styles immediately. Select a frame slot and a style, then tap a photo in the scene to replace it. Existing frame selections survive. Saved collectible placements are cleared on the next garden save. Scenery still uses owned rooms.

## Letters

Write text and optionally open **Add a drawing**. Drafts save automatically when the cloud connects. **Send letter** sends the current text and drawing, using the draft’s stable identifier to avoid duplicate letters after a retry. The recipient uses **Refresh inbox**. Testing and Nayleen each have a separate exchange with Juan, and Juan selects the recipient.

The clients now handle HTML/non-JSON responses and route fallback without showing a raw JSON-parser error. A successful garden save no longer carries an old route-warning message. If no current endpoint is available, the UI reports that connection problem and retains the draft. Verify that the Preview app is using the new Testing deployment address.

The APK and server have been checked locally. The launcher widget still needs verification on a physical phone.
