# Bus Comms counselor app — practice copy

These files are unedited copies of `bus-pwa/` from the bus-comms repo (copied Dec 23, 2026 from `main` at 0239174, Dec 21).
That includes Bus Comms 2.0, the road screen (`road.js`), its fonts, and the Game Box (`gamebox.js`).
The practice bus app (`practice/app/runner.js` + `shim.js`) loads them with made-up data. Never edit them here:
when the real app changes, copy the new files over and update the hashes below (test/practice-app.test.js checks them).

The road shows only for a task whose `setup.road` is true: the shim then sends a made-up road (Bus 21) or central
stops (Bus 70). Every other task gets no road data, so the app keeps its Bus Comms 1.0 screen until those tasks are
rewritten for Bus Comms 2.0. The fonts are the SIL Open Font License files from bus-comms (`fonts/LICENSE.txt`).

| File | SHA-256 |
|---|---|
| `index.html` | `d7cc3eeafb1bec2f30f0cc5d433bd5e599803aaca6dc1fa167b887450fb94d41` |
| `whatif.js` | `f8186022a1ae24ddcd273a473cbf223f27d6f39b0b3cf6e9400c296b335369c5` |
| `icon.svg` | `2fd845033d1ec8bf11465dd9c6045adbddb91150f0013f769db68b2b20676a79` |
| `road.js` | `541558c4c0b2552f244f67229a1fb7d35120590abb624307251e2e5520d1a8a9` |
| `gamebox.js` | `cb3b74bbe983ef4bb621953246d25f8fe06ba78f8b469c112ca52290bae4509e` |
| `fonts/overpass.woff2` | `29217ef8adef5f6c059feb461bdb029348205fc233dc9b6ca8604b0d068ac086` |
| `fonts/doto.woff2` | `4024ace9622b6ccad4a110594f76d0e49202137e531827aa215a4cab46af7242` |
| `fonts/LICENSE.txt` | `0244c8557bf409e9eb01a457f39f85ab842d3825a7cd7c35209167d6dc636650` |
