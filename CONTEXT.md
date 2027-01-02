# Departure Board

This context presents time-sensitive public-transit departure information for a rider at or transferring through a station.

## Language

**Station**:
A transit system's own named boarding location or station complex. Stations belonging to different systems remain distinct even when they occupy the same place or support a transfer between them.
_Avoid_: Universal station, merged station

**Transfer option**:
A permitted origin-to-target link between two provider-owned station boards. It describes navigation availability, not a guaranteed or recommended catchable connection.
_Avoid_: Connection recommendation, itinerary

**System chip**:
The NJT or Subway label shown in the combined station picker. Color may reinforce the label but never replaces its text.
_Avoid_: Color-only system indicator, per-row board label

**Departure board**:
A live, station-centred view of upcoming departures for one transit system and their operational status. Rail and subway departures remain separate boards even when they share a station; a departure board is not a trip planner.
_Avoid_: Combined operations list, journey planner, route planner

**Rail departure board**:
A departure board for NJ TRANSIT rail service at one rail station, serving a rider who is targeting one particular train.
_Avoid_: Subway board, combined board

**Subway departure board**:
A departure board for NYC Subway service at one subway station or station complex, serving a rider who takes whichever train comes next.
_Avoid_: Rail board, combined board

**Destination**:
A transit system's own rider-facing label for where a train is headed, kept consistent with its station signs and train displays. When a live Subway trip cannot be joined reliably to its published headsign, the official name of its final remaining stop is the destination; destinations are never normalized into shared cross-system labels.
_Avoid_: App-defined direction, universal destination

**Direction group**:
A simultaneously visible subway-board section labeled with MTA's own station-direction wayfinding, with departures ordered chronologically inside it. Complex members merge only when their published labels match, falling back to provider-native destinations rather than cardinal wording. It stands in for the platform a rider has not yet chosen, so it exists only on subway boards; rail boards list every departure in one chronological sequence, as the station's own board does.
_Avoid_: Inferred direction, shared cross-system direction, rail direction group

**Next stop**:
The first stop a subway departure makes after the board's station. A departure with no later stop is not a departure, so every departure has one. It is not shown on board rows, where riders could not tell it from the train's live position; a rider reads it on the train's remaining route instead.
_Avoid_: Following station, upcoming stops, skipped stops

**Remaining route**:
The upcoming stops for one exact train, beginning at its current or next stop and ending at its live destination. Passed stops and their times are not part of the remaining route.
_Avoid_: Trip history, full timetable

**Train position**:
Where an NJ TRANSIT train departing New York Penn is right now, as its signal circuit from the vehicle feed. It is not shown to riders; it is what a predicted track is made from.
_Avoid_: Early track, posted track

**Position history**:
The last 90 days' record of which signal circuit each New York Penn train stood on, inside the station, while its posted track was known.
_Avoid_: Schedule history

**Predicted track**:
The track a New York Penn train's current signal circuit has most often led to in position history, shown before NJ TRANSIT posts one if it is at least 70% likely: grey, captioned with how likely it is, turning into the posted track in place once posted.
_Avoid_: Guess, early track, on platform

**Posted track**:
The track NJ TRANSIT has announced for a departure, shown on every rail board as a soft green chip.
_Avoid_: Predicted track

**Board log**:
The timestamped record of what the New York Penn board showed each train — predicted and posted tracks, times and status — kept 90 days so predicted tracks can be scored against posted ones.
_Avoid_: Analytics, prediction history

**Service banner**:
A contextual board warning linking to an official alert from the board's transit system that affects the current station or one of its routes or lines. It includes active disruptions and planned service advisories.
_Avoid_: Alert feed, global announcement

**Service-alert source**:
The transit system's official alert feed, read through a briefly cached server-side adapter. Rail uses NJ TRANSIT Rail Advisories and Subway uses MTA service alerts; each service banner links to its original notice when one is available.
_Avoid_: Scraped alert page, third-party alert feed

**Service advisory**:
A future or ongoing service change announced by a transit system that affects a station or one of its routes or lines. It is distinct from an active disruption and is presented with lower-severity styling.
_Avoid_: Disruption, delay

**Station service-status page**:
A rail station's own page listing every official notice relevant to it, active disruptions before planned advisories. Notices never appear on the rail departure board itself, where trains come first; the header's menu links to this page, and the menu button carries a dot only while an undismissed active disruption stands.
_Avoid_: Board accordion, alert stack above departures

**Active disruption**:
A current service interruption relevant to the board, as distinct from a planned advisory. Providers mark currency, not consequence, so a disruption earns only a dot on the header's menu button, a count beside its service-status link, and first place on that page, never space above the departures.
_Avoid_: Service advisory, planned work, severe alert

**Train-page service status**:
The official notices relevant to a train's line only, on a page of their own reached from the train page's menu, in the same form as a station service-status page. Station-specific notices appear only on their station's status page, and nothing appears above the remaining route.
_Avoid_: Unrelated station notices, all station alerts

**Dismissed service banner**:
A locally hidden, exact official alert. The dismissal ends when its transit system removes or materially changes that alert and never suppresses unrelated alerts.
_Avoid_: Muted line, dismissed station

**Freshness warning**:
A non-dismissible banner stating that shown realtime departure data is no longer live and how long ago the most recent live response arrived. It clears after the next successful live response.
_Avoid_: Offline notice, data alert

**Station picker**:
The home-page selection screen for both rail and subway departure boards. It opens without redirecting and lists the boards a rider most likely wants: saved favorites, then nearby stations. When location is known but no nearby station is left to list, recent stations and the three closest at any distance take the place of Nearby, so the list is never empty. A search box is always at the top; focusing it replaces these lists with recent stations and the full directory, busiest boards first, which each keystroke narrows to the best matches: whole-word matches before word-start, inside-word and typo-tolerant ones, and larger stations first among equals.
_Avoid_: Default station, launch redirect

**Nearby stations**:
Provider-qualified board choices whose published coordinates are within two miles of the rider's current location, ordered closest first. Home lists the closest five, with the rest behind "Show more", and a favorite that is nearby stays under Favorites with its distance. Home automatically looks up location when the browser allows it or the rider previously opted in. The opt-in is remembered locally without an app expiry; browser denial clears it. Other riders see a grayed-out section with one button that asks. Positions may be reused from the browser cache for at most five minutes. Riders can hide the section in Settings.
_Avoid_: Closest station only, merged station

**Recent stations**:
The five most recently opened system-specific station-board choices, kept in one list and ordered newest first. Reopening a board moves it to the front; the history is recorded locally. It appears when search is opened, and on Home, without favorites, when no nearby station is left to list.
_Avoid_: Default station, favorite stations

**Favorite stations**:
The rider's locally saved system-specific station-board choices, kept together for quick access from the station picker.
_Avoid_: Recent stations, default stations

**Station-picker provenance label**:
The visible badge explaining why a board choice appears in the combined picker list: “fav” for a saved favorite and “nearby” for geolocation. Nearby choices also show their distance.
_Avoid_: Unlabelled suggestions, recommended station

### Navigation language

**Breadcrumb trail**:
An ordered sequence of links to parent pages, ending at the current page. It shows the rider's location in the board hierarchy; it is not a list of arbitrary categories.
_Avoid_: Category path, navigation menu

**Transfer links**:
Visible links from an exact train's stop to other station boards. They open peer destinations directly, not nested breadcrumb levels.
_Avoid_: System switcher, breadcrumb segment

**Navigation drawer**:
An edge-opening panel containing top-level destinations, with the board temporarily unavailable behind it while the panel is open on a phone.
_Avoid_: Popover, context menu

**Popover**:
A small temporary panel anchored to a control, used for short contextual choices rather than the app's page hierarchy.
_Avoid_: Navigation drawer, breadcrumb trail
