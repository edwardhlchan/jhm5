import { useEffect, useState } from 'react';
import { report, stages, timeRange } from '../tickets';
import TimeRange from './TimeRange';
import './StatisticsView.css';

function Breakdown({ items }) {
  return (
    <dl className="report-breakdown">
      {items.map(([label, count, color]) => (
        <div key={label} style={{ '--mark': color }}>
          <dt>{label}</dt>
          <dd>{count}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function StatisticsView({ tasks, priorities = [] }) {
  const [selection, setSelection] = useState({ name: 'All time' });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const { name, from, to } = selection;
  const range = timeRange(name, now, from, to);
  const { assigned, finished, within, outside, ticketsAssigned, ticketsFinished, used } = report(tasks, range, now);

  // Keep configured order, then include priorities still used by older tasks.
  const priorityCounts = new Map(priorities.map((priority) => [priority, 0]));
  const statusCounts = Object.fromEntries(Object.keys(stages).map((status) => [status, 0]));
  for (const task of assigned) {
    const priority = task.priority || 'No priority';
    priorityCounts.set(priority, (priorityCounts.get(priority) ?? 0) + 1);
    statusCounts[task.status]++;
  }
  const share = (count) => `${assigned.length ? 100 * count / assigned.length : 0}%`;
  const completion = assigned.length ? Math.round(100 * statusCounts.Done / assigned.length) : 0;
  const efficiency = [
    ['Within allocated time', within, 'var(--ok)'],
    ['Outside allocated time', outside, 'var(--red)'],
    ['Without timing data', finished - within - outside, 'var(--muted)'],
  ];

  return (
    <div className="statistics-view">
      <TimeRange name={name} range={range} now={now} onChange={(next) => { setNow(Date.now()); setSelection(next); }} />
      <div className="report-summary">
        <dl>
          <div><dt>Total tasks assigned</dt><dd>{assigned.length}</dd></div>
          <div><dt>Total tasks finished</dt><dd>{finished}</dd></div>
        </dl>
        <dl>
          <div><dt>Total tickets assigned</dt><dd>{ticketsAssigned}</dd></div>
          <div><dt>Total tickets finished</dt><dd>{ticketsFinished}</dd></div>
          <div><dt>Total tickets used</dt><dd>{used}</dd></div>
        </dl>
      </div>
      <div className="report-charts">
        <section>
          <h2>Task status</h2>
          <p>Tasks assigned in this period</p>
          {assigned.length > 0 && (
            <div className="completion-ring" style={{
              '--done': share(statusCounts.Done),
              '--started': share(statusCounts.Done + statusCounts['In Progress']),
            }}>
              <strong>{completion}%</strong> complete
            </div>
          )}
          <Breakdown items={[
            [stages['To-Do'], statusCounts['To-Do'], 'var(--muted)'],
            [stages['In Progress'], statusCounts['In Progress'], 'var(--active)'],
            [stages.Done, statusCounts.Done, 'var(--ok)'],
          ]} />
        </section>
        <section>
          <h2>Task priority</h2>
          <p>Tasks assigned in this period</p>
          {assigned.length ? (
            <dl className="priority-bars">
              {Array.from(priorityCounts, ([priority, count]) => (
                <div key={priority} style={{ '--share': share(count) }}>
                  <dt>{priority}</dt>
                  <dd>{count}</dd>
                </div>
              ))}
            </dl>
          ) : <p>No tasks assigned in this period.</p>}
        </section>
        <section aria-labelledby="efficiency-title">
          <h2 id="efficiency-title">Ticket efficiency</h2>
          <p>Tasks finished in this period</p>
          <div className="efficiency-bar" aria-hidden="true">
            {efficiency.map(([label, count, color]) => (
              <span key={label} style={{ flex: count, background: color }} />
            ))}
          </div>
          <Breakdown items={efficiency} />
        </section>
      </div>
    </div>
  );
}
