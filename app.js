(function () {
  'use strict';

  const PKG = window.PACKAGES_DATA;
  const REQ = window.REQUIREMENTS_DATA;

  const appState = {
    currentView: 'home',
    previousView: 'home',
    selectedPackage: null,
    stepperStep: 1,
    personalInfo: {},
    uploadedDocs: {},
    totalProcessing: 0,
    totalTicket: 0
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const DEFAULT_CURRENCY = 'USD';
  const CURRENCY_SYMBOLS = { USD: '$', EUR: '€', KES: 'KES ' };
  function money(n, currency = DEFAULT_CURRENCY) {
    const sym = CURRENCY_SYMBOLS[currency] || CURRENCY_SYMBOLS.USD;
    return `${sym}${Number(n || 0).toLocaleString('en-US')}`;
  }
  const currencyOf = p => (p && p.processingCurrency) ? p.processingCurrency : DEFAULT_CURRENCY;
  const flagUrl = (prompt, size = 'square_hd') =>
    `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=${size}`;

  function flattenAllPackages() {
    return [
      ...(PKG.travelVisas || []),
      ...(PKG.workVisas || []),
      ...(PKG.studyVisas || []),
      ...(PKG.canadaPR || []),
      ...(PKG.eastAfricaTours || [])
    ];
  }

  function findPackage(id) {
    return flattenAllPackages().find(p => p.id === id);
  }

  function getPackageMeta(p) {
    if (!p) return {};
    const processing = typeof p.priceProcessing === 'number' ? p.priceProcessing : (p.pricePerPerson || 0);
    const ticket = typeof p.priceTicket === 'number' ? p.priceTicket : (p.pricePerPerson ? 0 : 0);
    const flag = p.flag || '🌍';
    const title = p.country || p.destination || p.stream || 'Package';
    const subtitle = p.city || p.country || p.destination || '';
    const est = p.estimatedDays || (p.days ? `${p.days} days` : 'Varies');
    const currency = currencyOf(p);
    return { processing, ticket, flag, title, subtitle, est, currency };
  }

  function setView(name, scrollTop = true) {
    appState.previousView = appState.currentView;
    appState.currentView = name;
    $$('.view').forEach(v => v.classList.remove('view-active'));
    const target = document.getElementById(`view-${name}`);
    if (target) target.classList.add('view-active');
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
    $('#nav-links').classList.remove('open');
  }

  function renderServices() {
    const grid = $('#services-grid');
    if (!grid) return;
    grid.innerHTML = PKG.services.map(s => `
      <div class="card card-white">
        <div class="service-icon">${s.icon}</div>
        <h3>${s.name}</h3>
        <p style="margin-top:.2rem;">${s.tagline}</p>
        <p style="font-size:.9rem;">${s.description}</p>
        <div class="service-features">
          ${s.features.map(f => `<div>✔ ${f}</div>`).join('')}
        </div>
        <button class="btn btn-gold btn-sm" data-service="${s.id}">Explore ${s.shortName}</button>
      </div>
    `).join('');
  }

  function renderVisaCard(p) {
    const meta = getPackageMeta(p);
    const cur = meta.currency;
    const tags = p.popularTags || p.visaTypes || p.industries || p.degreeLevels || p.popularPNPs || [];
    const estText = meta.est;
    const priceShow = p.pricePerPerson ? money(p.pricePerPerson, cur) + ' / pp' : money(meta.processing + meta.ticket, cur);
    const fromLabel = p.pricePerPerson ? 'From' : 'Total from';
    return `
      <div class="visa-card" data-package="${p.id}">
        <div class="visa-card-header">
          <span class="visa-flag">${meta.flag}</span>
          <span class="visa-est">⏱ ${estText}</span>
        </div>
        <h3 class="visa-country">${meta.title}</h3>
        <div class="visa-city">${meta.subtitle}</div>
        <p class="visa-desc">${p.description || ''}</p>
        ${tags.length ? `<div class="visa-tags">${tags.slice(0, 3).map(t => `<span>${t}</span>`).join('')}</div>` : ''}
        <div class="visa-footer">
          <div>
            <div class="visa-price-from">${fromLabel}</div>
            <div class="visa-price">${priceShow}</div>
          </div>
          <button class="btn btn-gold btn-sm" data-select="${p.id}">Details →</button>
        </div>
      </div>
    `;
  }

  function renderTourCard(p) {
    const meta = getPackageMeta(p);
    const cur = meta.currency;
    const img = p.packageImage ? flagUrl(p.packageImage, 'landscape_4_3') : '';
    return `
      <div class="tour-card" data-package="${p.id}">
        <div class="tour-img">
          ${img ? `<img src="${img}" alt="${p.destination}" onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(135deg,var(--skyblue),var(--golden))'">` : ''}
        </div>
        <div class="tour-body">
          <div class="tour-head">
            <h3 style="margin:0;">${meta.flag} ${p.destination}</h3>
            <span class="tour-days">${p.days} Days</span>
          </div>
          <p style="font-size:.88rem;margin:0;">${p.description}</p>
          <div class="tour-includes">
            ${(p.inclusions || []).slice(0, 4).map(i => `<span>✔ ${i.split(' ')[0]} ${i.split(' ').slice(1,3).join(' ')}</span>`).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;">
            <div class="tour-price">${money(p.pricePerPerson, cur)}<span style="font-size:.75rem;color:var(--text-muted);font-weight:600;"> / person</span></div>
          </div>
          <button class="btn btn-gold btn-sm" data-select="${p.id}">Select Package →</button>
        </div>
      </div>
    `;
  }

  function renderVisaPackages(tab = 'travel') {
    const host = $('#visa-packages');
    if (!host) return;
    let list = [];
    if (tab === 'travel') list = PKG.travelVisas || [];
    if (tab === 'work') list = PKG.workVisas || [];
    if (tab === 'study') list = PKG.studyVisas || [];
    host.innerHTML = list.map(renderVisaCard).join('');
  }

  function renderTours() {
    const host = $('#tours-grid');
    if (!host) return;
    host.innerHTML = (PKG.eastAfricaTours || []).map(renderTourCard).join('');
  }

  function renderCanadaVisual() {
    const img = $('#pr-flag');
    if (!img) return;
    img.src = flagUrl('Photorealistic Canada maple leaf flag with Ottawa parliament buildings and snowy mountains background, golden hour lighting, high quality', 'landscape_4_3');
    img.onerror = () => { img.style.background = 'linear-gradient(135deg,#FF0000 0 33%,#FFFFFF 33% 66%,#FF0000 66% 100%)'; img.removeAttribute('src'); };
  }

  function renderCompactBrandLogo() {
    const host = document.querySelector('.hero-mini-logo');
    const brand = document.querySelector('.hero-brand-mini');
    if (!host) return;

    host.innerHTML = `
      <div style="
        width: 54px;
        height: 54px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 16px;
        background: linear-gradient(135deg, rgba(255, 215, 0, 0.18), rgba(255, 88, 88, 0.16));
        border: 1px solid rgba(255, 215, 0, 0.45);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
        padding: 6px;
      ">
        <img src="assets/logo-main.jpeg" alt="Global Horizon Recruitment logo" style="width:100%;height:100%;object-fit:contain;border-radius:10px;" />
      </div>
    `;

    if (brand) {
      brand.textContent = 'GLOBAL HORIZON';
      brand.style.fontSize = '0.95rem';
      brand.style.letterSpacing = '0.16em';
      brand.style.opacity = '0.95';
    }
  }

  function selectPackage(id) {
    const p = findPackage(id);
    if (!p) return;
    appState.selectedPackage = p;
    appState.stepperStep = 1;
    appState.uploadedDocs = {};
    appState.personalInfo = {};
    const meta = getPackageMeta(p);
    appState.totalProcessing = meta.processing;
    appState.totalTicket = meta.ticket;

    renderPackageDetail(p);
    setView('package');
  }

  function renderPackageDetail(p) {
    const meta = getPackageMeta(p);
    const hero = $('#package-hero');
    hero.innerHTML = `
      <div class="ph-flag">${meta.flag}</div>
      <div style="flex:1;min-width:220px;">
        <h2>${meta.title}${meta.subtitle ? ' · ' + meta.subtitle : ''}</h2>
        <p style="color:rgba(255,255,255,0.9);margin:0;">${p.description || ''}</p>
        <div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.6rem;">
          <span class="badge badge-white-gold">⏱ ${meta.est}</span>
          <span class="badge badge-white-gold">📋 ${(p.requirements || []).length} documents</span>
          ${p.stream ? `<span class="badge badge-white-gold">🍁 ${p.stream}</span>` : ''}
          ${p.days ? `<span class="badge badge-white-gold">🗓 ${p.days} days</span>` : ''}
        </div>
      </div>
    `;

    const info = $('#package-info');
    const extraDetails = p => {
      const parts = [];
      if (p.visaTypes) parts.push({ k: 'Visa Types', v: p.visaTypes.join(' · ') });
      if (p.industries) parts.push({ k: 'Industries Hiring', v: p.industries.join(', ') });
      if (p.salaryRange) parts.push({ k: 'Salary Range', v: p.salaryRange });
      if (p.degreeLevels) parts.push({ k: 'Degree Levels', v: p.degreeLevels.join(' · ') });
      if (p.avgTuition) parts.push({ k: 'Avg Tuition (Year)', v: p.avgTuition });
      if (p.inclusions) parts.push({ k: 'Package Includes', v: '' });
      if (p.minCRS) parts.push({ k: 'Min CRS Score (typical)', v: p.minCRS });
      if (p.settlementFunds) parts.push({ k: 'Settlement Funds Required', v: p.settlementFunds });
      if (p.highlights) parts.push({ k: 'Tour Highlights', v: p.highlights.join(' · ') });
      if (p.popularPNPs) parts.push({ k: 'Popular PNPs', v: p.popularPNPs.join(' · ') });
      return parts;
    };

    info.innerHTML = `
      <h3 style="margin-bottom:.6rem;">📦 Package Details</h3>
      <div style="display:grid;gap:.55rem;">
        ${extraDetails(p).map(x => `
          <div style="padding:.5rem 0;border-bottom:1px dashed var(--skyblue-soft);font-size:.92rem;">
            <strong style="color:var(--skyblue-navy);">${x.k}:</strong>
            ${x.v ? `<span style="color:var(--text-muted);">${x.v}</span>` : ''}
            ${x.k === 'Package Includes' && p.inclusions ? `<ul style="margin:.4rem 0 0;padding-left:1.2rem;color:var(--text-muted);display:grid;gap:.25rem;">${p.inclusions.map(i => `<li style="list-style:disc;">${i}</li>`).join('')}</ul>` : ''}
          </div>
        `).join('')}
      </div>
    `;

    const reqIds = p.requirements || [];
    const reqs = reqIds.map(id => REQ[id]).filter(Boolean);
    $('#req-count').textContent = `${reqs.length} document${reqs.length === 1 ? '' : 's'} required`;
    const check = $('#requirements-checklist');
    check.innerHTML = reqs.map(r => `
      <div class="req-item">
        <div class="req-icon">${r.icon}</div>
        <div>
          <div class="req-title">${r.title}</div>
          <p class="req-desc">${r.description}<br/>
            <em style="font-style:normal;color:var(--golden-deep);font-weight:600;">Format: ${r.formats.join(', ')} · Max ${r.maxSizeMB}MB</em>
          </p>
        </div>
        <div class="req-status">Required</div>
      </div>
    `).join('');

    const isTour = !!p.pricePerPerson && p.category !== 'travel-visa';
    if (isTour) {
      $('#price-processing').textContent = money(p.pricePerPerson, meta.currency);
      $('#price-ticket').textContent = money(0, meta.currency);
      $('#price-total').textContent = money(p.pricePerPerson, meta.currency);
      $('#btn-start-app').textContent = `Book Tour · ${money(p.pricePerPerson, meta.currency)} →`;
      const rowLabel1 = $('#price-row-1-label');
      if (rowLabel1) rowLabel1.textContent = 'Tour Price (per person)';
      const rowLabel2 = $('#price-row-2-label');
      if (rowLabel2) rowLabel2.textContent = 'Extras / Add-ons';
    } else {
      const rowLabel1 = $('#price-row-1-label');
      if (rowLabel1) rowLabel1.textContent = 'Visa Processing Fee';
      const rowLabel2 = $('#price-row-2-label');
      if (rowLabel2) rowLabel2.textContent = 'Round-trip Flight Ticket';
      $('#price-processing').textContent = money(meta.processing, meta.currency);
      $('#price-ticket').textContent = money(meta.ticket, meta.currency);
      $('#price-total').textContent = money(meta.processing + meta.ticket, meta.currency);
      $('#btn-start-app').textContent = `Start Application · ${money(meta.processing + meta.ticket, meta.currency)} →`;
    }
  }

  function startApplication() {
    if (!appState.selectedPackage) return;
    appState.stepperStep = 1;
    appState.uploadedDocs = {};
    resetStepperUI();
    renderPersonalInfo();
    setView('submit');
  }

  function resetStepperUI() {
    $$('.step-panel').forEach(p => p.classList.remove('step-active'));
    $('#step-1')?.classList.add('step-active');
    const stepItems = $$('#stepper .step');
    stepItems.forEach(s => { s.classList.remove('step-active', 'step-done'); });
    if (stepItems[0]) stepItems[0].classList.add('step-active');
  }

  function goToStep(n) {
    appState.stepperStep = n;
    $$('.step-panel').forEach(p => p.classList.remove('step-active'));
    const panel = document.getElementById(`step-${n}`);
    if (panel) panel.classList.add('step-active');
    const steps = $$('#stepper .step');
    steps.forEach((s, idx) => {
      const i = idx + 1;
      s.classList.remove('step-active', 'step-done');
      if (i < n) s.classList.add('step-done');
      if (i === n) s.classList.add('step-active');
    });
    if (n === 2) renderDocUploads();
    if (n === 3) renderReview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderPersonalInfo() {
    const form = $('#form-personal');
    if (!form) return;
    Object.entries(appState.personalInfo).forEach(([k, v]) => {
      const el = form.elements[k];
      if (el && v) el.value = v;
    });
  }

  function collectPersonalInfo() {
    const form = $('#form-personal');
    const obj = {};
    let ok = true;
    if (!form) return { ok: false, obj };
    $$('.form-field .text-red-mark', form).forEach(e => e.remove());
    Array.from(form.elements).forEach(el => {
      if (!el.name) return;
      obj[el.name] = el.value.trim();
      if (el.required && !obj[el.name]) {
        el.style.borderColor = 'var(--red)';
        ok = false;
      } else {
        el.style.borderColor = '';
      }
    });
    if (obj.email && !/^[^\s@.][^\s@]*@[^\s@.][^\s@]*\.[^\s@.]{2,}$/.test(obj.email)) {
      ok = false;
      if (form.elements.email) form.elements.email.style.borderColor = 'var(--red)';
    }
    appState.personalInfo = obj;
    return { ok, obj };
  }

  function renderDocUploads() {
    const list = $('#docs-upload-list');
    const p = appState.selectedPackage;
    const reqIds = p.requirements || [];
    const reqs = reqIds.map(id => REQ[id]).filter(Boolean);
    const done = countDoneDocs();
    $('#docs-progress').textContent = `${done}/${reqs.length} uploaded.`;
    list.innerHTML = reqs.map(r => {
      const u = appState.uploadedDocs[r.id];
      const doneClass = u && u.uploaded ? 'done' : '';
      return `
        <div class="doc-item ${doneClass}" data-doc="${r.id}">
          <div class="doc-icon">${r.icon}</div>
          <div>
            <div class="doc-head">
              <div class="doc-title">${r.title}</div>
              <span class="status-chip ${u && u.uploaded ? 'ok' : 'pending'}">${u && u.uploaded ? '✔ Submitted' : 'Pending'}</span>
            </div>
            <p class="doc-hint">${r.description}</p>
            <p class="file-input-hint">Accepts ${r.formats.join(', ')} · up to ${r.maxSizeMB}MB</p>
          </div>
          <div>
            ${u && u.uploaded ? `
              <div class="doc-preview">
                📎 <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${u.fileName}</span>
                <span class="remove-doc" data-remove="${r.id}">✕</span>
              </div>
            ` : `
              <label class="btn-upload">
                ⬆ Upload
                <input type="file" style="display:none" data-upload="${r.id}" accept="${r.formats.map(f => '.' + f.toLowerCase().replace('jpg', 'jpeg')).join(',')}" />
              </label>
            `}
          </div>
        </div>
      `;
    }).join('');

    const total = reqs.length;
    $('#step2-next').disabled = done !== total;
    $('#doc-errors').style.display = 'none';
  }

  function countDoneDocs() {
    return Object.values(appState.uploadedDocs).filter(u => u && u.uploaded).length;
  }

  function validateAllDocsSubmitted() {
    const reqs = (appState.selectedPackage?.requirements || []).map(id => REQ[id]).filter(Boolean);
    const missing = reqs.filter(r => !appState.uploadedDocs[r.id] || !appState.uploadedDocs[r.id].uploaded);
    if (missing.length === 0) return { ok: true, missing };
    const errEl = $('#doc-errors');
    errEl.innerHTML = `⚠ ${missing.length} required document${missing.length === 1 ? '' : 's'} still missing: <strong>${missing.map(m => m.title).join(', ')}</strong>`;
    errEl.style.display = 'block';
    return { ok: false, missing };
  }

  function handleFileUpload(docId, file) {
    const req = REQ[docId];
    if (!req || !file) return;
    const sizeMB = file.size / (1024 * 1024);
    const ext = (file.name.split('.').pop() || '').toUpperCase();
    const extOk = req.formats.some(f => f.toUpperCase() === ext || (f === 'JPG' && ext === 'JPEG'));
    if (!extOk) {
      alert(`Invalid file format. Please upload ${req.formats.join(', ')}`);
      return;
    }
    if (sizeMB > req.maxSizeMB) {
      alert(`File too large (${sizeMB.toFixed(1)}MB). Maximum is ${req.maxSizeMB}MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      appState.uploadedDocs[docId] = {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        dataUrl: e.target.result,
        uploaded: true,
        uploadedAt: Date.now()
      };
      renderDocUploads();
    };
    reader.readAsDataURL(file);
  }

  function removeDoc(docId) {
    delete appState.uploadedDocs[docId];
    renderDocUploads();
  }

  function renderReview() {
    const p = appState.selectedPackage;
    const meta = getPackageMeta(p);
    const pi = appState.personalInfo;
    const reqs = (p.requirements || []).map(id => REQ[id]).filter(Boolean);
    const summary = $('#review-summary');
    summary.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.3rem;">
        <div>
          <h4 style="color:var(--skyblue-navy);margin-bottom:.6rem;">🎫 Package</h4>
          <div style="padding:1rem;background:var(--skyblue-pale);border-radius:12px;">
            <div style="font-size:2rem;margin-bottom:.3rem;">${meta.flag}</div>
            <strong style="font-size:1.05rem;">${meta.title}</strong>
            <div style="font-size:.88rem;color:var(--text-muted);">${meta.subtitle}</div>
            <div style="margin-top:.5rem;font-size:.85rem;color:var(--text-muted);">⏱ ${meta.est}</div>
          </div>
          <h4 style="color:var(--skyblue-navy);margin:1rem 0 .6rem;">👤 Applicant</h4>
          <div style="display:grid;gap:.35rem;font-size:.88rem;">
            <div><strong>Name:</strong> ${pi.fullName || '—'}</div>
            <div><strong>Email:</strong> ${pi.email || '—'}</div>
            <div><strong>Phone:</strong> ${pi.phone || '—'}</div>
            <div><strong>Passport:</strong> ${pi.passport || '—'}</div>
            <div><strong>DOB:</strong> ${pi.dob || '—'}</div>
            <div><strong>Nationality:</strong> ${pi.nationality || '—'}</div>
            <div><strong>Address:</strong> ${pi.address || '—'}</div>
          </div>
        </div>
        <div>
          <h4 style="color:var(--skyblue-navy);margin-bottom:.6rem;">📋 Documents (${countDoneDocs()}/${reqs.length})</h4>
          <div style="display:grid;gap:.45rem;">
            ${reqs.map(r => {
              const u = appState.uploadedDocs[r.id];
              const ok = u && u.uploaded;
              return `<div style="display:flex;justify-content:space-between;padding:.5rem .7rem;background:${ok ? '#F0FFF4' : '#FFF5F5'};border-radius:10px;font-size:.85rem;border:1px solid ${ok ? '#C6F6D5' : '#FED7D7'};">
                <span>${r.icon} ${r.title}</span>
                <strong style="color:${ok ? '#38A169' : 'var(--red)'};">${ok ? '✔ Submitted' : '❌ Missing'}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    const allDone = countDoneDocs() === reqs.length;
    const authConfirm = $('#auth-confirm');
    $('#step3-next').disabled = !(allDone && authConfirm.checked);
    authConfirm.onchange = () => {
      $('#step3-next').disabled = !(allDone && authConfirm.checked);
    };
  }

  function submitApplication() {
    const p = appState.selectedPackage;
    if (!p) return;
    const meta = getPackageMeta(p);
    const processing = appState.totalProcessing;
    const ticket = p.pricePerPerson ? 0 : appState.totalTicket;
    const total = processing + ticket;
    const currency = meta.currency;
    const ref = 'GH-' + Math.floor(100000 + Math.random() * 900000);

    $('#booking-ref').textContent = ref;
    $('#success-summary').innerHTML = `
      <div><span>Package</span><strong>${meta.flag} ${meta.title}</strong></div>
      <div><span>Applicant</span><strong>${appState.personalInfo.fullName || '—'}</strong></div>
      <div><span>Email</span><strong>${appState.personalInfo.email || '—'}</strong></div>
      <div><span>Phone</span><strong>${appState.personalInfo.phone || '—'}</strong></div>
      <div><span>Service Fee</span><strong>${money(processing, currency)}</strong></div>
      ${ticket > 0 ? `<div><span>Additional Ticket</span><strong>${money(ticket, currency)}</strong></div>` : ''}
      <div><span>Total Estimated</span><strong>${money(total, currency)}</strong></div>
    `;

    setView('success');
  }

  function convertToKes(amount, currency) {
    const RATES = { USD: 129, EUR: 140, GBP: 163, KES: 1, AED: 35, CAD: 95 };
    const rate = RATES[currency] || 129;
    return Math.round(amount * rate);
  }

  function formatCardNumber(v) {
    return v.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ').trim().slice(0, 19);
  }
  function formatExp(v) {
    v = v.replace(/\D/g, '').slice(0, 4);
    if (v.length <= 2) return v;
    return v.slice(0, 2) + ' / ' + v.slice(2);
  }
  function formatCvc(v) { return v.replace(/\D/g, '').slice(0, 4); }

  function smoothScrollTo(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - 80;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  /* ==============================================
   * PAYMENT METHOD SWITCHING (Step 4)
   * ============================================== */
  function initPaymentMethodSelector() {
    const radios = $$('.pay-method-opt input[name="payMethod"]');
    radios.forEach(radio => {
      radio.addEventListener('change', () => {
        const method = radio.value;
        $$('.pay-panel').forEach(p => p.classList.remove('pay-panel-active'));
        const panel = document.getElementById(`panel-${method}`);
        if (panel) panel.classList.add('pay-panel-active');
        updatePayButton(method);
      });
    });

    // PesaLink sub-mode buttons (manual vs aggregator)
    $$('.submode-btn[data-pesalink-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.submode-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const mode = btn.getAttribute('data-pesalink-mode');
        const manual = $('#pesalink-manual');
        const aggregator = $('#pesalink-aggregator');
        if (manual) manual.style.display = mode === 'manual' ? 'block' : 'none';
        if (aggregator) aggregator.style.display = mode === 'aggregator' ? 'block' : 'none';
      });
    });

    // "I've sent the money" toggle — show the notify form
    const notifyToggle = $('#btn-pesalink-notify-toggle');
    if (notifyToggle) {
      notifyToggle.addEventListener('click', () => {
        const form = $('#pesalink-notify-form');
        if (form) {
          form.style.display = form.style.display === 'none' ? 'block' : 'none';
          notifyToggle.style.display = form.style.display === 'block' ? 'none' : 'block';
        }
      });
    }

    // PesaLink notify form submit
    const pesalinkForm = $('#pesalink-notify-form');
    if (pesalinkForm) {
      pesalinkForm.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(pesalinkForm);
        const data = {
          senderName: fd.get('senderName'),
          senderBank: fd.get('senderBank'),
          transactionRef: fd.get('transactionRef'),
          sentAmount: fd.get('sentAmount')
        };
        submitPesalinkNotify(data);
      });
    }

    // PesaLink aggregator redirect
    const pesalinkRedirect = $('#btn-pesalink-redirect');
    if (pesalinkRedirect) {
      pesalinkRedirect.addEventListener('click', () => {
        pesalinkRedirect.textContent = '⏳ Redirecting to PaySecurely...';
        pesalinkRedirect.disabled = true;
        // Simulate provider redirect (in production, call initiatePesalink and get paymentUrl)
        setTimeout(() => {
          const link = $('#pesalink-payment-link');
          if (link) {
            link.href = '#';
            link.textContent = '← If not redirected, click here to complete payment';
            link.style.display = 'block';
          }
          pesalinkRedirect.textContent = '🔗 I\u2019ve Completed the Payment';
          pesalinkRedirect.disabled = false;
          pesalinkRedirect.classList.add('btn-success');
        }, 1200);
      });
    }

    // Western Union MTCN verify form
    const wuForm = $('#wu-verify-form');
    if (wuForm) {
      wuForm.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(wuForm);
        const data = {
          mtcn: fd.get('mtcn'),
          senderName: fd.get('senderName'),
          senderCountry: fd.get('senderCountry'),
          sendAmount: fd.get('sendAmount'),
          sendCurrency: fd.get('sendCurrency')
        };
        submitWuVerify(data);
      });
    }
  }

  function updatePayButton(method) {
    const btn = $('#btn-pay');
    const label = $('#pay-btn-label');
    if (!btn || !label) return;
    const total = appState.paymentTotalKes || 0;
    if (method === 'pesalink') {
      label.textContent = `Pay KSh ${total.toLocaleString('en-KE')} via PesaLink`;
    } else if (method === 'wu') {
      label.textContent = `Pay KSh ${total.toLocaleString('en-KE')} via Western Union`;
    } else {
      // card — restore original
      const p = appState.selectedPackage;
      const processing = appState.totalProcessing;
      const ticket = p.pricePerPerson ? 0 : appState.totalTicket;
      const currency = getPackageMeta(p).currency;
      label.textContent = `Pay ${money(processing + ticket, currency)}`;
    }
  }

  /* ==============================================
   * PESALINK (DIB) — manual transfer notification
   * ============================================== */
  function submitPesalinkNotify(data) {
    // In production, POST to /api/payments/pesalink/notify
    // Demo: simulate submission
    const btn = $('#pesalink-notify-form button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = '⏳ Submitting...';
    btn.disabled = true;

    setTimeout(() => {
      const form = $('#pesalink-notify-form');
      const success = $('#pesalink-notify-success');
      if (form) form.style.display = 'none';
      if (success) success.style.display = 'block';
      btn.textContent = original;
      btn.disabled = false;
      // Update the pay button to reflect pending confirmation
      updatePayButton('pesalink');
      // Show a confirmation message on the success view
      appState.pendingConfirmation = {
        method: 'pesalink',
        message: 'Your PesaLink transfer details have been received. We will verify the credit on our DIB account and confirm your booking within 2 business hours.'
      };
    }, 900);
  }

  /* ==============================================
   * WESTERN UNION — MTCN verification
   * ============================================== */
  function submitWuVerify(data) {
    const btn = $('#wu-verify-form button[type="submit"]');
    const error = $('#wu-verify-error');
    if (error) error.style.display = 'none';
    const original = btn.textContent;
    btn.textContent = '⏳ Verifying...';
    btn.disabled = true;

    setTimeout(() => {
      const mtcn = String(data.mtcn || '').trim();
      const valid = /^[0-9]{10,16}$/.test(mtcn);
      if (!valid) {
        if (error) {
          error.textContent = 'Invalid MTCN. Please enter the 10–16 digit Money Transfer Control Number from your Western Union receipt.';
          error.style.display = 'block';
        }
        btn.textContent = original;
        btn.disabled = false;
        return;
      }
      const success = $('#wu-verify-success');
      const form = $('#wu-verify-form');
      if (form) form.style.display = 'none';
      if (success) success.style.display = 'block';
      btn.textContent = original;
      btn.disabled = false;
      appState.pendingConfirmation = {
        method: 'western_union',
        message: `Your Western Union payment (MTCN ${mtcn}) has been verified. Your booking is confirmed.`
      };
      updatePayButton('wu');
    }, 900);
  }

  function attachGlobalHandlers() {
    const navToggle = $('#nav-toggle');
    if (navToggle) navToggle.addEventListener('click', () => $('#nav-links')?.classList.toggle('open'));

    document.addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]');
      if (nav) {
        e.preventDefault();
        const target = nav.getAttribute('data-nav');

        if (target === 'jobs') { setView('jobs'); return; }
        if (target === 'agent-register') { setView('agent-register'); return; }
        if (target === 'agent-dashboard' || target === 'agent-login') { setView('agent-dashboard'); return; }
        if (target === 'visa-application') { setView('visa-application'); return; }

        if (appState.currentView !== 'home') setView('home', true);
        setTimeout(() => {
          const map = {
            home: 'view-home', services: 'services', visas: 'visas',
            work: 'visas', study: 'visas', pr: 'pr', tours: 'tours', contact: 'contact'
          };
          if (target === 'work') {
            switchTab('work');
          } else if (target === 'study') {
            switchTab('study');
          } else if (target === 'visas') {
            switchTab('travel');
          }
          if (map[target]) smoothScrollTo(map[target]);
        }, 50);
        return;
      }

      const select = e.target.closest('[data-select]');
      if (select) { e.preventDefault(); selectPackage(select.getAttribute('data-select')); return; }

      const selectCa = e.target.closest('[data-select-ca]');
      if (selectCa) { e.preventDefault(); selectPackage(selectCa.getAttribute('data-select-ca')); return; }

      const back = e.target.closest('[data-go-back]');
      if (back) { e.preventDefault(); const to = back.getAttribute('data-go-back'); setView(to); return; }

      const serviceBtn = e.target.closest('[data-service]');
      if (serviceBtn) {
        e.preventDefault();
        const sid = serviceBtn.getAttribute('data-service');
        const scrollMap = { jobs: 'services', 'work-visa': 'visas', 'schengen-visa': 'visas', 'study-visa': 'visas', 'canada-pr': 'pr', 'east-africa': 'tours' };
        const tabMap = { 'work-visa': 'work', 'schengen-visa': 'travel', 'study-visa': 'study' };
        if (tabMap[sid]) switchTab(tabMap[sid]);
        smoothScrollTo(scrollMap[sid] || 'services');
        return;
      }

      const prevStep = e.target.closest('[data-prev-step]');
      if (prevStep) {
        e.preventDefault();
        goToStep(parseInt(prevStep.getAttribute('data-prev-step'), 10));
        return;
      }

      const tabBtn = e.target.closest('.tab[data-tab]');
      if (tabBtn) {
        e.preventDefault();
        switchTab(tabBtn.getAttribute('data-tab'));
        return;
      }

      const uploadInput = e.target.closest('[data-upload]');
      if (uploadInput && uploadInput.files && uploadInput.files[0]) {
        handleFileUpload(uploadInput.getAttribute('data-upload'), uploadInput.files[0]);
        return;
      }

      const removeBtn = e.target.closest('[data-remove]');
      if (removeBtn) {
        e.preventDefault();
        e.stopPropagation();
        removeDoc(removeBtn.getAttribute('data-remove'));
        return;
      }
    });

    function switchTab(name) {
      $$('#visa-tabs .tab').forEach(t => t.classList.toggle('tab-active', t.getAttribute('data-tab') === name));
      renderVisaPackages(name);
    }
    window.__switchTab = switchTab;

    const btnStartApp = $('#btn-start-app');
    if (btnStartApp) btnStartApp.addEventListener('click', startApplication);

    const step1Next = $('#step1-next');
    if (step1Next) step1Next.addEventListener('click', () => {
      const { ok } = collectPersonalInfo();
      if (!ok) {
        alert('Please fill all required fields correctly.');
        return;
      }
      goToStep(2);
    });

    const step2Next = $('#step2-next');
    if (step2Next) step2Next.addEventListener('click', () => {
      const v = validateAllDocsSubmitted();
      if (!v.ok) { renderDocUploads(); return; }
      goToStep(3);
    });

    const step3Next = $('#step3-next');
    if (step3Next) step3Next.addEventListener('click', submitApplication);

    const visaForm = $('#visa-application-form');
    if (visaForm) visaForm.addEventListener('submit', submitVisaApplication);

    const contactForm = $('#contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', e => {
        e.preventDefault();
        const btn = contactForm.querySelector('button');
        const original = btn.textContent;
        btn.textContent = '✓ Message Sent!';
        btn.disabled = true;
        contactForm.reset();
        setTimeout(() => { btn.textContent = original; btn.disabled = false; }, 3000);
      });
    }

    const leadForm = $('#lead-form');
    if (leadForm) {
      leadForm.addEventListener('submit', e => {
        e.preventDefault();
        const btn = leadForm.querySelector('button');
        const success = $('#lead-form-success');
        const original = btn.textContent;
        btn.textContent = '✓ Request Received';
        btn.disabled = true;
        success.style.display = 'block';
        leadForm.reset();
        setTimeout(() => { btn.textContent = original; btn.disabled = false; success.style.display = 'none'; }, 4000);
      });
    }

    const quickApplyForm = $('#quick-apply-form');
    if (quickApplyForm) {
      quickApplyForm.addEventListener('submit', async e => {
        e.preventDefault();
        const fd = new FormData(quickApplyForm);
        const feedback = $('#quick-apply-feedback');
        if (feedback) { feedback.textContent = ''; feedback.style.color = ''; }
        try {
          const payload = {
            name: fd.get('name'),
            email: fd.get('email'),
            countryInterest: fd.get('countryInterest'),
            message: fd.get('message')
          };
          const res = await fetch('/api/quick-applications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (feedback) {
              feedback.textContent = data.error || 'Unable to submit application right now.';
              feedback.style.color = 'var(--red)';
            }
            return;
          }
          if (feedback) {
            feedback.textContent = 'Application sent successfully. Our team will contact you soon.';
            feedback.style.color = 'var(--text)';
          }
          quickApplyForm.reset();
        } catch (err) {
          if (feedback) {
            feedback.textContent = 'Network error. Please try again later.';
            feedback.style.color = 'var(--red)';
          }
        }
      });
    }
  }

  function initFAQ() {
    document.querySelectorAll('.faq-question').forEach(q => {
      q.addEventListener('click', () => {
        const item = q.closest('.faq-item');
        const wasActive = item.classList.contains('active');
        document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
        if (!wasActive) item.classList.add('active');
      });
    });
  }

  function initBackToTop() {
    const btn = $('#back-to-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    });
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function initNewsletter() {
    const form = $('#newsletter-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const success = $('#newsletter-success');
      const btn = form.querySelector('button');
      const original = btn.textContent;
      btn.textContent = '✓ Subscribed!';
      btn.disabled = true;
      success.style.display = 'block';
      form.reset();
      setTimeout(() => { btn.textContent = original; btn.disabled = false; success.style.display = 'none'; }, 4000);
    });
  }

  function initScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.testimonial-card, .faq-item, .newsletter-card, .svc-m-card, .wc-card, .t-card, .mv-card, .visa-card, .tour-card, .pr-banner').forEach(el => {
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

/* ==============================================
   * JOBS BOARD
   * ============================================== */
  const JOB_API = '/api/jobs';

  function getJobsSource() {
    return window.JOBS_DATA || [];
  }

  function renderJobs(list) {
    const grid = $('#jobs-grid');
    const empty = $('#jobs-empty');
    if (!grid) return;
    const items = list || filterJobs();
    grid.innerHTML = items.map(j => `
      <div class="job-card" data-job="${j.id}">
        <div class="job-card-head">
          <span class="job-flag">${j.flag || '💼'}</span>
          <span class="job-type">${j.type || 'Full-time'}</span>
        </div>
        <h3 class="job-title">${j.title}</h3>
        <div class="job-meta">
          <span class="job-loc">📍 ${j.country}${j.city ? ' · ' + j.city : ''}</span>
          ${j.salary ? `<span class="job-salary">💰 ${j.salary}</span>` : ''}
        </div>
        <p class="job-desc">${j.description || ''}</p>
        ${(j.requirements && j.requirements.length) ? `
          <div>
            <div class="job-reqs-title">Requirements</div>
            <div class="job-reqs">${j.requirements.map(r => `<span>${r}</span>`).join('')}</div>
          </div>
        ` : ''}
        <div class="job-actions">
          <button class="btn btn-gold btn-sm" data-apply="${j.id}">⚡ Quick Apply</button>
          ${j.application_link ? `<a class="btn btn-outline btn-sm" href="${j.application_link}" target="_blank" rel="noopener">📧 Email Apply</a>` : ''}
        </div>
      </div>
    `).join('');
    if (empty) empty.style.display = items.length ? 'none' : 'block';
  }

  function filterJobs() {
    const search = ($('#jobs-search')?.value || '').trim().toLowerCase();
    const country = ($('#jobs-country-filter')?.value || '');
    const jobs = getJobsSource();
    return jobs.filter(j => {
      const matchSearch = !search ||
        `${j.title} ${j.country} ${j.city || ''} ${j.description || ''}`.toLowerCase().includes(search);
      const matchCountry = !country || j.country === country;
      return matchSearch && matchCountry;
    });
  }

  function populateCountryFilter() {
    const sel = $('#jobs-country-filter');
    if (!sel) return;
    const jobs = getJobsSource();
    const countries = [...new Set(jobs.map(j => j.country).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">All Countries</option>' +
      countries.map(c => `<option value="${c}">${c}</option>`).join('');
  }

  function openApplyModal(jobId) {
    const job = getJobsSource().find(j => j.id === jobId);
    if (!job) return;
    const modal = $('#apply-modal');
    const title = $('#apply-job-title');
    const form = $('#apply-form');
    if (title) {
      title.textContent = `${job.flag || '💼'} ${job.title} — ${job.country}`;
      title.dataset.job = jobId;
    }
    if (form) {
      form.reset();
      form.dataset.job = jobId;
    }
    const success = $('#apply-success');
    if (success) success.style.display = 'none';
    if (modal) modal.style.display = 'grid';
  }

  function closeApplyModal() {
    const modal = $('#apply-modal');
    if (modal) modal.style.display = 'none';
  }

  async function submitApply(jobId, data) {
    let ok = false;
    if (!jobId) {
      console.warn('Missing job id for quick apply');
    }
    try {
      if (jobId) {
        const res = await fetch(`${JOB_API}/${jobId}/apply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        ok = res.ok;
      }
    } catch (e) {
      ok = false;
    }
    const form = $('#apply-form');
    if (form) form.style.display = 'none';
    const success = $('#apply-success');
    if (success) success.style.display = 'block';
    setTimeout(() => {
      closeApplyModal();
      if (form) form.style.display = '';
      if (success) success.style.display = 'none';
    }, 3500);
    return ok;
  }

  function initJobs() {
    populateCountryFilter();
    renderJobs();

    const search = $('#jobs-search');
    if (search) search.addEventListener('input', () => renderJobs());
    const filter = $('#jobs-country-filter');
    if (filter) filter.addEventListener('change', () => renderJobs());

    document.addEventListener('click', e => {
      const applyBtn = e.target.closest('[data-apply]');
      if (applyBtn) { e.preventDefault(); openApplyModal(applyBtn.getAttribute('data-apply')); return; }
      const closeBtn = e.target.closest('[data-close-apply]');
      if (closeBtn) { e.preventDefault(); closeApplyModal(); return; }
      const overlay = e.target.closest('#apply-modal');
      if (overlay && e.target === overlay) closeApplyModal();
    });

    const applyForm = $('#apply-form');
    if (applyForm) {
      applyForm.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(applyForm);
        const jobId = applyForm.dataset.job || ($('#apply-job-title')?.getAttribute('data-job')) || '';
        const data = {
          name: fd.get('name'),
          email: fd.get('email'),
          phone: fd.get('phone') || '',
          message: fd.get('message') || ''
        };
        submitApply(jobId, data);
      });
    }
  }

  /* ==============================================
   * AGENT SYSTEM
   * ============================================== */
  const AGENT_API = '/api/agents';
  const AGENT_SESSION_KEY = 'pascal_agent_session';

  function getAgentSession() {
    try { return JSON.parse(localStorage.getItem(AGENT_SESSION_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function setAgentSession(agent) {
    localStorage.setItem(AGENT_SESSION_KEY, JSON.stringify(agent));
  }
  function clearAgentSession() {
    localStorage.removeItem(AGENT_SESSION_KEY);
  }

  async function registerAgent(event) {
    const form = $('#agent-register-form');
    if (!form) return;
    event.preventDefault();
    const fd = new FormData(form);
    const payload = {
      agencyName: fd.get('agencyName'),
      registrationNumber: fd.get('registrationNumber'),
      contactPersonName: fd.get('contactPersonName'),
      contactPersonEmail: fd.get('contactPersonEmail'),
      phone: fd.get('phone'),
      countryOperation: fd.get('countryOperation'),
      specializations: (fd.get('specializations') || '').split(',').map(s => s.trim()).filter(Boolean),
      monthlyCandidates: Number(fd.get('monthlyCandidates') || 0),
      password: fd.get('password')
    };
    const errEl = $('#agent-form-error');
    if (errEl) errEl.style.display = 'none';
    try {
      const res = await fetch(`${AGENT_API}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (errEl) { errEl.textContent = data.error || 'Registration failed. Please try again.'; errEl.style.display = 'block'; }
        return;
      }
      form.style.display = 'none';
      const success = $('#agent-register-success');
      if (success) success.style.display = 'block';
    } catch (e) {
      if (errEl) { errEl.textContent = 'Network error. Please try again.'; errEl.style.display = 'block'; }
    }
  }

  async function loginAgent(event) {
    const form = $('#agent-login-form');
    if (!form) return;
    event.preventDefault();
    const fd = new FormData(form);
    const payload = { email: fd.get('email'), password: fd.get('password') };
    const errEl = $('#agent-login-error');
    if (errEl) errEl.style.display = 'none';
    try {
      const res = await fetch(`${AGENT_API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (errEl) { errEl.textContent = data.error || 'Login failed. Please try again.'; errEl.style.display = 'block'; }
        return;
      }
      setAgentSession(data.agent);
      showAgentDashboard(data.agent);
    } catch (e) {
      if (errEl) { errEl.textContent = 'Network error. Please try again.'; errEl.style.display = 'block'; }
    }
  }

  function logoutAgent() {
    clearAgentSession();
    hideAgentDashboard();
  }

  function showAgentDashboard(agent) {
    const loginBox = $('#agent-login-box');
    const dash = $('#agent-dashboard-content');
    if (loginBox) loginBox.style.display = 'none';
    if (dash) dash.style.display = 'block';
    const name = $('#agent-agency-name');
    if (name) name.textContent = agent.agencyName || 'Agent Dashboard';
    const badge = $('#agent-status-badge');
    if (badge) {
      const status = (agent.status || 'PENDING').toLowerCase();
      badge.textContent = agent.status || 'Pending';
      badge.className = 'agent-status-badge ' + (status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending');
    }
    loadAgentDashboard(agent);
  }

  function hideAgentDashboard() {
    const loginBox = $('#agent-login-box');
    const dash = $('#agent-dashboard-content');
    if (loginBox) loginBox.style.display = '';
    if (dash) dash.style.display = 'none';
  }

  async function loadAgentDashboard(agent) {
    if (!agent) return;
    try {
      const [candRes, commRes] = await Promise.all([
        fetch(`${AGENT_API}/${agent.id}/candidates`).then(r => r.json()).catch(() => ({ candidates: [] })),
        fetch(`${AGENT_API}/${agent.id}/commissions`).then(r => r.json()).catch(() => ({ commissions: [] }))
      ]);
      const candidates = candRes.candidates || [];
      const commissions = commRes.commissions || [];
      renderCandidates(candidates);
      renderCommissions(commissions);
      updateAgentStats(candidates, commissions);
    } catch (e) { /* ignore */ }
  }

  function renderCandidates(candidates) {
    const list = $('#agent-candidates-list');
    const empty = $('#agent-candidates-empty');
    if (!list) return;
    list.innerHTML = (candidates || []).map(c => `
      <div class="candidate-item">
        <div class="c-row">
          <span class="candidate-name">${c.candidateName}</span>
          <span class="candidate-status ${(c.status || '').toLowerCase()}">${c.status || 'Submitted'}</span>
        </div>
        <div class="candidate-info">${c.countryInterest} · ${c.visaType} · ${c.candidateEmail}</div>
        <div class="candidate-info">${c.createdAt ? 'Submitted ' + new Date(c.createdAt).toLocaleDateString() : ''}</div>
      </div>
    `).join('');
    if (empty) empty.style.display = (candidates || []).length ? 'none' : 'block';
  }

  function renderCommissions(commissions) {
    const list = $('#agent-commissions-list');
    const empty = $('#agent-commissions-empty');
    if (!list) return;
    list.innerHTML = (commissions || []).map(c => `
      <div class="commission-item">
        <div class="candidate-info">Commission #${c.id ? c.id.slice(0, 8) : ''}</div>
        <span class="commission-amount">${c.currency || 'USD'} ${Number(c.amount || 0).toLocaleString()}</span>
        <span class="commission-status ${(c.status || '').toLowerCase()}">${c.status || 'Pending'}</span>
      </div>
    `).join('');
    if (empty) empty.style.display = (commissions || []).length ? 'none' : 'block';
  }

  function updateAgentStats(candidates, commissions) {
    const total = $('#stat-total');
    if (total) total.textContent = (candidates || []).length;
    const submitted = $('#stat-submitted');
    if (submitted) submitted.textContent = (candidates || []).filter(c => (c.status || 'SUBMITTED') === 'SUBMITTED').length;
    const accepted = $('#stat-accepted');
    if (accepted) accepted.textContent = (candidates || []).filter(c => c.status === 'ACCEPTED').length;
    const commTotal = $('#stat-commission');
    if (commTotal) {
      const sum = (commissions || []).reduce((a, c) => a + Number(c.amount || 0), 0);
      const currency = (commissions && commissions[0] && commissions[0].currency) || 'USD';
      commTotal.textContent = `${currency} ${sum.toLocaleString()}`;
    }
  }

  async function submitVisaApplication(event) {
    const form = $('#visa-application-form');
    if (!form) return;
    event.preventDefault();
    const fd = new FormData(form);
    const payload = {
      fullName: fd.get('fullName'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      nationality: fd.get('nationality'),
      passportNumber: fd.get('passportNumber'),
      destinationCountry: fd.get('destinationCountry'),
      visaType: fd.get('visaType'),
      preferredDate: fd.get('preferredDate') || '',
      message: fd.get('message') || ''
    };
    const error = $('#visa-form-error');
    if (error) error.style.display = 'none';
    try {
      const res = await fetch('/api/visa-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (error) {
          error.textContent = data.error || 'Failed to submit visa application. Please try again.';
          error.style.display = 'block';
        }
        return;
      }
      form.reset();
      const success = $('#visa-form-success');
      if (success) success.style.display = 'block';
      setTimeout(() => {
        if (success) success.style.display = 'none';
      }, 7000);
    } catch (e) {
      if (error) {
        error.textContent = 'Network error. Please try again.';
        error.style.display = 'block';
      }
    }
  }

  async function submitQuickApplication(event) {
    const form = $('#quick-apply-form');
    if (!form) return;
    event.preventDefault();
    const fd = new FormData(form);
    const payload = {
      name: fd.get('name'),
      email: fd.get('email'),
      countryInterest: fd.get('countryInterest'),
      message: fd.get('message') || ''
    };
    const feedback = $('#quick-apply-feedback');
    if (feedback) {
      feedback.className = 'form-feedback';
      feedback.textContent = '';
    }
    try {
      const res = await fetch('/api/quick-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (feedback) {
          feedback.className = 'form-feedback error';
          feedback.textContent = data.error || 'Failed to submit application. Please try again.';
        }
        return;
      }
      form.reset();
      if (feedback) {
        feedback.className = 'form-feedback success';
        feedback.textContent = data.message || 'Application received successfully.';
      }
    } catch (e) {
      if (feedback) {
        feedback.className = 'form-feedback error';
        feedback.textContent = 'Network error. Please try again.';
      }
    }
  }

  async function submitCandidate(event) {
    const form = $('#candidate-form');
    if (!form) return;
    event.preventDefault();
    const agent = getAgentSession();
    if (!agent) return;
    const fd = new FormData(form);
    const payload = {
      candidateName: fd.get('candidateName'),
      candidateEmail: fd.get('candidateEmail'),
      candidatePhone: fd.get('candidatePhone'),
      countryInterest: fd.get('countryInterest'),
      visaType: fd.get('visaType'),
      cvFilename: fd.get('cvFilename') || '',
      notes: fd.get('notes') || ''
    };
    const errEl = $('#candidate-form-error');
    if (errEl) errEl.style.display = 'none';
    try {
      const res = await fetch(`${AGENT_API}/${agent.id}/candidates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (errEl) { errEl.textContent = data.error || 'Failed to submit candidate.'; errEl.style.display = 'block'; }
        return;
      }
      form.reset();
      const success = $('#candidate-success');
      if (success) {
        success.style.display = 'block';
        setTimeout(() => { success.style.display = 'none'; }, 3000);
      }
      loadAgentDashboard(agent);
    } catch (e) {
      if (errEl) { errEl.textContent = 'Network error. Please try again.'; errEl.style.display = 'block'; }
    }
  }

  function initAgentSystem() {
    const regForm = $('#agent-register-form');
    if (regForm) regForm.addEventListener('submit', registerAgent);

    const loginForm = $('#agent-login-form');
    if (loginForm) loginForm.addEventListener('submit', loginAgent);

    const quickForm = $('#quick-apply-form');
    if (quickForm) quickForm.addEventListener('submit', submitQuickApplication);

    const visaForm = $('#visa-application-form');
    if (visaForm) visaForm.addEventListener('submit', submitVisaApplication);

    const logoutBtn = $('#agent-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', logoutAgent);

    const candidateForm = $('#candidate-form');
    if (candidateForm) candidateForm.addEventListener('submit', submitCandidate);

    // Restore session on load
    if (getAgentSession() && $('#agent-dashboard-content')) {
      showAgentDashboard(getAgentSession());
    }
  }

  /* ==============================================
   * WHATSAPP AI CONSULTATION
   * ============================================== */
  const WA_PHONE = '254705205903';
  const WA_STATE = {
    step: 'greeting',
    dest: '', dates: '', group: '', budget: ''
  };

  function openWhatsAppModal() {
    const modal = $('#whatsapp-modal');
    if (modal) modal.style.display = 'grid';
  }
  function closeWhatsAppModal() {
    const modal = $('#whatsapp-modal');
    if (modal) modal.style.display = 'none';
  }

  function waAddMsg(text, type = 'bot') {
    const chat = $('#wa-chat');
    if (!chat) return;
    const el = document.createElement('div');
    el.className = `wa-msg wa-msg-${type}`;
    el.innerHTML = text;
    chat.appendChild(el);
    chat.scrollTop = chat.scrollHeight;
  }

  function waAddTyping() {
    const chat = $('#wa-chat');
    if (!chat) return;
    const el = document.createElement('div');
    el.className = 'wa-typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    el.id = 'wa-typing-indicator';
    chat.appendChild(el);
    chat.scrollTop = chat.scrollHeight;
  }
  function waRemoveTyping() {
    const el = $('#wa-typing-indicator');
    if (el) el.remove();
  }

function waQuote(text) { return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function waBotReply(userText) {
    const t = (userText || '').toLowerCase();
    const state = WA_STATE;

    // Human handoff
    if (/(human|agent|person|represent|officer)/.test(t)) {
      WA_STATE.step = 'handoff';
      waAddMsg(`You'll be connected to a human agent shortly. Meanwhile, you can also reach us directly on WhatsApp: <a href="https://wa.me/${WA_PHONE}" target="_blank" rel="noopener" style="color:#00ff88;">Chat now</a> &#128242;`);
      return;
    }

    // Quick option keywords
    const quickMap = {
      visa: 'Visa',
      job: 'Job Abroad',
      study: 'Study',
      pr: 'Canada PR',
      tour: 'East Africa Tour',
      human: 'Human'
    };

    if (state.step === 'greeting') {
      // First message — capture destination
      let destination = userText.trim();
      // If they clicked a quick option, use that as their service focus
      for (const [key, label] of Object.entries(quickMap)) {
        if (t === key || t.includes(key)) { destination = label; break; }
      }
      if (!destination) destination = 'your chosen destination';
      state.dest = destination;
      state.step = 'dates';
      waAddMsg(`Great choice! &#127758; <strong>${waQuote(destination)}</strong> — excellent pick!\n\nFor your consultation, could you tell me your preferred <strong>travel dates</strong>? (e.g. "March 2026")`);
      return;
    }

    if (state.step === 'dates') {
      state.dates = userText.trim() || 'Flexible';
      state.step = 'group';
      waAddMsg(`Got it — <strong>${waQuote(state.dates)}</strong>. &#128197;\n\nHow many people are traveling? <strong>Group size</strong>? (e.g. "2 adults + 1 child" or "Just me")`);
      return;
    }

    if (state.step === 'group') {
      state.group = userText.trim() || '1 person';
      state.step = 'budget';
      waAddMsg(`Perfect — <strong>${waQuote(state.group)}</strong>. &#128106;\n\nLastly, what's your approximate <strong>budget</strong>? (e.g. "KSh 150,000" or "$2,000")`);
      return;
    }

    if (state.step === 'budget') {
      state.budget = userText.trim() || 'To be discussed';
      state.step = 'done';
      waAddMsg(`Thank you! &#128640; Here's your consultation summary:\n\n&#128205; <strong>Destination:</strong> ${waQuote(state.dest)}\n&#128197; <strong>Dates:</strong> ${waQuote(state.dates)}\n&#128106; <strong>Group:</strong> ${waQuote(state.group)}\n&#128176; <strong>Budget:</strong> ${waQuote(state.budget)}\n\nI've qualified your lead and recommend you book a <strong>free video consultation</strong> with our experts. &#128073; <a href="https://wa.me/${WA_PHONE}?text=${encodeURIComponent('Hello Pascal Travels, I would like to book a consultation for ' + state.dest + ' on ' + state.dates + ' for ' + state.group + ' with a budget of ' + state.budget)}" target="_blank" rel="noopener" style="color:#00ff88;">Confirm booking on WhatsApp</a> &#128242;\n\nAlternatively, choose an option below to continue.`);
      return;
    }

    // Fallback catch-all
    waAddMsg(`Thanks for your message! &#128172; To help you best, could you tell me your <strong>destination country</strong>, preferred <strong>travel dates</strong>, <strong>group size</strong>, and <strong>budget</strong>? Or type <strong>"human"</strong> to talk to one of our agents.`);
  }

  function waHandleQuick(option) {
    const map = {
      visa: '🛂 Visa',
      job: '💼 Job Abroad',
      study: '🎓 Study',
      pr: '🍁 Canada PR',
      tour: '🌍 East Africa Tour',
      human: '🧑‍💼 Talk to Human'
    };
    const label = map[option] || option;
    waAddMsg(label, 'user');
    if (option === 'human') {
      waAddTyping();
      setTimeout(() => { waRemoveTyping(); waBotReply('human'); }, 700);
      return;
    }
    if (WA_STATE.step === 'greeting') {
      waAddTyping();
      setTimeout(() => { waRemoveTyping(); waBotReply(option); }, 700);
      return;
    }
    // If mid-flow, treat as generic answer
    waAddTyping();
    setTimeout(() => { waRemoveTyping(); waBotReply(label); }, 700);
  }

  function initWhatsApp() {
    const widgetBtn = $('#wa-widget-btn');
    if (widgetBtn) widgetBtn.addEventListener('click', openWhatsAppModal);

    const closeBtn = document.querySelector('[data-close-whatsapp]');
    if (closeBtn) closeBtn.addEventListener('click', closeWhatsAppModal);

    const overlay = $('#whatsapp-modal');
    if (overlay) {
      overlay.addEventListener('click', e => {
        if (e.target === overlay) closeWhatsAppModal();
      });
    }

    document.querySelectorAll('.wa-quick[data-quick]').forEach(btn => {
      btn.addEventListener('click', () => waHandleQuick(btn.getAttribute('data-quick')));
    });

    const form = $('#wa-input-form');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const input = $('#wa-input');
        const text = (input.value || '').trim();
        if (!text) return;
        waAddMsg(waQuote(text), 'user');
        input.value = '';
        waAddTyping();
        setTimeout(() => { waRemoveTyping(); waBotReply(text); }, 800);
      });
    }
  }

  function init() {
    renderServices();
    renderVisaPackages('travel');
    renderTours();
    renderCanadaVisual();
    renderCompactBrandLogo();
    attachGlobalHandlers();
    initFAQ();
    initBackToTop();
    initNewsletter();
    initScrollReveal();
    initJobs();
    initAgentSystem();
    initWhatsApp();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
