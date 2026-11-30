# Photobooth Majlis Apresiasi dan Graduasi SK Tepoi 2026

Aplikasi web (PWA) untuk tetamu. Tiada log masuk. Tetamu cukup buka pautan.

---

## Bahagian 1: Sambung ke Google Drive (anda buat sendiri, ±10 minit)

Anda perlu buat langkah ini sekali sahaja.

1. Buka **https://script.google.com** dan log masuk dengan akaun Google anda (akaun yang memiliki folder Drive).
2. Klik **Projek Baharu** (New project).
3. Padam semua kod sedia ada dalam editor.
4. Buka fail [apps-script/Code.gs](apps-script/Code.gs), salin **semua** kandungannya, dan tampal ke editor.
5. Semak `FOLDER_ID` di baris atas. Ia sudah diisi dengan ID folder anda.
6. Klik ikon **disket** (Save) dan beri nama projek, contoh `Photobooth SK Tepoi`.
7. Klik **Deploy** → **New deployment**.
8. Klik ikon gear ⚙ di sebelah "Select type", pilih **Web app**.
9. Isi:
   - **Execute as**: **Me** (saya)
   - **Who has access**: **Anyone**
10. Klik **Deploy**. Kali pertama, klik **Authorize access**, pilih akaun anda, klik **Advanced** → **Go to ... (unsafe)** → **Allow**. Ini normal kerana skrip anda sendiri.
11. Salin **Web app URL** yang berakhir dengan `/exec`.
12. Buka fail [config.js](config.js), tukar teks `PASTE_LINK_EXEC_DI_SINI` kepada link tadi, dalam tanda `' '`.

**Ujian:** tampal link `/exec` dalam tab pelayar baharu. Jika nampak tulisan `"ok":true`, ia berjaya.

**Penting:** jika anda tukar kod `Code.gs` kemudian, buat **Deploy → Manage deployments → Edit (✏) → New version → Deploy**. Link `/exec` kekal sama.

---

## Bahagian 2: Hosting percuma di GitHub Pages

1. Daftar akaun di **https://github.com** (percuma).
2. Klik **+** → **New repository**. Beri nama, contoh `photobooth-sktepoi`. Pilih **Public**. Klik **Create repository**.
3. Klik **uploading an existing file**, kemudian seret **semua fail dan folder** dalam folder `photobooth` ke halaman itu. Klik **Commit changes**.
4. Pergi ke **Settings** → **Pages**.
5. Di **Source**, pilih **Deploy from a branch**. Pilih **main** dan **/ (root)**. Klik **Save**.
6. Tunggu 1–2 minit. Pautan anda akan jadi seperti:
   `https://NAMA-ANDA.github.io/photobooth-sktepoi/`
   Pautan inilah yang diberi kepada tetamu.

**Nota:** PWA dan kamera hanya berfungsi melalui `https://`. GitHub Pages sudah guna `https`.

---

## Bahagian 3: Pasang di telefon

### iPhone (Safari sahaja)
1. Buka pautan di **Safari** (bukan Chrome).
2. Tekan butang **Kongsi** (kotak dengan anak panah ke atas).
3. Pilih **Tambah ke Skrin Utama** → **Tambah**.

### Android (Chrome)
1. Buka pautan di Chrome.
2. Tekan butang **Install app** dalam aplikasi, atau menu ⋮ → **Pasang aplikasi** / **Add to Home screen**.

### Windows (Edge atau Chrome)
1. Buka pautan.
2. Tekan butang **Install app**, atau ikon pasang di bar alamat.

Selepas pasang, aplikasi boleh dibuka dari skrin utama dan berfungsi walaupun tiada internet (selepas lawatan pertama).

### Simpan foto di iPhone
- Di iPhone, muat turun biasa masuk ke aplikasi **Fail**, bukan **Foto**.
- Sebab itu butang di iPhone bertulis **Simpan ke Foto**. Ia membuka menu Kongsi. Pilih **Simpan Imej**.

---

## Bahagian 4: Cara guna (untuk tetamu)

1. **Pilih warna** (Emas/Biru). Pilihan diingat.
2. **Pilih bingkai**: Potret atau Landskap. Kemudian pilih bingkai.
3. **Kamera**: laras **zum** jika mahu. Tekan **Ambil Gambar**. Kiraan 3-2-1 bermula.
4. **Hasil**: tekan **Muat Turun** (Android/Windows) atau **Simpan ke Foto** (iPhone). Tekan **Ambil Semula** untuk gambar baharu.

**Status simpanan:**
- *Sedang menyimpan…* – foto sedang dihantar.
- *Tersimpan ✔* – foto sudah masuk folder Google Drive.
- *Menunggu sambungan internet* – foto disimpan dalam telefon dan akan dihantar sendiri bila internet pulih.

---

## Bahagian 5: Nama fail

Format: `SKTepoi2026_<warna>_<potret|landskap>_<tarikh>_<masa>.jpg`
Contoh: `SKTepoi2026_biru_potret_2026-11-30_14-05-09.jpg`

---

## Bahagian 6: Tukar bingkai

Bingkai ada dalam folder [frames](frames/). Senarai bingkai ada dalam [frames/frames.json](frames/frames.json).
- Setiap bingkai ialah fail PNG dengan **tetingkap telus** di tengah.
- Untuk tukar warna bingkai, tukar `"colour"` dalam `frames.json` kepada `"emas"` atau `"biru"`.
- Selepas tukar fail, tambah nama fail baharu dalam `sw.js` (bahagian `ASSETS`) dan tukar `CACHE` kepada `v2`, supaya telefon ambil versi baharu.

---

## Masalah biasa

| Masalah | Penyelesaian |
|---|---|
| Kamera tidak berfungsi | Benarkan akses kamera dalam tetapan pelayar/telefon. Guna **Galeri** jika perlu. |
| Foto tidak masuk Drive | Semak `config.js` sudah diisi. Pastikan deployment **Anyone** dan **Me**. |
| Pautan `/exec` beri ralat | Buat **New version** semula selepas tukar kod. |
| Aplikasi tidak kemas kini | Tutup dan buka semula. Atau tukar nombor `CACHE` dalam `sw.js`. |

---

## Ujian yang telah dibuat

Lihat laporan ujian dalam perbualan (skrin telefon dan desktop, serta sampel foto untuk kedua-dua warna dan orientasi).
