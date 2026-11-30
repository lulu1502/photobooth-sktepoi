// ============================================================
// Google Apps Script - terima foto dari photobooth dan simpan
// ke folder Google Drive.
// Setup: lihat README.md, Bahagian 1.
// ============================================================

// ID folder Google Drive anda (bahagian selepas /folders/ dalam pautan folder)
const FOLDER_ID = '1v5ptCBIisF8BDaDfFQkJHZ41zlxS1ZXz'; // Gambar Majlis Apresiasi (Drive peribadi)

// Hanya terima nama fail yang betul, contoh:
// SKTepoi2026_biru_potret_2026-11-30_14-05-09.jpg
const NAME_PATTERN = /^SKTepoi2026_(biru|emas)_(potret|landskap)_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.jpg$/;

// Had saiz fail (bait). 15 MB.
const MAX_BYTES = 15 * 1024 * 1024;

// Semakan pantas: pautan /exec dibuka di pelayar akan papar mesej ini.
function doGet() {
  return jsonOut({ ok: true, message: 'Photobooth SK Tepoi 2026 berjalan.' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const name = String(body.name || '');
    if (!NAME_PATTERN.test(name)) {
      return jsonOut({ ok: false, error: 'Nama fail tidak sah.' });
    }

    const bytes = Utilities.base64Decode(String(body.data || ''));
    if (bytes.length === 0 || bytes.length > MAX_BYTES) {
      return jsonOut({ ok: false, error: 'Saiz fail tidak sah.' });
    }

    // Semak fail JPEG sebenar (bait pertama: FF D8 FF)
    const isJpeg = bytes[0] === -1 && bytes[1] === -40 && bytes[2] === -1;
    if (!isJpeg) {
      return jsonOut({ ok: false, error: 'Hanya fail JPEG dibenarkan.' });
    }

    const blob = Utilities.newBlob(bytes, 'image/jpeg', name);
    const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
    return jsonOut({ ok: true, id: file.getId(), name: name });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
