---
name: smartphone-ar-studio
description: >-
  End-to-end 5-card Smartphone Hardware educational WebAR & animated 3D GLB pipeline
  (Obsidian Cleanroom Teardown aesthetic, distinct from faj.ar). Covers Blender keyframe
  animation + Part_* teardown hierarchy, non-Draco WebP GLB validation, Dark Workbench WebAR
  (Teardown Slider 0-100%, Play/Pause AnimationMixer, X-Ray Housing, Vercel vanity routing),
  Figma pure-Group Cleanroom Teardown cards, and precision A3+ (31.5 x 47 cm) duplex printing.
---

# Smartphone Hardware AR Studio (`nove.ar` / `smartphone-ar-studio`)

Skill khusus untuk memproduksi **5 Kartu Flashcard Edukatif Hardware Smartphone + WebAR 3D Beranimasi**:
`01 Full Smartphone`, `02 Touchscreen & AMOLED`, `03 Li-Po Battery & BMS`, `04 Camera Module (OIS)`, `05 Wireless Charging (Qi)`.

## Referensi Wajib
- **Identitas & Rasa Desain Kartu (`Tahap 2–3`):** [teardown-taste-bible.md](./references/teardown-taste-bible.md)
- **Aturan Struktur Figma Pure `GROUP` (`Tahap 3`):** [figma-architecture-guide.md](./references/figma-architecture-guide.md)
- **Pemodelan & Animasi GLB Blender (`Tahap 4`):** [blender-animated-glb-playbook.md](./references/blender-animated-glb-playbook.md)
- **Deploy WebAR Mandiri ke Vercel (`Tahap 5`):** [webar-vercel-deploy.md](./references/webar-vercel-deploy.md)
- **Imposisi Cetak Presisi A3+ Bolak-Balik (`Tahap 6`):** [print-a3-duplex-guide.md](./references/print-a3-duplex-guide.md)

---

## Alur Eksekusi Berurutan (6 Tahap)

### Tahap 0 — Preflight Laptop & Environment
Jalankan:
```bash
python .agents/skills/smartphone-ar-studio/scripts/check_laptop_readiness.py
```
Konfirmasikan ketersediaan Blender, Python (`PIL`, `numpy`, `cv2`), Node.js, dan folder `referensi/`. *(Wajib memakai WebAR mandiri di `webar/` + Vercel HTTPS; dilarang memakai Assemblr Edu).*

### Tahap 1 — Kurasi Materi 5 Subsistem Ponsel
Setiap kartu wajib memuat konten teknik faktual (bebas stat bar palsu seperti `PWR`/`ATK`):
1. `01` Full Smartphone (`/smartphone`) — Arsitektur *sandwich* & keterhubungan komponen.
2. `02` Touchscreen & AMOLED (`/touchscreen`) — Kisi kapasitif ITO X–Y, matriks piksel, & flex IC.
3. `03` Li-Po Battery & BMS (`/battery`) — Sel *pouch*, anoda/katoda, papan BMS, & sensor NTC.
4. `04` Camera Module OIS (`/camera`) — Susunan lensa safir, aktuator VCM/OIS, filter IR, & sensor CMOS.
5. `05` Wireless Charging Qi (`/wireless`) — Kumparan Tx/Rx, *ferrite shield*, & induksi elektromagnetik.

### Tahap 2 — Pembuatan Model 3D `.blend` → `.glb` Beranimasi (`Blender`)
Ikuti aturan **Dual-Hierarchy Rig** di [blender-animated-glb-playbook.md](./references/blender-animated-glb-playbook.md):
- Parent setiap bagian utama bernama **`Part_<Nama>`** (untuk *Teardown Slider 0–100%* & *raycast tap*).
- Sub-objek yang bergerak terus (`Anim_<Nama>`) diletakkan sebagai **anak dari `Part_*`** dan diberi *keyframe looping* (1–120 frame, diekspor via `export_animation_mode='SCENE'`).
- Gunakan nama mesh penutup terluar berawalan `Shell_` atau tag `xrayParts` agar toggle **`X-Ray Housing`** dapat membuatnya semi-transparan di browser.
- Ekspor non-Draco + WebP (`< 2 MB`) dan verifikasi dengan:
  ```bash
  python .agents/skills/smartphone-ar-studio/scripts/validate_glb.py webar/models/CARD-05_wireless.glb
  ```
  Pastikan **`animations >= 1`**, **`Draco = OFF`**, dan daftar `Part_*` sinkron dengan `webar/js/cards-config.js`.

### Tahap 3 — Website WebAR Tema *Obsidian Cleanroom Workbench* (`webar/`)
Berbeda total dari *Light Studio* `faj.ar`:
- UI gelap teknis (`#0B0E14` + grid halus + aksen *Copper Amber / Sapphire Cyan*, font `Space Grotesk` + `JetBrains Mono`).
- Fitur interaktif: **Teardown Disassembly Slider (`0%–100%`)**, tombol **Play/Pause Animasi**, tombol **`X-Ray Housing`**, inspektor klik `Part_*`, dan *vanity route* (`/smartphone`, `/touchscreen`, `/battery`, `/camera`, `/wireless`, `/ar`).
- Uji lokal lewat:
  ```bash
  python .agents/skills/smartphone-ar-studio/scripts/serve_local.py
  ```

### Tahap 4 — Persiapan Ilustrasi 2D & Kartu Figma (*Tahap Refine Kartu*)
1. Siapkan ilustrasi potongan (*cutaway/teardown*) berlatar polos tanpa teks/bingkai AI, bersihkan via [extract_cutout.py](./scripts/extract_cutout.py), lalu cek visual dengan `read_file`.
2. Bangun 5 Kartu Depan + 5 Kartu Belakang QR unik (`BACK-01`..`05`) di Figma bergaya ***Cleanroom Technical Teardown Breakout*** menggunakan **pure `GROUP`** (`nestedFrameCount === 0`, `autoLayoutCount === 0`) — tanpa full-SVG.
3. Generate QR tiap *vanity slug* memakai [make_qr_vectors.py](./scripts/make_qr_vectors.py) + kredit (`Novelia Harlinda / NIM 24050530045`).

### Tahap 5 — Kompilasi `.mind` & Deploy Vercel
1. Taruh 5 gambar kartu depan final ke `webar/markers/` -> kompilasi menjadi `webar/markers/targets.mind` lewat `/compiler.html`.
2. Deploy folder `webar/` ke project Vercel tersendiri (`Root Directory: webar`).

### Tahap 6 — Imposisi Cetak Presisi A3+ (`31,5 × 47,0 cm @ 300 DPI`)
Export kartu 300 DPI (`945 × 1417 px`) lalu susun halaman depan & belakang mirror via [impose_a3_duplex.py](./scripts/impose_a3_duplex.py) (`--cols 3 --rows 2` untuk 5 kartu + 1 kartu Indeks/Panduan, atau `--cols 2 --rows 2`).
