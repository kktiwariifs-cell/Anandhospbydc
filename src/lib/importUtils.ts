import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import { parseCSVText } from './store';

// Set PDF.js CDN worker URL for browser compatibility
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
}

/**
 * Parses an Excel (.xlsx, .xls) file buffer into an array of normalized objects
 */
export const parseExcelFile = async (file: File): Promise<any[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  return rawRows.map(row => {
    const normalized: any = {};
    Object.keys(row).forEach(key => {
      const cleanKey = key.toString().trim().toLowerCase();
      normalized[cleanKey] = row[key];
    });
    return normalized;
  });
};

/**
 * Parses text lines extracted from PDF into structured record objects
 */
export const parseStructuredTextLines = (lines: string[]): any[] => {
  if (!lines || lines.length === 0) return [];

  // Filter out empty lines or page headers like "Page 1 of 5"
  const cleanLines = lines.filter(l => l.trim().length > 0 && !/^page\s+\d+/i.test(l.trim()));
  if (cleanLines.length === 0) return [];

  // 1. Try key-value parsing if lines contain colons like "Name: Ramesh | Age: 45 | Phone: 9812345678"
  const records: any[] = [];
  let currentRecord: any = null;

  for (const line of cleanLines) {
    if (line.includes(':')) {
      const parts = line.split(/\||;/); // split multi-property lines
      let matchedProps = 0;
      
      parts.forEach(part => {
        const colonIdx = part.indexOf(':');
        if (colonIdx > 0) {
          const key = part.substring(0, colonIdx).trim().toLowerCase();
          const val = part.substring(colonIdx + 1).trim();
          if (key && val) {
            if (!currentRecord) currentRecord = {};
            currentRecord[key] = val;
            matchedProps++;
          }
        }
      });

      if (matchedProps > 0) {
        // If currentRecord has key fields, push it
        if (currentRecord.name || currentRecord['patient name'] || currentRecord.patient || currentRecord.id) {
          records.push({ ...currentRecord });
          currentRecord = null;
        }
      }
    }
  }

  if (records.length > 0) return records;

  // 2. Tabular PDF parsing: Look for header line with known keywords
  let headerIndex = -1;
  let headers: string[] = [];

  for (let i = 0; i < Math.min(cleanLines.length, 5); i++) {
    const l = cleanLines[i].toLowerCase();
    if (l.includes('name') || l.includes('patient') || l.includes('id') || l.includes('doctor') || l.includes('amount')) {
      headerIndex = i;
      // Split header by 2+ spaces, tabs, or commas
      headers = cleanLines[i].split(/\s{2,}|\t|,/).map(h => h.trim().toLowerCase()).filter(Boolean);
      break;
    }
  }

  if (headerIndex >= 0 && headers.length > 0) {
    for (let i = headerIndex + 1; i < cleanLines.length; i++) {
      const line = cleanLines[i];
      // Split by 2+ spaces, tabs, or commas
      const values = line.split(/\s{2,}|\t|,/).map(v => v.trim()).filter(Boolean);
      if (values.length > 0) {
        const obj: any = {};
        headers.forEach((h, idx) => {
          obj[h] = values[idx] || '';
        });
        // If values exceed headers, put extra in 'details' or last header
        if (values.length > headers.length) {
          obj['additional'] = values.slice(headers.length).join(' ');
        }
        records.push(obj);
      }
    }
    return records;
  }

  // 3. Fallback line-by-line record creation
  cleanLines.forEach((line, idx) => {
    const tokens = line.split(/\s{2,}|\t/).map(t => t.trim()).filter(Boolean);
    records.push({
      id: `PDF-${idx + 1}`,
      name: tokens[0] || line,
      patient: tokens[0] || line,
      details: tokens.slice(1).join(' ') || line,
      rawText: line
    });
  });

  return records;
};

/**
 * Parses PDF (.pdf) file into structured object rows
 */
export const parsePDFFile = async (file: File): Promise<any[]> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const fullTextLines: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      const items = textContent.items as any[];
      const lineMap: { [y: number]: { x: number; text: string }[] } = {};

      items.forEach(item => {
        if (!item.str || !item.str.trim()) return;
        const y = Math.round(item.transform[5]); // Y coordinate
        const x = item.transform[4]; // X coordinate
        if (!lineMap[y]) lineMap[y] = [];
        lineMap[y].push({ x, text: item.str });
      });

      const sortedY = Object.keys(lineMap).map(Number).sort((a, b) => b - a);

      sortedY.forEach(y => {
        const lineItems = lineMap[y].sort((a, b) => a.x - b.x);
        const lineString = lineItems.map(i => i.text).join('   ').trim();
        if (lineString) {
          fullTextLines.push(lineString);
        }
      });
    }

    return parseStructuredTextLines(fullTextLines);
  } catch (err) {
    console.error('PDF parsing error:', err);
    throw new Error('Could not parse PDF content. Please ensure it contains readable text.');
  }
};

/**
 * Universal key normalization helper
 * Strips punctuation, spaces, and lowercases to match flexible column headers
 */
const cleanKey = (key: string): string => {
  return key.toString().toLowerCase().replace(/[^a-z0-9]/g, '');
};

/**
 * Intelligent field extractor from a raw row object using flexible fuzzy header matching
 */
export const extractRowField = (row: any, targetAliases: string[], defaultValue: any = ''): any => {
  if (!row || typeof row !== 'object') return defaultValue;

  const normalizedAliases = targetAliases.map(cleanKey);
  const rowKeys = Object.keys(row);

  for (const rawKey of rowKeys) {
    const cleanedRawKey = cleanKey(rawKey);
    if (normalizedAliases.includes(cleanedRawKey)) {
      const val = row[rawKey];
      if (val !== undefined && val !== null && val !== '') {
        return val;
      }
    }
  }

  return defaultValue;
};

/**
 * Normalizes any imported row into a structured Patient object
 */
export const normalizePatientRecord = (row: any, idx: number): any => {
  // Extract Name
  const rawName = extractRowField(row, [
    'name', 'patient name', 'patient_name', 'patient', 'full name', 
    'fullname', 'patientname', 'cust name', 'customer', 'party name'
  ], '');

  // Extract Patient ID
  const rawId = extractRowField(row, [
    'patient id', 'patient_id', 'patientid', 'pat id', 'id', 'uhid', 
    'registration no', 'reg no', 'record id', 'sl no', 'sno', '#', 'no'
  ], '');

  // Extract Mobile / Phone
  const rawMobile = extractRowField(row, [
    'mobile no.', 'mobile no', 'mobile_no', 'mobile', 'contact phone', 
    'contact', 'phone', 'phone no', 'cell', 'mobile number', 'contact no'
  ], '');

  // Extract Address
  const rawAddress = extractRowField(row, [
    'address', 'location', 'city', 'residence', 'addr', 'place'
  ], '');

  // Extract Guardian / Father Name
  const rawGuardian = extractRowField(row, [
    'guardian details', 'guardian name', 'father name', 'father/husband name', 
    'father_name', 'father', 's/o', 'w/o', 'd/o', 'guardian', 'parent', 'c/o'
  ], '');

  // Extract Age & Gender (handles "45/M" or separated)
  let rawAge = extractRowField(row, ['age', 'yrs', 'years'], '');
  let rawGender = extractRowField(row, ['gender', 'sex', 'm/f'], '');
  const rawAgeSex = extractRowField(row, ['age/sex', 'age_sex', 'age sex'], '');

  if (rawAgeSex && typeof rawAgeSex === 'string' && rawAgeSex.includes('/')) {
    const [a, g] = rawAgeSex.split('/');
    if (a && !rawAge) rawAge = a.trim();
    if (g && !rawGender) {
      const gClean = g.trim().toUpperCase();
      rawGender = gClean === 'M' ? 'Male' : (gClean === 'F' ? 'Female' : gClean);
    }
  }

  // Extract Treatment / Department
  const rawTreatment = extractRowField(row, [
    'treatment / dept', 'treatment', 'department', 'dept', 'service', 
    'procedure', 'complaint', 'disease', 'category'
  ], '');

  // Extract Doctor
  const rawDoctor = extractRowField(row, [
    'doctor name', 'doctor', 'attending doctor', 'consultant', 'dr name', 'dr'
  ], '');

  // Extract Date
  const rawDate = extractRowField(row, [
    'last visit date', 'date', 'visit date', 'admission date', 'registration date', 'reg date'
  ], '');

  // Extract Aadhar
  const rawAadhar = extractRowField(row, ['aadhar card', 'aadhar', 'uid', 'aadhar_no'], '');

  // Extract Amount
  const rawAmount = extractRowField(row, ['total amount', 'amount', 'fee', 'charge', 'total'], '');

  // Build clean patient ID
  let parsedIdNum = Date.now() + idx;
  if (rawId) {
    const numMatch = String(rawId).replace(/[^0-9]/g, '');
    if (numMatch && numMatch.length < 10) {
      parsedIdNum = parseInt(numMatch, 10);
    }
  }

  // Determine final patient name
  const finalName = rawName ? String(rawName).trim() : `Patient #${parsedIdNum}`;
  const finalMobile = rawMobile ? String(rawMobile).trim() : '+91 90000 00000';
  const finalAddress = rawAddress ? String(rawAddress).trim() : 'Address on File';
  const finalGuardian = rawGuardian ? String(rawGuardian).trim() : 'N/A';
  const finalTreatment = rawTreatment ? String(rawTreatment).trim() : 'OPD Consultation';
  const finalDoctor = rawDoctor ? String(rawDoctor).trim() : 'Dr. Anita Mehta';
  const finalDate = rawDate ? String(rawDate).trim() : new Date().toLocaleDateString('en-IN');
  const finalAadhar = rawAadhar ? String(rawAadhar).trim() : 'N/A';
  const finalAge = Number(rawAge) || 35;

  let finalGender = 'Male';
  if (rawGender) {
    const gUpper = String(rawGender).trim().toUpperCase();
    if (gUpper.startsWith('F')) finalGender = 'Female';
    else if (gUpper.startsWith('M')) finalGender = 'Male';
    else finalGender = String(rawGender);
  }

  return {
    id: parsedIdNum,
    customId: rawId ? String(rawId) : `PAT-00${parsedIdNum}`,
    name: finalName,
    age: finalAge,
    gender: finalGender,
    mobile: finalMobile,
    fatherName: finalGuardian,
    treatment: finalTreatment,
    doctor: finalDoctor,
    date: finalDate,
    aadhar: finalAadhar,
    address: finalAddress,
    status: 'Registered',
    amount: Number(rawAmount) || 500,
    rawRowData: row
  };
};

/**
 * Normalizes any imported row into a structured Hospital Bill / Financial record object
 */
export const normalizeBillingRecord = (row: any, idx: number, targetModule: string = 'BILLING'): any => {
  const rawBillId = extractRowField(row, [
    'bill id', 'admission id', 'appointment id', 'record id', 'id', 
    'invoice no', 'bill_no', 'bill no', '#', 'sl no', 'sno'
  ], '');

  const rawPatientName = extractRowField(row, [
    'patient name', 'patient', 'name', 'full name', 'customer', 'party name'
  ], '');

  const rawModule = extractRowField(row, [
    'department / type', 'module', 'type', 'department', 'dept', 'service'
  ], targetModule);

  const rawDoctor = extractRowField(row, [
    'attending doctor', 'doctor name', 'doctor', 'consultant', 'dr name'
  ], '');

  const rawDate = extractRowField(row, [
    'date', 'visit date', 'admission date', 'bill date', 'created date'
  ], '');

  const rawTotalAmount = extractRowField(row, [
    'billed amount (inr)', 'total amount', 'bill amount', 'amount', 'billed', 'total', 'fee'
  ], 1000);

  const rawPaidAmount = extractRowField(row, [
    'paid amount (inr)', 'paid amount', 'paid', 'collected', 'received', 'advance'
  ], 0);

  const rawDueAmount = extractRowField(row, [
    'due balance (inr)', 'due balance', 'due amount', 'due', 'balance', 'pending'
  ], 0);

  const rawStatus = extractRowField(row, ['status', 'payment status', 'state'], 'Completed');
  const rawPaymentMode = extractRowField(row, ['payment mode', 'payment', 'mode', 'pay mode'], 'Cash');
  const rawPhone = extractRowField(row, ['contact phone', 'mobile', 'phone', 'mobile no.', 'mobile no'], 'N/A');

  const total = Number(rawTotalAmount) || 1000;
  const paid = rawPaidAmount !== 0 ? Number(rawPaidAmount) : total;
  const due = rawDueAmount !== 0 ? Number(rawDueAmount) : Math.max(0, total - paid);

  return {
    id: rawBillId ? String(rawBillId) : `B-${Date.now().toString().slice(-4)}${idx}`,
    patient: rawPatientName ? String(rawPatientName) : 'Imported Patient',
    type: targetModule === 'IPD' ? 'IPD' : (rawModule ? String(rawModule) : 'OPD'),
    doctor: rawDoctor ? String(rawDoctor) : 'Dr. Anita Mehta',
    date: rawDate ? String(rawDate) : new Date().toLocaleDateString('en-IN'),
    items: 1,
    amount: total,
    paidAmount: paid,
    dueAmount: due,
    status: rawStatus ? String(rawStatus) : 'Completed',
    payment: rawPaymentMode ? String(rawPaymentMode) : 'Cash',
    phone: rawPhone ? String(rawPhone) : 'N/A',
    rawRowData: row
  };
};

/**
 * Normalizes any imported row into a structured OPD Appointment record object
 * Supports flexible column aliases matching Excel/PDF/CSV headers like:
 * ID, Patient ID, Appointment ID, Fees, Date, Patient Name, Doctor, Department, Time Slot, Status
 */
export const normalizeAppointmentRecord = (row: any, idx: number): any => {
  // Extract Appointment ID
  const rawAptId = extractRowField(row, [
    'appointment id', 'appointment_id', 'apt id', 'appointmentid', 'apt_id', 
    'booking id', 'record id', 'invoice no', '#'
  ], '');

  // Extract Patient ID
  const rawPatientId = extractRowField(row, [
    'patient id', 'patient_id', 'patientid', 'pat id', 'pat_id', 'pid', 'uhid', 'reg no'
  ], '');

  // Extract generic ID
  const rawGenericId = extractRowField(row, ['id', 'sl no', 'sno', 'no'], '');

  // Extract Fees / Amount
  const rawFees = extractRowField(row, [
    'fees', 'fee', 'fee amount', 'consultation fee', 'amount', 'total amount', 'total', 'charge'
  ], 500);

  // Extract Date
  const rawDate = extractRowField(row, [
    'date', 'appointment date', 'visit date', 'apt date', 'booking date'
  ], '');

  // Extract Patient Name
  const rawPatientName = extractRowField(row, [
    'patient name', 'patient', 'name', 'full name', 'party name', 'customer'
  ], '');

  // Extract Doctor
  const rawDoctor = extractRowField(row, [
    'doctor name', 'doctor', 'attending doctor', 'consultant', 'dr name', 'dr'
  ], 'Dr. Anita Mehta');

  // Extract Department
  const rawDept = extractRowField(row, [
    'department', 'dept', 'specialty', 'treatment / dept', 'treatment', 'category'
  ], 'General Eye Care');

  // Extract Time Slot
  const rawTime = extractRowField(row, [
    'time slot', 'time', 'slot', 'time_slot'
  ], '10:00 AM');

  // Extract Status
  const rawStatus = extractRowField(row, ['status', 'state', 'apt status'], 'Confirmed');

  // Build clean Appointment ID
  let aptId = rawAptId ? String(rawAptId) : '';
  if (!aptId && rawGenericId && !rawPatientId) {
    aptId = `APT-${rawGenericId}`;
  } else if (!aptId) {
    aptId = `APT-${101 + idx}`;
  }

  // Build clean Patient ID
  const patIdStr = rawPatientId ? String(rawPatientId) : (rawGenericId ? String(rawGenericId) : `${101 + idx}`);

  // Build Patient Display Name
  let finalPatientName = rawPatientName ? String(rawPatientName).trim() : '';
  if (!finalPatientName) {
    finalPatientName = `Patient (#PAT-00${patIdStr.replace(/[^0-9]/g, '') || patIdStr})`;
  }

  const finalFees = Number(rawFees) || 500;

  return {
    id: aptId,
    appointmentId: aptId,
    patientId: patIdStr,
    patient: finalPatientName,
    patientName: finalPatientName,
    doctor: String(rawDoctor).trim(),
    department: String(rawDept).trim(),
    date: rawDate ? String(rawDate).trim() : new Date().toLocaleDateString('en-IN'),
    time: rawTime ? String(rawTime).trim() : '10:00 AM',
    status: rawStatus ? String(rawStatus).trim() : 'Confirmed',
    fees: finalFees,
    amount: finalFees,
    rawRowData: row
  };
};

/**
 * Universal File Reader for Excel (.xlsx, .xls), PDF (.pdf), CSV (.csv), JSON (.json)
 */
export const parseImportFile = async (file: File): Promise<{ data: any[]; fileType: 'excel' | 'pdf' | 'csv' | 'json'; fileName: string }> => {
  const fileName = file.name;
  const ext = fileName.split('.').pop()?.toLowerCase() || '';

  if (ext === 'xlsx' || ext === 'xls') {
    const data = await parseExcelFile(file);
    return { data, fileType: 'excel', fileName };
  }

  if (ext === 'pdf') {
    const data = await parsePDFFile(file);
    return { data, fileType: 'pdf', fileName };
  }

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const data = Array.isArray(parsed) ? parsed : [parsed];
    return { data, fileType: 'json', fileName };
  }

  // Default to CSV / Text
  const text = await file.text();
  const data = parseCSVText(text);
  return { data, fileType: 'csv', fileName };
};

/**
 * Download data as Excel (.xlsx) file
 */
export const downloadExcel = (filename: string, sheetName: string, headers: string[], rows: (string | number)[][]) => {
  const data = [headers, ...rows];
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || 'Report');
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};

/**
 * Download sample import templates in Excel format
 */
export const downloadExcelTemplate = (type: string) => {
  let headers: string[] = [];
  let sampleRow: (string | number)[] = [];

  if (type === 'PATIENTS') {
    headers = ['Patient ID', 'Patient Name', 'Age', 'Gender', 'Contact Phone', 'Guardian Details', 'Treatment / Dept', 'Date', 'Aadhar Card', 'Address'];
    sampleRow = ['PAT-001', 'Vijay Shankar', 45, 'Male', '+91 98123 45678', 'Son of K. Shankar', 'Cataract OPD', new Date().toLocaleDateString('en-IN'), '1234 5678 9012', 'Bansi Road, Basti'];
  } else if (type === 'APPOINTMENTS' || type === 'OPD_APPOINTMENTS') {
    headers = ['ID', 'Patient ID', 'Appointment ID', 'Fees', 'Date', 'Patient Name', 'Doctor Name', 'Department', 'Time Slot', 'Status'];
    sampleRow = [1, 'PAT-001', 'APT-101', 500, new Date().toLocaleDateString('en-IN'), 'Rakesh Verma', 'Dr. Anita Mehta', 'Retina Services', '11:00 AM', 'Confirmed'];
  } else if (type === 'OPD' || type === 'BILLING') {
    headers = ['Bill ID', 'Patient Name', 'Department / Type', 'Date', 'Total Amount', 'Paid Amount', 'Status', 'Payment Mode'];
    sampleRow = [`B-${Math.floor(Math.random() * 9000 + 1000)}`, 'Anil Kapoor', 'OPD', new Date().toLocaleDateString('en-IN'), 850, 850, 'Completed', 'Cash'];
  } else if (type === 'IPD') {
    headers = ['Admission ID', 'Patient Name', 'Doctor', 'Ward Room', 'Admission Date', 'Total Amount', 'Paid Amount', 'Status'];
    sampleRow = [`IPD-${Math.floor(Math.random() * 900 + 100)}`, 'Sita Devi', 'Dr. Sameer Kumar', 'Deluxe-01', new Date().toLocaleDateString('en-IN'), 35000, 30000, 'Active'];
  } else {
    headers = ['ID', 'Patient ID', 'Appointment ID', 'Fees', 'Date', 'Patient Name', 'Doctor Name', 'Department'];
    sampleRow = [1, 'PAT-001', 'APT-101', 500, new Date().toLocaleDateString('en-IN'), 'Rakesh Verma', 'Dr. Anita Mehta', 'OPD Consultation'];
  }

  downloadExcel(`sample_${type.toLowerCase()}_template`, type, headers, [sampleRow]);
};
