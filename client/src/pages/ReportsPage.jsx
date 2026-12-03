import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Calendar } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import {
  formatDisplayDate,
  formatMonthYear,
  getTodayDateString,
} from '../utils/date';
import { getGlucoseStatus } from '../utils/glucose';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusAlert from '../components/StatusAlert';

function SummaryMetrics({ report }) {
  return (
    <div className="report-metrics">
      <div className="report-metric-box">
        <div className="report-metric-label">Highest</div>
        <div className="report-metric-val">
          {report.highest !== null ? `${report.highest} mg/dL` : '—'}
        </div>
      </div>
      <div className="report-metric-box">
        <div className="report-metric-label">Lowest</div>
        <div className="report-metric-val">
          {report.lowest !== null ? `${report.lowest} mg/dL` : '—'}
        </div>
      </div>
      <div className="report-metric-box">
        <div className="report-metric-label">Average</div>
        <div className="report-metric-val">
          {report.average !== null ? `${Number(report.average).toFixed(1)} mg/dL` : '—'}
        </div>
      </div>
      <div className="report-metric-box">
        <div className="report-metric-label">Total readings</div>
        <div className="report-metric-val">{report.totalReadings}</div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [daily, setDaily] = useState(null);
  const [mtd, setMtd] = useState(null);
  const [prevMonth, setPrevMonth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, prevRes] = await Promise.all([
        api.get('/reports/daily', { params: { date: selectedDate } }),
        api.get('/reports/month-to-date', { params: { date: selectedDate } }),
        api.get('/reports/previous-month', { params: { date: selectedDate } }),
      ]);
      setDaily(dailyRes.data.report);
      setMtd(mtdRes.data.report);
      setPrevMonth(prevRes.data.report);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load reports.'));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <main className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Reports</h1>
          <p className="page-subtitle">
            Daily, month-to-date, and previous calendar month glycemic summaries.
          </p>
        </div>

        <div className="header-actions">
          <div className="field-group" style={{ gap: '0.25rem' }}>
            <label htmlFor="report-date" className="field-label">
              Reference date
            </label>
            <input
              id="report-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="field-input"
              style={{ minBlockSize: '44px' }}
            />
          </div>
          {selectedDate !== today && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-end' }}
              onClick={() => setSelectedDate(today)}
            >
              <Calendar size={16} aria-hidden="true" />
              Today
            </button>
          )}
        </div>
      </div>

      <StatusAlert variant="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Calculating reports..." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Daily Report */}
          {daily && (
            <section className="card" aria-labelledby="daily-report-heading">
              <div className="slot-card-header">
                <div>
                  <h2 id="daily-report-heading" className="section-heading" style={{ margin: 0 }}>
                    Daily Report
                  </h2>
                  <p className="slot-desc">{formatDisplayDate(daily.date)}</p>
                </div>
                <span className="badge badge-neutral">
                  {daily.totalReadings} of 4 slots
                </span>
              </div>

              {daily.totalReadings === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No readings for this date"
                  description={`There are no readings recorded on ${formatDisplayDate(daily.date)}.`}
                  action={
                    <Link to="/readings" className="btn btn-secondary btn-sm">
                      Log a reading
                    </Link>
                  }
                />
              ) : (
                <>
                  <SummaryMetrics report={daily} />
                  <div style={{ marginBlockStart: '1.25rem' }}>
                    <h3
                      style={{
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        color: 'var(--slate-700)',
                        marginBlock: '0 0.5rem',
                      }}
                    >
                      Readings by Time Slot
                    </h3>
                    <div className="table-wrap">
                      <table className="readings-table">
                        <thead>
                          <tr>
                            <th>Time Slot</th>
                            <th>Glucose Value</th>
                            <th>Range Indicator</th>
                          </tr>
                        </thead>
                        <tbody>
                          {daily.readings.map((r) => {
                            const status = getGlucoseStatus(r.glucose_value);
                            return (
                              <tr key={r.id}>
                                <td>{r.time_slot}</td>
                                <td className="reading-value-cell">
                                  {r.glucose_value} mg/dL
                                </td>
                                <td>
                                  <span className={`badge badge-${status.tone}`}>
                                    {status.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="mobile-reading-list">
                      {daily.readings.map((r) => {
                        const status = getGlucoseStatus(r.glucose_value);
                        return (
                          <div key={r.id} className="mobile-reading-card">
                            <div className="slot-card-header">
                              <strong>{r.time_slot}</strong>
                              <span className={`badge badge-${status.tone}`}>
                                {status.label}
                              </span>
                            </div>
                            <div className="reading-value-cell">
                              {r.glucose_value} mg/dL
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </section>
          )}

          {/* Monthly Reports Grid */}
          <div className="reports-grid">
            {mtd && (
              <section className="card" aria-labelledby="mtd-report-heading">
                <div className="slot-card-header">
                  <div>
                    <h2 id="mtd-report-heading" className="section-heading" style={{ margin: 0 }}>
                      Month-to-Date Report
                    </h2>
                    <p className="slot-desc">
                      {formatDisplayDate(mtd.startDate)} – {formatDisplayDate(mtd.endDate)}
                    </p>
                  </div>
                </div>

                {mtd.totalReadings === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No month-to-date readings"
                    description={`No readings exist between ${formatDisplayDate(mtd.startDate)} and ${formatDisplayDate(mtd.endDate)}.`}
                  />
                ) : (
                  <SummaryMetrics report={mtd} />
                )}
              </section>
            )}

            {prevMonth && (
              <section className="card" aria-labelledby="prev-month-heading">
                <div className="slot-card-header">
                  <div>
                    <h2 id="prev-month-heading" className="section-heading" style={{ margin: 0 }}>
                      Previous Month Report
                    </h2>
                    <p className="slot-desc">
                      {formatMonthYear(prevMonth.startDate)} ({formatDisplayDate(prevMonth.startDate)} – {formatDisplayDate(prevMonth.endDate)})
                    </p>
                  </div>
                </div>

                {prevMonth.totalReadings === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No previous month readings"
                    description={`No readings were recorded in ${formatMonthYear(prevMonth.startDate)}.`}
                  />
                ) : (
                  <SummaryMetrics report={prevMonth} />
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
