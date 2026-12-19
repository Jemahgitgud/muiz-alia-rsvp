const SPREADSHEET_ID = "1g-s3XvWk5vJKeNJegoE7MdkmfYoluygn7fcd7FbfiDM";
const SHEET_NAME = "RSVPs";
const BACKGROUND_MUSIC_URL = "https://drive.usercontent.google.com/download?id=1e3Lw0fQhuha_ooOt8c_qGeWcFFdgLjx6&export=view";
const HEADERS = [
  "Submitted at",
  "Name",
  "Email",
  "Attending",
  "Guest count",
  "Dietary needs",
  "Message"
];

function doGet(event) {
  const template = HtmlService.createTemplateFromFile("Index");
  template.webAppUrl = ScriptApp.getService().getUrl() || "";
  template.backgroundMusicUrl = BACKGROUND_MUSIC_URL;
  template.isOpen = Boolean(event && event.parameter && event.parameter.open === "1");
  return template.evaluate()
    .setTitle("Undangan Perkahwinan Muiz & Alia")
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function setupSheet() {
  const sheet = getSheet_();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
}

function doPost(event) {
  let lock;
  let lockAcquired = false;
  try {
    const data = (event && event.parameter) || {};
    const name = cleanText_(data.name, 120);
    const email = cleanText_(data.email, 254);
    const attending = data.attending;
    const message = cleanText_(data.message, 500);

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return resultPage_(false, "Sila masukkan nama dan alamat e-mel yang sah.");
    }
    if (attending !== "yes" && attending !== "no") {
      return resultPage_(false, "Sila pilih sama ada anda akan hadir.");
    }

    const guestCount = attending === "yes" ? Number(data.guestCount) : 0;
    if (attending === "yes" && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 8)) {
      return resultPage_(false, "Bilangan tetamu mestilah antara 1 hingga 8 orang.");
    }

    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    lockAcquired = true;
    const sheet = getSheet_();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([
      new Date(),
      safeCellText_(name),
      safeCellText_(email),
      attending === "yes" ? "Joyfully accepts" : "Regretfully declines",
      guestCount,
      "",
      safeCellText_(message)
    ]);

    return resultPage_(true, "");
  } catch (error) {
    const errorReference = Utilities.getUuid().slice(0, 8);
    console.error("RSVP submission failed (" + errorReference + "):", error);
    return resultPage_(
      false,
      "Maaf, jawapan anda tidak dapat disimpan buat masa ini. Sila cuba lagi atau maklumkan kepada pasangan dengan kod rujukan " + errorReference + "."
    );
  } finally {
    if (lockAcquired) {
      lock.releaseLock();
    }
  }
}

function getSheet_() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID === "PASTE_YOUR_GOOGLE_SHEET_ID_HERE") {
    throw new Error("Set SPREADSHEET_ID in Code.gs before deploying.");
  }

  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  return spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
}

function cleanText_(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function safeCellText_(value) {
  return /^[=+\-@]/.test(value.trimStart()) ? "'" + value : value;
}

function resultPage_(ok, message) {
  const result = JSON.stringify({
    type: "rsvp-submit-result",
    ok: ok,
    message: message
  }).replace(/</g, "\\u003c");

  const html = "<!doctype html><html><head><meta charset=\"utf-8\"></head><body>" +
    "<script>window.parent.postMessage(" + result + ", \"*\");</script>" +
    "</body></html>";
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
