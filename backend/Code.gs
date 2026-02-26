/**
 * Google Apps Script backend for the Form Builder & CRUD system.
 * Deploy as a web app and point your frontend to these endpoints.
 *
 * Sheet names: "Schemas" (form definitions), and one sheet per form for entries
 * (e.g. "Form_<formId>" or use a single "Entries" sheet with formId column).
 */

const SHEET_SCHEMAS = 'Schemas';
const FOLDER_DRIVE_UPLOADS = 'Form Uploads'; // Create this folder in Drive

/**
 * Saves the form schema (JSON) to the 'Schemas' sheet.
 * POST body: { schema: FormDefinition }
 * Returns: { id, name, updatedAt }
 */
function saveSchema(json) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_SCHEMAS) || ss.insertSheet(SHEET_SCHEMAS);
  ensureHeaderRow(sheet, ['id', 'name', 'schemaJson', 'updatedAt']);

  var schema = json.schema || json;
  var id = schema.id && schema.id !== 'new-form' ? schema.id : 'form-' + Date.now();
  var name = schema.name || 'Untitled Form';
  var updatedAt = new Date().toISOString();

  var data = sheet.getDataRange().getValues();
  var header = data[0];
  var idCol = header.indexOf('id');
  var nameCol = header.indexOf('name');
  var schemaCol = header.indexOf('schemaJson');
  var updatedCol = header.indexOf('updatedAt');

  var rowIndex = -1;
  for (var i = 1; i < data.length; i++) {
    if (data[i][idCol] === id) {
      rowIndex = i + 1;
      break;
    }
  }

  var row = [id, name, JSON.stringify(schema), updatedAt];
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, rowIndex, 4).setValues([row]);
  } else {
    sheet.appendRow(row);
  }

  return { id: id, name: name, updatedAt: updatedAt };
}

/**
 * Appends one form entry to the target sheet.
 * POST body: { formId, formData: Record<fieldId, value> }
 * Returns: { id, formId, submittedAt }
 */
function submitEntry(formId, formData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = 'Form_' + formId;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    var headers = ['id', 'submittedAt'].concat(Object.keys(formData || {}));
    sheet.appendRow(headers);
  }

  var id = 'sub-' + Date.now() + '-' + Math.random().toString(36).slice(2, 11);
  var submittedAt = new Date().toISOString();
  var data = sheet.getDataRange().getValues();
  var header = data[0];
  var row = [id, submittedAt];
  for (var i = 2; i < header.length; i++) {
    var key = header[i];
    row.push(formData[key] !== undefined ? (Array.isArray(formData[key]) ? formData[key].join(', ') : formData[key]) : '');
  }
  sheet.appendRow(row);
  return { id: id, formId: formId, submittedAt: submittedAt };
}

/**
 * Fetches all entries for a form from the target sheet.
 * GET query: formId
 * Returns: Array<{ id, formId, answers, submittedAt }>
 */
function fetchData(formId) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = 'Form_' + formId;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];

  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  var header = data[0];
  var idCol = 0;
  var submittedCol = 1;
  var results = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var answers = {};
    for (var j = 2; j < header.length; j++) {
      answers[header[j]] = row[j] !== undefined ? String(row[j]) : '';
    }
    results.push({
      id: row[idCol],
      formId: formId,
      answers: answers,
      submittedAt: row[submittedCol] || new Date().toISOString()
    });
  }
  return results;
}

/**
 * Uploads a base64 file to Google Drive and returns the file URL.
 * POST body: { base64, fileName? }
 * Returns: { url }
 */
function uploadFile(base64, fileName) {
  var folder = getOrCreateFolder(FOLDER_DRIVE_UPLOADS);
  var blob = Utilities.newBlob(Utilities.base64Decode(base64));
  if (fileName) blob.setName(fileName);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: file.getUrl() };
}

function ensureHeaderRow(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
}

function getOrCreateFolder(name) {
  var iter = DriveApp.getRootFolder().getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return DriveApp.getRootFolder().createFolder(name);
}

// —— Web app entrypoints (doGet / doPost) ——
// Expose via doPost and doGet; parse request and call the functions above,
// then return JSON. Example:
//
// function doPost(e) {
//   var params = JSON.parse(e.postData.contents);
//   var action = params.action;
//   var result;
//   if (action === 'saveSchema') result = saveSchema(params.json || params);
//   else if (action === 'submitEntry') result = submitEntry(params.formId, params.formData);
//   else if (action === 'uploadFile') result = uploadFile(params.base64, params.fileName);
//   else return ContentService.createTextOutput(JSON.stringify({ error: 'Unknown action' })).setMimeType(ContentService.MimeType.JSON);
//   return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
// }
//
// function doGet(e) {
//   var formId = e.parameter.formId;
//   if (e.parameter.action === 'fetchData' && formId) {
//     var result = fetchData(formId);
//     return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
//   }
//   return ContentService.createTextOutput(JSON.stringify({ error: 'Missing formId or action' })).setMimeType(ContentService.MimeType.JSON);
// }
