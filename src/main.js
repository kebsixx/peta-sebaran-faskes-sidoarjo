import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './style.css'

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c])

const num = (n) => Number(n ?? 0).toLocaleString('id-ID')

// --- Peta dasar ---
const map = L.map('map', { zoomControl: true, attributionControl: false }).setView([-7.457, 112.719], 11)

const basemapHOT = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/">HOT</a>',
})
const basemapOSM = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
})
const basemapSatelit = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri, Source: Esri, Maxar, Earthstar Geographics',
  },
)
basemapHOT.addTo(map)
L.control
  .layers({ Terang: basemapHOT, OpenStreetMap: basemapOSM, Satelit: basemapSatelit }, null, {
    position: 'topright',
  })
  .addTo(map)

// --- Muat data GeoJSON (relatif: jalan di localhost, GitHub Pages, maupun Vercel) ---
async function loadGeoJSON(name) {
  const res = await fetch(`data/${name}.geojson`)
  if (!res.ok) throw new Error(`Gagal memuat data/${name}.geojson (${res.status})`)
  return res.json()
}

// --- Layer faskes ---
const WARNA = { RS: '#dc2626', Puskesmas: '#16a34a' }
const rsGroup = L.layerGroup()
const puskGroup = L.layerGroup()
const faskesIndex = []

function popupFaskes(p) {
  const baris = [
    `<strong style="font-size:14px">${esc(p.nama)}</strong>`,
    `${esc(p.jenis)}, Kec. ${esc(p.kecamatan)}`,
  ]
  if (p.alamat) baris.push(esc(p.alamat))
  return baris.join('<br>')
}

const statusEl = document.getElementById('statusMsg')
statusEl.textContent = 'Memuat data peta…'
let faskesData, bufferRSData, bufferPuskData, batasData
try {
  ;[faskesData, bufferRSData, bufferPuskData, batasData] = await Promise.all([
    loadGeoJSON('faskes'),
    loadGeoJSON('buffer_rs'),
    loadGeoJSON('buffer_puskesmas'),
    loadGeoJSON('batas_kecamatan'),
  ])
  statusEl.textContent = ''
} catch (err) {
  statusEl.textContent = 'Data peta gagal dimuat. Periksa koneksi, lalu muat ulang halaman.'
  statusEl.classList.add('text-red-700')
  throw err
}
L.geoJSON(faskesData, {
  pointToLayer(feature, latlng) {
    const p = feature.properties
    if (p.jenis === 'RS') {
      // Salib putih pada lingkaran merah: bentuk ikut membedakan RS, bukan warna saja.
      return L.marker(latlng, {
        icon: L.divIcon({
          className: '',
          html: '<div class="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-sm font-bold leading-none text-white ring-2 ring-white">+</div>',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      })
    }
    return L.circleMarker(latlng, {
      radius: 7,
      color: '#ffffff',
      weight: 1.6,
      fillColor: WARNA[p.jenis] ?? '#141414',
      fillOpacity: 0.95,
    })
  },
  onEachFeature(feature, layer) {
    const p = feature.properties
    layer.bindPopup(popupFaskes(p))
    const entry = { props: p, latlng: layer.getLatLng(), layer }
    faskesIndex.push(entry)
    ;(p.jenis === 'RS' ? rsGroup : puskGroup).addLayer(layer)
  },
})
map.addLayer(rsGroup)
map.addLayer(puskGroup)

// --- Buffer cakupan ---
const bufferRS = L.geoJSON(bufferRSData, {
  style: { color: '#e11d48', weight: 1.4, dashArray: '6 4', fillColor: '#fda4af', fillOpacity: 0.16 },
  onEachFeature(feature, layer) {
    layer.bindPopup('<strong>Buffer Rumah Sakit</strong><br>Radius 5.000 m (gabungan semua RS)')
  },
})
const bufferPusk = L.geoJSON(bufferPuskData, {
  style: { color: '#059669', weight: 1.4, dashArray: '6 4', fillColor: '#6ee7b7', fillOpacity: 0.14 },
  onEachFeature(feature, layer) {
    layer.bindPopup('<strong>Buffer Puskesmas</strong><br>Radius 3.000 m (gabungan semua puskesmas)')
  },
})
map.addLayer(bufferRS)
map.addLayer(bufferPusk)

// --- Batas kecamatan + statistik (hasil spatial join) ---
const batas = L.geoJSON(batasData, {
  style: { color: '#525252', weight: 1, fillColor: '#ffffff', fillOpacity: 0.05 },
  onEachFeature(feature, layer) {
    const p = feature.properties
    layer.bindPopup(
      [
        `<strong style="font-size:14px">Kec. ${esc(p.nama_kec)}</strong>`,
        `Penduduk 2024: ${num(p.jumlah_penduduk_2024)} jiwa`,
        `Rumah Sakit: ${num(p.jumlah_rs)} · Puskesmas: ${num(p.jumlah_puskesmas)}`,
        `Rasio: ${num(p.faskes_per_100rb_penduduk)} faskes / 100.000 penduduk`,
      ].join('<br>'),
    )
  },
})
map.addLayer(batas)
map.fitBounds(batas.getBounds().pad(0.04))

// --- Toggle layer dari panel ---
const GROUPS = { rs: rsGroup, pusk: puskGroup, buffer_rs: bufferRS, buffer_pusk: bufferPusk, batas }
document.querySelectorAll('[data-layer]').forEach((box) => {
  box.addEventListener('change', () => {
    const group = GROUPS[box.dataset.layer]
    if (!group) return
    if (box.checked) group.addTo(map)
    else map.removeLayer(group)
  })
})

// --- Pencarian nama faskes ---
const inputCari = document.getElementById('search')
const daftarHasil = document.getElementById('results')

function tampilkanHasil(list) {
  daftarHasil.innerHTML = ''
  if (list.length === 0) {
    const li = document.createElement('li')
    li.className = 'px-1 py-1.5 text-sm text-stone-500'
    li.textContent = 'Tidak ada faskes dengan nama itu. Coba kata kunci lain.'
    daftarHasil.append(li)
    return
  }
  for (const item of list) {
    const li = document.createElement('li')
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className =
      'flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm ring-1 ring-stone-200 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900'
    const dot = document.createElement('span')
    dot.className = 'h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white'
    dot.style.backgroundColor = WARNA[item.props.jenis] ?? '#141414'
    const teks = document.createElement('span')
    teks.textContent = `${item.props.nama}, ${item.props.jenis} (${item.props.kecamatan})`
    btn.append(dot, teks)
    btn.addEventListener('click', () => {
      map.flyTo(item.latlng, 14, { duration: 0.8 })
      setTimeout(() => item.layer.openPopup(), 850)
    })
    li.append(btn)
    daftarHasil.append(li)
  }
}

inputCari.addEventListener('input', () => {
  const q = inputCari.value.trim().toLowerCase()
  if (q.length < 2) {
    daftarHasil.innerHTML = ''
    return
  }
  const hasil = faskesIndex
    .filter((e) => e.props.nama.toLowerCase().includes(q))
    .slice(0, 8)
  tampilkanHasil(hasil)
})
inputCari.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') {
    const pertama = daftarHasil.querySelector('button')
    if (pertama) pertama.click()
  }
})

// --- Panel dapat dilipat (penting di layar kecil) ---
const panelBody = document.getElementById('panelBody')
document.getElementById('panelToggle').addEventListener('click', () => {
  panelBody.classList.toggle('hidden')
})
if (window.innerWidth < 640) panelBody.classList.add('hidden')
