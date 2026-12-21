# Build 58 · Faster pages and in-widget views

Deploy the website patch to the **testing** branch and wait for Vercel Preview to finish. Install the APK over your current Palace Preview app. It uses the same app ID and signing key as Builds 53–57.

Keep using the Testing website address while signed in. Juan can now use the Palace switcher too. Sign into Juan, choose **Switch Palace → Other Palace**, and select the same Testing deployment. The Testing inbox is separate from Nayleen’s inbox.

## Loading and saving

Garden frame/scenery changes appear immediately while the cloud save runs. A failed save restores the last cloud-confirmed corner and displays the error. Pages reuse a profile-scoped 30-second session cache when reopened, and framed photos use cached thumbnails. The cloud remains the source of saved garden/period/draft data. Local copies improve loading and offline viewing.

## Actual widget display

The Room tab’s **Our Little Corner**, Calendar’s **Period tracker**, and Notes’ **Shared letters** switch to a native view within the home-screen widget. These controls stay in the widget. The selected view has **Back**, **Refresh**, and **Edit/Write/Decorate** actions. Letters have previous/next controls.

The widget shows a period calendar, next-start estimate, garden scene with framed photos, or received text/drawings. **Refresh** reads the selected profile on the currently selected Palace site. **Enter dates**, **Write**, and **Decorate** explicitly open the larger app editor for entering text, drawing, or arranging the scene. The app publishes saved data back to the widget. Period dates and letters are visible on the home screen when you choose those views.

First-time photo refresh may need a connection to download the three framed pictures. Subsequent displays use cached images. No additional periodic polling is introduced for these views.

The original cloud-page and shared-note SQL tables are still required. If you already installed them, no new SQL is required.

## Tree

The fixed start date is August 2, 2026. Week 1 is a seed, weeks 2–4 a sprout, weeks 5–14 a sapling, weeks 15–40 a budding tree, and week 41 onward a blossom tree. The canopy scales gradually with each week. Sapling, budding, and mature views reuse the painted tree sprite at different sizes and tints.

Web regression tests and compiled Android package verification were run. The launcher display still needs checking on a physical phone.
