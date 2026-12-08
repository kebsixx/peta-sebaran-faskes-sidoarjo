# WebGIS Sebaran Fasilitas Kesehatan Kabupaten Sidoarjo

**URL web map (GitHub Pages):** https://kebsixx.github.io/peta-sebaran-faskes-sidoarjo/

Tugas Akhir SIG, 3125600006 Muhammad Rizieq Anwar
Peta interaktif 33 rumah sakit dan 31 puskesmas Kabupaten Sidoarjo, dilengkapi buffer cakupan
layanan (RS 5 km, Puskesmas 3 km), batas kecamatan + statistik per kecamatan, pencarian nama
faskes, dan pilihan basemap (Terang / OpenStreetMap / Satelit).

## Menjalankan lokal

Syarat: Node.js 20+.

```bash
npm install
npm run dev      # pengembangan di http://localhost:5173
npm run build    # build produksi ke folder dist/
npm run preview  # pratinjau hasil build
```

## Teknologi

- Vite 6 + Vanilla JavaScript (ES modules)
- Leaflet 1.9
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Data: GeoJSON statis hasil ekspor PostGIS/QGIS (EPSG:4326) di folder `public/data/`
  (tidak ada backend/database server pada deployment).

## Deploy

Deploy otomatis ke GitHub Pages setiap push ke `main` melalui
`.github/workflows/deploy.yml` (build Vite → `dist/` → GitHub Pages).
