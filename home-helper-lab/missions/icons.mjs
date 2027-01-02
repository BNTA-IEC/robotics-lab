const paths={
  back:'M20 12H4m7-7-7 7 7 7',next:'m9 5 7 7-7 7',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',
  check:'m4 12 5 5L20 6', ok:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 12l3 3 7-7',
  circle:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  open:'M2 18V5a1 1 0 0 1 1-1h6l3 3h8v4M2 19l3-8h17l-3 9H2z',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  book:'M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14',
  eye:'M2 12q10-16 20 0-10 16-20 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  cube:'M12 2 2.5 7v10l9.5 5 9.5-5V7zM3 7l9 5 9-5M12 12v10',
  tools:'M12 21V12m-4 9h8M3 4v6l4 2h10l4-2V4h-4v4H7V4z',
  box:'M12 2 2.5 7v10l9.5 5 9.5-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5v4',
  target:'M20 10a9 9 0 1 1-6-6M15 12a4 4 0 1 1-4-4M11 13 21 3m0 4V3h-4',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M6 18 18 6',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  undo:'M3 10h11a6 6 0 0 1 0 12M9 4l-6 6 6 6',redo:'M21 10H10a6 6 0 0 0 0 12M15 4l6 6-6 6',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.1',
  step:'M5 4v16l12-8zM20 4v16',play:'M6 4v16l13-8z',pause:'M8 5v14M16 5v14',
  rewind:'M19 5v14L7 12zM4 5v14'
};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
