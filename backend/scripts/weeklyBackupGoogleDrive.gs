// دا فایل شخصي وساتئ؛ نښلول شوې نسخه د بیک‌اپ محدود لاسرسي token لري.
var HOSPITAL_BACKUP_BASE = __BACKUP_URL__;
var HOSPITAL_BACKUP_TOKEN = __BACKUP_TOKEN__;

function installWeeklyHospitalBackup() {
  var properties = PropertiesService.getScriptProperties();
  var folderId = properties.getProperty('HOSPITAL_BACKUP_FOLDER_ID');
  if (!folderId) {
    var created = DriveApp.createFolder('Hospital Rx Weekly Backups');
    folderId = created.getId();
    properties.setProperty('HOSPITAL_BACKUP_FOLDER_ID', folderId);
  }
  var folder = privateBackupFolder(folderId);
  // یوازې د همدې سکرېپټ خپل تکراري مهالویشونه بدلوو؛ فایلونه نه حذفوو.
  for (var trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === 'runWeeklyHospitalBackup') ScriptApp.deleteTrigger(trigger);
  }
  ScriptApp.newTrigger('runWeeklyHospitalBackup').timeBased().everyWeeks(1)
    .onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(2).inTimezone('Asia/Kabul').create();
  backupRequest('/connect', {});
  console.log('Weekly backup folder: ' + folder.getUrl());
  runWeeklyHospitalBackup();
}

function runWeeklyHospitalBackup() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw new Error('Another weekly backup is running.');
  try {
    var properties = PropertiesService.getScriptProperties();
    var folder = privateBackupFolder(properties.getProperty('HOSPITAL_BACKUP_FOLDER_ID'));
    // فایل ساتل شوی وي خو ځواب پرې شوی وي، یوازې رسید بیا لېږو.
    var pending = properties.getProperty('HOSPITAL_BACKUP_PENDING_RECEIPT');
    if (pending) {
      var receipt = JSON.parse(pending);
      var saved = DriveApp.getFileById(receipt.fileId);
      if (saved.isTrashed()) throw new Error('The pending backup file is in Trash. Restore it before retrying.');
      backupRequest('/receipt', receipt);
      properties.deleteProperty('HOSPITAL_BACKUP_PENDING_RECEIPT');
      return;
    }
    var response = backupRequest('/run');
    if (response.getResponseCode() === 204) return;
    var headers = response.getAllHeaders();
    var runId = backupHeader(headers, 'X-Backup-Run-Id');
    var type = backupHeader(headers, 'Content-Type');
    var disposition = backupHeader(headers, 'Content-Disposition');
    var filename = /filename="(hospital-rx-weekly-[a-zA-Z0-9_.:-]+\.hrxbackup)"/.exec(disposition);
    if (!/^[a-f0-9-]{36}$/.test(runId) || type.indexOf('application/octet-stream') < 0 || !filename) throw new Error('The server did not return an encrypted backup.');
    var blob = response.getBlob().setName(filename[1]).setContentType('application/octet-stream');
    var file = folder.createFile(blob);
    file.setDescription('Hospital Rx encrypted weekly backup. Keep the recovery password separately.');
    var receipt = { runId: runId, fileId: file.getId() };
    properties.setProperty('HOSPITAL_BACKUP_PENDING_RECEIPT', JSON.stringify(receipt));
    backupRequest('/receipt', receipt);
    properties.deleteProperty('HOSPITAL_BACKUP_PENDING_RECEIPT');
    console.log('Encrypted weekly backup saved successfully.');
  } finally { lock.releaseLock(); }
}

function privateBackupFolder(folderId) {
  if (!folderId) throw new Error('Run installWeeklyHospitalBackup first.');
  var folder = DriveApp.getFolderById(folderId);
  if (folder.isTrashed() || folder.getSharingAccess() !== DriveApp.Access.PRIVATE
    || folder.getEditors().length || folder.getViewers().length) throw new Error('Keep the backup folder private.');
  return folder;
}

function backupHeader(headers, name) {
  for (var key in headers) if (key.toLowerCase() === name.toLowerCase()) return String(headers[key]);
  return '';
}

function backupRequest(path, body) {
  if (!/^https:\/\/[^/]+\/api\/settings\/backups\/automatic$/.test(HOSPITAL_BACKUP_BASE)
    || !/^[a-f0-9]{64}$/.test(HOSPITAL_BACKUP_TOKEN)) throw new Error('Download a fresh private setup file from Hospital Rx.');
  for (var attempt = 0; attempt < 3; attempt++) {
    var response = null;
    try {
      response = UrlFetchApp.fetch(HOSPITAL_BACKUP_BASE + path, {
        method: 'post', headers: { Authorization: 'Bearer ' + HOSPITAL_BACKUP_TOKEN },
        contentType: 'application/json', payload: JSON.stringify(body || {}),
        muteHttpExceptions: true, followRedirects: false,
      });
    } catch (error) {
      if (attempt === 2) throw new Error('Unable to reach the hospital backup service. Retry this function later.');
    }
    if (response) {
      var status = response.getResponseCode();
      if (status >= 200 && status < 300) return response;
      if (status < 500) throw new Error('Backup request rejected (HTTP ' + status + '). Check the private setup and system status.');
    }
    if (attempt < 2) Utilities.sleep(10000);
  }
  throw new Error('The hospital backup service is temporarily unavailable. Retry later.');
}
