# Buez Christmas 2026 – store assets

Campaign and Christmas Yearly deal: **20 Dec 2026 – 20 Jan 2027**. Deal: **CHF 59 first year, then CHF 79/year**. All store images and copy use CHF.
English master; make localized copies for de-DE, de-CH, fr, it and es.

Updated 8 Dec 2026: new dates (were 7 Dec – 6 Jan), CHF on every price, Santa-hat app icon. iPhone and Play screenshots replaced with framed real device screenshots (`screenshots-preview.png` shows both sets).

## App Store (ships with the Christmas release; screenshots can only change with a new version)
| Folder / file | Size | Notes |
| --- | --- | --- |
| app-store/iphone-6.9/ | 1320 × 2868 | Upload 01–06 in order: welcome, post request, founder, home, Christmas Yearly, welcome to Premium. The background runs continuously across the set. |
| app-store/ipad-13/ | 2064 × 2752 | 01–06. Shows the phone UI in a device frame. |
| app-store/in-app-event/event-card-1920x1080.png | 1920 × 1080 | In-app event "Buez Christmas", 20 Dec – 20 Jan |
| app-store/in-app-event/event-detail-1080x1920.png | 1080 × 1920 | Event details page media |
| app-icon/ios-appstore-1024.png | 1024 × 1024 | Santa-hat icon, RGB, no alpha. Already in `ios/Buez/Images.xcassets/AppIcon.appiconset` — App Store Connect takes it from the build. |

## Google Play (listing assets can be changed any time; reviewed by Google)
| File | Size | Notes |
| --- | --- | --- |
| google-play/phone/01–06 | 1080 × 1920 | Same 6 screens and order as iPhone |
| google-play/feature-graphic-1024x500.png | 1024 × 500 | Unchanged (no dates or prices on it) |
| app-icon/google-play-512.png | 512 × 512 | Santa-hat icon. Upload in Play Console → Main store listing → App icon. |

The Android launcher icons ship inside the app build (`android/app/src/main/res/mipmap-*`), so there are no separate adaptive-icon files to upload.

## Store copy (English master, CHF)
| Field (limit) | Text | Chars |
| --- | --- | --- |
| App Store subtitle (30) | Local help for the holidays | 27 |
| Promotional text (170) | Christmas Yearly is here: your first year of Buez for CHF 59, then CHF 79/year. Get help with trees, lights, gifts and party cleanup from people nearby. Ends 20 January. | 169 |
| Play short description (80) | Local Christmas help: trees, lights, cleanup & more. CHF 59 first year to 20 Jan | 80 |
| In-app event name (30) | Buez Christmas | 14 |
| In-app event short description (50) | Holiday help nearby + Christmas Yearly deal | 43 |
| In-app event long description (120) | Get holiday help from people nearby and your first year of Buez Yearly for CHF 59 (then CHF 79/year). Until 20 January. | 119 |
| What's new | Buez is dressed for Christmas! Enjoy the festive look and get your first year of Buez Yearly for CHF 59 (then CHF 79/year) until 20 January. | 140 |

## Before uploading
- In-app event dates: App Store Connect limits an event's duration. 20 Dec 00:00 – 20 Jan 23:59 is 32 days; if Connect rejects it, end the event on 19 Jan (the deal itself still runs to 20 Jan).
- Check that the profiles shown (Lena Meier, Marco Rossi) are test accounts, not real users. Prices and the deal end date were edited to CHF / 20 Jan; the build they were taken on still showed $ and 6 Jan.
- The images show CHF to everyone. Users in the US and the EU are charged $59 / €59 in the app.

## January revert
After 20 Jan: restore the normal screenshots, icon and copy. The app icon files in the build are restored from git together with the other Christmas native files.
