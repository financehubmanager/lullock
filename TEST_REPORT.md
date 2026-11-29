# TEST REPORT — Lullock: the bedtime puzzle that dims you to sleep

- Bounty: `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95` ($2 winner-take-all)
- Account: make.fun @budi-hertanto
- Repo lokal: `~/workspace/makefun/lullock/` — HEAD `9882321` (BUILD_REPORT)
- Tester: independen, 2026-11-29 ~07:44–07:55 WIB (R1 cutoff 19:12 WIB hari ini)
- **Verdict: LAYAK SUBMIT — 0 cacat KRITIS, 0 cacat SEDANG.** Satu observasi minor
  (bukan cacat, tidak butuh perbaikan sebelum submit).

## 1. Playtest headless — 14/14 PASS (diukur ulang)

`scripts/probe-playtest.mjs`, Chromium headless 1280×480, input nyata
(klik + drag pointer + keyboard 1–3/panah + `R`):

| # | Cek | Hasil |
|---|-----|-------|
| 1 | title screen at load | PASS (title) |
| 2 | click begins play | PASS (play) |
| 3 | pointer drag turns a ring | PASS (angle −10,0° → +10,0°) |
| 4 | ring 1 settles by keyboard | PASS (settled=1) |
| 5 | ring 2 settles by keyboard | PASS (settled=2) |
| 6 | ring 3 settles by keyboard | PASS (settled=3) |
| 7 | all three rings settled | PASS (settled=3) |
| 8 | room dimmed after settling | PASS (dim=0,53, masih merayap) |
| 9 | breathing cue begins | PASS (breathe) |
| 10 | breaths advance slowly | PASS (0 → 1 dalam 11 detik) |
| 11 | session ends on goodnight | PASS (goodnight) |
| 12 | R restarts to title | PASS (title, settled=0) |
| 13 | zero console/page errors | PASS (none) |
| 14 | zero external requests | PASS (none) |

Catatan run: percobaan pertama di-background-kan exec mati di 10/14 dengan
`page.waitForTimeout: Target page, context or browser has been closed` tepat
di ~50 detik — sesi exec background mematikan proses browser anaknya, BUKAN
cacat game. Ulangan foreground penuh: **14/14 PASS, exit 0, ~51 detik.**
Alur lengkap title → mulai → putar → 3 settle → redup → napas 3× →
"Sleep well." → restart terverifikasi ujung ke ujung.

## 2. Determinisme main.ts — byte-identik, sha256 cocok klaim

- `MAKEFUN_OUTPUT_DIR=/tmp/lullock-out1 node main.ts` → exit 0
- `MAKEFUN_OUTPUT_DIR=/tmp/lullock-out2 node main.ts` → exit 0
- `dossier.json` **216.435 byte**, sha256
  `5a6052c81dbc6dca112a25918e823398805d2945cec664738e507f3cd262c263`
  pada kedua run — **cocok persis dengan klaim builder, `cmp` byte-identik**.
- Teks dossier (`dossier.text`): **40.216 byte** (cap 163.840) — cocok klaim.

## 3. Screenshot — re-shoot independen 4/4 byte-identik

Re-shoot ke direktori terpisah (`/tmp/lullock-test-shoot`, port 8095, skrip
yang sama), sha256 keempat file **cocok persis** dengan shot builder:

| File | Byte | sha256 (cocok builder) | Ukuran |
|------|------|------------------------|--------|
| 1-start.jpg | 39.174 | `c33d9cfa…` | 1280×480 |
| 2-play.jpg | 34.338 | `f4948551…` | 1280×480 |
| 3-dim.jpg | 31.883 | `916b23ed…` | 1280×480 |
| 4-breathe.jpg | 25.401 | `775be90f…` | 1280×480 |

Semua di bawah cap 256 KiB. Pembacaan visual (independen):
- **1-start**: judul "Lullock / a bedtime puzzle", 3 cincin + moonpetal
  bercahaya, moonbeam vertikal jam 12, subtitle sesi terbaca jelas.
- **2-play**: 1 cincin settle di beam, 2 cincin lain jauh dari beam, hint
  keyboard di atas, progres 1/3 bulan sabit, caption "One light settled."
- **3-dim**: ruangan gelap, progres 2/3 bulan, caption "Two lights settled.
  One more, and the night is ready." — momen terbaca.
- **4-breathe**: bulan besar bercahaya, "Breathe in…", "Slow breaths. Let
  the night take the day.", titik napas 1/3, progres 3/3 bulan.

## 4. Vendor tidak diubah

`vendor/makefun-game.ts` sha256
`dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`
— **cocok dengan `kit.json` (`starter/vendor/makefun-game.ts`)**.

## 5. Kit check resmi — 4 passed, 1 failed (sesuai harapan)

`node cli/makefun.mjs check --repo <repo>` dari dalam kit, HEAD `9882321`:
- **PASS**: `competition_open` (open 2026-11-28T22:49:07Z s.d. entry deadline
  2026-11-30T15:00:00Z), `snapshot` (22 file, 257.420 byte),
  `license_osi` (MIT), `entrypoint` (main.ts, node22).
- **FAIL**: `transcripts_present` — tidak ada transcript ter-upload; sesuai
  harapan, urusan parent (bundle dari sesi ini).
- **14 skipped** (cek transcript lain, tanpa sesi untuk dibaca).
- **5 at submission** (repo_public, repo_owner, repo_created_after_open,
  commit_in_repo, duplicate_snapshot) — tugas parent: repo publik
  financehubmanager + push + `.makefun/owner.json`.

## Observasi minor (bukan cacat, tidak menghalangi submit)

- **Shot 3-dim**: petal cincin ketiga (~8° dari beam) menumpuk secara visual
  dengan dua petal yang sudah settle di beam, sehingga sekilas bisa terbaca
  "ketiganya sudah settle". Caption ("Two lights settled. One more…") dan
  progres 2/3 bulan sabit sudah menjelaskan keadaan sebenarnya; builder
  sudah mencatat ini sebagai sengaja. Tidak perlu perbaikan — juri melihat
  caption + progres yang sama.

## Yang TIDAK diuji (di luar lingkup tester)

- Audio (pad + lonceng Web Audio) tidak terdengar di headless; juri juga
  hanya melihat screenshot + dossier, jadi tidak memengaruhi penilaian.
- Bundle/transcript gate dan submit — tugas parent.

## Kesimpulan

Semua klaim BUILD_REPORT terverifikasi ulang secara independen dan cocok:
playtest 14/14, dossier byte-identik + sha256 cocok, screenshot 4/4
byte-identik, vendor utuh, kit check 4/1/14/5. **LAYAK SUBMIT.**
