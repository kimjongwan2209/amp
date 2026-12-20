const icons = {
  plug: 'M14 4l6 6m-4-4 4-4M12 6l6 6-7 7H5v-6zM5 19l-3 3',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.25Q12 12.5 12 14m0 3v.2',
  amp: 'M4 5h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m4 0V3h8v2M2 11h20M6 8h.2m3 0h.2m3 0h.2M7 17l2-2m2 2 2-2m2 2 2-2',
  down: 'M6 9l6 6 6-6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  reset: 'M3 4v6h6M3.7 9.5A8.5 8.5 0 1 1 4 15',
  wave: 'M2 10v4m4-8v12m4-16v20m4-14v8m4-11v14m4-9v4',
  folder: 'M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v1H6L3 19h16l3-9',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  play: 'M7 4l13 8-13 8z',
  pause: 'M6 5h3v14H6zm9 0h3v14h-3z',
  start: 'M6 5v14m12-13L9 12l9 6z',
  loop: 'M3 11V9a3 3 0 0 1 3-3h14m-3-3 3 3-3 3M21 13v2a3 3 0 0 1-3 3H4m3-3-3 3 3 3',
  x: 'M5 5l14 14M5 19 19 5',
}

export function Icon({ name }: { name: keyof typeof icons }) {
  const fill = ['play', 'pause', 'start'].includes(name) ? 'currentColor' : 'none'
  return (
    <svg
      className="icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  )
}
