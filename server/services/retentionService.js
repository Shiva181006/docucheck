const cron = require('node-cron');
const env = require('../config/env');
const Document = require('../models/Document');
const Report = require('../models/Report');
const { deleteEncryptedFile } = require('../utils/storage');

let isCleanupRunning = false;

/**
 * Deletes encrypted files, Document records, and Report records older than `retentionHours`.
 * Always deletes the encrypted file on disk BEFORE removing the DB record so transient
 * filesystem errors never leave orphaned unreferenced files on disk.
 * Safe to run multiple times (idempotent; missing files are ignored).
 * Logs only aggregate counts—never filenames, document types, or personal data.
 */
async function runRetentionCleanup({
  retentionHours = env.RETENTION_HOURS,
  now = new Date(),
} = {}) {
  const cutoff = new Date(now.getTime() - retentionHours * 60 * 60 * 1000);

  const expiredDocs = await Document.find({ createdAt: { $lt: cutoff } }).select(
    '_id storedFileName'
  );

  let deletedDocuments = 0;
  for (const doc of expiredDocs) {
    await deleteEncryptedFile(doc.storedFileName);
    const delRes = await Document.deleteOne({ _id: doc._id });
    deletedDocuments += delRes?.deletedCount ?? 1;
  }

  const reportDel = await Report.deleteMany({ generatedAt: { $lt: cutoff } });
  const deletedReports = reportDel?.deletedCount ?? 0;

  console.log(
    `[Retention] Cleanup complete: ${deletedDocuments} expired document(s), ${deletedReports} expired report(s) removed.`
  );

  return {
    deletedDocuments,
    deletedReports,
    cutoff,
  };
}

/**
 * Starts the hourly node-cron retention scheduler and performs an initial startup sweep.
 */
function startRetentionScheduler() {
  const task = cron.schedule('0 * * * *', async () => {
    if (isCleanupRunning) return;
    isCleanupRunning = true;
    try {
      await runRetentionCleanup();
    } catch (error) {
      console.error(`[Retention] Scheduled cleanup failed: ${error.message}`);
    } finally {
      isCleanupRunning = false;
    }
  });

  // Run an initial sweep without blocking server startup
  runRetentionCleanup().catch((error) => {
    console.error(`[Retention] Initial cleanup failed: ${error.message}`);
  });

  return task;
}

module.exports = {
  runRetentionCleanup,
  startRetentionScheduler,
};
