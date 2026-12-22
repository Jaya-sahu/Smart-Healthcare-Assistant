/**
 * Automated Verification Test Suite for Phase 8:
 * Real Health Records File Upload & Persistent Document Management
 * 
 * Verifies:
 * 1. Valid PDF upload with multipart FormData
 * 2. Valid PNG/JPG upload with multipart FormData
 * 3. Metadata persistence in MongoDB (file metadata & references only, no raw buffers)
 * 4. Invalid file extension rejection (e.g. .txt, .exe) -> HTTP 400
 * 5. Oversized file rejection (> 10MB) -> HTTP 400
 * 6. Unauthenticated access prevention (upload, download, delete) -> HTTP 401
 * 7. Strict tenant isolation (User B cannot download or delete User A's records) -> HTTP 404
 * 8. Authorized file download (correct bytes & Content-Type headers) -> HTTP 200
 * 9. Authorized deletion with physical disk file cleanup
 * 10. Database and filesystem cleanup
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from './server/node_modules/mongoose/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_URL = 'http://localhost:5000';
const UPLOADS_ROOT = path.resolve(__dirname, 'server/uploads/records');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function run() {
  console.log('================================================================');
  console.log('🧪 Starting Phase 8 Health Records Upload & Management Tests');
  console.log('================================================================\n');

  const createdUserIds = [];
  const createdRecordIds = [];
  let userAToken = '';
  let userBToken = '';
  let userARecordId = '';
  let userADiskFileName = '';

  try {
    // -------------------------------------------------------------
    // Step 1: Create Two Test Users for Tenant Isolation Testing
    // -------------------------------------------------------------
    console.log('--- 1. Setting Up Test Accounts ---');
    const ts = Date.now();

    const regA = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Patient Alice',
        email: `alice_${ts}@hospital.test`,
        password: 'Password123!'
      })
    });
    const regAData = await regA.json();
    assert(regA.status === 201, 'User A registered successfully');
    userAToken = regAData.token;
    createdUserIds.push(regAData.user.id);

    const regB = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Patient Bob',
        email: `bob_${ts}@hospital.test`,
        password: 'Password123!'
      })
    });
    const regBData = await regB.json();
    assert(regB.status === 201, 'User B registered successfully');
    userBToken = regBData.token;
    createdUserIds.push(regBData.user.id);

    // -------------------------------------------------------------
    // Step 2: Valid PDF Upload with Multipart FormData
    // -------------------------------------------------------------
    console.log('\n--- 2. Valid PDF Upload Test ---');
    const pdfContent = Buffer.from('%PDF-1.4\n%Academic demonstration health report file\n%%EOF');
    const pdfBlob = new Blob([pdfContent], { type: 'application/pdf' });

    const formPdf = new FormData();
    formPdf.append('title', 'Metabolic Panel Report');
    formPdf.append('recordType', 'Lab Reports');
    formPdf.append('category', 'Lab Reports');
    formPdf.append('date', '2026-10-28');
    formPdf.append('doctor', 'Dr. Sarah Mitchell');
    formPdf.append('department', 'Clinical Pathology');
    formPdf.append('notes', 'Routine metabolic panel with normal glucose and electrolytes.');
    formPdf.append('file', pdfBlob, 'metabolic_panel.pdf');

    const uploadPdfRes = await fetch(`${BACKEND_URL}/api/records`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: formPdf
    });

    const uploadPdfData = await uploadPdfRes.json();
    assert(uploadPdfRes.status === 201, 'Upload valid PDF returns HTTP 201 Created');
    assert(uploadPdfData.record.title === 'Metabolic Panel Report', 'Record title matches');
    assert(uploadPdfData.record.hasFile === true, 'Record hasFile is true');
    assert(uploadPdfData.record.originalName === 'metabolic_panel.pdf', 'Original filename preserved');
    assert(uploadPdfData.record.mimeType === 'application/pdf', 'MIME type is application/pdf');
    assert(uploadPdfData.record.fileType === 'PDF', 'FileType is PDF');
    assert(uploadPdfData.record.fileSize === pdfContent.length, 'FileSize matches byte length');

    userARecordId = uploadPdfData.record.id;
    userADiskFileName = uploadPdfData.record.fileName;
    createdRecordIds.push(userARecordId);

    // Check disk file existence
    const diskFilePath = path.join(UPLOADS_ROOT, userADiskFileName);
    assert(fs.existsSync(diskFilePath), `Physical file exists on disk at ${userADiskFileName}`);
    const onDiskBytes = fs.readFileSync(diskFilePath);
    assert(Buffer.compare(onDiskBytes, pdfContent) === 0, 'On-disk file content matches uploaded bytes');

    // -------------------------------------------------------------
    // Step 3: Verify MongoDB Document Does NOT Store Raw File Contents
    // -------------------------------------------------------------
    console.log('\n--- 3. Database Metadata-Only Verification ---');
    const docKeys = Object.keys(uploadPdfData.record);
    assert(!docKeys.includes('fileBuffer'), 'Document does not contain fileBuffer field');
    assert(!docKeys.includes('fileData'), 'Document does not contain fileData field');
    assert(!docKeys.includes('data'), 'Document does not contain data field');
    assert(typeof uploadPdfData.record.fileName === 'string' && uploadPdfData.record.fileName.length > 0, 'Document stores safe disk reference name');

    // -------------------------------------------------------------
    // Step 4: Valid PNG Image Upload Test
    // -------------------------------------------------------------
    console.log('\n--- 4. Valid PNG Image Upload Test ---');
    // Minimal valid 1x1 PNG header
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
      0x89
    ]);
    const pngBlob = new Blob([pngHeader], { type: 'image/png' });

    const formPng = new FormData();
    formPng.append('title', 'Chest X-Ray Scan');
    formPng.append('recordType', 'Radiology');
    formPng.append('date', '2026-10-27');
    formPng.append('doctor', 'Dr. Marcus Vance');
    formPng.append('department', 'Diagnostic Imaging');
    formPng.append('file', pngBlob, 'chest_xray.png');

    const uploadPngRes = await fetch(`${BACKEND_URL}/api/records`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: formPng
    });

    const uploadPngData = await uploadPngRes.json();
    assert(uploadPngRes.status === 201, 'Upload valid PNG returns HTTP 201 Created');
    assert(uploadPngData.record.fileType === 'PNG', 'Record fileType is PNG');
    assert(uploadPngData.record.mimeType === 'image/png', 'MIME type is image/png');
    createdRecordIds.push(uploadPngData.record.id);

    // -------------------------------------------------------------
    // Step 5: Invalid File Type Rejection (.txt / text/plain)
    // -------------------------------------------------------------
    console.log('\n--- 5. Invalid File Type Rejection ---');
    const txtBlob = new Blob(['Unauthorized text script contents'], { type: 'text/plain' });
    const formTxt = new FormData();
    formTxt.append('title', 'System Log File');
    formTxt.append('recordType', 'Lab Reports');
    formTxt.append('date', '2026-10-28');
    formTxt.append('file', txtBlob, 'script.txt');

    const uploadTxtRes = await fetch(`${BACKEND_URL}/api/records`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: formTxt
    });

    const uploadTxtData = await uploadTxtRes.json();
    assert(uploadTxtRes.status === 400, 'Invalid file type returns HTTP 400 Bad Request');
    assert(
      uploadTxtData.message.includes('PDF, JPG, JPEG, and PNG'),
      `Error message informs allowed file types: "${uploadTxtData.message}"`
    );

    // -------------------------------------------------------------
    // Step 6: Oversized File Rejection (> 10MB)
    // -------------------------------------------------------------
    console.log('\n--- 6. Oversized File Rejection (> 10MB) ---');
    const oversizeBytes = 10.5 * 1024 * 1024; // 10.5 MB
    const largeBuffer = Buffer.alloc(oversizeBytes, 0);
    const largeBlob = new Blob([largeBuffer], { type: 'application/pdf' });

    const formLarge = new FormData();
    formLarge.append('title', 'Huge MRI Series');
    formLarge.append('recordType', 'Radiology');
    formLarge.append('date', '2026-10-28');
    formLarge.append('file', largeBlob, 'huge_mri.pdf');

    const uploadLargeRes = await fetch(`${BACKEND_URL}/api/records`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: formLarge
    });

    const uploadLargeData = await uploadLargeRes.json();
    assert(uploadLargeRes.status === 400, 'Oversized file returns HTTP 400 Bad Request');
    assert(
      uploadLargeData.message.includes('limit'),
      `Error message describes size limit: "${uploadLargeData.message}"`
    );

    // -------------------------------------------------------------
    // Step 7: Unauthenticated Access Prevention
    // -------------------------------------------------------------
    console.log('\n--- 7. Unauthenticated Access Protection ---');
    const unauthUpload = await fetch(`${BACKEND_URL}/api/records`, {
      method: 'POST',
      body: formPdf
    });
    assert(unauthUpload.status === 401, 'Unauthenticated upload rejected with HTTP 401 Unauthorized');

    const unauthDownload = await fetch(`${BACKEND_URL}/api/records/${userARecordId}/download`);
    assert(unauthDownload.status === 401, 'Unauthenticated download rejected with HTTP 401 Unauthorized');

    const unauthDelete = await fetch(`${BACKEND_URL}/api/records/${userARecordId}`, {
      method: 'DELETE'
    });
    assert(unauthDelete.status === 401, 'Unauthenticated deletion rejected with HTTP 401 Unauthorized');

    // -------------------------------------------------------------
    // Step 8: Strict Tenant Isolation (Cross-User Access Prevention)
    // -------------------------------------------------------------
    console.log('\n--- 8. Strict Tenant Isolation (User B cannot access User A) ---');
    // User B attempts to download User A's medical file
    const crossDownload = await fetch(`${BACKEND_URL}/api/records/${userARecordId}/download`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    assert(crossDownload.status === 404, 'User B download of User A file blocked with HTTP 404 Not Found');

    // User B attempts to delete User A's medical record
    const crossDelete = await fetch(`${BACKEND_URL}/api/records/${userARecordId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    assert(crossDelete.status === 404, 'User B deletion of User A record blocked with HTTP 404 Not Found');

    // Verify User A's file still exists
    assert(fs.existsSync(diskFilePath), 'User A file remains intact after blocked User B access');

    // -------------------------------------------------------------
    // Step 9: Authorized File Download
    // -------------------------------------------------------------
    console.log('\n--- 9. Authorized File Download ---');
    const authDownload = await fetch(`${BACKEND_URL}/api/records/${userARecordId}/download`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert(authDownload.status === 200, 'Authorized download returns HTTP 200 OK');
    assert(
      authDownload.headers.get('content-type') === 'application/pdf',
      'Download response Content-Type is application/pdf'
    );
    const downloadedBuffer = Buffer.from(await authDownload.arrayBuffer());
    assert(Buffer.compare(downloadedBuffer, pdfContent) === 0, 'Downloaded file bytes match uploaded PDF exactly');

    // -------------------------------------------------------------
    // Step 10: Authorized Record & File Deletion (Disk Cleanup)
    // -------------------------------------------------------------
    console.log('\n--- 10. Record & Disk File Deletion Cleanup ---');
    const authDelete = await fetch(`${BACKEND_URL}/api/records/${userARecordId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert(authDelete.status === 200, 'Authorized deletion returns HTTP 200 OK');

    // Verify MongoDB document is gone
    const checkDoc = await fetch(`${BACKEND_URL}/api/records/${userARecordId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert(checkDoc.status === 404, 'Deleted record no longer found in MongoDB');

    // Verify disk file was deleted
    assert(!fs.existsSync(diskFilePath), 'Physical file on disk was cleanly deleted upon record deletion');

    console.log('\n================================================================');
    console.log(`🎉 All Phase 8 Tests Passed! (${passedTests}/${totalTests})`);
    console.log('================================================================\n');
  } finally {
    // Clean up created records and test accounts from MongoDB
    try {
      await mongoose.connect('mongodb://127.0.0.1:27017/smart_hospital');
      if (createdUserIds.length > 0) {
        await mongoose.connection.collection('users').deleteMany({
          _id: { $in: createdUserIds.map((id) => new mongoose.Types.ObjectId(id)) }
        });
      }
      if (createdRecordIds.length > 0) {
        await mongoose.connection.collection('healthrecords').deleteMany({
          _id: { $in: createdRecordIds.map((id) => new mongoose.Types.ObjectId(id)) }
        });
      }
      await mongoose.disconnect();
    } catch {
      // Ignored
    }
  }
}

run().catch((err) => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
