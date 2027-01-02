---
status: accepted
---

# Keep search visible on Home, and never show an empty list

Amends ADR-0007, which collapsed search behind a magnifier. A rider looking up
a station for the next day, with no favorites and nothing within two miles, saw
one white card reading "No other stations within 2 miles", took it for the
search box and tapped it. The actual search was an icon they had not noticed.

## Decision

- A search box is always at the top of Home; the magnifier is removed.
- When location is known but no nearby station is left to list, **Recent**
  (without favorites) and **Closest to you** (three boards at any distance)
  replace Nearby. Otherwise Home is Favorites, then Nearby, as before.
- Opening search lists Recent, then every station, until something is typed.

## Considered and rejected

- **Search box with a plain "No stations within 2 miles" line.** It fixes the
  confusion but leaves the rider a page with nowhere to go.
- **Search box pinned to the bottom.** Easier to reach, but it stacks directly
  on Safari's own address bar.
