# Block Weather

A weather widget for the iPhone and iPad Home Screen and Lock Screen, built with Claude's widget builder. It shows the Met Office forecast for where you are: the temperature, the sky in words, a flat weather shape, when rain starts or stops, the next six hours and the coming week.

## Files

- `widget.js` is the widget. It runs in the Claude app's widget runtime (JavaScriptCore, drawn by SwiftUI through WidgetKit), not in a browser or in Node.
- `widget.json` is its manifest: the name, the one host it may reach, its use of location and how often it refreshes.

## Data

The forecast comes from the Met Office's models through Open-Meteo's free endpoint (`models=ukmo_seamless`): the UKV 2 km model for the UK and Ireland over the first two days, and the global 10 km model out to seven days. Abroad you get the global model only. No API key is needed.

Credit: Met Office data via Open-Meteo. Check Open-Meteo's terms before any commercial use.

## Sizes

- Home Screen: small, medium, large and extra large (iOS 27), plus the wide extra large size on iPad
- Lock Screen: circular, rectangular and inline

## Customising

Everything you might want to change sits in the `THEME` object at the top of `widget.js`:

- `looks`: the ground, ink and shape colours for each kind of weather, by day and night, as light and dark pairs
- `words`: the condition names
- `design`, `heroWidth`, `heroWeight`: the typeface (standard, rounded or monospaced) and the big temperature's width and weight
- `motion`: the springs used when the picture changes

## Limits

- It fetches once per refresh, every 30 minutes. iOS decides when a refresh really happens, so expect 15 to 60 minutes.
- Animations play only when the picture changes (a new hour, a new forecast or a tap on refresh). WidgetKit draws still pictures and has no looping animation.
- The largest type the builder allows is 48 pt.
- The Met Office model may not return a chance of rain. The "Rain from" line then falls back to rainfall in millimetres (0.2 mm or more counts as wet).

## Privacy

- No accounts, keys, analytics or tracking.
- The only network host is `api.open-meteo.com`.
- Your location is used only to fetch the forecast, rounded to 2 decimal places (about 1 km) before it leaves the device, and no history of places is kept.
- The place name is marked private, so iOS hides it on a locked phone when Lock Screen widgets are turned off in Settings.

## Licence

The code is MIT licensed. See `LICENSE`.
