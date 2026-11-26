# Build report — Sky Courier (best-flight-game-20261126-0057)

**Status: BUILD BERHASIL, BUILD ONLY.** Selesai 26 Nov 2026 ~19:55 WIB. Belum ada repo, push, bundle, atau submit — submit butuh persetujuan eksplisit Deli.

- Bounty: "Make the best flight game", $500 escrow (1st $100, 50 tempat dibayar). Judge z-ai/glm-5.3-flash, pairwise, blind rounds ON.
- Cutoff: ronde 1 **19:57 WIB 26 Nov sudah lewat** saat build dimulai; target ronde 2 **Jum 27 Nov 07:57 WIB**, ronde 3 19:57 WIB, final Sab 28 Nov 07:57 WIB.
- Work dir: `~/workspace/makefun/best-flight-game-20261126/`, entry di `entry/`. Kit level 53, tidak diubah.

## Game — "Sky Courier"

Chase view pseudo-3D Canvas 2D: pesawat kurir terbang di atas laut + pulau menuju Runway 27. Kontrol W/S throttle, A/D bank & belok, I/K naik/turun, Space/klik mulai, P pause, R restart. Fisika: throttle mengontrol akselerasi (bukan kecepatan instan), lift tergantung kecepatan — di bawah stall 72 kts pesawat tenggelam cepat; bahan bakar habis → throttle mati, glide saja. Misi: 3 target ring berurutan (+100 tiap ring), lalu mendarat di runway (lambat ≤115 kts, sejajar, turun lembut) = MISSION COMPLETE +250. Mendarat keras / menabrak laut / kehabisan waktu 300 dtk = CRASHED. Semua art prosedural Canvas, vanilla JS modules, tanpa library, tanpa build step, tanpa suara file.

File (satu tugas jelas per file, nama deskriptif):

| File | Baris | Tugas |
|---|---|---|
| `game/index.html` | 19 | canvas + status, load module |
| `game/src/FlightConfig.js` | 56 | konstanta, misi (3 ring + runway), palet, FIELD 1280x720 |
| `game/src/FlightRandom.js` | 12 | RNG mulberry32 bersed |
| `game/src/FlightPhysics.js` | 31 | FlightPhysics: calculateLift, applyDrag, updateThrottle, checkStall |
| `game/src/FlightInput.js` | 70 | FlightInput: bindKeyboard, bindMouse, getControlSurfaceDeflection |
| `game/src/FlightWorld.js` | 230 | state, ring, fuel, evaluateLanding, checkRingPassed, snapshot/restore |
| `game/src/FlightRenderer.js` | 470 | FlightRenderer: project3D, drawSkyTerrain, drawRunway, drawTargetRing, drawAircraft, drawAltitudeTape, drawSpeedIndicator, drawHeadingCompass |
| `game/src/FlightShots.js` | 90 | stageShot: ?shot=start\|play\|end&seed=1, autopilot, window.__shotReady |
| `game/src/FlightMain.js` | 141 | boot + fixed-step loop 60 Hz + layar title/play/paused/complete/crashed |
| `main.ts` | 80 | copy game/+screenshots/ ke `$MAKEFUN_OUTPUT_DIR`, tulis dossier.json via `buildDossier`, lalu verifikasi determinisme |
| `vendor/makefun-game.ts` | — | copy kit **tidak diubah** (SHA256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, sama dengan kit) |
| `README.md` / `LICENSE` / `shots.json` / `serve.ts` | — | template kit (repo `best-flight-game-20261126-entry`, owner hyde1990, referral `witty-condor-29`) / MIT (SPDX baris pertama) / daftar 3 shot (1-play, 2-start, 3-end) / server statis lokal |

Total `game/`: 10 file, 40.141 B. Total snapshot entry (kit check): 18 file, 351.899 B.

## Screenshot (penentu — semua render nyata dari kode game sendiri)

| File | Ukuran | Isi (terverifikasi visual, full-size + contact-sheet 640 px) |
|---|---|---|
| `screenshots/1-play.jpg` (cover) | 1280×720, 83.032 B | **Kelima elemen kriteria-1 ada bersamaan:** chase view di atas laut + pulau + pegunungan, pesawat di frame, instrumen menyala (3 dial ALT/SPD/FUEL + tape), target ring 3/3 di depan, runway 27 terlihat di depan bawah, HUD ALT 803 FT / SPD 110 KTS / HDG 353°, RINGS 2/3, SCORE 200, FUEL 90%, DIST 3601 FT TO RWY |
| `screenshots/2-start.jpg` | 1280×720, 92.915 B | Title screen "SKY COURIER", briefing misi (3 rings lalu land), kontrol, ring 1/3 samar di latar, HUD ALT 1005 / SPD 123 / HDG 000°, FUEL 100% |
| `screenshots/3-end.jpg` | 1280×720, 70.868 B | "MISSION COMPLETE", RINGS 3/3, SCORE 550, BEST 550, FUEL LEFT 83%, LANDING SPEED 88 KTS, TIME 51 S, pesawat di runway |

Semua via `?shot=play|start|end&seed=1`, headless Chrome (Chrome DevTools MCP, daemon port 9222), JPEG kualitas 85, lalu PNG mentah dihapus. Cover diperiksa pada skala contact-sheet (640 px): ALT/SPD/HDG, ring, runway berlabel, dan pesawat tetap terbaca.

## Play-test (browser, input asli)

- Load polos (tanpa `?shot`): **0 console message, 0 network request**.
- Space (fisik, via MCP) → game mulai, status "Playing. Fly through 3 rings, then land on Runway 27.", screen title → play.
- Tahan KeyA + KeyW (keydown/keyup asli di browser) → heading 0° → −90°, x 0 → −957, throttle 0,65 → 1, speed 133 → 175 kts, bank −38°. Kontrol menggerakkan pesawat.
- Aturan end-to-end di Node cocok persis dengan browser (shot mode): seed 1, 2, 3 identik — end: **3/3 ring, mendarat, score 550, fuel 82,9%, t=50,9 dtk**; play: rings 2/3, score 200, alt 803, next ring 1401 ft, runway 3601 ft; start: t=2,0 dtk, alt 1005.

Bug yang ditemukan & diperbaiki saat build: `applyDrag` awalnya tanpa `dt` (kecepatan konvergen dalam 0,1 dtk) — diperbaiki jadi rate per detik; cover pertama tidak menampilkan runway (terlalu kecil + tertutup dial) — runway dilebarkan 140 → 320 ft dan dial instrumen dipindah ke bawah kompas heading; label kompas menimpa teks HDG — loop tick dihapus; label FUEL terpotong di panel — layout panel diperbaiki; ring di title screen menimpa judul — staging start 5 → 2 dtk, overlay digelapkan, label ring pindah ke bawah bila bertabrakan HUD; autopilot mendarat dengan bank −38° — sayap diratakan <600 ft dari runway.

## Verifikasi

- **Dua run `main.ts` byte-identik**: `/tmp/fg-out-a` vs `/tmp/fg-out-b` — `diff -r` bersih; `dossier.json` SHA256 `71a1ae5db8ebd2dad20bd14c211e19bae2eb7ffd6b676611f291dcacaf304b44` di keduanya, 371.605 B (≤ 1,5 MiB).
- **Grep**: tidak ada `http://` / `https://` di file `game/` (zero network).
- **Vendor**: SHA256 `dc671875…` sama dengan vendor kit level 53.
- **Kit check** (`node cli/makefun.mjs check --kit . --repo ../entry --worktree`): **4 passed, 1 failed, 15 skipped, 5 checked at submission.** Pass: `competition_open`, `snapshot` (18 file, 351.899 B), `license_osi` (MIT), `entrypoint` (main.ts node22). Fail (diharapkan, build-only): `transcripts_present` — belum ada transcript yang di-bundle; langkah submit membundel sesi harness yang terekam. Lima cek "at submission" (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot) untuk langkah submit.
- **Determinisme Node**: seed 1, 2, 3 — hasil end/play/start identik byte demi byte pada state (seed hanya mengubah scenery: awan/pulau).

## Yang belum / catatan

- Submit belum dilakukan (butuh approval Deli). Langkah submit: buat repo publik `best-flight-game-20261126-entry` (setelah opening 26 Nov 07:57 WIB — sudah lewat, OK), push, bundle transcript dari sesi harness terekam, submit sebelum **Jum 27 Nov 07:57 WIB untuk ronde 2** (atau 19:57 WIB ronde 3, final 28 Nov 07:57 WIB).
- Kosmetik kecil yang diterima apa adanya: di cover, pesawat sedikit menutupi tepi kiri ring (terbaca sebagai sedang terbang menembus ring); di start shot, ring 1/3 hanya samar di balik judul; di end shot, pesawat di runway tampak kecil karena overlay gelap — angka-angka statistik yang jadi fokus.
- Server uji lokal (port 8902) dimatikan setelah build selesai. Tidak ada wallet/keypair baru; tidak ada repo, push, bundle, atau submit.
