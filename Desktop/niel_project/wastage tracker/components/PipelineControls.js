'use client';

import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { CATALOG_COLUMNS, LOG_COLUMNS, MAX_IMPORT_BYTES, catalogRows, reportCsv, reportRows, reportSheet, validateCatalogItems } from '@/lib/pipelines';

function download(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportControls({ kind, rows, disabled }) {
  const [format, setFormat] = useState('csv');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function exportReport() {
    setError(''); setBusy(true);
    try {
      const filename = kind === 'catalog' ? 'item-catalog' : 'wastage-log';
      if (format === 'csv') download(reportCsv(kind, rows), 'text/csv;charset=utf-8', `${filename}.csv`);
      else if (format === 'json') download(JSON.stringify(reportRows(kind, rows), null, 2), 'application/json;charset=utf-8', `${filename}.json`);
      else if (format === 'xlsx') {
        const { default: writeExcelFile } = await import('write-excel-file/browser');
        await writeExcelFile(reportSheet(kind, rows)).toFile(`${filename}.xlsx`);
      }
      else {
        const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
        const columns = kind === 'catalog' ? CATALOG_COLUMNS : LOG_COLUMNS;
        const doc = new jsPDF({ orientation: 'landscape' });
        doc.text(kind === 'catalog' ? 'Item catalog (EUR)' : 'Wastage log (EUR)', 14, 15);
        autoTable(doc, { startY: 20, head: [columns], body: reportRows(kind, rows).map(row => columns.map(column => String(row[column] ?? ''))), styles: { fontSize: 8, overflow: 'linebreak' } });
        doc.save(`${filename}.pdf`);
      }
    } catch (error) { setError(`Export failed: ${error.message}`); }
    finally { setBusy(false); }
  }
  return <div className="pipeline-group">
    <div className="pipeline-actions"><label className="sr-only" htmlFor={`${kind}-export-format`}>Export format</label><select id={`${kind}-export-format`} value={format} onChange={event => setFormat(event.target.value)}><option value="csv">CSV</option><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF</option><option value="json">JSON</option></select><button className="button secondary" onClick={exportReport} disabled={disabled || busy}><Download size={16} /> {busy ? 'Exporting…' : 'Export'}</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}

export function ImportCatalog({ close, saved }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function chooseFile(event) {
    const file = event.target.files[0];
    setRows(null); setError('');
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { setError('Choose a file no larger than 5 MB.'); return; }
    setBusy(true);
    try {
      let matrix;
      if (/\.csv$/i.test(file.name)) {
        const { default: Papa } = await import('papaparse');
        const parsed = Papa.parse(await file.text(), { skipEmptyLines: 'greedy' });
        if (parsed.errors.length) throw new Error(`CSV error: ${parsed.errors[0].message}`);
        matrix = parsed.data;
      } else if (/\.xlsx$/i.test(file.name)) {
        const { readSheet } = await import('read-excel-file/browser');
        matrix = await readSheet(file);
      } else throw new Error('Choose a CSV or .xlsx file.');
      setRows(validateCatalogItems(catalogRows(matrix)));
    } catch (error) { setError(`Could not read the file: ${error.message}`); }
    finally { setBusy(false); }
  }
  async function submit(event) {
    event.preventDefault();
    if (!rows) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/items/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rows) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Import failed.');
      await saved(`${result.imported} catalog ${result.imported === 1 ? 'item' : 'items'} imported.`);
    } catch (error) { setError(error.message); setBusy(false); }
  }
  return <form className="form-grid" onSubmit={submit}>
    <label className="full">CSV or Excel (.xlsx) file<input type="file" accept=".csv,.xlsx" onChange={chooseFile} disabled={busy} /></label>
    <p className="form-hint full">Use columns: name, category, price_unit, unit_price. Optionally add both contents_quantity and contents_unit. The first worksheet is used. Import up to 1,000 new items; existing names are not overwritten.</p>
    {rows && <p className="form-hint full">{rows.length} {rows.length === 1 ? 'item is' : 'items are'} ready to import.</p>}
    {error && <p className="form-error full" role="alert">{error}</p>}
    <div className="modal-actions full"><button type="button" className="button secondary" onClick={close} disabled={busy}>Cancel</button><button className="button primary" disabled={!rows || busy}><Upload size={16} /> {busy ? 'Processing…' : 'Import items'}</button></div>
  </form>;
}
