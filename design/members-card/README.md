# Members card

A reference card design, rebuilt from a screenshot. Not yet used in the app.

## Planned use

The chart (smooth line, gradient area fading to white, point marker, value pill, month labels) is for the **money graph on the dashboard**: the `money` tile.

## Files

- `members-card.css`, `members-card.html`: the card as HTML and CSS. The chart is the inline SVG `.mc-chart` plus `.mc-marker` and `.mc-months`.
- `members-card.psd`, `members-card.png`, `members-card-transparent.png`: the PhotoCraft design the CSS was matched to.
- `build.py`: rebuilds the PSD and both PNGs. It holds every measurement.
