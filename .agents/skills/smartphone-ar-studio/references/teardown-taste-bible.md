# Teardown Taste & Design Bible — Standar Estetika `nove.ar`

Dokumen ini menjaga agar desain kartu **Pembelajaran Hardware Smartphone** tetap berkualitas studio (*anti-slop*, *anti full-SVG*, *anti full-image AI*, 100% bisa diedit di Figma), sekaligus **memiliki identitas visual berbeda jauh dari `faj.ar`**.

---

## 0. Pembeda Gaya dari `faj.ar`
- `faj.ar` (PC Hardware) memakai gaya *Pokémon EX Comic Sunburst* (petir kuning-cyan, *sunburst* radial ungu/magenta, border holo pelangi cerah).
- **`nove.ar` (Smartphone Hardware) WAJIB memakai gaya _Industrial Cleanroom Teardown Card_** (nuansa teknis iFixit / Nothing OS / Teenage Engineering):
  - **Bingkai Luar:** *Anodized Titanium Matte* dengan aksen sudut *chamfer* / penanda fiducial registrasi tipis (bukan pelangi holo cerah).
  - **Bodi Kartu:** *Cleanroom Slate* atau *Titanium Brushed Pearl* ber-tekstur *dot-matrix micro-grid* dan penggaris skala milimeter halus di tepi dalam.
  - **Jendela Cutaway + Breakout:** Objek komponen smartphone PNG transparan (`extract_cutout.py`) tetap sengaja menembus batas bingkai jendela **tanpa menutup huruf apa pun**, ditemani elemen pendukung vektor **berupa garis callout teknis (`—○`), panah arah lapisan (`▲ Z-AXIS`), tanda polaritas/frekuensi (`130 kHz` / `OIS`), dan micro-reticle presisi** — bukan petir komik!

---

## 1. Hukum Teknis Wajib (Anti-Slop & Anti Full-SVG)
1. **Anti Full-SVG:** Jangan impor satu kartu sebagai 1 `<svg>`. Pisahkan Native Figma Primitives + Editable `TextNode` + Hero Cutout PNG (`upload_assets`) + Vector `GROUP` modular (*callout lines*, *dot-matrix mask*, *QR path*).
2. **Pure `GROUP`:** Nol nested `FRAME` (`nestedFrameCount === 0`) & nol Auto Layout (`autoLayoutCount === 0`) di dalam kartu `315 × 472 @ 1×`.
3. **Anti Stat Bar Palsu:** Dilarang memasang bar fiktif (`SPEED 5/5`, `DAMAGE`, `PWR`). Ganti penanda kanan atas dengan **metrik fisik nyata atau jumlah part**, misalnya `05 PARTS` / `QI 15W` / `OIS 3-AXIS`.
4. **Anti Teks Tertimpa Visual:** Jarak aman *clear zone* di Header, Panel Penjelasan Bawah, Footer, dan QR *quiet zone* (min. 4 modul putih).
5. **Kredit & QR 1-on-1:** Kartu belakang (`BACK-01`..`BACK-05`) berpasangan 1-on-1 memakai warna aksen yang sama + QR vanity URL pendek (`/smartphone`, `/touchscreen`, `/battery`, `/camera`, `/wireless`) + identitas **`Novelia Harlinda · NIM 24050530045`**.
