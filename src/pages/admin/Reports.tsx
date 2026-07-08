import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { FileSpreadsheet, Download, Check, AlertCircle } from 'lucide-react';
import { getAllStock } from '../../services/firestoreService';

const Reports: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { centres } = useCentreData(null);
  
  const [success, setSuccess] = useState(false);
  const [compiling, setCompiling] = useState(false);

  const handleExportCSV = async () => {
    setCompiling(true);
    try {
      // Build CSV Content
      let csvContent = 'data:text/csv;charset=utf-8,';
      csvContent += 'Facility ID,Facility Name,Classification,Medicine Name,Quantity In Stock,Reorder Level,Unit,Last Updated,Updated By\n';
      
      for (const centre of centres) {
        const stockItems = await getAllStock(centre.id);
        stockItems.forEach(item => {
          const row = [
            centre.id,
            `"${centre.name}"`,
            centre.type,
            `"${item.name}"`,
            item.quantity,
            item.reorderLevel,
            item.unit,
            item.lastUpdated?.toDate?.()?.toLocaleString('en-IN') || '—',
            `"${item.updatedBy || 'System'}"`
          ].join(',');
          csvContent += row + '\n';
        });
      }

      // Trigger File Download in browser
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `ai_arogya_district_ledger_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      console.error('Error compiling CSV reports:', e);
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div className="fade-in">
      
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminReports', lang)}</h1>
          <p className="page-subtitle">Compile real-time inventory balances from all centers in Chittoor district into CSV format</p>
        </div>
      </div>

      <div className="card" style={{ padding: 32, maxWidth: '600px' }}>
        <h2 style={{ fontSize: '1.05rem', color: 'var(--navy)', marginBottom: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileSpreadsheet size={20} color="var(--teal)" />
          Compile District Supply Ledgers
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 24, lineHeight: '1.6' }}>
          This compile tool aggregates live stock counts, reorder rules, and last-updated time metrics from all clinic database nodes.
          The generated spreadsheet is optimized for district-level import-export workflows.
        </p>

        {success && (
          <div className="alert-banner alert-success" style={{ marginBottom: 18 }}>
            <Check size={16} />
            <span>CSV compiled and download initialized!</span>
          </div>
        )}

        <button
          onClick={handleExportCSV}
          className="btn btn-primary"
          disabled={compiling || centres.length === 0}
          style={{ width: '100%', padding: '12px 18px', gap: 8 }}
        >
          <Download size={16} />
          {compiling ? 'Compiling Live Database Registers...' : 'Export District Supply Log Sheet (CSV)'}
        </button>
      </div>

    </div>
  );
};

export default Reports;
