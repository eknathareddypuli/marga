# Real-device test list

The automated tests run in a desktop browser with touch emulation. They cannot feel a thumb, hear speech, or run on a slow phone. Run this list by hand before each release that touches the phone experience. About 20 minutes per device.

## Devices to cover

1. Low-end Android (2 GB RAM or less, Chrome)
2. Mid-range Android (Chrome, and Firefox if you can)
3. iPhone with Safari
4. The installed copy (Add to Home Screen) on at least one Android and one iPhone

Also try one small screen (320 px wide) and one tablet.

## On each device

First load
- Home loads in under 5 seconds on mobile data. Nothing jumps while loading.
- The visit pill shows at the top right and opens its panel. No sign-in prompt anywhere.
- Rotate to landscape and back. Nothing is cut off.

Learning
- Open a lesson. Text is readable without zooming. The bottom tab bar does not cover the last line.
- Pass a quiz. The "why the other options are wrong" part shows.
- Finish the last lesson of a skill. The completion card appears above the tab bar, can be closed with its X, and its links work.
- Swipe left and right on lesson text. It moves to the next or previous lesson. Swiping inside a code box or table must NOT change the lesson.
- Press Back after scrolling halfway down a page. You land where you were.

Notes and voice
- Select text in a lesson and save a highlight. Add a note. Reload. Both are still there.
- Play a voice lesson. Try the sleep timer (set 5 minutes if available) and confirm it stops. Lock the screen and check it behaves sensibly.

Looks
- Settings, Look: try Paper, Terminal, Midnight, then Standard. Text stays easy to read in bright sun and in a dark room.
- Turn on "reduce motion" in the phone settings. Page changes and the completion card should not animate.

Calendar, storage, transfer
- Download the reminder (.ics) from the dashboard and open it. It lands in the calendar app.
- Open the storage check on the progress page. Numbers look believable.
- Make a transfer code on one device, import it on another. Progress arrives.

Install and offline
- Install the app. Open it from the home screen. It opens full screen.
- Turn on airplane mode. Open a lesson you already visited. It loads. A lesson you never opened shows a clear message, not a blank page.
- Go online again and publish a new version. The "update available" banner shows and Reload applies it.

Accessibility
- Turn on the screen reader (TalkBack or VoiceOver). Walk through home, one lesson, one quiz. Buttons have names. The visit count is read out.
- Increase the system font size to the largest. Layout still works.

Daily items
- Open Today. The "Incident of the day" card shows and its drill starts.
- Check the next day that the incident changed.

## What to write down

Device and OS version, browser version, what you did, what you expected, what happened, and a screenshot. Anything that fails goes into the next round's list before new features.

## Added in round 73 (offline copy, search pages, new practice)

Do these on a real phone, once on mobile data and once on wifi. None of them could be tested in the build environment.

- First visit on mobile data: the home page opens, and the Install page shows "saving the rest" and then "ready". Note how long it took and how many megabytes were used.
- Turn on Data Saver, reload, and check that the rest is not saved by itself and that "Save everything for offline now" works.
- Airplane mode after "ready": open a lesson, a lab, a cheat sheet and a skill you never visited. Open a page you never saved and check that the offline page appears and that "Open MARGA" works.
- Install to the home screen (Android Chrome and iPhone Safari). Open the shortcuts. Check the update banner after a new release.
- Open a lesson link from a search result page (`/skills/<skill>/<lesson>/`), then use "Take the quiz and flashcards".
- Design review: tick boxes with a thumb, read the reasons, and check that nothing overflows at 360 px.
- Prove it: do three labs in one sitting on the phone keyboard and check the result page.
