import api from './axios.js';

export const APPLICATION_TYPE_OPTIONS = [
  {
    value: 'scholarship',
    label: 'Scholarship',
    description: 'State or central scholarship portals (NSP, post-matric, merit)',
  },
  {
    value: 'exam',
    label: 'Competitive Exam',
    description: 'UPSC, SSC, JEE, NEET, GATE, or university entrance forms',
  },
  {
    value: 'passport',
    label: 'Passport',
    description: 'Passport Seva fresh application or renewal verification',
  },
  {
    value: 'kyc',
    label: 'KYC / Banking',
    description: 'Bank, demat, telecom, or government e-KYC verification',
  },
];

export const DOCUMENT_TYPE_META = [
  {
    docType: 'aadhaar',
    label: 'Aadhaar Card',
    hint: 'Identity, DOB & masked last 4 digits',
  },
  {
    docType: 'marksheet10',
    label: '10th Marksheet',
    hint: 'Canonical DOB & parent name reference',
  },
  {
    docType: 'marksheet12',
    label: '12th Marksheet',
    hint: 'Senior secondary name & roll details',
  },
  {
    docType: 'income',
    label: 'Income Certificate',
    hint: 'Annual family income & validity period',
  },
  {
    docType: 'caste',
    label: 'Caste Certificate',
    hint: 'Category & issuing authority check',
  },
  {
    docType: 'photo',
    label: 'Passport Photo',
    hint: 'JPG/PNG portrait for portal resize checks',
  },
  {
    docType: 'signature',
    label: 'Signature',
    hint: 'Clean JPG/PNG signature scan',
  },
];

export async function fetchApplications() {
  const res = await api.get('/applications');
  return res.data.applications;
}

export async function createApplication(payload) {
  const res = await api.post('/applications', payload);
  return res.data.application;
}

export async function fetchApplicationDetail(applicationId) {
  const res = await api.get(`/applications/${applicationId}`);
  return res.data;
}

export async function deleteApplication(applicationId) {
  const res = await api.delete(`/applications/${applicationId}`);
  return res.data;
}

export async function uploadDocumentFile(applicationId, docType, file) {
  const formData = new FormData();
  formData.append('docType', docType);
  formData.append('file', file);

  const res = await api.post(`/applications/${applicationId}/documents`, formData, {
    timeout: 30000,
  });
  return res.data.document;
}

export async function fetchDocumentBlob(documentId) {
  const res = await api.get(`/documents/${documentId}/file`, {
    responseType: 'blob',
    timeout: 30000,
  });
  return {
    blob: res.data,
    mimeType: res.headers['content-type'] || res.data.type,
  };
}

export async function deleteDocument(documentId) {
  const res = await api.delete(`/documents/${documentId}`);
  return res.data;
}

export async function extractDocumentDetails(documentId) {
  const res = await api.post(`/documents/${documentId}/extract`, undefined, {
    timeout: 45000,
  });
  return res.data;
}

export async function updateDocumentFields(documentId, extractedFields) {
  const res = await api.patch(`/documents/${documentId}/fields`, {
    extractedFields,
  });
  return res.data.document;
}

export async function runApplicationCheck(applicationId) {
  const res = await api.post(`/applications/${applicationId}/check`, undefined);
  return res.data;
}

export async function fetchLatestReport(applicationId) {
  const res = await api.get(`/applications/${applicationId}/reports/latest`);
  return res.data;
}

export async function explainReport(reportId, language = 'en') {
  const res = await api.post(
    `/reports/${reportId}/explain`,
    { language },
    { timeout: 45000 }
  );
  return res.data;
}

export async function validateDocumentSpec(documentId, profile) {
  const res = await api.get(`/documents/${documentId}/validate-spec`, {
    params: profile ? { profile } : undefined,
  });
  return res.data;
}

export async function downloadResizedDocument(documentId, profile) {
  const res = await api.get(`/documents/${documentId}/resize`, {
    params: profile ? { profile } : undefined,
    responseType: 'blob',
    timeout: 30000,
  });
  return res.data;
}

export async function downloadAffidavitDraft(applicationId) {
  const res = await api.get(`/applications/${applicationId}/affidavit`, {
    responseType: 'blob',
    timeout: 30000,
  });
  return res.data;
}

export async function downloadChecklistPdf(applicationId) {
  const res = await api.get(`/applications/${applicationId}/checklist`, {
    responseType: 'blob',
    timeout: 30000,
  });
  return res.data;
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = filename;
  window.document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function extractBlobApiError(error, fallback) {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      // Ignore JSON parse error on non-JSON blob
    }
  }
  return data?.message || fallback;
}

export async function deleteAllMyData({ password, deleteAccount = false }) {
  const res = await api.delete('/me/data', {
    data: { password, deleteAccount },
  });
  return res.data;
}
