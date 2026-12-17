export const stages = { 'To-Do': 'Assigned', 'In Progress': 'In Progress', Done: 'Finished' };
export const presets = ['Today', 'Yesterday', 'Last 24 Hours', 'Last 7 Days', 'Last 14 Days', 'Last 30 Days', 'This Month', 'Last Month', 'All time'];
const block = 10 * 60 * 1000;

export function suggestDueTime(tickets) {
  return new Date(Date.now() + tickets * block).toTimeString().slice(0, 5);
}

// Each work interval is [start, end] in epoch milliseconds, or [start] while running.
export function changeStage(task, status, now = Date.now()) {
  if (task.status === status) return task;
  const work = [...(task.work ?? [])];
  const last = work.at(-1);
  if (last?.length === 1) work[work.length - 1] = [last[0], Math.max(now, last[0])];
  if (status === 'In Progress') work.push([now]);
  return { ...task, status, work, finishedAt: status === 'Done' ? now : null };
}

export function elapsed(task, until) {
  return (task.work ?? []).reduce((sum, [start, end]) => sum + Math.max(0, Math.min(end ?? until, until) - start), 0);
}

export function ticketsUsed(task, until) {
  return Math.ceil(elapsed(task, until) / block);
}

export function localDate(timestamp, offset = 0) {
  const d = new Date(timestamp);
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

// End is exclusive. Calendar boundaries stay local even on 23- or 25-hour days.
export function timeRange(name, now, from, to) {
  const d = new Date(now);
  const day = (offset) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
  const month = (offset) => new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
  switch (name) {
    case 'All time': return { start: -Infinity, end: Infinity };
    case 'Last 24 Hours': return { start: now - 86400000, end: now + 1 };
    case 'Yesterday': return { start: day(-1), end: day(0) };
    case 'This Month': return { start: month(0), end: month(1) };
    case 'Last Month': return { start: month(-1), end: month(0) };
    case 'Custom': {
      const end = new Date(`${to}T00:00:00`);
      return { start: Date.parse(`${from}T00:00:00`), end: end.setDate(end.getDate() + 1) };
    }
    default: {
      const days = { Today: 1, 'Last 7 Days': 7, 'Last 14 Days': 14, 'Last 30 Days': 30 }[name];
      return { start: day(1 - days), end: day(1) };
    }
  }
}

export function report(tasks, { start, end }, now) {
  const includes = (stamp) => start === -Infinity || (Number.isFinite(stamp) && stamp >= start && stamp < end);
  const assigned = tasks.filter((task) => includes(Date.parse(task.createdAt)));
  const done = tasks.filter((task) => task.status === 'Done' && includes(task.finishedAt));
  const timed = done.filter((task) => task.work?.length && task.tickets);
  const within = timed.filter((task) => elapsed(task, now) <= task.tickets * block).length;
  // Subtract cumulative counts so a block spanning midnight is only charged once.
  const used = tasks.reduce((sum, task) => sum + ticketsUsed(task, Math.min(end, now)) - ticketsUsed(task, Math.min(start, now)), 0);
  const allocated = (list) => list.reduce((sum, task) => sum + (task.tickets ?? 0), 0);
  return { assigned, finished: done.length, within, outside: timed.length - within, used,
    ticketsAssigned: allocated(assigned), ticketsFinished: allocated(done) };
}
