# ovelia.ar — Flashcard 3D & WebAR Pembelajaran Hardware Smartphone

Media pembelajaran interaktif **5 Kartu Hardware Smartphone** berbasis **Custom WebAR (`MindAR 1.2.5` + `Three.js 0.149.0`)** dan model 3D beranimasi **Blender** (`.glb`) oleh **Novelia Harlinda (NIM `24050530045`)**.

## Daftar 5 Kartu & Animasi 3D

| Kode | Nama Kartu | Subjudul Awam | *Vanity Route* | Animasi 3D Bawaan | Berkas Model |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `01` | iPhone 18 Pro | *Susunan Dalam Ponsel* | `/smartphone` | Buka-tutup layar Dynamic Island & *back glass* Burgundy | `webar/models/CARD-01_smartphone.glb` |
| `02` | Layar Sentuh | *Cara Layar Merespons Jari* | `/touchscreen` | Gelombang pulsa deteksi sentuhan pada grid layar AMOLED | `webar/models/CARD-02_touchscreen.glb` |
| `03` | Baterai HP | *Sumber Daya & Pengaman* | `/battery` | Aliran muatan daya & indikator konektor pengaman | `webar/models/CARD-03_battery.glb` |
| `04` | Kamera HP | *Penangkap Cahaya & Fokus* | `/camera` | Gerak fokus lensa & peredam guncangan OIS | `webar/models/CARD-04_camera.glb` |
| `05` | Cas Nirkabel | *Mengisi Daya Tanpa Kabel* | `/wireless` | Medan induksi koil pemancar menembus ponsel Burgundy ke koil penerima | `webar/models/CARD-05_wireless.glb` |

## Edisi Desain (`Warm Ivory Archival Specimen + Clean Watercolor`)
- **Kartu Cetak Figma & Ilustrasi Watercolor:** Gaya kertas *Warm Ivory* (`#FAF6EE`) berbingkai tembaga lengkung sudut (`#C4895A`), memadukan ilustrasi *clean watercolor* dengan bahasa Indonesia ramah pembaca awam, lengkap dengan kartu panduan jaringan Vercel/eduroam (file cetak A3+ bolak-balik lossless tersedia di `designs/print-ready/OVELIA-AR_A3plus_Duplex_400dpi.pdf`).
- **Akses Online (`Vercel`):** [https://ovelia-ar.vercel.app](https://ovelia-ar.vercel.app) — mendukung tautan langsung tiap kartu (`/smartphone`, `/touchscreen`, `/battery`, `/camera`, `/wireless`) maupun mode kamera AR (`/ar`). (Gunakan kuota seluler / Wi-Fi non-eduroam karena eduroam memblokir IP Vercel.)
- **Slider Bongkar Lapisan (`0%–100%`):** Menggeser susunan lapisan komponen secara perlahan dan kontinu.
- **Animasi 3D (`Putar / Jeda`):** Menjalankan animasi bawaan tiap model `.glb` melalui `THREE.AnimationMixer`.
- **Mode Tembus Pandang (*X-Ray Casing*):** Membuat bagian luar semi-transparan untuk mengamati komponen bagian dalam.
- **Info Bagian Sentuh & QR Langsung:** Ketuk bagian 3D mana saja untuk membaca penjelasannya, atau scan QR belakang kartu untuk membuka kamera AR khusus kartu tersebut.

## Menjalankan Secara Lokal
```powershell
python .agents/skills/smartphone-ar-studio/scripts/serve_local.py
```
Buka `http://localhost:8080/` untuk penjelajah 3D, `http://localhost:8080/wireless` untuk uji langsung rute kartu, `/qr.html` untuk generator QR, dan `/compiler.html` untuk kompilasi ulang `targets.mind`.
