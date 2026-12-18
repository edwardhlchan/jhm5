const paths = {
  logo: 'M3 7h8M3 12h5M3 17h5m3-4 3 3 7-9',
  Dashboard: 'M3 4h18v16H3z M9 4v16 M15 4v16',
  Statistics: 'M5 20V10m7 10V4m7 16v-6',
  Settings: 'M3 6h5m4 0h9M3 18h9m4 0h5M8 4h4v4H8zM12 16h4v4h-4zM3 12h18',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  filter: 'M3 6h18M6 12h12M10 18h4',
  sort: 'M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4',
  collapse: 'M3 4h18v16H3zM9 4v16m7-11-3 3 3 3',
  local: 'M3 4h18v13H3zM8 21h8m-4-4v4',
  cloud: 'M20 16.2A4.5 4.5 0 0 0 18 7.5 6 6 0 0 0 6.2 9.2 4 4 0 0 0 6 17h13',
  date: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  chevron: 'M6 9l6 6 6-6',
  High: 'M5 19v-4m7 4V9m7 10V4',
  Medium: 'M5 19v-4m7 4V9',
  Low: 'M5 19v-4',
  flag: 'M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
  'To-Do': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  'In Progress': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6a6 6 0 0 1 0 12Z',
  Done: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
