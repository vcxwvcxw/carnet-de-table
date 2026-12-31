window.CarnetIcons = (function () {
  const attrs = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

  const ui = {
    search: `<svg viewBox="0 0 24 24" ${attrs}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" ${attrs}><path d="M12 20.4s-7.5-4.7-9.2-9.2C1.6 7.8 3.8 4.5 7.3 4.5c2 0 3.7 1.1 4.7 2.7 1-1.6 2.7-2.7 4.7-2.7 3.5 0 5.7 3.3 4.5 6.7-1.7 4.5-9.2 9.2-9.2 9.2z"/></svg>`,
    heartFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 20.4s-7.5-4.7-9.2-9.2C1.6 7.8 3.8 4.5 7.3 4.5c2 0 3.7 1.1 4.7 2.7 1-1.6 2.7-2.7 4.7-2.7 3.5 0 5.7 3.3 4.5 6.7-1.7 4.5-9.2 9.2-9.2 9.2z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" ${attrs}><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3.2 1.8"/></svg>`,
    basket: `<svg viewBox="0 0 24 24" ${attrs}><path d="M5 10h14l-1.5 9.5H6.5L5 10z"/><path d="m9 10 2.5-5M15 10l-2.5-5M3 10h18M10 14v2.5M14 14v2.5"/></svg>`,
    fridge: `<svg viewBox="0 0 24 24" ${attrs}><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 10h14M9 6.5v1.5M9 13v2.5"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" ${attrs}><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`,
    book: `<svg viewBox="0 0 24 24" ${attrs}><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v19H7.5A2.5 2.5 0 0 0 5 23.5V4.5z"/><path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" ${attrs}><rect x="3.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.2"/></svg>`,
    list: `<svg viewBox="0 0 24 24" ${attrs}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>`,
    shuffle: `<svg viewBox="0 0 24 24" ${attrs}><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`,
    close: `<svg viewBox="0 0 24 24" ${attrs}><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" ${attrs}><path d="M12 5v14M5 12h14"/></svg>`,
    minus: `<svg viewBox="0 0 24 24" ${attrs}><path d="M5 12h14"/></svg>`,
    print: `<svg viewBox="0 0 24 24" ${attrs}><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" ${attrs}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" ${attrs}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`,
    check: `<svg viewBox="0 0 24 24" ${attrs}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
    sliders: `<svg viewBox="0 0 24 24" ${attrs}><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--paper)"/><circle cx="15" cy="12" r="2" fill="var(--paper)"/><circle cx="8" cy="18" r="2" fill="var(--paper)"/></svg>`,
    thermometer: `<svg viewBox="0 0 24 24" ${attrs}><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v6"/></svg>`,
    chevLeft: `<svg viewBox="0 0 24 24" ${attrs}><path d="m15 6-6 6 6 6"/></svg>`,
    chevRight: `<svg viewBox="0 0 24 24" ${attrs}><path d="m9 6 6 6-6 6"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" ${attrs}><path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z"/><circle cx="12" cy="13" r="3.5"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
    note: `<svg viewBox="0 0 24 24" ${attrs}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`,
    download: `<svg viewBox="0 0 24 24" ${attrs}><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" ${attrs}><path d="M12 15V3m0 0-4 4m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
    user: `<svg viewBox="0 0 24 24" ${attrs}><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`
  };

  // Delicate monochrome hand-drawn emblems for the 12 chapters
  const cats = {
    olive: `<svg viewBox="0 0 28 28" ${attrs}><ellipse cx="14" cy="15.5" rx="6.5" ry="7.8" transform="rotate(-18 14 15.5)"/><circle cx="11.5" cy="12" r="1.4"/><path d="M14 7.5c1-3 3.5-4.5 6.5-4.5-1 3-3 4.5-6 4.5"/></svg>`,
    bowl: `<svg viewBox="0 0 28 28" ${attrs}><path d="M4.5 13h19c0 5.5-4.2 9.5-9.5 9.5S4.5 18.5 4.5 13z"/><path d="M10 9.5c0-1.5 1.2-2 1.2-3.5M14.5 9c0-1.5 1.2-2 1.2-3.5M19 9.5c0-1.2.9-1.6.9-2.8M8 22.5h12"/></svg>`,
    cocotte: `<svg viewBox="0 0 28 28" ${attrs}><path d="M6 12h16v6.5A4.5 4.5 0 0 1 17.5 23h-7A4.5 4.5 0 0 1 6 18.5V12z"/><path d="M4 12h20M3.5 14h2.5M22 14h2.5M7 12c0-3 3-5 7-5s7 2 7 5M12.5 5h3"/></svg>`,
    pasta: `<svg viewBox="0 0 28 28" ${attrs}><path d="M4.5 14.5h19a9 9 0 0 1-19 0z"/><path d="M8.5 14.5c1.5-3 3.5-3 5 0s3.5 3 5 0M11 8.5l8-3M12 10.5l9-2"/></svg>`,
    skillet: `<svg viewBox="0 0 28 28" ${attrs}><circle cx="11.5" cy="14" r="7.5"/><path d="m17.5 19.5 6.5 4"/><circle cx="10" cy="12.5" r="2.2"/><path d="M14 15.5c.8 0 1.4.4 1.8.9"/></svg>`,
    fish: `<svg viewBox="0 0 28 28" ${attrs}><path d="M3 14c3.5-5 9.5-7 16-3l5-4v14l-5-4c-6.5 4-12.5 2-16-3z"/><circle cx="8.5" cy="13" r="1"/><path d="M12.5 10c1.3 2.5 1.3 5.5 0 8"/></svg>`,
    leaf: `<svg viewBox="0 0 28 28" ${attrs}><path d="M6 22C6 11 12.5 5 22 5c0 9.5-6 17-16 17z"/><path d="M6 22 16 12M11 17h4.5M14.5 13.5v4"/></svg>`,
    tomato: `<svg viewBox="0 0 28 28" ${attrs}><circle cx="14" cy="15.5" r="8"/><path d="M14 7.5V4.5M14 8c-2-1.5-4.5-1-6 .5M14 8c2-1.5 4.5-1 6 .5M11 11.5c-1.5 1-2.5 2.5-2.5 4"/></svg>`,
    pie: `<svg viewBox="0 0 28 28" ${attrs}><path d="M4 15.5 14 6l10 9.5z"/><path d="M4.5 15.5v4.5c0 1.5 4.3 2.5 9.5 2.5s9.5-1 9.5-2.5v-4.5"/><path d="M11 11.5v2M17 11.5v2M14 10v4"/></svg>`,
    bread: `<svg viewBox="0 0 28 28" ${attrs}><path d="M5 17.5C5 11.5 9 7.5 14 7.5s9 4 9 10c0 2-1.5 3.5-3.5 3.5h-11C6.5 21 5 19.5 5 17.5z"/><path d="m9.5 11.5 2.5 4M14 10.5l2 4.5M18 11.5l1.5 3.5"/></svg>`,
    cake: `<svg viewBox="0 0 28 28" ${attrs}><path d="M5 14h18v8.5H5z"/><path d="M5 14l9-7.5 9 7.5M5 18.2h18"/><circle cx="14" cy="5.5" r="1.5"/></svg>`,
    cup: `<svg viewBox="0 0 28 28" ${attrs}><path d="M5 10.5h13v7a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5v-7z"/><path d="M18 12h2a2.8 2.8 0 0 1 0 5.6h-2M9.5 7.5c0-1.2 1-1.5 1-2.8M13.5 7.5c0-1.2 1-1.5 1-2.8M4 22.5h15"/></svg>`
  };

  return {
    ui: name => ui[name] || '',
    cat: name => cats[name] || cats.bowl
  };
})();
