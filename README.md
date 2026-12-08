![screenshot](./victron-webapp-screenshot-marine2.png?raw=true)

# Venus OS hosted web app

The "app" is a single page application that communicates to the rest of Venus OS via MQTT over websockets.
It uses React with ES6 for the UI layer and also includes a wrapper service for the MQTT interface.

Its primary purpose is to be a simple to use and nice looking UI for a Victron system on
marine Multi Functional Displays, such as the ones from Garmin, Simrad and others. This
removes the need for a Victron panel at the helm: less clutter on the dashboard.

The secondary purpose is to help OEMs, boat builders and motorhome builders for example,
make their own custom UI.

## 0. Contents

Chapters in this readme:

1. Functionality.
2. Development
3. Testing
4. Making a release
5. Device error logging
6. Device debugging

## 1. Functionality

### 1.1 Documentation per Box

`Boxes` are the various designed visualisation: there are a Battery box, a Generator box, a Tanks box, and so forth.

How certain devices are visualised/rendered on HTML5, ie. in to what box(es), and what topics are used for what parameter, and more is documented in three places:

- [TOPICS.md](https://github.com/victronenergy/venus-html5-app/blob/master/TOPICS.md)
- [wiki/Translating system components into the HTML5 app](https://github.com/victronenergy/venus-html5-app/wiki/Translating-system-components-into-the-HTML5-app)
- [wiki/Dashboard overview](https://github.com/victronenergy/venus-html5-app/wiki/Dashboard-overview)

### 1.2 Handling disconnects

When devices are disconnected from the GX Device, see [this issue](https://github.com/victronenergy/venus-html5-app/issues/49)
for what happens on the D-Bus.

On MQTT, this is translated into sending an empty message on the subs which depend on the lost service. Depending on the element we show either -- for the value (in the case of numeric values) or another default state for the component (like disconnected for the active source).

## 2. Development

### 2.1 Initial setup

If it's the first time you run the app:

- make sure to have `node` & `npm` installed on your machine
- run `npm install` in the root folder

### 2.2 Setting white label

This repository contains several white-label apps. To work with a specific app, set the correct `APP` environment variable in the `.env.local` file. For example, to build the `Marine2` app, use:

```
REACT_APP_WHITELABEL=Marine2
```

You can find the list of available apps in the `.env.local.example` file.

### 2.3 Run app locally

To run the app locally for development, run:

`npm run start`

And then open the app in the browser at `http://localhost:8000`.

This will start the webpack dev server, which will recompile the app on code changes and hot reload the UI.

Note that the app will attempt to connect to MQTT broker served via the same port as the app and path `/websocket-mqtt`, and that will eventually fail.

You will need to change the `host`, `port`, and `path` (defaults to `/websocket-mqtt`) query parameters to connect to a different Venus websocket MQTT host.

To connect to a Venus device with `VENUS_DEVICE_IP` running firmware >= 3.50 use the following URL:

`http://localhost:8000?host=<VENUS_DEVICE_IP>&port=80`

To connect to Venus device with `VENUS_DEVICE_IP` running firmware < 3.50, or to a `venus-docker` simulation, use the following URL:

`http://localhost:8000/app?host=VENUS_DEVICE_IP&port=9001&path=%02%03`

Note: the `port` needs to be overriden to connect directly to `flashmq` provided websocket port.

Note: the `path` URL parameter requires special sequence `%02%03` in order to properly override the default `/websocket-mqtt` path and specify an empty string.

This way you can run the local app against any Venus device that is reachable via your network.

### 2.4 Using Demo mode on Venus device

Every Venus device also has a Demo mode, which allows you to get useful data if you only have the Venus device available, without requiring various Victron devices to be connected to the Venus device. To enable it, navigate to the `Venus Remote Console` -> `Settings` -> `General`.

### 2.5 Running the app with no Venus device available

Use [venus-docker](https://github.com/victronenergy/venus-docker) in demo mode.

You can run multiple `venus-docker` simulations by executing: `echo {a..z} | xargs -n1 ./run.sh -s`. Each container running a simulation will expose MQTT on
an increasing port number starting from `9001`.

### 2.6 Metrics available

- Identify the D-bus channel that you want to read [from here](https://github.com/victronenergy/venus/wiki/dbus)
- Create a component using MqttSubscriptions or MqttTopicWildcard and pass the topic as the wrapper topic. See examples in other components

### 2.7 Deploying to a device during development

#### 2.7.1 Get the device ip

In order to deploy you need to know the target device's IP. It can be connected to by ethernet, LAN or the device's own WLAN.
Instructions on how to find the IPs can be found [here](https://www.victronenergy.com/media/pg/Venus_GX/en/accessing-the-gx-device.html)
for the Venus GX device.

The default device's IP address is `172.24.24.1`

#### 2.7.2 Run deploy script

In the project main folder run `./bin/deploy.sh --build <ip>` where ip is the target device's IP. The script also accepts an additional
`--user|-u` param that defines the user for the deployment connection. This defaults to `root`. You will also need a password to connect to the device. To set the password, navigate to the `Venus Remote Console` -> `Settings` -> `General -> Set root password`.

The deploy script also bundles the app if `--build` or `-b` . Note that the script assumes that it's run from the root folder of the application.

#### 2.7.3 Deploying on multiple devices

To deploy the app on multiple devices, use `./bin/deploy-multiple.sh` script. This script uses a list of WiFi access points defined in `network.csv` file.

#### 2.7.4 Deploying using a USB stick

Since Venus OS 2.80, placing the build of the app in `/data/www/app` allows for serving a different version of the app than the one bundled with Venus OS at `/var/www/venus/app`. When the `/data/www/app` is present, it'll be server at `venus.local/app` and the original application at `venus.local/default/app`.

By creating an archive named `venus-data.zip` that contains the build files from the `dist` inside an `www/app/` folder will ensure that the `/data/www/app` folder will be created and the content of the archived extracted when the GX device is rebooted.

The content of the `/data` partition is persistent across firmware updates.

To create the archive, run `./bin/pack.sh` from the root folder of the application. This will create a `venus-data.zip` file. Place this file on a USB stick and insert it into the GX device, then reboot the device.

### 2.8 Translations

#### 2.8.1 Syncronizing the translations files with the POEditor Project

[POEditor](https://poeditor.com/) is used as localization management platform for this project. In order to sync the translations using the scripts from the `poeditor` folder, an API key has to be placed in the `.env.local` according to the `.env.local.example` file.

#### 2.8.2 Pushing the local translation files to POEditor

```
npm run poeditor:push
```

Running the command will trigger the following actions:

1. Add the terms of the main language file (default: en)
1. Add new languges to the POEditor project if they are available locally but missing in POEditor
1. Add the local translations for all the languages
1. Mark translations as fuzzy if there are changes in the translation of the main language

Note that without the `-f` flag the push is **append-only**: new terms are added and existing translations are updated, but terms that were removed from the local `en.json` stay in POEditor. To prune them as well, run:

```
npm run poeditor:push -- -f
```

Running the command with the `-f` flag will delete the terms from POEditor that are not present in the local file.
Please use with caution. If wrong data is sent, existing terms and their translations might be irreversibly lost.
Note the `--` separator, without it npm swallows the flag and a plain append-only push is executed.

#### 2.8.3 Pulling the POEditor translations locally

```
npm run poeditor:pull
```

The pull overwrites the local language files with the POEditor state. Any term that was added locally but not yet pushed will be lost, so always push before pulling.

## 3. Testing

### 3.1 Venus OS Release test plan

In the Venus OS release test plan there is a tab containing all tests.

### 3.2 Enzyme

Most components have Enzyme unit tests. Run all of these tests with `npm run test:unit`

### 3.3 Cypress

Cypress is used to run integration tests on the compiled ui to make sure it opens and operated correctly in different
display sizes. To run cypress you need to run the live server and an instance of venus docker in the Venus GX demo mode (z):

(in html5 app repo): `npm run start`

(in venus docker repo): `./run.sh -s z`

Then you can run the cypress UI interactively with `npm run cy:open`.

To run the ui tests in CI-style use `npm run test:e2e`

### 3.4 Simulating/Debugging MFD UI locally

MFDs ship web browsers based on `AppleWebKit/537` or `AppleWebKit/601`.

Partially Simulating the MFD web browser can be achieved by running any browser using the same engine.

Google Chrome 49 runs `AppleWebKit/537`, so contains all the same CSS/JS limitations, and can be use to simulate/debug CSS issues faster.

## 4. Making a release

Whenever a new tag is created, GitHub Actions will build the app, archive the built files and upload them as `venus-html5-app-<TAG_NAME>.tar.gz` to the Github Release associated with the tag.
The app can then be downloaded from `https://github.com/victronenergy/venus-html5-app/releases/download/<TAG_NAME>/venus-html5-app-<TAG_NAME>.tar.gz`.
The build script expects the tags to follow semantic versioning (e.g. `1.2.3`, `1.2`, etc.) and will not trigger for tags that don't follow this convention (e.g. `v1.0`, `test`).

To include the HTML5 app in the next Venus OS version:

1. Increment the version number in `package.json`. Create and push a commit.
2. Create & push a tag for the version (do not use `v` in the version name, just the number).
3. Edit the generated release, add the changelog, change title (see previous releases) and set checkbox "Set as pre-release" to true.
4. Update the [todo](https://github.com/victronenergy/venus-private/wiki/todo) page for the build.

You should add a note under `Done - waiting for recipe / venus maintainer`, containing the tag name and the changes included:

```md
html5-app - <tag name>
<message>
```

For example:

```md
html5-app - 0.2 \
  * Reworked the UI
```

If you need any changes to the how the app is included inside Venus, please specify in the TODO file as well what changes need to be made to the recipe.
All Venus recipes are found [here](https://github.com/victronenergy/meta-victronenergy/tree/master/meta-ve-software/recipes-ve).
A sample recipe for the HTML5 app is [here](https://github.com/victronenergy/meta-victronenergy/tree/master/meta-ve-software/recipes-ve)

## 5. Device error logging

When the app is hosted from a Venus device, there is no convenient way to see the errors in the js console.
To make troubleshooting easier the app can send the error messages through websocket port 7890 to the device.
To enable this debugging mode, setup https://github.com/vi/websocat on your Venus device, uncomment the debug code in `index.html`, and deploy to the device.

## 6. Device debugging

By adding `debug=true` to the query params you can enable some convenience features for debugging on actual devices:

- "Reload page" button - refreshes the page
- "Browser info" button - links to page containing basic information about the browser in which the app is running
- A debug log element, which redirects all console messages to a visible element in the ui

To enable this this debugging mode on a MFD device, uncommend the debug code in `index.html`, override the `debug=true` check, and deploy to the device.

### 6.1 Memory probe

How much memory an MFD browser will actually hand to WebAssembly decides whether
gui-v2 can run on it, and if so how large `INITIAL_MEMORY` may be. gui-v2 carries
the same probe in its own shell, but that only answers the question on an MFD
where gui-v2 loads at all — which excludes most of them. The probe needs nothing
from Qt or from the 40MB module, only `WebAssembly.Memory`, `ArrayBuffer` and
`setTimeout`, so it lives here instead and reaches every device.

It sits in `public/index.html` next to the diagnostic console, as plain ES5 for
the same reason: an MFD browser that cannot parse the script loses the console
with it. The Furuno results below show that is not hypothetical — that engine
has neither `async`/`await` nor optional chaining.

**Running it.** Victron logo → Diagnostics → *Show Diagnostic Console* →
**Clear**, then drag *Resize* until about 14 lines fit, because the report is 12
lines and the console only keeps 100 entries. Then:

- **Measure** — about 20s, 11 lines. Allocates and releases one block at a time
  and holds nothing, so it is safe to run on a customer's device.
- **Stress test** — enabled only after a Measure, and armed by tapping twice.
  Two steps, in this order: the commit staircase *writes* to a growing block,
  one byte per 4096 (the OS page, not the 64KB wasm page), in 32MB steps; then
  `cumulative 16MB blocks` accumulates reservations without releasing them.
  Together these are the only way to tell real memory from reserved address
  space. The order matters — see the Simrad results — because whichever runs
  first leaves memory the engine has to reclaim before the other can measure
  anything, and the staircase both leaves less behind and needs more precision.
  **This can take the device down — on the Garmin it rebooted the whole
  plotter**, so every step is logged before it is attempted and nothing here
  runs without arming.

`?memprobe=1` runs the measurement automatically 3s after load. That exists for a
device where the bundle has stopped parsing; nothing runs on a bare load.

**Reading it.** The four allocation shapes are not equivalent on a 32-bit engine.
gui-v2 declares a 4GB maximum (Qt's `QT_WASM_MAXIMUM_MEMORY` default), and if
that shape allocated less than the others, the declared maximum would be a
problem in its own right. It does not — see the Raymarine figures. `cumulative
16MB blocks` is the total reached by many allocations rather than one, so
comparing it against the single-allocation ceiling says whether the device is
short of memory or short of *contiguous* address space.

#### Measured results

Collected 2026-12-08, app 3.8.2, over HTTP from each device's own GX.

| MFD | Engine | wasm | Largest `WebAssembly.Memory` | Largest `ArrayBuffer` | Cumulative | Grown from 50MB | Committed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Raymarine AXIOM 12 | Chrome 106 (Android 6.0.1, rk3288) | yes | **299.9 MB** | 297.9 MB | 864 – 912 MB | 258.3 MB | **288 MB, no failure** |
| Furuno TZT12F | Chrome 53 / Crosswalk 23 (Android 4.4.3) | **no** | n/a | **256.0 – 584.0 MB** | 560 – 592 MB | n/a | **256 MB, no failure** |
| Simrad NSS12 evo3 | Chrome 69 (QtWebEngine 5.12.9, armv7l) | yes | **1024.0 MB** (engine cap) | 513.8 – 832.0 MB | 1840 – 1856 MB | 446.4 MB | **480 MB, 512 refused** |
| Garmin GPSMAP A12 | WPE, AppleWebKit/601, Version/8.0 | **no** | n/a | **560.0 – 640.4 MB** | rebooted the plotter | n/a | rebooted the plotter |

Except where the last column says otherwise, these figures are reserved rather
than committed; see the caveats below.

**Ranges are separate runs of the same device, not a tolerance.** The Raymarine
returned byte-identical figures on all three attempts. Nothing else did: the
Furuno's single-allocation ceiling ranged over more than a factor of two
(584.0, 544.0, then 256.0 MB) and the Simrad's over 318 MB. The wasm figures are
the stable ones — the Simrad's `1024.0 MB` and `446.4 MB` came back identical
every time — so it is the `ArrayBuffer` allocator that wanders. Take any single
reading from those three as approximate, and the *committed* figure as the one
that means something.

**Why the two destructive steps are ordered commit-first.** They used to run the
other way round, and on the Simrad that made the commit figure unobtainable: its
cumulative step reserves ~1850 MB, and QtWebEngine 5.12.9 had not given that
memory back 12 seconds later — a 3s settle plus three 3s retries all refused
32 MB, on a device that had just been holding 1856 MB. Waiting longer is not the
fix; running the staircase first is, because it releases each block before
taking the next and so ends holding nothing. With that order the same device
committed 480 MB on the next attempt.

Six things to take from this:

1. **The declared maximum costs nothing.** On both engines that have wasm, all
   three `WebAssembly.Memory` shapes — no maximum, maximum 4GB, maximum =
   initial — returned the same figure to the last page. Lowering
   `QT_WASM_MAXIMUM_MEMORY` is not a fix.
2. **Reserved memory is real memory on all three devices that could be tested.**
   Each committed every byte of a block growing to 288 MB (Raymarine), 256 MB
   (Furuno) and 480 MB (Simrad), with every step's checksum equalling its page
   count — so every byte read back as written. The lazy-mapping caveat below is
   therefore not doing any work on these devices; their reserve figures can be
   read as memory they actually have. Only the Simrad reached a genuine stopping
   point rather than running out of ceiling to test against: its 512 MB step was
   refused outright, having reserved 524.8 MB a minute earlier, which is this
   device's usual drift rather than a commit-specific limit.

   The per-step timings differ in a way worth noting. The Raymarine and Simrad
   both flatten out (410–478ms and 409–514ms across their upper ranges) — they
   are not straining. The Furuno climbs steeply over its much shorter span (231,
   537, 903, 1052ms), so although it never failed, it is visibly working harder
   as it approaches its ceiling. That is the soft limit the raw numbers hide.
3. **Running inside this app does not lower the ceiling.** The Raymarine
   reported 299.9 MB here and 299.9 MB from gui-v2's own shell on an otherwise
   empty page, and 258.3 MB grown in both. The Simrad had been sitting on the
   same page for 15 hours and still reached its cap. So the numbers from the
   MFDs that cannot run gui-v2 can be read directly, with no correction.
4. **Each device is limited by something different.**
   - The **Raymarine** reaches 864 MB cumulatively but only 299.9 MB in one
     block, so it is short of *contiguous address space*, not memory — and a
     wasm heap has to be one block. This is the device gui-v2 actually runs on,
     and it is why `INITIAL_MEMORY` had to come down to 128 MB. (The 864 MB is
     reserve-only; the stress test committed up to 288 MB, which is as far as
     its ceiling allowed it to go.)
   - The **Furuno** reaches 560–592 MB cumulatively, and on its best run got
     584 MB in a single block — the same number either way, so it is simply out
     of memory at around 580 MB rather than short of contiguous space. Its
     single-block figure is also the least repeatable here, falling to 256 MB
     on a later run while the cumulative figure stayed at 592 MB. Contiguity is
     what degrades as the page ages; the total does not.
   - The **Simrad** returns exactly 1024.0 MB / 16384 pages for every wasm
     shape. That is too round to be a device limit: it is V8's own historical
     1 GB cap on wasm memory, which Chromium 69 still had. It is not short of
     memory either — it accumulated 1840 MB and committed 480 MB for real — so
     like the Raymarine it is contiguity-limited, at a ceiling around 520 MB
     that is both much higher and less stable than the Raymarine's.
   - The **Garmin** got 560.0 MB in one block and then rebooted the plotter
     rather than reporting a cumulative figure at all, see below.
5. **Memory is not what blocks gui-v2 on the Simrad.** `WASM Memory (50MB)` is
   absent from its missing-feature list, i.e. that check passes. It is refused
   for missing i64 and bulk memory, and would have had memory to spare. The
   Raymarine is therefore the only one of the four where memory is the binding
   constraint — and it is the only one where gui-v2 runs.
6. **The Garmin does not fail an allocation — the plotter reboots.** Not a
   renderer crash, not the browser closing: a full device restart. The other
   three engines raise a catchable `RangeError: Array buffer allocation failed`
   at their limit. **Reproduced twice**, on two separate days and two builds:
   first during the `cumulative 16MB blocks` step while it was still part of
   **Measure**, and again as soon as the **Stress test** was armed and run,
   which begins with that same step.

   This is worth treating as more than a probe result. The allocations involved
   are ordinary `new ArrayBuffer(16 * 1024 * 1024)` calls from a page the MFD
   loaded over HTTP from the GX on the boat's own network — no exotic API, no
   WebAssembly on this device at all. Any page the plotter can be pointed at can
   therefore restart a navigation display. It should be reported to Garmin, and
   it is the reason the accumulating step was moved out of **Measure** and
   behind the armed **Stress test**: a diagnostic that reboots the helm must not
   be one tap away.

   Its **Measure** does now complete on this device, which is the point of
   having moved that step; only the stress test is off limits here.

#### Raw output

Raymarine AXIOM 12, LightHouse, `Chrome/106.0.5249.225`, webgl2 Mali-T760:

```
[MemProbe] start; UA Mozilla/5.0 (Linux; Android 6.0.1; rk3288 Build/MXC89K; wv) AppleWebKit/537.36 (KHTML, lik
[MemProbe] page 3.8.2 Marine2 12/8/2026.1118 uptime 95s url /app/
[MemProbe] env wasm=yes memory=yes grow=yes deviceMemory=- cores=4
[MemProbe] env viewport 1280x800 screen 1280x800 dpr 1 jsHeap 68.9/527.4 MB
[MemProbe] notes gui-v2 supported yes; missing nothing; webgl webgl2
[MemProbe] no declared maximum    299.9 MB (4799 pages)
[MemProbe] maximum 4GB (gui-v2)   299.9 MB (4799 pages)
[MemProbe] maximum = initial      299.9 MB (4799 pages)
[MemProbe] plain ArrayBuffer      297.9 MB (4767 pages)  (reserve only)
[MemProbe] grown from 50MB        258.3 MB (4133 pages) RangeError: WebAssembly.Memory.grow(): Unable to grow instance memory
[MemProbe] done; 104 attempts, sink 11260.0 MB (JS heap 68.9/527.4 MB)
```

This device returned exactly these figures on three separate runs across three
builds. An earlier one, before the accumulating step was moved out of
**Measure**, produced the same numbers plus `cumulative 16MB blocks 54 blocks =
864.0 MB`, and a `sink` of 12124.0 MB — exactly 864.0 MB more than the run
above, which is the whole of the step that moved.

Its stress test:

```
[MemProbe] stress start; this can take the device down, and has rebooted a Garmin
[MemProbe] cumulative 16MB blocks 57 blocks = 912.0 MB (reserve only) RangeError: Array buffer allocation failed
[MemProbe] commit cap 297 MB, step 32 MB, one byte every 4096 B (JS heap 17.4/527.4 MB)
[MemProbe] commit 32 MB ok (8192 pages, 80 ms, cksum 8192) (JS heap 17.4/527.4 MB)
[MemProbe] commit 64 MB ok (16384 pages, 221 ms, cksum 16384) (JS heap 17.4/527.4 MB)
[MemProbe] commit 96 MB ok (24576 pages, 239 ms, cksum 24576) (JS heap 17.4/527.4 MB)
[MemProbe] commit 128 MB ok (32768 pages, 322 ms, cksum 32768) (JS heap 17.4/527.4 MB)
[MemProbe] commit 160 MB ok (40960 pages, 410 ms, cksum 40960) (JS heap 17.4/527.4 MB)
[MemProbe] commit 192 MB ok (49152 pages, 442 ms, cksum 49152) (JS heap 17.4/527.4 MB)
[MemProbe] commit 224 MB ok (57344 pages, 427 ms, cksum 57344) (JS heap 17.4/527.4 MB)
[MemProbe] commit 256 MB ok (65536 pages, 423 ms, cksum 65536) (JS heap 17.4/527.4 MB)
[MemProbe] commit 288 MB ok (73728 pages, 478 ms, cksum 73728) (JS heap 17.4/527.4 MB)
[MemProbe] commit reached the cap at 297 MB without failing
[MemProbe] stress done
```

(`commit attempting ...` lines omitted; there is one before every result. This
run still had the cumulative step first — it is the one device where that order
caused no trouble.) Note that the JS heap never moves: committed `ArrayBuffer`
pages are not counted there, which is why `performance.memory` is useless for
watching this.

Furuno TZT12F, `Chrome/53.0.2785.143 Crosswalk/23.53.589.4 ... BillFish`, webgl
Vivante GC2000:

```
[MemProbe] start; UA Mozilla/5.0 (Linux; Android 4.4.3; NAVNET-CCIMX6SBC-MX6DQ Build/dak-4.4.3) AppleWebKit/537
[MemProbe] page 3.8.2 Marine2 12/8/2026.1118 uptime 59s url /app/
[MemProbe] env wasm=no memory=no grow=no deviceMemory=- cores=4
[MemProbe] env viewport 1280x800 screen 1280x800 dpr 1 jsHeap 45.2/560.8 MB
[MemProbe] notes gui-v2 supported no; missing WASM BigInt (i64), WASM Bulk Memory, WASM Sign Extensions, WASM Memory (50MB), async/await, BigInt, bigint literal, nullish coalescing, nullish coalescing assignment, logical OR assignment, logical AND assignment, optional chaining, FinalizationRegistry; webgl webgl
[MemProbe] no declared maximum    n/a (no WebAssembly)
[MemProbe] maximum 4GB (gui-v2)   n/a (no WebAssembly)
[MemProbe] maximum = initial      n/a (no WebAssembly)
[MemProbe] plain ArrayBuffer      544.0 MB (8704 pages)  (reserve only)
[MemProbe] grown from 50MB        n/a (no WebAssembly)
[MemProbe] done; 28 attempts, sink 1567.9 MB (JS heap 45.2/560.8 MB)
```

A later run reported only `256.0 MB (4096 pages)` for the same line, with the
rest unchanged. Its stress test, from that run:

```
[MemProbe] stress start; this can take the device down, and has rebooted a Garmin
[MemProbe] cumulative 16MB blocks 37 blocks = 592.0 MB (reserve only) RangeError: Array buffer allocation failed
[MemProbe] commit cap 256 MB, step 32 MB, one byte every 4096 B (JS heap 33.5/560.8 MB)
[MemProbe] commit 32 MB ok (8192 pages, 91 ms, cksum 8192) (JS heap 33.5/560.8 MB)
[MemProbe] commit 64 MB ok (16384 pages, 232 ms, cksum 16384) (JS heap 33.5/560.8 MB)
[MemProbe] commit 96 MB ok (24576 pages, 248 ms, cksum 24576) (JS heap 33.5/560.8 MB)
[MemProbe] commit 128 MB ok (32768 pages, 338 ms, cksum 32768) (JS heap 33.5/560.8 MB)
[MemProbe] commit 160 MB ok (40960 pages, 231 ms, cksum 40960) (JS heap 33.5/560.8 MB)
[MemProbe] commit 192 MB ok (49152 pages, 537 ms, cksum 49152) (JS heap 33.5/560.8 MB)
[MemProbe] commit 224 MB ok (57344 pages, 903 ms, cksum 57344) (JS heap 33.5/560.8 MB)
[MemProbe] commit 256 MB ok (65536 pages, 1052 ms, cksum 65536) (JS heap 33.5/560.8 MB)
[MemProbe] commit reached the cap at 256 MB without failing
[MemProbe] stress done
```

An earlier attempt on this device, before the settle delay was added, reported
`commit 32 MB could not even be reserved` right after the cumulative step had
released 560 MB. A device that had just handed out 560 MB cannot really be
unable to find 32 MB; it had not released those blocks yet. That is the artefact
the settle-and-retry fixed here, and the commit-before-cumulative reordering
fixed on the Simrad.

The Furuno has no `WebAssembly` object at all, so the three memory shapes cannot
be measured there and the plain `ArrayBuffer` is the only number available. Its
missing-feature list is also the argument for keeping this probe in ES5: a
script using `async`/`await` or optional chaining would be a parse error on that
engine, and would take the diagnostic console down with it.

Simrad NSS12 evo3, NOS, `QtWebEngine/5.12.9 Chrome/69.0.3497.128`, webgl Vivante
GC2000. Launched by the MFD with its own query parameters, and the page had been
open for 15 hours:

```
[MemProbe] start; UA Mozilla/5.0 (X11; Linux armv7l) AppleWebKit/537.36 (KHTML, like Gecko) QtWebEngine/5.12.9
[MemProbe] page 3.8.2 Marine2 12/8/2026.1118 uptime 149s url /app/?mfd_name=NSS12%20evo3&mfd_model_detail=NSS12%20evo3&lang=en&mode=day&brand=Simrad
[MemProbe] env wasm=yes memory=yes grow=yes deviceMemory=- cores=2
[MemProbe] env viewport 1280x780 screen 1280x800 dpr 1 jsHeap 0.0/0.0 MB
[MemProbe] notes gui-v2 supported no; missing WASM BigInt (i64), WASM Bulk Memory, nullish coalescing, nullish coalescing assignment, logical OR assignment, logical AND assignment, optional chaining, FinalizationRegistry; webgl webgl
[MemProbe] no declared maximum    1024.0 MB (16384 pages)
[MemProbe] maximum 4GB (gui-v2)   1024.0 MB (16384 pages)
[MemProbe] maximum = initial      1024.0 MB (16384 pages)
[MemProbe] plain ArrayBuffer      524.8 MB (8396 pages)  (reserve only)
[MemProbe] grown from 50MB        446.4 MB (7143 pages) RangeError: WebAssembly.Memory.grow(): Unable to grow instance memory.
[MemProbe] done; 118 attempts, sink 9261.0 MB (JS heap 0.0/0.0 MB)
```

Its stress test, on the commit-first build. This is the only device whose
staircase found a real stopping point instead of running into the cap:

```
[MemProbe] stress start; this can take the device down, and has rebooted a Garmin
[MemProbe] commit cap 524 MB, step 32 MB, one byte every 4096 B (JS heap 0.0/0.0 MB)
[MemProbe] commit 32 MB ok (8192 pages, 75 ms, cksum 8192) (JS heap 0.0/0.0 MB)
[MemProbe] commit 64 MB ok (16384 pages, 141 ms, cksum 16384) (JS heap 0.0/0.0 MB)
[MemProbe] commit 96 MB ok (24576 pages, 206 ms, cksum 24576) (JS heap 0.0/0.0 MB)
[MemProbe] commit 128 MB ok (32768 pages, 228 ms, cksum 32768) (JS heap 0.0/0.0 MB)
[MemProbe] commit 160 MB ok (40960 pages, 462 ms, cksum 40960) (JS heap 0.0/0.0 MB)
[MemProbe] commit 192 MB ok (49152 pages, 502 ms, cksum 49152) (JS heap 0.0/0.0 MB)
[MemProbe] commit 224 MB ok (57344 pages, 409 ms, cksum 57344) (JS heap 0.0/0.0 MB)
[MemProbe] commit 256 MB ok (65536 pages, 413 ms, cksum 65536) (JS heap 0.0/0.0 MB)
[MemProbe] commit 288 MB ok (73728 pages, 464 ms, cksum 73728) (JS heap 0.0/0.0 MB)
[MemProbe] commit 320 MB ok (81920 pages, 511 ms, cksum 81920) (JS heap 0.0/0.0 MB)
[MemProbe] commit 352 MB ok (90112 pages, 470 ms, cksum 90112) (JS heap 0.0/0.0 MB)
[MemProbe] commit 384 MB ok (98304 pages, 513 ms, cksum 98304) (JS heap 0.0/0.0 MB)
[MemProbe] commit 416 MB ok (106496 pages, 467 ms, cksum 106496) (JS heap 0.0/0.0 MB)
[MemProbe] commit 448 MB ok (114688 pages, 514 ms, cksum 114688) (JS heap 0.0/0.0 MB)
[MemProbe] commit 480 MB ok (122880 pages, 626 ms, cksum 122880) (JS heap 0.0/0.0 MB)
[MemProbe] commit attempting 512 MB ...
[MemProbe] commit 512 MB could not even be reserved: RangeError: Array buffer allocation failed
[MemProbe] cumulative 16MB blocks 115 blocks = 1840.0 MB (reserve only) RangeError: Array buffer allocation failed
[MemProbe] stress done
```

The four `plain ArrayBuffer` readings taken from this device were 513.8, 832.0,
519.4 and 524.8 MB — three clustered within 11 MB and one outlier — while every
wasm figure was identical on all four runs. `performance.memory` exists on
QtWebEngine 5.12.9 but reports zeros, so the `jsHeap 0.0/0.0 MB` above carries
no information.

Garmin GPSMAP A12, WPE, `AppleWebKit/601.1 Version/8.0`, webgl PowerVR SGX 544MP.
Its **Measure** now completes, because the accumulating step is no longer part
of it:

```
[MemProbe] start; UA Mozilla/5.0 (Linux; x86_64 GNU/Linux) AppleWebKit/601.1 (KHTML, like Gecko) Version/8.0 Sa
[MemProbe] page 3.8.2 Marine2 12/8/2026.1118 uptime 48s url /app/
[MemProbe] env wasm=no memory=no grow=no deviceMemory=- cores=2
[MemProbe] env viewport 1280x723 screen 1024x640 dpr 1 jsHeap -
[MemProbe] notes gui-v2 supported no; missing WASM BigInt (i64), WASM Bulk Memory, WASM Sign Extensions, WASM Memory (50MB), BigInt, bigint literal, nullish coalescing, nullish coalescing assignment, logical OR assignment, logical AND assignment, optional chaining, FinalizationRegistry; webgl webgl
[MemProbe] no declared maximum    n/a (no WebAssembly)
[MemProbe] maximum 4GB (gui-v2)   n/a (no WebAssembly)
[MemProbe] maximum = initial      n/a (no WebAssembly)
[MemProbe] plain ArrayBuffer      640.4 MB (10247 pages)  (reserve only)
[MemProbe] grown from 50MB        n/a (no WebAssembly)
[MemProbe] done; 28 attempts, sink 3585.0 MB
```

Note the missing JS-heap suffix on the last line: this is the only engine of the
four with no `performance.memory` at all.

**Its stress test rebooted the plotter, again.** The first occurrence was on the
previous build, where the same accumulating step was still part of **Measure**
and the run died after `plain ArrayBuffer 560.0 MB`. Do not run the stress test
on this device.

This is the one device where the ES5 constraint is also visible in the engine
itself: `AppleWebKit/601` is the Safari 8/9 generation, with no `WebAssembly`,
no `BigInt` and no optional chaining. It is also the only engine here with no
`performance.memory` at all, hence `jsHeap -`.

#### Caveats

- **Reserved, not committed.** On 32-bit Linux both `ArrayBuffer` and
  `WebAssembly.Memory` get an anonymous mapping that the kernel faults in
  lazily, so a successful allocation is contiguous address space and need not be
  backed by RAM. Only the stress test settles that, and so far only on the
  Raymarine, where it turned out the two are the same. Do not assume that
  carries over: the Furuno and Simrad figures are over 500 MB on devices with
  much less RAM than that, so they are the ones most likely to be overstated.
- **`deviceMemory` is always `-` here.** `navigator.deviceMemory` needs a secure
  context and the app is served over plain HTTP, so its absence says nothing
  about the device.
- **The page is not clean.** `useBrowserFeatures` has already allocated 50MB for
  its own gui-v2 check and holds a WebGL context that is only released where
  `WEBGL_lose_context` exists, and React, MobX and the MQTT connection are all
  live. Comparison with the Raymarine's clean-page figures suggests this costs
  nothing measurable, but it is worth re-checking if a device ever disagrees.
