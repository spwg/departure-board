---
status: accepted
---

# One menu for page controls, and a header led by its title

Amends ADR-0007's shared header. A station's header held four buttons and a
row of line-colour dots, which left about 158px for the name on a phone. It was
set at 16px, smaller than the destinations it heads.

## Decision

- Every page has the same two controls: **Home** at the upper left and one
  **menu** at the upper right. Home stays out of the menu because it is how
  riders change stations. Home, which needs no such button, has only the menu.
- The menu holds what the page adds, then the app's pages: favorite, service
  status and Settings on a station; service status and Settings on a train;
  Settings and About data elsewhere.
- An undismissed disruption puts the red dot on the menu button, since the
  status link is out of sight. Planned advisories still never do.
- The title is 22px on phones and 24px on wider screens. Names over 22
  characters drop to 18px on phones so two lines fit the fixed header height.
- The rail line-colour dots are gone. Line names remain where they fit, and for
  screen readers. Subway route bullets stay: they name the trains.

## Consequences

- Favoriting and opening service status take two taps, and a board no longer
  shows at a glance whether it is a favorite.
- The menu is a disclosure of ordinary links and buttons, not an ARIA `menu`.
