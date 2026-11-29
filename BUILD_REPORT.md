# BUILD REPORT — Lullock: the bedtime puzzle that dims you to sleep

- Bounty: `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95` ($2 winner-take-all)
- Account: make.fun @budi-hertanto
- Repo lokal: `~/workspace/makefun/lullock/` (belum ada repo GitHub — tugas parent)
- Kit: `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-kit` (diunduh via
  `GET /c/<slug>/kit`; endpoint `/api/.../kit` hanya mengembalikan manifest JSON)
- Status: SIAP TESTER — build + verifikasi lokal selesai, belum di-push/bundle/submit

## Apa yang dibangun

Satu sesi puzzle berputar yang lambat, tanpa skor, tanpa timer, tanpa fail
state, tanpa aksi cepat — persis seperti yang diminta brief:

- **Tiga cincin konsentris** di atas roda malam. Tiap cincin membawa satu
  "moonpetal" bercahaya. Pemain memutar cincin (drag pointer, atau tombol
  1–3 + panah kiri/kanan, kecepatan dibatasi 26°/detik via keyboard) sampai
  petal-nya sejajar dengan **moonbeam** tetap di arah jam 12.
- **Settle**: dalam toleransi 5° cincin mengunci dengan sentakan lembut +
  satu bunyi lonceng (nada makin rendah tiap cincin). Cincin yang settle
  tidak bisa diputar lagi.
- **Dim**: tiap cincin yang settle meredupkan ruangan sepertiga dari total
  dim (maks 0,78, lalu 0,85 saat bernapas); dim selalu merayap pelan
  (0,22/detik), tidak pernah melonjak. Volume pad ikut mengecil mengikuti dim.
- **Breathing cue**: 1,6 detik setelah cincin ketiga settle, roda memudar dan
  sebuah bulan besar berdenyut perlahan — 4 detik tarik napas, 6 detik hembus,
  3 napas — dengan teks "Breathe in… / Breathe out…" dan tiga titik penanda
  napas. Sesi berakhir di "Sleep well." + `R` untuk mulai lagi.
- **Suara** sepenuhnya hasil Web Audio API (pad dua nada + lonceng); tanpa
  file audio, tanpa request jaringan apa pun. Bintang berkelip pelan dan
  kunang-kunang melayang sebagai satu-satunya gerakan latar.

## Kenapa menang — menurut kriteria juri berurut (RULES.txt)

1. **Game bedtime puzzle yang lengkap, terlihat di screenshot**: keempat shot
   menceritakan satu sesi utuh — start (roda terang + judul), play (cincin 1
   settle di moonbeam, cincin 2 sedang diputar), dim (dua cincin settle,
   cincin 3 tinggal 8° lagi, ruangan gelap, 2/3 bulan progres terisi), breathe
   (bulan besar + "Breathe in…" + 1/3 titik napas). Tidak ada skor/timer/fail
   di mana pun; satu-satunya angka di layar adalah progres 3 bulan sabit.
2. **Fun & depth = tenang**: putaran dibatasi lambat, tidak ada yang
   berkedip/mengejutkan; puzzle cukup menyerap (tiga sudut awal 150°/−115°/80°
   dari beam) untuk menahan orang dewasa yang lelah tanpa menantang.
3. **Feel & polish**: dim dan volume merayap (lerp, tanpa lompatan); cue
   napas terpacing 4 detik masuk / 6 detik keluar, 3 napas, lalu "Sleep well."
4. **Look & originality**: ide orisinal (roda cincin + moonbeam + bulan
   napas), palet malam low-contrast yang tetap terbaca saat gelap, teks
   in-app yang menjelaskan sesi ("One slow puzzle. No score, no timer —
   turn, settle, and breathe."). Tidak menyalin game komersial apa pun.
5. **Structure**: sumber dipecah per tugas dengan nama yang menjelaskan
   pekerjaan: `config.js` (angka sesi), `random.js` (seeded RNG),
   `world.js` (state + 4 fase), `render.js` (scene canvas), `input.js`
   (drag + keyboard), `audio.js` (pad + lonceng Web Audio), `shots.js`
   (4 scene screenshot), `main.js` (bootstrap). Dossier: 9 file sumber,
   39.560 byte.

## Verifikasi (diukur, bukan klaim)

- **Shoot** (`scripts/shoot.mjs`, Chromium headless 1280×480): 4/4 shot OK,
  tanpa page error (setelah perbaikan favicon `data:,`).
  - `1-start.jpg` 39.174 byte, `2-play.jpg` 34.338 byte,
    `3-dim.jpg` 31.883 byte, `4-breathe.jpg` 25.401 byte — semua di bawah
    cap 256 KiB, sisi panjang 1280, sisi pendek 480.
  - **Re-shoot byte-identical 4/4** (sha256 cocok dengan run sebelumnya).
- **Playtest** (`scripts/probe-playtest.mjs`, input nyata di browser):
  **14/14 PASS** — title → klik mulai → drag pointer memutar cincin
  (−10,0° → +10,0°) → ketiga cincin settle via keyboard → dim 0,54 saat
  dicek (masih merayap ke 0,78) → breathing cue mulai → napas bertambah
  (0 → 1 dalam 11 detik) → goodnight setelah 3 napas → `R` restart ke
  title. **0 console/page error, 0 external request.**
- **main.ts** (`MAKEFUN_OUTPUT_DIR=/tmp/lullock-out node main.ts`): OK,
  dossier.json **216.435 byte**, sha256
  `5a6052c81dbc6dca112a25918e823398805d2945cec664738e507f3cd262c263`,
  **byte-identical antar dua run**. Teks dossier 40.216 byte (cap 163.840).
- **Kit check** (`node cli/makefun.mjs check --repo .`, commit
  `7b45e2db6e1c1ac22423c514395d975308432e8e`): **4 passed, 1 failed, 14 skipped,
  5 checked at submission.**
  - PASS: `competition_open`, `snapshot` (22 file, 256.892 byte),
    `license_osi` (MIT), `entrypoint` (main.ts, node22).
  - FAIL (sesuai harapan, tugas parent): `transcripts_present` — bundle
    dibuat parent dari sesi ini; 12 cek transcript lain skip karenanya.
  - At submission (tugas parent: buat repo publik financehubmanager,
    push, `.makefun/owner.json`): `repo_public`, `repo_owner`,
    `repo_created_after_open`, `commit_in_repo`, `duplicate_snapshot`.

## Perbaikan selama build (revisi yang dilakukan)

1. Target cincin semula acak — petal settle di sembarang sudut dan moonbeam
   tidak bermakna. Diperbaiki: semua target = sudut beam (−90°); ketiga
   petal kini menumpuk di beam saat settle (terlihat di shot 3-dim).
2. Bulan sabit menabrak subtitle "a bedtime puzzle" di cover. Diperbaiki:
   sabit disembunyikan di layar title.
3. Baris hint keyboard bertumpuk dengan tepi bawah roda. Diperbaiki: roda
   diperkecil (jari-jari 66/112/160), baris keyboard pindah ke atas tengah.
4. Bulan napas ikut gelap oleh overlay malam. Diperbaiki: bulan napas
   digambar setelah overlay, tetap bercahaya.

## Keterbatasan (jujur)

- Audio tidak terdengar oleh juri (juri hanya melihat screenshot + outline
  dossier) — pad dan lonceng hanya terasa saat dimainkan langsung. Yang
  terlihat hanyalah efek visual dari dim/settling.
- Puzzle ini mudah: tiga cincin, satu target yang sama (beam). Itu disengaja
  — brief menuntut tenang, bukan tantangan — tapi juri yang membandingkan
  dengan puzzle berlapis bisa menilai kedalamannya tipis. Mitigasi: sudut
  awal yang jauh (hingga 150°) membuat tiap cincin butuh putaran yang terasa.
- Shot `3-dim` menunjukkan cincin ketiga hanya 8° dari beam — nyaris settle.
  Sengaja: memberi tahu juri "satu lagi, dan malam siap".
- `thinking_reproduces` / transcript gate belum diverifikasi di run ini —
  bundle + submit adalah tugas parent; `check` di bawah diharapkan gagal
  pada `transcripts_present` saja.

## File

- `game/index.html`, `game/src/{config,random,audio,world,render,input,shots,main}.js`
- `main.ts`, `vendor/makefun-game.ts` (tidak diubah; sha256 cocok kit.json),
  `serve.ts`, `shots.json`, `screenshots/{1-start,2-play,3-dim,4-breathe}.jpg`
- `scripts/{shoot,probe-playtest}.mjs`, `README.md`, `LICENSE` (MIT)
