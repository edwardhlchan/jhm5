import { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { report, stages, timeRange } from '../tickets';
import TimeRange from './TimeRange';
import './StatisticsView.css';

const colors = ['#2585cc', '#dc9426', '#219777'];

function Totals({ title, values }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl className="report-totals">
        {Object.entries(values).map(([label, count]) => (
          <div key={label}><dt>{label}</dt><dd>{count}</dd></div>
        ))}
      </dl>
    </section>
  );
}

export default function StatisticsView({ tasks }) {
  const [selection, setSelection] = useState({ name: 'All time' });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const { name, from, to } = selection;
  const range = timeRange(name, now, from, to);
  const { assigned, finished, within, outside, ticketsAssigned, ticketsFinished, used } = report(tasks, range, now);
  const statusData = Object.entries(stages).map(([status, label]) => ({
    name: label, value: assigned.filter((task) => task.status === status).length,
  }));
  const priorityData = ['Low', 'Medium', 'High'].map((priority) => ({
    name: priority, count: assigned.filter((task) => task.priority === priority).length,
  }));
  const completion = assigned.length ? Math.round(100 * assigned.filter((task) => task.status === 'Done').length / assigned.length) : 0;

  return (
    <div className="statistics-view">
      <h2>Statistics</h2>
      <TimeRange name={name} range={range} now={now} onChange={(next) => { setNow(Date.now()); setSelection(next); }} />
      <div className="report-summary">
        <Totals title="Tasks" values={{
          'Total tasks assigned': assigned.length, 'Total tasks finished': finished,
          'Within allocated time': within, 'Outside allocated time': outside,
          ...(finished > within + outside && { 'Without timing data': finished - within - outside }),
        }} />
        <Totals title="Tickets" values={{
          'Total tickets assigned': ticketsAssigned, 'Total tickets finished': ticketsFinished, 'Total tickets used': used,
        }} />
      </div>
      <h3>Tasks assigned in this period · {completion}% complete</h3>
      {assigned.length > 0 ? (
        <div className="charts">
          <section><h4>Task status</h4>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} dataKey="value" innerRadius="48%" outerRadius="82%" isAnimationActive={false}>
                  {statusData.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          </section>
          <section><h4>Task priority</h4>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={priorityData}>
                <XAxis dataKey="name" stroke="currentColor" /><YAxis width={38} allowDecimals={false} stroke="currentColor" />
                <Tooltip /><Bar name="Tasks" dataKey="count" fill="#219777" maxBarSize={64} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </section>
        </div>
      ) : <p>No tasks assigned in this period.</p>}
    </div>
  );
}
