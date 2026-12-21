# Palace Build 52 · Our little corner

Apply this patch to the root of your Testing branch. The Main and Testing exports you supplied contain the same files. The patch leaves your weekly letters, images, music, Advent notes, and existing settings in place.

1. Run `database/palace-shared-notes.sql` once in the Supabase project used by Testing and Main. If they use separate databases, apply it to Testing first and Main when you release. The migration creates a new table. Existing game saves are separate.
2. Copy the patch files to the repository root, commit to `testing`, and wait for the Preview deployment to finish.
3. Install Build 52 over the previous APK. Select Other Palace while signed in as Testing to test there first. Exercise both shared inboxes and resolve any new GitHub conflicts before merging to Main.
4. Keep all phones on Build 52 before using Clicky Keys or balances above the previous cap. Older builds have the old squishy catalog and counter rules.

## Weekly notes with more than one photo

Put the files in `server/weekly-images/`. For a week in `server/weekly-notes.json`, use either the existing `"image": "one.jpg"` or an ordered list:

```json
"images": ["first.jpg", {"file": "second.png", "alt": "Our evening together"}]
```

A week can show up to 16 photos. When `images` is present, it takes precedence over the older `image` field. Notes still follow your existing publication schedule. For newly published content, push the website change. No new APK is needed for future photo uploads.

## Our little corner

Enter your relationship start date to grow the tree from that day. Decorations, the local memory caption, and selected frame slots are saved to that profile on the current device. The framed images load from already-published weekly notes and need internet access. Cycle history also stays on the device and is independent of cloud progress and shared notes.

Juan can choose Nayleen’s inbox or Testing’s inbox. She sees only her exchange with Juan, and Testing sees only its separate exchange. Select **Upload note** to send the text and drawing. Recipients use **Refresh inbox** to read the latest 12 notes in their exchange. There is no background inbox request. Drafts save locally as you type and draw.
