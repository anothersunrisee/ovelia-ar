# DESIGN.md — ovelia.ar Archival Specimen System

## Identitas Visual
- **Pembuat:** Novelia Harlinda (`NIM 24050530045`)
- **Nama Proyek:** `ovelia.ar` — Media Pembelajaran Interaktif Hardware Smartphone berbasis WebAR
- **Karakter Visual:** *Warm Ivory Archival Specimen* (terinspirasi plat ilustrasi botani & *minimalist editorial cards*). Sepenuhnya berbeda dari gaya gelap neon/komik (`faj.ar`).
- **Design Read:** Educational AR Specimen Deck & Interactive 3D Showcase for Smartphone Hardware, dalam gaya archival minimal hangat, dial `ENERGY 2 / RHYTHM 2 / MOTION 2`.

## Palet Warna (WCAG AA Checked on Ivory `#FAF6EE`)
| Peran | Hex | Penggunaan |
| :--- | :--- | :--- |
| **Kertas Ivory** | `#FAF6EE` | Dasar kartu cetak & kanvas WebAR 3D Lab |
| **Kertas Sekunder** | `#F2ECDF` | Permukaan panel kontrol & area hover halus |
| **Tinta Espresso** | `#1E1B18` | Judul utama, isi penjelasan, & modul QR cetak |
| **Tinta Umber Redup** | `#5C544B` | Subteks penjelasan & keterangan sekunder |
| **Garis Tembaga Halus** | `#C4895A` | Bingkai garis tipis `1.15px` dengan lengkungan sudut |
| **Garis Pemisah Tipis** | `rgba(30, 27, 24, 0.14)` | Aturan penanda halaman WebAR (*continuous layout rules*) |
| **Aksen Mineral 01 (Burgundy)** | `#88293D` | iPhone 18 Pro Max (judul vertikal & highlight aktif) |
| **Aksen Mineral 02 (Cobalt)** | `#235A75` | Touchscreen AMOLED |
| **Aksen Mineral 03 (Emerald)** | `#235F49` | Li-Po Battery & BMS |
| **Aksen Mineral 04 (Plum)** | `#4E3B70` | Camera Module (OIS) |
| **Aksen Mineral 05 (Copper)** | `#8E4C1B` | Wireless Charging Qi |

## Tipografi
- **Display / Judul Vertikal & Judul Halaman:** `Cormorant Garamond` (SemiBold / Bold) — memberi nuansa editorial khas lembaran spesimen modern.
- **UI & Penjelasan:** `Plus Jakarta Sans` (Regular / Medium / SemiBold) — keterbacaan tinggi pada ukuran cetak kecil maupun layar ponsel.
- **Angka Indeks & Rute URL:** `JetBrains Mono` (Medium / Bold) — khusus untuk nomor seri (`01 / 05`), persentase pembongkaran (`0%–100%`), dan URL slug.

## Aturan Komposisi Kartu & WebAR
1. **Tanpa Kotak Penjelasan:** Penjelasan di bagian bawah kartu tercetak langsung di atas kertas ivory (tanpa *rounded box*, *pill tag*, *stat bar*, atau *footer bar*).
2. **Garis Tepi Terputus (*Intentional Border Breaks*):** Garis bingkai tipis berujung lengkung sudut terputus rapi oleh judul vertikal serif di sisi kiri bawah, obyek 3D di mahkota atas, dan indeks halaman di sisi bawah.
3. **Pure Figma `GROUP` & Ilustrasi Watercolor:** Selain node kartu terluar `FRAME` (`315 × 472`), seluruh komponen dalam kartu berbentuk `GROUP` (`nestedFrameCount = 0`). Visual cetak kartu memakai ilustrasi *clean Genshin-style watercolor & hand-inked cutout* berlatar transparan yang menyatu di atas kertas ivory, sementara WebAR tetap menampilkan model 3D Blender beranimasi saat kartu dipindai.
4. **Bahasa Ramah Awam:** Seluruh judul, penjelasan singkat di kartu, hingga keterangan bagian 3D di website disusun memakai bahasa sehari-hari yang mudah dipahami pembaca umum tanpa istilah teknis yang membingungkan.
5. **Satu Bahasa Material:** Antarmuka web (`webar/`) mengikuti bidang kertas terang yang sama, kontrol segaris tipis, serta pencahayaan studio museum tiga dimensi.
