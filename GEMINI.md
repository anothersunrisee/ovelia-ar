---
description: Workspace rules for smartphone-ar-studio (Novelia Harlinda · 5-Card Hardware Smartphone AR).
---

# Smartphone Hardware AR Studio (`nove.ar`) — Workspace Rules

1. **Skill Utama:** Selalu rujuk [SKILL.md](./.agents/skills/smartphone-ar-studio/SKILL.md) dan standar rasa [teardown-taste-bible.md](./.agents/skills/smartphone-ar-studio/references/teardown-taste-bible.md) sebelum mengubah desain kartu, model 3D, atau antarmuka WebAR.
2. **Identitas Proyek:**
   - Pembuat: **Novelia Harlinda** · NIM **`24050530045`**
   - 5 Kartu Topik: `01 Full Smartphone`, `02 Touchscreen & AMOLED`, `03 Li-Po Battery & BMS`, `04 Camera Module (OIS)`, `05 Wireless Charging (Qi)`.
   - Hosting Wajib: **WebAR Mandiri (`webar/` — MindAR 1.2.5 + Three.js 0.149.0 + Vercel)**. Dilarang memakai Assemblr Edu.
3. **Standar Estetika Berbeda dari `faj-ar`:**
   - Kartu memakai gaya ***Cleanroom Technical Teardown Breakout*** (bingkai *anodized matte titanium*, *dot-matrix PCB grid*, *engineering callouts*, tetap pakai Hero Cutout PNG menyembul tanpa menutup teks, bebas stat bar fiktif, pure Figma `GROUP` tanpa nested `FRAME` / `Shift+A`, dan tanpa full-SVG).
   - WebAR memakai tema gelap ***Obsidian Cleanroom Workbench*** dengan **Slider Pembongkaran (`0%–100%`)**, **Play/Pause Animasi (`THREE.AnimationMixer`)**, dan **Mode `X-Ray Housing`**.
4. **Standar 3D GLB Beranimasi:**
   - Ekspor Blender non-Draco WebP (`< 2 MB`), animasi glTF berada pada child mesh `Anim_*` di bawah parent `Part_*` agar tidak bentrok dengan *Teardown Slider*.
5. **Cetak Presisi A3+ (`31,5 × 47,0 cm @ 300 DPI`):**
   - Susun bolak-balik simetris memakai `scripts/impose_a3_duplex.py` agar 0 mm drift saat pemotongan guillotine.
