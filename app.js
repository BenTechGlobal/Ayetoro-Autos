'use strict';

/* ==========================================================================
   AYETORO AUTOS — Application State & Interaction Engine
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ------------------------------------------------------------------
     0. SERVICE DATA (single source of truth for the matrix + search)
     ------------------------------------------------------------------ */
  const SERVICES = [
    { id: 's1', name: 'Certified Pre-Owned Sales', category: 'sales', brands: ['toyota','lexus','honda'], desc: 'Inspected, reconditioned vehicles sold with a documented history and a 90-day guarantee.' },
    { id: 's2', name: 'New Vehicle Ordering', category: 'sales', brands: ['toyota','lexus','hyundai','nissan','honda','mercedes'], desc: 'Factory-spec ordering across our full brand line, with delivery windows tracked in real time.' },
    { id: 's3', name: 'Trade-In Valuation', category: 'sales', brands: ['toyota','mitsubishi','hyundai','nissan'], desc: 'A same-day, no-obligation valuation on your current vehicle against live market data.' },
    { id: 's4', name: 'Engine Diagnostics', category: 'repairs', brands: ['toyota','honda','nissan','mitsubishi'], desc: 'OEM-grade scan tools isolate fault codes before a single panel is opened.' },
    { id: 's5', name: 'Brake & Suspension Repair', category: 'repairs', brands: ['toyota','lexus','honda','hyundai'], desc: 'Full brake and suspension service using brand-matched parts and torque specifications.' },
    { id: 's6', name: 'Electrical System Repair', category: 'repairs', brands: ['mercedes','lexus','nissan'], desc: 'Wiring faults, sensor failures and infotainment issues traced and resolved at the source.' },
    { id: 's7', name: 'Scheduled Service Plans', category: 'maintenance', brands: ['toyota','honda','hyundai','mitsubishi','nissan'], desc: 'Manufacturer-interval maintenance booked automatically around your mileage.' },
    { id: 's8', name: 'Oil & Fluid Service', category: 'maintenance', brands: ['toyota','lexus','nissan','honda','hyundai','mercedes','mitsubishi'], desc: 'Full fluid inspection and replacement using brand-specified grades.' },
    { id: 's9', name: 'Pre-Journey Inspection', category: 'maintenance', brands: ['toyota','honda','hyundai'], desc: 'A 40-point road-readiness check before a long drive or a resale.' },
    { id: 's10', name: 'Technician Certification Track', category: 'training', brands: ['toyota','lexus','honda','nissan','hyundai','mercedes','mitsubishi'], desc: 'Six-week, cohort-based certification across diagnostics and brand protocol.' },
    { id: 's11', name: 'Fleet Condition Audit', category: 'consultancy', brands: ['toyota','hyundai','nissan','mitsubishi'], desc: 'A full audit of fleet vehicle health with a cost-per-vehicle report.' },
    { id: 's12', name: 'Predictive Maintenance Planning', category: 'consultancy', brands: ['toyota','lexus','honda','mercedes'], desc: 'A forward maintenance calendar built from usage data, not guesswork.' },
  ];

  const BRAND_LABEL = { toyota:'Toyota', lexus:'Lexus', mitsubishi:'Mitsubishi', hyundai:'Hyundai', nissan:'Nissan', honda:'Honda', mercedes:'Mercedes-Benz' };
  const CATEGORY_LABEL = { sales:'Sales', repairs:'Repairs', maintenance:'Maintenance', training:'Training', consultancy:'Consultancy' };

  /* ------------------------------------------------------------------
     1. CENTRAL STATE
     ------------------------------------------------------------------ */
  const state = {
    heroTab: 'sales',
    filters: { service: 'all', brand: 'all' },
    mobileNavOpen: false,
    searchOpen: false,
    bookingOpen: false,
    bookingStep: 0,
    appointments: [],
  };

  /* ------------------------------------------------------------------
     2. HEADER: scroll behaviour + active-link indicator
     ------------------------------------------------------------------ */
  const header = document.getElementById('siteHeader');
  let lastScrollY = window.scrollY;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 12);
    if (y > lastScrollY && y > 140 && !state.mobileNavOpen) {
      header.classList.add('is-hidden');
    } else {
      header.classList.remove('is-hidden');
    }
    lastScrollY = y;
  }, { passive: true });

  const navLinks = Array.from(document.querySelectorAll('.primary-nav a'));
  const navIndicator = document.getElementById('navIndicator');
  const navUl = document.querySelector('.primary-nav ul');

  function moveIndicator(link) {
    if (!link) { navIndicator.classList.remove('is-visible'); return; }
    const ulRect = navUl.getBoundingClientRect();
    const r = link.getBoundingClientRect();
    navIndicator.style.left = (r.left - ulRect.left) + 'px';
    navIndicator.style.width = r.width + 'px';
    navIndicator.classList.add('is-visible');
  }

  navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => moveIndicator(link));
  });
  navUl.addEventListener('mouseleave', () => {
    const current = navLinks.find(l => l.classList.contains('is-current'));
    moveIndicator(current || null);
  });

  /* ------------------------------------------------------------------
     3. MOBILE DRAWER
     ------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const scrim = document.getElementById('scrim');

  function setMobileNav(open) {
    state.mobileNavOpen = open;
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    scrim.hidden = !open;
    requestAnimationFrame(() => scrim.classList.toggle('is-visible', open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuToggle.addEventListener('click', () => setMobileNav(!state.mobileNavOpen));
  scrim.addEventListener('click', () => { setMobileNav(false); closeSearch(); });
  document.getElementById('mobileBookCta').addEventListener('click', () => {
    setMobileNav(false);
    openBooking('');
  });

  /* ------------------------------------------------------------------
     4. SEARCH PANEL
     ------------------------------------------------------------------ */
  const searchToggle = document.getElementById('searchToggle');
  const searchPanel = document.getElementById('searchPanel');
  const searchInput = document.getElementById('searchInput');
  const searchClose = document.getElementById('searchClose');
  const searchResults = document.getElementById('searchResults');

  function openSearch() {
    state.searchOpen = true;
    searchPanel.classList.add('is-open');
    searchPanel.setAttribute('aria-hidden', 'false');
    searchToggle.setAttribute('aria-expanded', 'true');
    setTimeout(() => searchInput.focus(), 250);
  }
  function closeSearch() {
    state.searchOpen = false;
    searchPanel.classList.remove('is-open');
    searchPanel.setAttribute('aria-hidden', 'true');
    searchToggle.setAttribute('aria-expanded', 'false');
    searchInput.value = '';
    searchResults.hidden = true;
    searchResults.innerHTML = '';
  }
  searchToggle.addEventListener('click', () => state.searchOpen ? closeSearch() : openSearch());
  searchClose.addEventListener('click', closeSearch);

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { searchResults.hidden = true; searchResults.innerHTML = ''; return; }
    const matches = SERVICES.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.desc.toLowerCase().includes(q) ||
      CATEGORY_LABEL[s.category].toLowerCase().includes(q) ||
      s.brands.some(b => BRAND_LABEL[b].toLowerCase().includes(q))
    ).slice(0, 6);

    searchResults.innerHTML = '';
    if (matches.length === 0) {
      const li = document.createElement('li');
      li.className = 'search-empty';
      li.textContent = 'No services match “' + searchInput.value + '”.';
      searchResults.appendChild(li);
    } else {
      matches.forEach(s => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = '<span class="r-name">' + s.name + '</span><span class="r-meta">' + CATEGORY_LABEL[s.category] + '</span>';
        btn.addEventListener('click', () => {
          closeSearch();
          setFilter('service', s.category);
          document.getElementById('matrix').scrollIntoView({ behavior: 'smooth' });
        });
        li.appendChild(btn);
        searchResults.appendChild(li);
      });
    }
    searchResults.hidden = false;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.searchOpen) closeSearch();
      if (state.mobileNavOpen) setMobileNav(false);
      if (state.bookingOpen) closeBooking();
      closeApptPopover();
    }
  });

  /* ------------------------------------------------------------------
     5. HERO — DIAL SELECTOR (Smart-Animate style state engine)
     ------------------------------------------------------------------ */
  const HERO_STATES = ['sales', 'diagnostics', 'training'];
  const dialTabs = Array.from(document.querySelectorAll('.dial-tab'));
  const heroPanels = Array.from(document.querySelectorAll('.hero-panel'));
  const visualScenes = Array.from(document.querySelectorAll('.visual-scene'));
  const dialNeedle = document.getElementById('dialNeedle');
  const dialArc = document.getElementById('dialArc');
  const dialTicks = document.getElementById('dialTicks');
  const visualCaption = document.getElementById('visualCaption');

  const CAPTIONS = {
    sales: 'SALES FLOOR — BAY 01–07',
    diagnostics: 'DIAGNOSTIC BAY — LIVE SCAN',
    training: 'ACADEMY FLOOR — COHORT 04',
  };
  // Needle angle: sweep from -80deg (left) to +80deg across three positions.
  const NEEDLE_ANGLES = { sales: -70, diagnostics: 0, training: 70 };
  const ARC_LENGTHS = { sales: 100, diagnostics: 200, training: 302 };

  // Draw static tick marks on the dial once.
  (function drawTicks() {
    const cx = 110, cy = 116, r1 = 90, r2 = 100;
    for (let i = 0; i <= 8; i++) {
      const angle = (-90 + (i * (180 / 8))) * (Math.PI / 180);
      const x1 = cx + r1 * Math.cos(angle);
      const y1 = cy + r1 * Math.sin(angle);
      const x2 = cx + r2 * Math.cos(angle);
      const y2 = cy + r2 * Math.sin(angle);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1.toFixed(1));
      line.setAttribute('y1', y1.toFixed(1));
      line.setAttribute('x2', x2.toFixed(1));
      line.setAttribute('y2', y2.toFixed(1));
      line.setAttribute('class', 'dial-tick');
      dialTicks.appendChild(line);
    }
  })();

  let heroAutoTimer = null;

  function setHeroState(target, { fromUser = false } = {}) {
    if (!HERO_STATES.includes(target)) return;
    state.heroTab = target;

    dialTabs.forEach(tab => {
      const active = tab.dataset.state === target;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    // Needle rotation (rotary "Smart Animate" style transform)
    dialNeedle.style.transform = 'rotate(' + NEEDLE_ANGLES[target] + 'deg)';
    dialArc.setAttribute('stroke-dasharray', ARC_LENGTHS[target] + ' 302');

    heroPanels.forEach(panel => {
      const active = panel.dataset.panel === target;
      if (active) {
        panel.hidden = false;
        panel.classList.add('is-active');
        // restart entry animation
        panel.style.animation = 'none';
        void panel.offsetWidth;
        panel.style.animation = '';
      } else {
        panel.hidden = true;
        panel.classList.remove('is-active');
      }
    });

    visualScenes.forEach(scene => {
      const active = scene.dataset.scene === target;
      if (active) {
        scene.hidden = false;
        scene.classList.add('is-active');
        scene.style.animation = 'none';
        void scene.offsetWidth;
        scene.style.animation = '';
      } else {
        scene.hidden = true;
        scene.classList.remove('is-active');
      }
    });

    visualCaption.textContent = CAPTIONS[target];

    if (fromUser) restartHeroAuto();
  }

  dialTabs.forEach(tab => {
    tab.addEventListener('click', () => setHeroState(tab.dataset.state, { fromUser: true }));
  });

  function restartHeroAuto() {
    if (heroAutoTimer) clearInterval(heroAutoTimer);
    heroAutoTimer = setInterval(() => {
      const idx = HERO_STATES.indexOf(state.heroTab);
      setHeroState(HERO_STATES[(idx + 1) % HERO_STATES.length]);
    }, 7000);
  }
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setHeroState('sales');
  if (!prefersReducedMotion) restartHeroAuto();

  // Pause auto-rotation while the hero is out of view or tab hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && heroAutoTimer) { clearInterval(heroAutoTimer); heroAutoTimer = null; }
    else if (!document.hidden && !prefersReducedMotion) restartHeroAuto();
  });

  /* ------------------------------------------------------------------
     6. SERVICE MATRIX — render + filter
     ------------------------------------------------------------------ */
  const serviceGrid = document.getElementById('serviceGrid');
  const matrixCount = document.getElementById('matrixCount');
  const matrixEmpty = document.getElementById('matrixEmpty');

  function renderServiceGrid() {
    serviceGrid.innerHTML = '';
    SERVICES.forEach(s => {
      const card = document.createElement('article');
      card.className = 'service-card';
      card.dataset.category = s.category;
      card.dataset.brands = s.brands.join(',');

      const brandText = s.brands.map(b => BRAND_LABEL[b]).slice(0, 3).join(' · ') + (s.brands.length > 3 ? ' +' + (s.brands.length - 3) : '');

      card.innerHTML =
        '<div class="service-card-top">' +
          '<span class="service-cat mono">' + CATEGORY_LABEL[s.category] + '</span>' +
          '<span class="service-brands">' + brandText + '</span>' +
        '</div>' +
        '<h3>' + s.name + '</h3>' +
        '<p>' + s.desc + '</p>' +
        '<button type="button" class="service-card-cta" data-open-booking data-service="' + s.name + '">Book this service &rarr;</button>';

      serviceGrid.appendChild(card);
    });
    bindBookingTriggers();
  }

  function applyFilters() {
    const { service, brand } = state.filters;
    let visibleCount = 0;
    const cards = Array.from(serviceGrid.children);
    cards.forEach(card => {
      const matchesService = service === 'all' || card.dataset.category === service;
      const matchesBrand = brand === 'all' || card.dataset.brands.split(',').includes(brand);
      const show = matchesService && matchesBrand;
      card.classList.toggle('is-hidden-filter', !show);
      if (show) visibleCount++;
    });
    matrixCount.textContent = 'Showing ' + visibleCount + ' of ' + SERVICES.length + ' services';
    matrixEmpty.hidden = visibleCount !== 0;
  }

  function setFilter(type, value) {
    state.filters[type] = value;
    const group = type === 'service' ? 'serviceFilters' : 'brandFilters';
    document.querySelectorAll('#' + group + ' .chip').forEach(chip => {
      chip.classList.toggle('is-active', chip.dataset.value === value);
    });
    applyFilters();
  }

  document.getElementById('serviceFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) setFilter('service', chip.dataset.value);
  });
  document.getElementById('brandFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) setFilter('brand', chip.dataset.value);
  });

  renderServiceGrid();
  applyFilters();

  /* ------------------------------------------------------------------
     7. NAV LINK -> FILTER WIRING (Sales / Repairs / Maintenance shortcuts)
     ------------------------------------------------------------------ */
  document.querySelectorAll('[data-nav-link]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = link.dataset.target;
      if (target) {
        e.preventDefault();
        setFilter('service', target);
        document.getElementById('matrix').scrollIntoView({ behavior: 'smooth' });
      }
      setMobileNav(false);
      navLinks.forEach(l => l.classList.toggle('is-current', l === link));
    });
  });

  /* ------------------------------------------------------------------
     8. SCROLL REVEAL (IntersectionObserver)
     ------------------------------------------------------------------ */
  const revealTargets = document.querySelectorAll('.section-head, .filter-bar, .service-card, .spotlight-card, .cta-strip-inner');
  revealTargets.forEach(el => el.classList.add('reveal'));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  function observeReveals() {
    document.querySelectorAll('.reveal:not(.is-visible)').forEach(el => revealObserver.observe(el));
  }
  observeReveals();
  // Re-observe after dynamic grid re-render.
  const gridObserver = new MutationObserver(observeReveals);
  gridObserver.observe(serviceGrid, { childList: true });

  /* ------------------------------------------------------------------
     9. BOOKING DRAWER
     ------------------------------------------------------------------ */
  const bookingDrawer = document.getElementById('bookingDrawer');
  const bookingScrim = document.getElementById('bookingScrim');
  const bookingClose = document.getElementById('bookingClose');
  const bookingForm = document.getElementById('bookingForm');
  const bookingConfirm = document.getElementById('bookingConfirm');
  const bookingError = document.getElementById('bookingError');
  const serviceTypeSelect = document.getElementById('serviceType');
  const bookingSteps = document.querySelectorAll('.step-dot');
  const apptCount = document.getElementById('apptCount');
  const confirmSummary = document.getElementById('confirmSummary');

  function openBooking(presetService) {
    state.bookingOpen = true;
    bookingForm.hidden = false;
    bookingConfirm.hidden = true;
    bookingError.hidden = true;
    bookingDrawer.classList.add('is-open');
    bookingDrawer.setAttribute('aria-hidden', 'false');
    bookingScrim.hidden = false;
    requestAnimationFrame(() => bookingScrim.classList.add('is-visible'));
    document.body.style.overflow = 'hidden';
    if (presetService) serviceTypeSelect.value = presetService;
    updateBookingSteps();
    setTimeout(() => serviceTypeSelect.focus(), 300);
  }

  function closeBooking() {
    state.bookingOpen = false;
    bookingDrawer.classList.remove('is-open');
    bookingDrawer.setAttribute('aria-hidden', 'true');
    bookingScrim.classList.remove('is-visible');
    document.body.style.overflow = '';
    setTimeout(() => { bookingScrim.hidden = true; }, 420);
  }

  function bindBookingTriggers() {
    document.querySelectorAll('[data-open-booking]').forEach(btn => {
      btn.onclick = () => openBooking(btn.dataset.service || '');
    });
  }
  bindBookingTriggers();

  document.getElementById('bookCta').addEventListener('click', () => openBooking(''));
  bookingClose.addEventListener('click', closeBooking);
  bookingScrim.addEventListener('click', closeBooking);

  function updateBookingSteps() {
    const fields = ['serviceType', 'vehicleMake', 'apptDate', 'apptTime', 'fullName', 'phone'];
    const filled = fields.filter(id => document.getElementById(id).value.trim() !== '').length;
    let step = 0;
    if (filled >= 2) step = 1;
    if (filled >= 5) step = 2;
    bookingSteps.forEach(dot => dot.classList.toggle('is-active', Number(dot.dataset.step) <= step));
  }
  bookingForm.addEventListener('input', updateBookingSteps);

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const required = ['serviceType', 'apptDate', 'apptTime', 'fullName', 'phone'];
    const missing = required.filter(id => !document.getElementById(id).value.trim());
    if (missing.length) {
      bookingError.hidden = false;
      bookingError.textContent = 'Please fill in all required fields before confirming.';
      return;
    }
    bookingError.hidden = true;

    const data = {
      service: document.getElementById('serviceType').value,
      make: document.getElementById('vehicleMake').value || 'Not specified',
      date: document.getElementById('apptDate').value,
      time: document.getElementById('apptTime').value,
      name: document.getElementById('fullName').value,
    };
    state.appointments.push(data);
    apptCount.textContent = String(state.appointments.length);
    apptCount.classList.add('is-bump');
    setTimeout(() => apptCount.classList.remove('is-bump'), 260);
    document.getElementById('apptToggle').setAttribute('aria-label', 'Appointment queue, ' + state.appointments.length + ' items');

    const prettyDate = data.date ? new Date(data.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    confirmSummary.textContent = data.service + ' for ' + data.make + ', booked for ' + prettyDate + ' at ' + data.time + '. A confirmation text is on its way to ' + data.name.split(' ')[0] + '.';

    bookingForm.hidden = true;
    bookingConfirm.hidden = false;
    showToast('Appointment confirmed — see you then.');
  });

  document.getElementById('bookAnother').addEventListener('click', () => {
    bookingForm.reset();
    bookingForm.hidden = false;
    bookingConfirm.hidden = true;
    updateBookingSteps();
    serviceTypeSelect.focus();
  });

  // Minimum date = today
  const apptDateInput = document.getElementById('apptDate');
  apptDateInput.min = new Date().toISOString().split('T')[0];

  /* ------------------------------------------------------------------
     10. APPOINTMENT QUEUE POPOVER
     ------------------------------------------------------------------ */
  const apptToggle = document.getElementById('apptToggle');
  const apptPopover = document.getElementById('apptPopover');
  const apptPopoverBody = document.getElementById('apptPopoverBody');

  function renderApptPopover() {
    if (state.appointments.length === 0) {
      apptPopoverBody.textContent = 'No appointments booked yet.';
      return;
    }
    apptPopoverBody.textContent = '';
    const ul = document.createElement('ul');
    state.appointments.slice(-4).reverse().forEach(a => {
      const li = document.createElement('li');
      li.innerHTML = a.service + '<span>' + (a.date || 'date tbc') + ' · ' + (a.time || '') + '</span>';
      ul.appendChild(li);
    });
    apptPopoverBody.replaceWith(ul);
    ul.id = 'apptPopoverBody';
  }

  function closeApptPopover() {
    apptPopover.hidden = true;
    apptPopover.setAttribute('aria-hidden', 'true');
  }

  apptToggle.addEventListener('click', () => {
    if (!apptPopover.hidden) { closeApptPopover(); return; }
    renderApptPopover();
    apptPopover.hidden = false;
    apptPopover.setAttribute('aria-hidden', 'false');
  });
  document.addEventListener('click', (e) => {
    if (!apptPopover.hidden && !apptPopover.contains(e.target) && !apptToggle.contains(e.target)) {
      closeApptPopover();
    }
  });

  /* ------------------------------------------------------------------
     11. TOAST
     ------------------------------------------------------------------ */
  const toast = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => { toast.hidden = true; }, 200);
    }, 3200);
  }

  /* ------------------------------------------------------------------
     12. FOOTER BAY STATUS (small live-feeling touch, deterministic)
     ------------------------------------------------------------------ */
  const bayStatusEl = document.getElementById('footerBayStatus');
  function updateBayStatus() {
    const hour = new Date().getHours();
    const open = hour >= 8 && hour < 18;
    const busy = open ? Math.max(1, 7 - (hour % 7)) : 7;
    bayStatusEl.textContent = open ? (busy) + ' OF 7 OPEN' : 'WORKSHOP CLOSED';
  }
  updateBayStatus();

});
