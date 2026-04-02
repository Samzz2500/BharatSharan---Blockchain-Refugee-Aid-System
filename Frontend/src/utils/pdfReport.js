import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatTimestamp } from './formatting.js';
import { STATUS_LABELS } from './roles.js';

export function generateRefugeePDF(refugee, docs, requests, aidRecords) {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();

  // ── Header ──────────────────────────────────────────────────────────────
  // Saffron bar
  doc.setFillColor(255, 153, 51);
  doc.rect(0, 0, pageW, 8, 'F');
  // White bar
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 8, pageW, 8, 'F');
  // Green bar
  doc.setFillColor(19, 136, 8);
  doc.rect(0, 16, pageW, 8, 'F');

  // Title
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Government of India', pageW / 2, 34, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Ministry of Home Affairs — Foreigners Division', pageW / 2, 41, { align: 'center' });
  doc.text('National Refugee Identity & Aid Management System', pageW / 2, 47, { align: 'center' });

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 52, pageW - 14, 52);

  // Report title
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('REFUGEE PROFILE REPORT', pageW / 2, 61, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageW / 2, 67, { align: 'center' });
  doc.text(`Blockchain Contract: 0xc3fe10145E2Bc7831f4683Ed49bEc62192aea8f7`, pageW / 2, 72, { align: 'center' });

  // ── Profile Section ──────────────────────────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('1. Personal Information', 14, 82);

  const profileData = [
    ['Refugee ID', `#${refugee.id}`, 'Full Name', refugee.name],
    ['Country of Origin', refugee.country, 'Date of Birth', refugee.dateOfBirth || '—'],
    ['Gender', refugee.gender || '—', 'Contact Number', refugee.contactNumber || '—'],
    ['Registration Status', refugee.status, 'Gov. Verified', refugee.govVerified ? '✓ Yes' : '✗ Pending'],
    ['Wallet Address', refugee.wallet !== '0x0000000000000000000000000000000000000000' ? refugee.wallet : 'N/A', '', ''],
  ];

  autoTable(doc, {
    startY: 86,
    body: profileData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [71, 85, 105], cellWidth: 40 },
      1: { textColor: [30, 41, 59], cellWidth: 55 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [71, 85, 105], cellWidth: 40 },
      3: { textColor: [30, 41, 59], cellWidth: 45 },
    },
    margin: { left: 14, right: 14 },
  });

  // ── Documents Section ────────────────────────────────────────────────────
  const afterProfile = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('2. Stored Document Hashes', 14, afterProfile);

  if (docs.length === 0) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(148, 163, 184);
    doc.text('No documents uploaded.', 14, afterProfile + 6);
  } else {
    autoTable(doc, {
      startY: afterProfile + 4,
      head: [['#', 'Document Type', 'Hash (SHA-256)', 'Uploaded', 'Gov. Verified']],
      body: docs.map((d, i) => [
        i + 1,
        d.docType,
        d.hash.slice(0, 20) + '...' + d.hash.slice(-8),
        formatTimestamp(d.timestamp),
        d.govVerified ? '✓ Yes' : '⏳ Pending',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2.5 },
      margin: { left: 14, right: 14 },
    });
  }

  // ── Aid Requests Section ─────────────────────────────────────────────────
  const afterDocs = doc.lastAutoTable ? doc.lastAutoTable.finalY + 8 : afterProfile + 20;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('3. Aid Requests', 14, afterDocs);

  if (requests.length === 0) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(148, 163, 184);
    doc.text('No aid requests submitted.', 14, afterDocs + 6);
  } else {
    autoTable(doc, {
      startY: afterDocs + 4,
      head: [['#', 'Aid Type', 'Description', 'Status', 'Submitted', 'Gov. Note']],
      body: requests.map((r, i) => [
        i + 1,
        r.aidType,
        r.description || '—',
        STATUS_LABELS[Number(r.status)] || r.status,
        formatTimestamp(r.timestamp),
        r.govNote || '—',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2.5 },
      columnStyles: { 2: { cellWidth: 45 }, 5: { cellWidth: 35 } },
      margin: { left: 14, right: 14 },
    });
  }

  // ── Footer ───────────────────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${pageCount}  |  RefugeeAid India — Blockchain Identity System  |  CONFIDENTIAL`,
      pageW / 2, doc.internal.pageSize.getHeight() - 8, { align: 'center' }
    );
    doc.setFillColor(255, 153, 51);
    doc.rect(0, doc.internal.pageSize.getHeight() - 4, pageW / 3, 4, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(pageW / 3, doc.internal.pageSize.getHeight() - 4, pageW / 3, 4, 'F');
    doc.setFillColor(19, 136, 8);
    doc.rect((pageW / 3) * 2, doc.internal.pageSize.getHeight() - 4, pageW / 3, 4, 'F');
  }

  doc.save(`Refugee_${refugee.id}_${refugee.name.replace(/\s+/g, '_')}_Report.pdf`);
}
