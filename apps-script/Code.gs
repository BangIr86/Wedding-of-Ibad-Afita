/**
 * Google Apps Script — Backend RSVP & Buku Tamu Pernikahan Ibad & Afita
 *
 * Cara Setup:
 * 1. Buka Google Sheets baru, klik Extensions -> Apps Script.
 * 2. Tempel seluruh isi file ini ke Code.gs.
 * 3. Buka Project Settings -> Script Properties -> tambahkan:
 *    - Property: API_SECRET
 *    - Value   : (nilai acak rahasia yang sama dengan APPS_SCRIPT_SECRET di .env.local / Vercel)
 * 4. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Salin Web app URL ke APPS_SCRIPT_URL di .env.local / Vercel.
 */

var SHEET_NAME = "RSVP";
var HEADERS = ["Timestamp", "ID", "Nama", "Kehadiran", "Jumlah Tamu", "Ucapan"];
var ALLOWED_ATTENDANCE = ["Hadir", "Masih Ragu", "Tidak Hadir"];

function getApiSecret_() {
  return PropertiesService.getScriptProperties().getProperty("API_SECRET") || "";
}

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function verifySecret_(incomingSecret) {
  var expected = getApiSecret_();
  if (!expected) {
    return false;
  }
  return String(incomingSecret || "") === expected;
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Membersihkan tag HTML, karakter kontrol, membatasi panjang,
 * dan mencegah formula injection (=, +, -, @, tab, CR di awal sel).
 */
function sanitizeCell_(value, maxLength) {
  var str = String(value == null ? "" : value)
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength || 500);

  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function unescapeFormulaPrefix_(value) {
  var str = String(value == null ? "" : value);
  return str.charAt(0) === "'" ? str.slice(1) : str;
}

function doGet(e) {
  try {
    var secret = e && e.parameter ? e.parameter.secret : "";
    if (!verifySecret_(secret)) {
      return jsonOutput_({
        ok: false,
        error: "Unauthorized: API_SECRET tidak valid atau belum diatur.",
      });
    }

    var sheet = getOrCreateSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonOutput_({ ok: true, entries: [] });
    }

    var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    var entries = [];

    for (var i = values.length - 1; i >= 0; i--) {
      var row = values[i];
      var createdAt =
        row[0] instanceof Date ? row[0].toISOString() : String(row[0] || "");
      var id = String(row[1] || "row-" + (i + 2));
      var name = unescapeFormulaPrefix_(row[2]);
      var attendance = String(row[3] || "Hadir");
      var guests = Number(row[4] || 0);
      var message = unescapeFormulaPrefix_(row[5]);

      if (!name || !message) {
        continue;
      }

      entries.push({
        id: id,
        name: name,
        attendance:
          ALLOWED_ATTENDANCE.indexOf(attendance) !== -1 ? attendance : "Hadir",
        guests: isNaN(guests) ? 0 : Math.max(0, Math.min(4, Math.floor(guests))),
        message: message,
        createdAt: createdAt,
      });
    }

    return jsonOutput_({
      ok: true,
      entries: entries,
    });
  } catch (err) {
    return jsonOutput_({
      ok: false,
      error: "Terjadi kesalahan saat membaca data: " + String(err),
    });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOutput_({ ok: false, error: "Payload kosong." });
    }

    var payload = JSON.parse(e.postData.contents);
    if (!verifySecret_(payload.secret)) {
      return jsonOutput_({
        ok: false,
        error: "Unauthorized: API_SECRET tidak valid atau belum diatur.",
      });
    }

    var rawName = sanitizeCell_(payload.name, 80);
    var rawMessage = sanitizeCell_(payload.message, 500);
    var attendance = String(payload.attendance || "").trim();
    var guests = Number(payload.guests);

    if (unescapeFormulaPrefix_(rawName).length < 2) {
      return jsonOutput_({ ok: false, error: "Nama minimal 2 karakter." });
    }
    if (ALLOWED_ATTENDANCE.indexOf(attendance) === -1) {
      return jsonOutput_({ ok: false, error: "Status kehadiran tidak valid." });
    }
    if (unescapeFormulaPrefix_(rawMessage).length < 3) {
      return jsonOutput_({ ok: false, error: "Ucapan minimal 3 karakter." });
    }

    if (attendance === "Tidak Hadir") {
      guests = 0;
    } else if (isNaN(guests) || guests < 1 || guests > 4) {
      guests = 1;
    } else {
      guests = Math.floor(guests);
    }

    lock.waitLock(10000);
    var sheet = getOrCreateSheet_();
    var nowIso = new Date().toISOString();
    var id = Utilities.getUuid();

    sheet.appendRow([nowIso, id, rawName, attendance, guests, rawMessage]);

    return jsonOutput_({
      ok: true,
      entry: {
        id: id,
        name: unescapeFormulaPrefix_(rawName),
        attendance: attendance,
        guests: guests,
        message: unescapeFormulaPrefix_(rawMessage),
        createdAt: nowIso,
      },
    });
  } catch (err) {
    return jsonOutput_({
      ok: false,
      error: "Gagal menyimpan data RSVP: " + String(err),
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // Ignore if lock was not acquired
    }
  }
}
