const SPREADSHEET_ID = "1g-s3XvWk5vJKeNJegoE7MdkmfYoluygn7fcd7FbfiDM";
const SHEET_NAME = "RSVPs";
const BACKGROUND_MUSIC_URL = "https://drive.usercontent.google.com/download?id=1e3Lw0fQhuha_ooOt8c_qGeWcFFdgLjx6&export=view";
const HEADERS = [
  "Submitted at",
  "Name",
  "Email (legacy)",
  "Attending",
  "Guest count",
  "Dietary needs",
  "Message",
  "Phone",
  "Public wish"
];

function doGet(event) {
  const parameters = (event && event.parameter) || {};
  if (parameters.action === "wishes") {
    return publicWishesResponse_(parameters.callback);
  }

  const template = HtmlService.createTemplateFromFile("Index");
  template.webAppUrl = ScriptApp.getService().getUrl() || "";
  template.backgroundMusicUrl = BACKGROUND_MUSIC_URL;
  template.isOpen = parameters.open === "1";
  return template.evaluate()
    .setTitle("Undangan Perkahwinan Muiz & Alia")
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function setupSheet() {
  ensureSheetHeaders_(getSheet_());
}

function doPost(event) {
  let lock;
  let lockAcquired = false;
  let submissionId = "";
  try {
    const data = (event && event.parameter) || {};
    submissionId = cleanText_(data.submissionId, 64);
    const name = cleanText_(data.name, 120);
    const phone = cleanText_(data.phone, 32);
    const phoneDigits = phone.replace(/\D/g, "");
    const attending = data.attending;
    const message = cleanText_(data.message, 500);
    const phoneIsValid = /^[+]?[0-9 ()-]+$/.test(phone) &&
      phoneDigits.length >= 8 &&
      phoneDigits.length <= 15;

    if (!name || !phoneIsValid) {
      return resultPage_(false, "Sila masukkan nama dan nombor telefon yang sah.", submissionId);
    }
    if (attending !== "yes" && attending !== "no") {
      return resultPage_(false, "Sila pilih sama ada anda akan hadir.", submissionId);
    }

    const guestCount = attending === "yes" ? Number(data.guestCount) : 0;
    if (attending === "yes" && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 8)) {
      return resultPage_(false, "Bilangan tetamu mestilah antara 1 hingga 8 orang.", submissionId);
    }
    const publicWish = attending === "yes" && message
      ? normalizePublicWish_(data.publishWish)
      : "";

    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    lockAcquired = true;
    const sheet = getSheet_();
    ensureSheetHeaders_(sheet);
    const attendingLabel = attending === "yes" ? "Joyfully accepts" : "Regretfully declines";
    const duplicate = findMatchingSubmission_(sheet, {
      name: name,
      phoneDigits: phoneDigits,
      attendingLabel: attendingLabel,
      guestCount: guestCount,
      message: message
    });
    if (duplicate) {
      if (duplicate.publicWish !== publicWish) {
        sheet.getRange(duplicate.rowNumber, 9).setValue(publicWish);
      }
      return resultPage_(true, "", submissionId);
    }

    sheet.appendRow([
      new Date(),
      safeCellText_(name),
      "",
      attendingLabel,
      guestCount,
      "",
      safeCellText_(message),
      safeCellText_(phone),
      publicWish
    ]);

    return resultPage_(true, "", submissionId);
  } catch (error) {
    const errorReference = Utilities.getUuid().slice(0, 8);
    console.error(JSON.stringify({
      event: "rsvp_submission_failed",
      reference: errorReference,
      message: error instanceof Error ? error.message : String(error)
    }));
    return resultPage_(
      false,
      "Maaf, jawapan anda tidak dapat disimpan buat masa ini. Sila cuba lagi atau maklumkan kepada pasangan dengan kod rujukan " + errorReference + ".",
      submissionId
    );
  } finally {
    if (lockAcquired) {
      lock.releaseLock();
    }
  }
}

function ensureSheetHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    return;
  }

  const columnCount = Math.max(sheet.getLastColumn(), HEADERS.length);
  const currentHeaders = sheet.getRange(1, 1, 1, columnCount).getValues()[0];
  if (currentHeaders[2] === "Email") {
    sheet.getRange(1, 3).setValue("Email (legacy)");
  }

  const dietaryNeedsHeader = String(currentHeaders[5] || "").trim();
  const messageHeader = String(currentHeaders[6] || "").trim();
  const phoneHeader = String(currentHeaders[7] || "").trim();
  const publicWishHeader = String(currentHeaders[8] || "").trim();
  if (dietaryNeedsHeader === "Message" &&
      messageHeader === "Phone" &&
      phoneHeader === "Public wish" &&
      !publicWishHeader) {
    const dataRowCount = sheet.getLastRow() - 1;
    if (dataRowCount > 0) {
      const oldColumns = sheet.getRange(2, 6, dataRowCount, 4).getValues();
      if (oldColumns.some((row) => row[3])) {
        throw new Error("Column I contains data; no legacy RSVP columns were moved.");
      }
      const migratedColumns = oldColumns.map((row) => [
        row[0] || "",
        row[1] || "",
        row[2] || ""
      ]);
      sheet.getRange(2, 7, dataRowCount, 3).setValues(migratedColumns);
      sheet.getRange(2, 6, dataRowCount, 1).clearContent();
    }
    sheet.getRange(1, 6).setValue("Dietary needs");
    sheet.getRange(1, 7).setValue("Message");
    sheet.getRange(1, 8).setValue("Phone");
    sheet.getRange(1, 9).setValue("Public wish");
  } else if (dietaryNeedsHeader === "Message" &&
      (!messageHeader || messageHeader === "Message")) {
    const dataRowCount = sheet.getLastRow() - 1;
    let conflictingRows = [];
    if (dataRowCount > 0) {
      const oldMessageColumns = sheet.getRange(2, 6, dataRowCount, 2).getValues();
      const conflictingIndexes = new Set();
      const migratedMessages = oldMessageColumns.map((row, index) => {
        const oldMessage = row[0];
        const currentMessage = row[1];
        if (oldMessage && currentMessage && String(oldMessage) !== String(currentMessage)) {
          conflictingRows.push(index + 2);
          conflictingIndexes.add(index);
          return [currentMessage];
        }
        return [currentMessage || oldMessage || ""];
      });
      const retainedLegacyMessages = oldMessageColumns.map((row, index) => [
        conflictingIndexes.has(index) ? row[0] : ""
      ]);
      sheet.getRange(2, 7, dataRowCount, 1).setValues(migratedMessages);
      sheet.getRange(2, 6, dataRowCount, 1).setValues(retainedLegacyMessages);
      if (conflictingRows.length) {
        const publicWishValues = sheet.getRange(2, 9, dataRowCount, 1).getValues();
        conflictingRows.forEach((rowNumber) => {
          publicWishValues[rowNumber - 2][0] = "";
        });
        sheet.getRange(2, 9, dataRowCount, 1).setValues(publicWishValues);
        console.warn(JSON.stringify({
          event: "rsvp_message_migration_conflict",
          rows: conflictingRows
        }));
      }
    }
    sheet.getRange(1, 6).setValue(conflictingRows.length ? "Legacy Message" : "Dietary needs");
    sheet.getRange(1, 7).setValue("Message");
  } else {
    if (dietaryNeedsHeader &&
        dietaryNeedsHeader !== "Dietary needs" &&
        dietaryNeedsHeader !== "Legacy Message") {
      throw new Error("Column F must be labeled Dietary needs, Legacy Message, or Message before RSVP updates can be saved.");
    }
    if (messageHeader && messageHeader !== "Message") {
      throw new Error("Column G must be labeled Message before RSVP updates can be saved.");
    }
    if (!dietaryNeedsHeader) {
      sheet.getRange(1, 6).setValue("Dietary needs");
    }
    if (!messageHeader) {
      sheet.getRange(1, 7).setValue("Message");
    }
  }

  const updatedHeaders = sheet.getRange(1, 1, 1, columnCount).getValues()[0];
  if (updatedHeaders[7] && updatedHeaders[7] !== "Phone") {
    throw new Error("Column H must be empty or labeled Phone before RSVP updates can be saved.");
  }
  if (!updatedHeaders[7]) {
    sheet.getRange(1, 8).setValue("Phone");
  }
  if (updatedHeaders[8] && updatedHeaders[8] !== "Public wish") {
    throw new Error("Column I must be empty or labeled Public wish before RSVP updates can be saved.");
  }
  if (!updatedHeaders[8]) {
    sheet.getRange(1, 9).setValue("Public wish");
  }
}

function findMatchingSubmission_(sheet, submission) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return null;
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    const row = rows[index];
    const rowPhoneDigits = String(row[7] || "").replace(/\D/g, "");
    if (
      normalizeName_(row[1]) === normalizeName_(submission.name) &&
      rowPhoneDigits === submission.phoneDigits &&
      String(row[3] || "") === submission.attendingLabel &&
      Number(row[4] || 0) === submission.guestCount &&
      normalizeMessage_(row[6]) === normalizeMessage_(submission.message)
    ) {
      return {
        rowNumber: index + 2,
        publicWish: normalizePublicWish_(row[8])
      };
    }
  }

  return null;
}

function normalizeName_(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeMessage_(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function normalizePublicWish_(value) {
  const permission = String(value || "").trim().toLowerCase();
  return permission === "yes" || permission === "named" ? permission : "";
}

function publicWishesResponse_(callback) {
  const safeCallback = String(callback || "");
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(safeCallback)) {
    return ContentService.createTextOutput("Invalid callback.")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  let payload;
  try {
    payload = { wishes: getPublicWishes_() };
  } catch (error) {
    const errorReference = Utilities.getUuid().slice(0, 8);
    console.error("Could not load public wishes (" + errorReference + "):", error);
    payload = {
      error: "Ucapan belum dapat dimuatkan. Rujukan " + errorReference + ".",
      wishes: []
    };
  }

  const response = safeCallback + "(" +
    JSON.stringify(payload).replace(/</g, "\\u003c") +
    ");";
  return ContentService.createTextOutput(response)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function getPublicWishes_() {
  const sheet = getSheet_();
  ensureSheetHeaders_(sheet);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return [];
  }

  const columnCount = Math.max(sheet.getLastColumn(), HEADERS.length);
  const headers = sheet.getRange(1, 1, 1, columnCount).getDisplayValues()[0];
  const nameIndex = headers.indexOf("Name");
  const messageIndex = headers.indexOf("Message");
  const publicWishIndex = headers.indexOf("Public wish");
  if (nameIndex < 0 || messageIndex < 0 || publicWishIndex < 0) {
    throw new Error("The RSVP sheet is missing the Name, Message, or Public wish column.");
  }

  const firstDataRow = Math.max(2, lastRow - 499);
  const rows = sheet.getRange(
    firstDataRow,
    1,
    lastRow - firstDataRow + 1,
    columnCount
  ).getDisplayValues();
  return rows
    .map((row) => {
      const permission = normalizePublicWish_(row[publicWishIndex]);
      const message = String(row[messageIndex] || "").trim();
      if (!message || !permission) {
        return null;
      }

      const wish = { message: message.slice(0, 500) };
      if (permission === "named") {
        const name = String(row[nameIndex] || "").trim();
        if (!name) {
          return null;
        }
        wish.name = name.slice(0, 120);
      }
      return wish;
    })
    .filter(Boolean)
    .slice(-50)
    .reverse();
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

function resultPage_(ok, message, submissionId) {
  const result = JSON.stringify({
    type: "rsvp-submit-result",
    ok: ok,
    message: message,
    submissionId: submissionId
  }).replace(/</g, "\\u003c");

  const html = "<!doctype html><html><head><meta charset=\"utf-8\"></head><body>" +
    "<script>window.top.postMessage(" + result + ", \"*\");</script>" +
    "</body></html>";
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
