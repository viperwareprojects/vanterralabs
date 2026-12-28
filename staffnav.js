/* Shared staff navigation for the back-office pages (lab, admin-certs, admin).
   Mirrors the operations portal sidebar (portal.css) so moving between the
   portal SPA and the standalone consoles doesn't change the frame:
   same width, brand, group titles, item styling and icons.
   Desktop: sticky left rail. Mobile: horizontal strip (the portal hides its
   sidebar on phones too). */
(() => {
  'use strict';

  /* icons copied from the portal's icon set so the rows match 1:1 */
  const I = {
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 4H8l1-4z"/><path d="M10 7v4.5L5.7 18a2 2 0 0 0 1.7 3h9.2a2 2 0 0 0 1.7-3L14 11.5V7"/><path d="M7.5 15.5h9"/></svg>',
    lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v6.5l4.8 8a2 2 0 0 1-1.7 3H6.9a2 2 0 0 1-1.7-3L10 9.5V3"/><path d="M8.5 3h7"/><path d="M7.2 15h9.6"/></svg>',
    messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
    customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 20c.4-2.2 1.7-3.6 3.4-3.6 1.2 0 2.2.7 2.8 1.9"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/></svg>',
    certs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="6"/><path d="m9.5 10 1.8 1.8 3.4-3.6"/><path d="m8.6 15.2-1.4 6 4.8-2.6 4.8 2.6-1.4-6"/></svg>',
  };

  const GROUPS = [
    { title: 'Overview', items: [
      ['/portal#/home', 'Dashboard', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.8 12 3.6l8.5 7.2"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>', true],
    ] },
    { title: 'Sales', items: [
      ['/portal#/orders', 'Orders', I.orders, false],
      ['/portal#/lab', 'Lab queues', I.lab, false],
      ['/portal#/messages', 'Messages', I.messages, false],
      ['/portal#/customers', 'Customers', I.customers, false],
    ] },
    { title: 'Admin', items: [
      ['/portal#/users', 'User management', I.customers, false],
    ] },
    { title: 'Account', items: [
      ['/portal#/notifications', 'Notifications', I.bell, false],
      ['/portal#/settings', 'Settings', I.settings, false],
    ] },
    { title: 'Consoles', items: [
      ['/lab', 'Lab console', I.lab, true],
      ['/admin-certs', 'Certificates', I.certs, true],
    ] },
  ];
  const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';

  const css = document.createElement('style');
  css.textContent = `
  /* desktop rail — visual twin of the portal's .sidebar */
  .staffnav{position:fixed;left:0;top:0;bottom:0;width:248px;z-index:40;display:flex;flex-direction:column;gap:18px;padding:18px 14px calc(18px + env(safe-area-inset-bottom,0px));box-sizing:border-box;background:var(--hull,#15191d);border-right:1px solid var(--rim,#24292f);overflow-y:auto}
  .staffnav .snbrand{display:inline-flex;align-items:center;gap:.3em;color:var(--ink,#0f172a);text-decoration:none;font-family:var(--f-display,'Montserrat',sans-serif);font-weight:700;letter-spacing:-.01em;font-size:1rem;white-space:nowrap;padding:0 8px}
  .staffnav .snbrand em{font-style:normal;color:var(--plasma,#035db8)}
  .staffnav .snbrand .snsub{font-family:var(--f-data,monospace);font-size:.62rem;font-weight:500;letter-spacing:.14em;color:var(--ink-3,#6c757e);text-transform:uppercase}
  .staffnav .sngroups{display:flex;flex-direction:column;gap:18px}
  .staffnav .sntitle{font-family:var(--f-data,monospace);font-size:.62rem;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-3,#6c757e);padding:0 10px;margin:0 0 4px}
  .staffnav ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
  .staffnav a.snitem{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;color:var(--ink-2,#9ba4ae);text-decoration:none;font:500 .92rem var(--f-body,'Manrope',sans-serif)}
  .staffnav a.snitem svg{width:17px;height:17px;flex:none}
  .staffnav a.snitem:hover{background:var(--hull-2,#1d2227);color:var(--ink,#0f172a)}
  .staffnav a.snitem[aria-current=page]{background:color-mix(in srgb,var(--plasma,#035db8) 10%,transparent);color:var(--uv,#2b84e0)}
  .staffnav .snfoot{margin-top:auto;padding:0}
  body{padding-left:248px}
  @media(max-width:959px){
    body{padding-left:0}
    .staffnav{position:sticky;inset:auto;width:auto;flex-direction:row;align-items:center;gap:2px;padding:8px 10px;border-right:0;border-bottom:1px solid var(--rim,#24292f);overflow-x:auto;overflow-y:hidden;top:0}
    .staffnav .snbrand,.staffnav .sntitle,.staffnav .snfoot,.staffnav .m-hide{display:none}
    .staffnav .sngroups{flex-direction:row;gap:2px}
    .staffnav ul{flex-direction:row;gap:2px}
    .staffnav a.snitem{white-space:nowrap;font-size:.82rem;padding:7px 10px}
  }`;
  document.head.appendChild(css);

  const nav = document.createElement('nav');
  nav.className = 'staffnav';
  nav.setAttribute('aria-label', 'Staff');
  nav.innerHTML =
    '<a class="snbrand" href="/portal#/orders">Vanterra <em>Labs</em> <span class="snsub">Ops</span></a>' +
    '<div class="sngroups">' +
    GROUPS.map(g =>
      `<div><p class="sntitle">${g.title}</p><ul>${g.items.map(([href, label, icon, onMobile]) =>
        `<li${onMobile ? '' : ' class="m-hide"'}><a class="snitem" href="${href}"${here === href ? ' aria-current="page"' : ''}>${icon}<span>${label}</span></a></li>`).join('')}</ul></div>`).join('') +
    '</div>' +
    '<div class="snfoot"><a class="snitem" href="/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c-5.3 5.2-5.3 12 0 17.2 5.3-5.2 5.3-12 0-17.2z"/></svg><span>View site ↗</span></a></div>';
  document.body.prepend(nav);
})();
