# EJNHS CCS CRM

A plain HTML, CSS, and JavaScript call-center practice site for CCS students. There is no framework, npm install, build command, app server, account system, or database to set up.

## Put it on GitHub Pages

1. Extract the ZIP. Upload **its contents**, preserving the folders, to the root of a public GitHub repository. `index.html` must be at the top level, not inside another folder. Do not upload the ZIP itself as the website.
2. In **Settings → Pages**, select **Deploy from a branch**, then **main** and **/ (root)**. Save.
3. After deployment finishes, open **Visit site**. Send that HTTPS link to your classmates.

If you prefer keeping your existing `/docs` Pages setting, place the **same extracted contents inside `docs/`** instead. No paths need editing.

## Files you can edit

| File | Purpose |
| --- | --- |
| `index.html` | Entry page, stylesheet, and script loading order |
| `css/main.css` | The responsive interface, fonts, navigation, forms and call controls |
| `js/app.js` | Scenario data, screens, case notes and solo practice |
| `js/scenarios.js`, `js/settings.js` | Case library, saved selections, voice preferences and creator credits |
| `js/media-call.js` | PeerJS microphone calls with fallback to the room connection |
| `js/p2p.js` | PeerJS room discovery, room codes, WebRTC voice, chat, microphone controls and hang-up |
| `js/ringer.js` | Local double-ring sound on incoming calls, with a silence control |
| `js/storage.js` | Browser-local history reads and writes |
| `js/reset.js` | Confirmed deletion of EJNHS CCS CRM history only |
| `service-worker.js` | Caches the app shell for offline solo practice after a successful first visit |
| `manifest.json`, `icons/` | Home-screen name, colors and app icons |
| `assets/`, `vendor/`, `licenses/` | Local fonts, illustrations, headset photo, icons and the bundled PeerJS client |

The CSS and JavaScript are readable source files, not build artifacts. After editing JS or CSS, increment the matching `?v=` references in `index.html` and `service-worker.js` and the cache version in `service-worker.js`. This keeps offline copies consistent.

## Practice

In **Settings → Cases on your practice floor**, choose one of three cases for each of the six industries. Each choice is saved on this browser and updates the practice-floor card. Both solo practice and live rooms use the selected case.

Choose **Create room**, enter a practice name and keep the tab open. The scenario determines both seats:

| Scenario | Creator (caller) | Joiner (answers) |
| --- | --- | --- |
| Any inbound case | Customer | Agent |
| Any outbound case | Agent | Customer |

Share the six-character code or invitation. **Join with a code** selects the correct case and role, even if the joiner initially opened another desk. The customer can enter fictional contact details and a reason for calling. The joiner's device rings, and the agent always gets the CRM controls. Neither student needs an account. Old room codes from previous versions are not valid in this release.

On small screens, switch among **Call**, **Record**, and **Wrap-up**. Students without a partner can choose **Practice solo**. No sign-in is required. Use fictional information for training profiles. Accounts shown inside CRM cases are fictional customer records.

## Customer verification and teacher review

- The customer can enter a fictional name, callback, city/branch and request at room setup. Blank contact fields receive training defaults. The agent initially sees an unidentified caller, not their contact card.
- During the call, ask for a name and second detail. Open **Search accounts** (on a phone, in the **Record** pane). Search 25 training rows by name, callback ending or account ID; select one. The customer can reject a wrong row or explicitly confirm the matching one. Only then does the agent receive the full profile and unlock the case policy, account actions and timeline.
- Both people independently check the **record this call for teacher review** box at setup to allow automatic recording. If either leaves it unchecked, the call still works and only a local log is written. The badge shows whether this browser is actually recording. Mute still applies to its recorded microphone. **Partner volume** boosts only what the listener hears; start at 2× and reduce it if the speaker distorts. Headphones help prevent feedback.
- Use **End call** and wait for the save before closing either tab. In **Settings → Recordings & call log**, both participants can play, download for the teacher, or delete their own copy. A download is an audio file, not a link into another browser. The Delete confirmation removes the audio and log on that device only. Completed CRM wrap-up notes are separately managed under History.
- Keep the same site, browser and profile for later review. Incognito, a full disk, clearing site data or abruptly shutting down can prevent retention. Use consented fictional training calls only and follow the teacher’s retention rules.

## Local testing

Use your editor's static **Live Server** feature, or any ordinary local HTTP server. Open its `localhost` URL in a browser. Do not double-click `index.html` to test microphones or offline installation: these need HTTPS or localhost. For two different devices, use the published HTTPS site.

## Internet and privacy

The app runs entirely in the browser. Live rooms still need an internet connection to the external **PeerJS Cloud** signaling service so devices can find each other. Audio and messages travel over WebRTC. Consented audio recordings and connected-call logs stay on each participant’s device; there is no server-side recording library. The broker sees connection metadata. A restrictive network can block signaling or require a TURN relay. If you run your own PeerServer, set `window.RELAY_PEER_OPTIONS` before `js/p2p.js` loads. Do not embed private, permanent TURN credentials in a public repository.

Offline practice requires the app to have finished caching during an earlier online visit. A service worker does not enable offline calls. Completed case notes remain in localStorage on this browser. **History → Clear saved history** removes those notes, without touching another site's data. Active rooms and unsaved cases end when the tab closes.

## Different Wi-Fi or mobile data

Click **Test network** in room setup to check TURN reachability. See [NETWORK-SETUP.md](NETWORK-SETUP.md) for the instructor relay setup, troubleshooting, and a two-device acceptance test.

## Created by

Sid Anajao — backend development. Luiggie Placiente — UI design. Cley Urbano — planning and testing.
