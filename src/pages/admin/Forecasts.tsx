import React, { useState, useEffect } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { generateRedistributionRecommendations } from '../../services/gemini';
import { getAllStock, StockItem } from '../../services/firestoreService';
import { TrendingUp, Sparkles, Brain, BarChart3, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const Forecasts: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { centres, loading: loadingCentres } = useCentreData(null);
  
  const [analyzing, setAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [forecastData, setForecastData] = useState<any[]>([]);
  const [allLiveStock, setAllLiveStock] = useState<Record<string, StockItem[]>>({});
  const [loadingForecast, setLoadingForecast] = useState(true);

  // Compile live stock and forecast data
  const loadForecastData = async () => {
    if (centres.length === 0) return;
    setLoadingForecast(true);
    try {
      const stockMap: Record<string, StockItem[]> = {};
      const forecasts: any[] = [];

      for (const centre of centres) {
        const stockItems = await getAllStock(centre.id);
        stockMap[centre.id] = stockItems;

        stockItems.forEach(item => {
          // Burn rate heuristic: 10% of reorder level per day
          const burnRate = Math.round(item.reorderLevel / 10) || 50;
          const daysLeft = Math.round(item.quantity / burnRate);

          forecasts.push({
            centreName: centre.name,
            itemName: item.name,
            qty: item.quantity,
            daysLeft: Math.max(0, Math.min(100, daysLeft)), // cap at 100 days for visualization scale
            label: `${centre.name} - ${item.name}`
          });
        });
      }

      setAllLiveStock(stockMap);
      setForecastData(forecasts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingForecast(false);
    }
  };

  useEffect(() => {
    loadForecastData();
  }, [centres]);

  const handleRunAI = async () => {
    setAnalyzing(true);
    setAiReport(null);
    try {
      const recs = await generateRedistributionRecommendations(centres, allLiveStock);
      
      // Synthesize optimization log narrative based on recommendations
      if (recs.length > 0) {
        let summary = `### 🏥 AI AROGYA OPTIMIZATION LOG REPORT\n`;
        summary += `**Timestamp:** ${new Date().toLocaleString()}\n`;
        summary += `**Engine:** Gemini Flash-1.5 Dynamic Redistribution Heuristics\n\n`;
        summary += `#### 🚨 DETECTED DEPLETION THREATS:\n`;
        
        recs.forEach((r, idx) => {
          summary += `${idx + 1}. **${r.itemName}** depletion warning at **${r.toCentreName}**.\n`;
          summary += `   * *Mitigation:* Transfer **${r.suggestedQty}** units from **${r.fromCentreName}**.\n`;
          summary += `   * *AI Rationale:* ${r.rationale}\n\n`;
        });
        
        summary += `#### 📋 RESOLUTION INSTRUCTION:\n`;
        summary += `Redistribution directives have been pushed to the **Redistribution Balancing Queue** in the sidebar. Please approve them to execute the transfers.`;
        setAiReport(summary);
      } else {
        setAiReport(`### AI AROGYA OPTIMIZATION LOG REPORT\n\nNo stockout conditions predicted within the upcoming 7-day period. Supply chains are adequately balanced.`);
      }
    } catch (e) {
      console.error(e);
      setAiReport(`### AI AROGYA OPTIMIZATION LOG REPORT\n\n⚠️ Analysis failed: Gemini API key error. Ensure API keys are active in .env.`);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="fade-in">
      
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('admin.forecastTitle', lang)}</h1>
          <p className="page-subtitle">Predictive stock depletion runout thresholds and AI supply balancing logs</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* Days left Bar Chart (Left 2/3) */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', flexGrow: 2 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="var(--teal)" />
            Estimated Days to Stockout per Node Asset
          </h2>
          
          <div style={{ flexGrow: 1, minHeight: '300px' }}>
            {loadingForecast ? (
              <div style={{ display: 'flex', height: '100%', minHeight: 300, alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner" />
              </div>
            ) : forecastData.length === 0 ? (
              <div className="empty-state">No forecast datasets compiled. Register stock items first.</div>
            ) : (
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={forecastData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="itemName" stroke="var(--text-secondary)" fontSize={10} tickLine={false} />
                  <YAxis label={{ value: 'Days Buffer', angle: -90, position: 'insideLeft', fill: 'var(--text-secondary)', fontSize: 10 }} stroke="var(--text-secondary)" fontSize={10} />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--white)', 
                      borderColor: 'var(--border-dark)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '11px'
                    }}
                    labelFormatter={(label, items) => {
                      const item = items[0]?.payload;
                      return item ? `${item.centreName} - ${item.itemName}` : label;
                    }}
                  />
                  <Bar dataKey="daysLeft">
                    {forecastData.map((entry, index) => {
                      // Color code bars based on safety days
                      const fill = entry.daysLeft < 7 
                        ? 'var(--danger)' 
                        : (entry.daysLeft < 20 ? 'var(--warning)' : 'var(--success)');
                      return <Cell key={`cell-${index}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: 10, height: 10, background: 'var(--danger)', borderRadius: 2 }} />
              Critical (&lt; 7 Days buffer)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: 10, height: 10, background: 'var(--warning)', borderRadius: 2 }} />
              Warning (&lt; 20 Days buffer)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: 10, height: 10, background: 'var(--success)', borderRadius: 2 }} />
              Safe (20+ Days buffer)
            </div>
          </div>
        </div>

        {/* AI report analyzer (Right 1/3) */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', minWidth: 260 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Brain size={18} color="var(--teal)" />
            Gemini AI Balancing
          </h2>
          
          <button
            onClick={handleRunAI}
            disabled={analyzing || loadingForecast}
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: 16 }}
          >
            <Sparkles size={15} />
            {analyzing ? 'Balancing Live Supplies...' : 'Compute AI Optimization'}
          </button>

          <div style={{
            flexGrow: 1,
            background: 'var(--bg-page)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: 14,
            fontSize: '0.8rem',
            overflowY: 'auto',
            maxHeight: 280,
            lineHeight: 1.6
          }}>
            {analyzing ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 200, gap: 10, color: 'var(--text-secondary)' }}>
                <div className="spinner" />
                <span>Invoking Gemini Model...</span>
              </div>
            ) : aiReport ? (
              <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }} className="markdown-report">
                {aiReport}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 200, color: 'var(--text-secondary)', textAlign: 'center' }}>
                <AlertCircle size={24} style={{ marginBottom: 6, color: 'var(--text-muted)' }} />
                <span>Click Compute AI Optimization to balance medical inventory levels.</span>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default Forecasts;
