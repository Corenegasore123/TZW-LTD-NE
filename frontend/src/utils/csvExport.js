/**
 * Build and download a CSV file in the browser.
 */
export function downloadCsv(filename, headers, rows) {
  const escape = (value) => {
    const str = value == null ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ];

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Columns when I export the user directory from the admin screen */
export const USER_CSV_COLUMNS = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'companyName', label: 'Company' },
  { key: 'address', label: 'Address' },
  { key: 'registrationDate', label: 'Registration Date' },
  { key: 'isCompliant', label: 'Compliant' },
  { key: 'notes', label: 'Notes' },
];

export function usersToCsvRows(users) {
  return users.map((c) => ({
    fullName: c.fullName,
    email: c.email,
    phone: c.phone || '',
    companyName: c.companyName || '',
    address: c.address || '',
    registrationDate: c.registrationDate?.split?.('T')?.[0] || c.registrationDate || '',
    isCompliant: c.isCompliant === false ? 'No' : 'Yes',
    notes: c.notes || '',
  }));
}

/** @deprecated use USER_CSV_COLUMNS */
export const CUSTOMER_CSV_COLUMNS = USER_CSV_COLUMNS;

/** @deprecated use usersToCsvRows */
export const customersToCsvRows = usersToCsvRows;

export const INSPECTOR_CSV_COLUMNS = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'role', label: 'Role' },
];

export function inspectorsToCsvRows(inspectors) {
  return inspectors.map((u) => ({
    fullName: u.fullName,
    email: u.email,
    phone: u.phone || '',
    role: u.role || 'INSPECTOR',
  }));
}
