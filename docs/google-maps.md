# Google Maps + Skia

Nearby uses real Google Maps on iOS, Android, and web. Google draws roads, parks,
water, labels, and attribution. A transparent Skia canvas draws the original
radar, animated dashed search circle, pulsing location, category markers, business
squares, selection outlines, and blurred area highlights. The custom Google style
keeps the original sage/cream/blue palette.

## Configure keys

1. Create a Google Cloud project with billing enabled.
2. Enable **Maps SDK for iOS**, **Maps SDK for Android**, and/or **Maps JavaScript
   API**, depending on the platforms you need. No Places, Geocoding, or Routes
   service is needed for this implementation.
3. Copy `.env.example` to `.env` and fill the corresponding values:

   ```dotenv
   GOOGLE_MAPS_IOS_API_KEY=your_ios_key
   GOOGLE_MAPS_ANDROID_API_KEY=your_android_key
   EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY=your_browser_key
   ```

4. Use separate restricted keys: iOS bundle ID, Android package plus signing
   certificate SHA-1, and browser HTTP referrers. For local web development allow
   your localhost origins, including the port. The web key is intentionally public.
5. The default native identifier is `com.pantryshare.app` on both platforms.
   Change `ios.bundleIdentifier` and `android.package` in `app.json` to your own
   identifiers before registering/releasing the app; `app.config.ts` respects them.

Keys are not included in source control. `app.config.ts` reads the native keys at
**build time** and passes them to the `react-native-maps` config plugin. Mobile API
keys are embedded in the native binary, so application restrictions are essential.
The runtime configuration flags indicate whether a key was supplied, not whether
Google has authorized it. An old binary needs a rebuild after native keys change.

## Run on a phone or simulator

Dependencies include `expo-dev-client`. No hand-edited native directories are needed.

### First install on a local iOS simulator

Expo SDK 58 requires **Xcode 26.4 or newer** for local builds. Xcode 26.2 fails
in `expo-modules-jsi` with `sending 'slot' risks causing data races`; use the cloud
build below if upgrading Xcode is not practical. `ios:build` checks the version
before attempting compilation.

If the Mac has compatible Xcode and CocoaPods installed, fill `GOOGLE_MAPS_IOS_API_KEY` in
the local `.env` first, stop any running Metro server with Ctrl+C, and run:

```sh
npm run ios:build
```

This runs `expo run:ios`: Expo generates the native project, compiles it, installs
`com.pantryshare.app` on the simulator, and starts Metro. The first native build
can take several minutes. Do not create or edit `ios/` by hand.

The script clears `CPLUS_INCLUDE_PATH` for this command only. A global setting
pointing to macOS Command Line Tools C++ headers causes those headers to mix with
the iPhone Simulator SDK (errors such as unknown `uint64_t` or unresolved
`std::intmax_t`). The build should use Xcode's target-specific header paths.

For later sessions with only JS/TS changes, use:

```sh
npx expo start --dev-client
# Then press i.
```

`No development build (com.pantryshare.app) ... is installed` means the first
install has not been completed on that simulator. `expo start` only serves JS;
it does not build or install the app. After changing native keys/configuration,
regenerate through `npx expo prebuild --platform ios`, then run `npm run ios:build`
again so the new key and Google Maps SDK configuration enter the binary.

### Cloud development builds

For cloud builds, log in/link your Expo project with EAS CLI, and configure the
same native key variables in your Expo project's **development environment**.
An ignored local `.env` is not automatically uploaded to EAS. Use Expo environment
variables so the keys are available during both config evaluation and cloud builds.
Then build:

```sh
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile development --platform ios
# Or use the simulator-specific iOS profile:
npx eas-cli@latest build --profile development-simulator --platform ios
```

For a simulator build, download and install the latest build with:

```sh
npx eas-cli@latest build:run --profile development-simulator --platform ios --latest
```

After installing the resulting build, run:

```sh
npx expo start --dev-client
```

An iOS physical-device build requires your Apple signing credentials. Expo Go on
iOS does not provide the app's configured Google Maps native SDK; Nearby shows an
explanation and keeps the pickup list usable. Android development builds should
also be tested with their own restricted key and signing certificate. Native
Google authorization failures can appear as blank tiles: check SDK activation,
key restrictions, signing SHA-1, and billing in the Google console/device logs.

## Run on web

```sh
npx expo start --web
```

Restart Metro after changing `EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY`. Production web
bundles embed its value, so rebuild when it changes. Web uses the Maps JavaScript
API, never imports the native map module, and supports mouse dragging, zoom
controls, and cooperative touch gestures. Missing keys, script/network failures,
and authentication failures show a recoverable state with the pickup list below.

Web is exported as a client-rendered single-page app. `index.js` selects the
platform bootstrap: `bootstrap.web.js` initializes CanvasKit **before** Expo Router
evaluates screens that import Skia, while `bootstrap.js` loads Router directly on
native. This file-level separation also keeps WASM/Node imports out of unminified
iOS/Android development bundles. `npm install`
copies the installed CanvasKit WASM into `public/` through the postinstall script;
it is generated and ignored by Git. If needed, rerun `node scripts/setup-skia-web.cjs`.
Configure web hosting to serve `index.html` for routes such as `/nearby` and
`/listing/l-01`, while serving `canvaskit.wasm` as a static WASM file. Server-side
rendering is disabled because the existing Skia screens require a browser runtime.

## Behavior and data boundaries

- The initial search origin is Ann Arbor/Kerrytown, explicitly labeled as a browsing
  location. Only a successfully acquired device location gets the blue user dot.
- “Use my location” asks for foreground permission. A previous permission grant
  is reused on entry. No background tracking or GPS history is collected. Denial,
  disabled services, or a 15-second GPS timeout leave browsing usable.
- “Recenter” returns the camera to the search origin. Changing the radius fits the
  search circle. Panning explores the map; it does **not** silently change the
  search origin or nearby distance results.
- Distance is computed from coordinates using the Haversine formula, in miles.
  Filtering uses full precision; display rounds to one decimal place. Distances
  are to approximate pickup areas, not walking/driving routes.
- Food listings are still fictional/local. Their `publicCoordinate` values are
  example positions in real Ann Arbor neighborhoods, not verified food availability.
  New listings from Share use the selected neighborhood center. The current app
  has no backend, real donor database, private address storage, or address release API.
- The map receives only `publicCoordinate`. A production backend should derive
  privacy-safe area coordinates before sending listings to clients, store exact
  addresses separately, and authorize address access only after confirmation.
  Drawing a blur over precise coordinates is not an access-control mechanism.
- Overlapping markers can be cycled with repeated taps. Every pickup is also
  selectable in the accessible list. Out-of-range markers fade; the list and count
  reflect the selected search radius.
- Rotation and pitch are disabled to keep the transparent Mercator overlay aligned
  with the map. Map bounds drive marker and circle positions during pan/zoom. No
  per-marker native projection requests or network calls run during gestures.
- Skia animation pauses when the tab loses focus or the app backgrounds, and
  respects reduced motion. The bottom attribution strip is left free of Skia.

## Verification

### Round-trip pickup navigation

Nearby includes a **Pickup trip** planner. Enter a home address (including city),
latitude/longitude, or explicitly choose **Use my location as home**. Add pickups
from the map preview or the nearby list, then choose Drive, Walk, or Bike.
The trip starts at home, visits pickups in the displayed order, and returns home.
Use the arrows to reorder or remove stops. Upcoming pending/confirmed reservations
can be added in one action; canceled/completed reservations are excluded.

**Navigate round trip** opens Google Maps through an HTTPS Maps URL, using the
native app when the operating system supports it and the website otherwise.
On web it opens a separate tab, retaining the planner for subsequent sections.
Google calculates actual road routes and travel times there. This implementation
does not draw a road route inside PantryShare or run an embedded navigation SDK.
It requires no additional native module, Routes API key, or backend service.
If the current device location is away from the specified origin, Google may open
a route preview rather than immediately starting turn-by-turn directions.

Maps URLs allow three waypoints in mobile browsers. Longer trips are divided into
numbered sections with at most three waypoints each, retaining all pickups and
the final home destination. Open sections in order; a section's endpoint becomes
the next one's start. Opening a section does not automatically mark it complete.

If home is a coordinate, **Suggest stop order** offers a nearest-neighbor/2-opt
suggestion using straight-line distances. This is not a traffic-aware or
guaranteed-fastest road-route optimization. Address-only homes retain manual visit
order because the app does not geocode addresses. Review pickup windows yourself.

Home and trip selection are held in memory for this session, persist between app
screens, and can be erased with **Clear home & trip**. They are not saved to a
backend or disk. They are passed to Google only when navigation is opened.
Current fictional listings have approximate public area coordinates only, so
navigation targets those areas. Exact donor addresses still require a future
authorized backend; the planner does not treat these example points as private
addresses. No home location is included in the public pickup map.

Reference: [Google Maps URLs directions and waypoints](https://developers.google.com/maps/documentation/urls/guide).

### Checks

```sh
npx expo lint
npx tsc --noEmit
npm run test:map
npm run test:trip
npx expo export --platform web
npx expo export --platform ios --platform android
```

The geometry tests cover distance, pan/zoom alignment, radius fitting, marker hit
testing, invalid coordinates, poles, and date-line wrapping. Google tile loading
and native GPS must also be verified with configured keys and a real development
build. Suggested device checks: permission granted/denied, GPS unavailable, moving
the map, changing each radius, selecting overlapping markers, recentering, and
backgrounding/reopening Nearby. Set an Ann Arbor simulator location to see sample
pickups in range; use “Ann Arbor” if your device is elsewhere.

References: [Expo SDK 58 maps](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/),
[Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/),
[Google Maps JavaScript loader](https://developers.google.com/maps/documentation/javascript/load-maps-js-api).
