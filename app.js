(() => {
  'use strict';

  const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1eSE3l3RjEzXFKuzmIt0ehFgLDe7C8FWiBNy9wNiZE6g/edit';
  const STORAGE_TICKS_KEY = '29feb_fake_kho_local_ticks_v1';
  const STORAGE_GAS_URL_KEY = '29feb_fake_kho_gas_url_v1';
  const STORAGE_FAB_POS_KEY = '29feb_fake_kho_fab_pos_v1';
  const STORAGE_FB_TAB_KEY = '29feb_fake_kho_feedback_tab_v1';
  const STORAGE_FB_LOG_KEY = '29feb_fake_kho_feedback_log_v1';
  const DRAG_THRESHOLD_PX = 6;

  const TAB_LABELS = {
    tab1: '🔥 Cần Fake Kho',
    tab2: '🏭 Cần Gọi Xưởng',
    tab3: '🔴 Đang Mở & Lỗi Đỏ',
    tab4: '⛔ Đã Ngừng SX',
  };

  const CHIP_LABELS = {
    all: 'Tất cả',
    urgent_0_3d: 'Khẩn 0-3N',
    topup_30: 'Bù +30',
    new_open: 'Mở mới',
    hero: 'Chủ lực',
    clearance: 'Xả hàng',
    slow: 'Bán chậm',
  };

  const state = {
    data: null,
    activeTab: 'tab1',
    activeChip: 'all',
    searchQuery: '',
    hideHandled: false,
    urgentCollapsed: false,
    gasUrl: '',
    localState: loadLocalState(),
    pendingNoteTarget: null,
    fabOpen: false,
    feedbackTab: loadFeedbackTab(),
    feedbackLog: loadFeedbackLog(),
    fabPos: loadFabPosition(),
  };

  const els = {
    syncDot: document.getElementById('syncDot'),
    syncText: document.getElementById('syncText'),
    btnSheetLink: document.getElementById('btnSheetLink'),
    btnCopyChanges: document.getElementById('btnCopyChanges'),
    btnCopyChangesInline: document.getElementById('btnCopyChangesInline'),
    btnStickyCopy: document.getElementById('btnStickyCopy'),
    pendingCountBadge: document.getElementById('pendingCountBadge'),
    stickyPendingBar: document.getElementById('stickyPendingBar'),
    stickyPendingText: document.getElementById('stickyPendingText'),
    btnResetLocal: document.getElementById('btnResetLocal'),
    btnRefresh: document.getElementById('btnRefresh'),
    btnSettings: document.getElementById('btnSettings'),
    syncModePill: document.getElementById('syncModePill'),
    syncModeDetail: document.getElementById('syncModeDetail'),
    urgentStrip: document.getElementById('urgentStrip'),
    urgentTotalBadge: document.getElementById('urgentTotalBadge'),
    urgentStripBody: document.getElementById('urgentStripBody'),
    btnToggleUrgent: document.getElementById('btnToggleUrgent'),
    cntTab1: document.getElementById('cntTab1'),
    cntTab2: document.getElementById('cntTab2'),
    cntTab3: document.getElementById('cntTab3'),
    cntTab4: document.getElementById('cntTab4'),
    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    chipRow: document.getElementById('chipRow'),
    visibleCountText: document.getElementById('visibleCountText'),
    chkHideHandled: document.getElementById('chkHideHandled'),
    boardContent: document.getElementById('boardContent'),
    noteModal: document.getElementById('noteModal'),
    noteModalTitle: document.getElementById('noteModalTitle'),
    noteModalDesc: document.getElementById('noteModalDesc'),
    noteInput: document.getElementById('noteInput'),
    btnNoteCancel: document.getElementById('btnNoteCancel'),
    btnNoteSave: document.getElementById('btnNoteSave'),
    settingsModal: document.getElementById('settingsModal'),
    gasUrlInput: document.getElementById('gasUrlInput'),
    btnSettingsClose: document.getElementById('btnSettingsClose'),
    btnSettingsSave: document.getElementById('btnSettingsSave'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toastText'),
    fabWidgetBtn: document.getElementById('fabWidgetBtn'),
    fabCountBadge: document.getElementById('fabCountBadge'),
    fabPopover: document.getElementById('fabPopover'),
    fabSyncPill: document.getElementById('fabSyncPill'),
    btnCloseFabPopover: document.getElementById('btnCloseFabPopover'),
    fabPanelCompose: document.getElementById('fabPanelCompose'),
    fabPanelGuide: document.getElementById('fabPanelGuide'),
    fabContextPreview: document.getElementById('fabContextPreview'),
    fabFeedbackForm: document.getElementById('fabFeedbackForm'),
    fbSkuInput: document.getElementById('fbSkuInput'),
    fbDescInput: document.getElementById('fbDescInput'),
    btnFbSubmit: document.getElementById('btnFbSubmit'),
    fbHistoryTitle: document.getElementById('fbHistoryTitle'),
    btnFbCopyAll: document.getElementById('btnFbCopyAll'),
    btnFbClearAll: document.getElementById('btnFbClearAll'),
    fbHistoryList: document.getElementById('fbHistoryList'),
  };

  let toastTimer = null;

  function emptyLocalState() {
    return {
      handled_fake: {},
      handled_call: {},
      handled_red: {},
      stopped_variants: {},
      stopped_parents: {},
      notes: {},
      history: [],
    };
  }

  function loadLocalState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_TICKS_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...emptyLocalState(),
          ...raw,
        };
      }
    } catch (e) {}
    return emptyLocalState();
  }

  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_TICKS_KEY, JSON.stringify(state.localState));
    } catch (e) {}
  }

  function loadFabPosition() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_FAB_POS_KEY) || 'null');
      if (raw && Number.isFinite(raw.left) && Number.isFinite(raw.top)) {
        return { left: Number(raw.left), top: Number(raw.top) };
      }
    } catch (e) {}
    return null;
  }

  function saveFabPosition(pos) {
    try {
      if (pos && Number.isFinite(pos.left) && Number.isFinite(pos.top)) {
        localStorage.setItem(STORAGE_FAB_POS_KEY, JSON.stringify({ left: pos.left, top: pos.top }));
      } else {
        localStorage.removeItem(STORAGE_FAB_POS_KEY);
      }
    } catch (e) {}
  }

  function loadFeedbackTab() {
    try {
      const saved = String(localStorage.getItem(STORAGE_FB_TAB_KEY) || '').trim();
      if (saved === 'bug' || saved === 'idea' || saved === 'guide') return saved;
    } catch (e) {}
    return 'bug';
  }

  function saveFeedbackTab(tabKey) {
    try {
      localStorage.setItem(STORAGE_FB_TAB_KEY, tabKey);
    } catch (e) {}
  }

  function loadFeedbackLog() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_FB_LOG_KEY) || '[]');
      if (Array.isArray(raw)) return raw.slice(0, 50);
    } catch (e) {}
    return [];
  }

  function saveFeedbackLog() {
    try {
      localStorage.setItem(STORAGE_FB_LOG_KEY, JSON.stringify(state.feedbackLog.slice(0, 50)));
    } catch (e) {}
  }

  function showToast(msg) {
    els.toastText.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2800);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatShortTime(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
    if (!m) return String(iso || '');
    return `${m[4]} · ${m[3]}/${m[2]}`;
  }

  function resolveGasUrl(dataGasUrl) {
    const params = new URLSearchParams(window.location.search);
    const qApi = (params.get('api') || '').trim();
    if (qApi) {
      try { localStorage.setItem(STORAGE_GAS_URL_KEY, qApi); } catch (e) {}
      return qApi;
    }
    try {
      const saved = (localStorage.getItem(STORAGE_GAS_URL_KEY) || '').trim();
      if (saved) return saved;
    } catch (e) {}
    return String(dataGasUrl || '').trim();
  }

  function badgeClassFromText(text) {
    const s = String(text || '');
    if (s.includes('🔴') || s.includes('⛔')) return 'badge-red';
    if (s.includes('🟠')) return 'badge-orange';
    if (s.includes('🟡') || s.includes('🧹') || s.includes('⚠️')) return 'badge-amber';
    if (s.includes('🟢') || s.includes('🔥')) return 'badge-green';
    return 'badge-slate';
  }

  function getEffectiveStoppedParents() {
    const map = {};
    const tab4 = (state.data && state.data.items && state.data.items.tab4) || [];
    tab4.forEach(r => {
      if (r.level === 'Mã cha') {
        map[String(r.code || '').toUpperCase()] = Boolean(r.stopped);
      }
    });
    Object.entries(state.localState.stopped_parents || {}).forEach(([k, v]) => {
      if (v && typeof v.stopped === 'boolean') {
        map[String(k).toUpperCase()] = v.stopped;
      }
    });
    return map;
  }

  function getEffectiveStoppedVariants() {
    const map = {};
    const tab4 = (state.data && state.data.items && state.data.items.tab4) || [];
    tab4.forEach(r => {
      if (r.level === 'Biến thể') {
        map[String(r.code || '').toUpperCase()] = Boolean(r.stopped);
      }
    });
    const tab1 = (state.data && state.data.items && state.data.items.tab1) || [];
    tab1.forEach(r => {
      const vc = String(r.variant_code || '').toUpperCase();
      if (vc && r.stopped_variant) map[vc] = true;
    });
    Object.entries(state.localState.stopped_variants || {}).forEach(([k, v]) => {
      if (v && typeof v.stopped === 'boolean') {
        map[String(k).toUpperCase()] = v.stopped;
      }
    });
    return map;
  }

  function isHandled(tabKey, item) {
    if (tabKey === 'tab1') {
      const vc = String(item.variant_code || '').toUpperCase();
      const ov = state.localState.handled_fake[vc];
      return ov !== undefined ? Boolean(ov.checked) : Boolean(item.handled_fake);
    }
    if (tabKey === 'tab2') {
      const k = String(item.key || item.parent_code || '').toUpperCase();
      const ov = state.localState.handled_call[k];
      return ov !== undefined ? Boolean(ov.checked) : Boolean(item.handled_call);
    }
    if (tabKey === 'tab3') {
      const k = String(item.parent_code || '').toUpperCase();
      const ov = state.localState.handled_red[k];
      return ov !== undefined ? Boolean(ov.checked) : false;
    }
    return false;
  }

  function getNote(noteKey, serverNote) {
    const ov = state.localState.notes[noteKey];
    return ov !== undefined ? String(ov.note || '') : String(serverNote || '');
  }

  function countPendingChanges() {
    const ls = state.localState;
    return (
      Object.keys(ls.handled_fake || {}).length +
      Object.keys(ls.handled_call || {}).length +
      Object.keys(ls.handled_red || {}).length +
      Object.keys(ls.stopped_variants || {}).length +
      Object.keys(ls.stopped_parents || {}).length +
      Object.keys(ls.notes || {}).length
    );
  }

  function getEffectiveTab4Items() {
    const base = ((state.data && state.data.items && state.data.items.tab4) || []).map(x => ({ ...x }));
    const byKey = new Map();
    base.forEach(item => {
      const k = `${item.level}:${String(item.code || '').toUpperCase()}`;
      byKey.set(k, item);
    });

    Object.entries(state.localState.stopped_parents || {}).forEach(([pcode, ov]) => {
      const k = `Mã cha:${pcode}`;
      if (byKey.has(k)) {
        const cur = byKey.get(k);
        cur.stopped = Boolean(ov.stopped);
        if (ov.reason) cur.reason = ov.reason;
        cur.updated_at = ov.updated_at || cur.updated_at;
      } else if (ov.stopped) {
        byKey.set(k, {
          id: `tab4:Mã cha:${pcode}`,
          level: 'Mã cha',
          code: pcode,
          parent_code: pcode,
          stopped: true,
          open_hint: 'Mới tick trên Web',
          reason: ov.reason || 'Ngừng SX (Mã cha · tick trên Web)',
          updated_at: ov.updated_at || '',
          dkv_hint: '',
          chips: [],
        });
      }
    });

    Object.entries(state.localState.stopped_variants || {}).forEach(([vcode, ov]) => {
      const k = `Biến thể:${vcode}`;
      if (byKey.has(k)) {
        const cur = byKey.get(k);
        cur.stopped = Boolean(ov.stopped);
        if (ov.reason) cur.reason = ov.reason;
        cur.updated_at = ov.updated_at || cur.updated_at;
      } else if (ov.stopped) {
        byKey.set(k, {
          id: `tab4:Biến thể:${vcode}`,
          level: 'Biến thể',
          code: vcode,
          parent_code: ov.parent_code || '',
          stopped: true,
          open_hint: 'Mới tick trên Web',
          reason: ov.reason || 'Ngừng SX (Biến thể · tick trên Web)',
          updated_at: ov.updated_at || '',
          dkv_hint: '',
          chips: [],
        });
      }
    });

    return [...byKey.values()];
  }

  async function postUpdateToGas(changeEntry) {
    if (!state.gasUrl) return false;
    try {
      const resp = await fetch(state.gasUrl, {
        method: 'POST',
        credentials: 'omit',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify({
          action: 'web_tick_update',
          source: 'web_fake_kho',
          change: changeEntry,
          localSnapshot: state.localState,
          updatedAt: new Date().toISOString(),
        }),
      });
      const json = await resp.json().catch(() => null);
      if (json && json.ok) {
        showToast('Đã đồng bộ lên Google Sheet!');
        return true;
      }
    } catch (err) {
      // Fall back quietly to localStorage + Copy button
    }
    return false;
  }

  function recordChange(kind, code, payload) {
    const nowIso = new Date().toISOString();
    if (kind === 'handled_fake') {
      state.localState.handled_fake[code] = { ...payload, updated_at: nowIso };
    } else if (kind === 'handled_call') {
      state.localState.handled_call[code] = { ...payload, updated_at: nowIso };
    } else if (kind === 'handled_red') {
      state.localState.handled_red[code] = { ...payload, updated_at: nowIso };
    } else if (kind === 'stopped_variant') {
      state.localState.stopped_variants[code] = { ...payload, updated_at: nowIso };
    } else if (kind === 'stopped_parent') {
      state.localState.stopped_parents[code] = { ...payload, updated_at: nowIso };
    } else if (kind === 'note') {
      state.localState.notes[code] = { ...payload, updated_at: nowIso };
    }
    state.localState.history = [
      { kind, code, ...payload, updated_at: nowIso },
      ...(state.localState.history || []).slice(0, 49),
    ];
    saveLocalState();
    renderAll();
    postUpdateToGas({ kind, code, ...payload, updated_at: nowIso });
  }

  function buildCopySummaryText() {
    const ls = state.localState;
    const lines = [];
    const today = (state.data && state.data.today_hcm) || new Date().toISOString().slice(0, 10);
    lines.push(`📋 CẬP NHẬT FAKE KHO & GỌI HÀNG (${today}):`);

    const fakeDone = Object.entries(ls.handled_fake || {}).filter(([, v]) => v.checked);
    if (fakeDone.length) {
      lines.push('');
      lines.push('☑ ĐÃ FAKE KHO:');
      fakeDone.forEach(([vc, v]) => lines.push(`- ${vc}${v.parent_code ? ` (${v.parent_code})` : ''}`));
    }

    const callDone = Object.entries(ls.handled_call || {}).filter(([, v]) => v.checked);
    if (callDone.length) {
      lines.push('');
      lines.push('☑ ĐÃ GỌI XƯỞNG / XỬ LÝ:');
      callDone.forEach(([k]) => lines.push(`- ${k}`));
    }

    const redDone = Object.entries(ls.handled_red || {}).filter(([, v]) => v.checked);
    if (redDone.length) {
      lines.push('');
      lines.push('✅ ĐÃ XỬ LÝ LỖI ĐỎ:');
      redDone.forEach(([k]) => lines.push(`- ${k}`));
    }

    const stopParents = Object.entries(ls.stopped_parents || {}).filter(([, v]) => v.stopped);
    if (stopParents.length) {
      lines.push('');
      lines.push('⛔ NGỪNG SX MÃ CHA:');
      stopParents.forEach(([p, v]) => lines.push(`- ${p}${v.reason ? `: ${v.reason}` : ''}`));
    }

    const stopVars = Object.entries(ls.stopped_variants || {}).filter(([, v]) => v.stopped);
    if (stopVars.length) {
      lines.push('');
      lines.push('⛔ NGỪNG SX BIẾN THỂ:');
      stopVars.forEach(([vc, v]) => lines.push(`- ${vc}${v.reason ? `: ${v.reason}` : ''}`));
    }

    const reopened = [
      ...Object.entries(ls.stopped_parents || {}).filter(([, v]) => v.stopped === false).map(([k]) => `Mã cha ${k}`),
      ...Object.entries(ls.stopped_variants || {}).filter(([, v]) => v.stopped === false).map(([k]) => `Biến thể ${k}`),
    ];
    if (reopened.length) {
      lines.push('');
      lines.push('🔓 MỞ BÁN LẠI (BỎ TICK NGỪNG SX):');
      reopened.forEach(item => lines.push(`- ${item}`));
    }

    const notes = Object.entries(ls.notes || {}).filter(([, v]) => String(v.note || '').trim());
    if (notes.length) {
      lines.push('');
      lines.push('📝 GHI CHÚ MỚI:');
      notes.forEach(([k, v]) => lines.push(`- ${k}: ${v.note}`));
    }

    if (lines.length === 1) {
      lines.push('Chưa có tick thay đổi nào trên máy.');
    }
    return lines.join('\n');
  }

  async function copyTextToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
        if (copied) showToast(successMsg);
        else showToast('Không copy tự động được — hãy mở Console/Sheet.');
      } catch (e2) {
        showToast('Không copy tự động được — hãy mở Console/Sheet.');
      }
      document.body.removeChild(ta);
      return copied;
    }
  }

  async function copyChangesToClipboard() {
    await copyTextToClipboard(buildCopySummaryText(), 'Đã copy thay đổi — dán gửi Đạt / AI nhé!');
  }

  function renderUrgentStrip() {
    const strip = (state.data && state.data.urgent_strip) || {};
    const reds = strip.red_errors || [];
    const topups = strip.topup_30 || [];
    const urgents = strip.urgent_0_3d || [];
    const total = reds.length + topups.length + urgents.length;

    els.urgentTotalBadge.textContent = `${total} việc khẩn`;
    els.urgentStrip.classList.toggle('is-calm', total === 0);
    els.urgentStripBody.classList.toggle('hidden', state.urgentCollapsed);
    els.btnToggleUrgent.textContent = state.urgentCollapsed ? 'Mở rộng' : 'Thu gọn';
    els.btnToggleUrgent.setAttribute('aria-expanded', String(!state.urgentCollapsed));

    if (total === 0) {
      els.urgentStripBody.innerHTML = '<div class="urgent-empty">Không có lỗi đỏ hay mã cháy kệ 0-3N khẩn cấp.</div>';
      return;
    }

    const renderBucket = (title, count, items, emptyText, rowBuilder) => `
      <div class="urgent-bucket">
        <div class="urgent-bucket-head">
          <span class="urgent-bucket-title">${escapeHtml(title)}</span>
          <span class="urgent-bucket-count">${count}</span>
        </div>
        <div class="urgent-list">
          ${items.length ? items.map(rowBuilder).join('') : `<span class="urgent-empty">${escapeHtml(emptyText)}</span>`}
        </div>
      </div>
    `;

    const redHtml = renderBucket(
      '🔴 Lỗi Đỏ Cần Sửa',
      reds.length,
      reds,
      'Không có lỗi đỏ',
      it => {
        const cleanAction = String(it.action || '').replace(new RegExp('^' + escapeHtml(it.parent_code) + '\\s*[:\\-]?\\s*', 'i'), '');
        return `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab3" data-jump-chip="all" data-jump-search="${escapeHtml(it.parent_code)}">
          <span class="urgent-sku">${escapeHtml(it.parent_code)}</span>
          <span class="urgent-desc" title="${escapeHtml(it.action)}">${escapeHtml(cleanAction || it.action)}</span>
        </button>
      `;
      }
    );

    const topupHtml = renderBucket(
      '🔥 Đắp +30 Gấp (Đợt Mở)',
      topups.length,
      topups,
      'Chưa cần đắp +30',
      it => `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab1" data-jump-chip="topup_30" data-jump-search="${escapeHtml(it.parent_code)}">
          <span class="urgent-sku">${escapeHtml(it.variant_code || it.parent_code)}</span>
          <span class="urgent-desc" title="${escapeHtml(it.shelf + ' · ' + it.proposal)}">${escapeHtml(it.shelf)} · ${escapeHtml(it.proposal)}</span>
        </button>
      `
    );

    const u03Html = renderBucket(
      '⚡ Cháy Kệ 0-3N',
      urgents.length,
      urgents,
      'Không có mã cháy kệ 0-3N',
      it => `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab1" data-jump-chip="urgent_0_3d" data-jump-search="${escapeHtml(it.parent_code)}">
          <span class="urgent-sku">${escapeHtml(it.variant_code || it.parent_code)}</span>
          <span class="urgent-desc" title="${escapeHtml(it.shelf + ' · ' + it.proposal)}">${escapeHtml(it.shelf)} · ${escapeHtml(it.dsx)}</span>
        </button>
      `
    );

    els.urgentStripBody.innerHTML = redHtml + topupHtml + u03Html;
  }

  function matchesFilter(tabKey, item) {
    if (state.activeChip !== 'all') {
      const chips = item.chips || [];
      if (!chips.includes(state.activeChip)) return false;
    }
    if (state.hideHandled && tabKey !== 'tab4' && isHandled(tabKey, item)) {
      return false;
    }
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      item.group, item.parent_code, item.variant_code, item.variant_label,
      item.key, item.detail, item.hot, item.shelf, item.dsx, item.proposal,
      item.dkv_hint, item.stock, item.cover, item.call_hint, item.severity,
      item.batches_text, item.eta_text, item.shopee_text, item.tiktok_text,
      item.fls_text, item.action_text, item.stop_status, item.code, item.level,
      item.open_hint, item.reason, item.note,
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }

  function renderTickControlsTab1(item, stoppedParents, stoppedVariants) {
    const vc = String(item.variant_code || '').toUpperCase();
    const pc = String(item.parent_code || '').toUpperCase();
    const done = isHandled('tab1', item);
    const stopVar = Boolean(stoppedVariants[vc]);
    const stopPar = Boolean(stoppedParents[pc]);
    const noteKey = `tab1:${vc}`;
    const noteText = getNote(noteKey, item.note);

    return `
      <div class="tick-stack">
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}">
          <input type="checkbox" data-tick="handled_fake" data-code="${escapeHtml(vc)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đã Fake</span>
        </label>
        <label class="tick-pill tick-stop ${stopVar ? 'is-on' : ''}">
          <input type="checkbox" data-tick="stopped_variant" data-code="${escapeHtml(vc)}" data-parent="${escapeHtml(pc)}" ${stopVar ? 'checked' : ''} />
          <span>⛔ Ngừng Biến thể</span>
        </label>
        <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}">
          <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
          <span>⛔ Ngừng Mã cha ${escapeHtml(pc)}</span>
        </label>
        <button class="note-btn ${noteText ? 'has-note' : ''}" type="button" data-note-key="${escapeHtml(noteKey)}" data-note-title="Ghi chú ${escapeHtml(vc)}" data-note-current="${escapeHtml(noteText)}">
          ${noteText ? `📝 ${escapeHtml(noteText)}` : '✎ Thêm ghi chú'}
        </button>
      </div>
    `;
  }

  function renderTickControlsTab2(item, stoppedParents) {
    const key = String(item.key || item.parent_code || '').toUpperCase();
    const pc = String(item.parent_code || '').toUpperCase();
    const done = isHandled('tab2', item);
    const stopPar = pc ? Boolean(stoppedParents[pc]) : Boolean(item.stopped_parent);
    const noteKey = `tab2:${key}`;
    const noteText = getNote(noteKey, item.note);

    return `
      <div class="tick-stack">
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}">
          <input type="checkbox" data-tick="handled_call" data-code="${escapeHtml(key)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đã Gọi / Xử Lý</span>
        </label>
        ${pc ? `
          <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}">
            <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
            <span>⛔ Ngừng Mã cha ${escapeHtml(pc)}</span>
          </label>
        ` : ''}
        <button class="note-btn ${noteText ? 'has-note' : ''}" type="button" data-note-key="${escapeHtml(noteKey)}" data-note-title="Ghi chú ${escapeHtml(key)}" data-note-current="${escapeHtml(noteText)}">
          ${noteText ? `📝 ${escapeHtml(noteText)}` : '✎ Thêm ghi chú'}
        </button>
      </div>
    `;
  }

  function renderTickControlsTab3(item, stoppedParents) {
    const pc = String(item.parent_code || '').toUpperCase();
    const done = isHandled('tab3', item);
    const stopPar = Boolean(stoppedParents[pc]);
    const noteKey = `tab3:${pc}`;
    const noteText = getNote(noteKey, item.note);

    return `
      <div class="tick-stack">
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}">
          <input type="checkbox" data-tick="handled_red" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đã xử lý</span>
        </label>
        <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}">
          <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
          <span>⛔ Ngừng Mã cha ${escapeHtml(pc)}</span>
        </label>
        <button class="note-btn ${noteText ? 'has-note' : ''}" type="button" data-note-key="${escapeHtml(noteKey)}" data-note-title="Ghi chú ${escapeHtml(pc)}" data-note-current="${escapeHtml(noteText)}">
          ${noteText ? `📝 ${escapeHtml(noteText)}` : '✎ Thêm ghi chú'}
        </button>
      </div>
    `;
  }

  function renderTickControlsTab4(item) {
    const lvl = item.level || 'Mã cha';
    const code = String(item.code || '').toUpperCase();
    const pc = String(item.parent_code || code).toUpperCase();
    const kind = lvl === 'Biến thể' ? 'stopped_variant' : 'stopped_parent';
    const checked = Boolean(item.stopped);
    const noteKey = `tab4:${lvl}:${code}`;
    const noteText = getNote(noteKey, item.reason);

    return `
      <div class="tick-stack">
        <label class="tick-pill tick-stop ${checked ? 'is-on' : ''}">
          <input type="checkbox" data-tick="${kind}" data-code="${escapeHtml(code)}" data-parent="${escapeHtml(pc)}" ${checked ? 'checked' : ''} />
          <span>${checked ? '⛔ Đang Ngừng SX' : '🔓 Đã bỏ tick (Bán lại)'}</span>
        </label>
        <button class="note-btn ${noteText ? 'has-note' : ''}" type="button" data-note-key="${escapeHtml(noteKey)}" data-note-title="Lý do ${escapeHtml(code)}" data-note-current="${escapeHtml(noteText)}">
          ${noteText ? `📝 ${escapeHtml(noteText)}` : '✎ Sửa lý do'}
        </button>
      </div>
    `;
  }

  function renderTab1(items, stoppedParents, stoppedVariants) {
    const tableRows = items.map(it => {
      const done = isHandled('tab1', it);
      const stopped = Boolean(stoppedParents[it.parent_code] || stoppedVariants[it.variant_code]);
      const cls = done ? 'is-handled' : (stopped ? 'is-stopped-row' : '');
      return `
        <tr class="${cls}">
          <td><span class="badge ${badgeClassFromText(it.group)}">${escapeHtml(it.group)}</span></td>
          <td>
            <span class="sku-tag">${escapeHtml(it.parent_code)}</span>
            ${it.dkv_hint ? `<div class="cell-sub"><span class="badge ${badgeClassFromText(it.dkv_hint)}">${escapeHtml(it.dkv_hint)}</span></div>` : ''}
          </td>
          <td><div class="cell-main">${escapeHtml(it.variant_label)}</div></td>
          <td>${escapeHtml(it.hot)}</td>
          <td><div class="cell-main">${escapeHtml(it.shelf)}</div></td>
          <td>${escapeHtml(it.dsx)}</td>
          <td>${escapeHtml(it.proposal)}</td>
          <td>${renderTickControlsTab1(it, stoppedParents, stoppedVariants)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const done = isHandled('tab1', it);
      const stopped = Boolean(stoppedParents[it.parent_code] || stoppedVariants[it.variant_code]);
      const cls = `item-card${done ? ' is-handled' : ''}${stopped ? ' is-stopped-row' : ''}`;
      return `
        <article class="${cls}">
          <div class="card-top">
            <div class="card-title-col">
              <div class="card-title-row">
                <span class="badge ${badgeClassFromText(it.group)}">${escapeHtml(it.group)}</span>
                <span class="sku-tag">${escapeHtml(it.parent_code)}</span>
                ${it.dkv_hint ? `<span class="badge ${badgeClassFromText(it.dkv_hint)}">${escapeHtml(it.dkv_hint)}</span>` : ''}
              </div>
              <div class="card-variant-name">${escapeHtml(it.variant_label)}</div>
            </div>
          </div>
          <div class="card-kv-grid">
            <div class="kv-cell"><span class="kv-label">Top / Tốc bán</span><span class="kv-val">${escapeHtml(it.hot)}</span></div>
            <div class="kv-cell"><span class="kv-label">Kệ / Fake</span><span class="kv-val">${escapeHtml(it.shelf)}</span></div>
            <div class="kv-cell full"><span class="kv-label">DSX chờ về</span><span class="kv-val">${escapeHtml(it.dsx)}</span></div>
            <div class="kv-cell full"><span class="kv-label">Đề xuất xử lý</span><span class="kv-val">${escapeHtml(it.proposal)}</span></div>
          </div>
          <div class="card-actions">${renderTickControlsTab1(it, stoppedParents, stoppedVariants)}</div>
        </article>
      `;
    }).join('');

    return `
      <div class="desktop-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nhóm</th>
              <th>Mã SP</th>
              <th>Biến thể (Màu / Size)</th>
              <th>Top / Độ hot</th>
              <th>Kệ / Fake</th>
              <th>DSX chờ về</th>
              <th>Đề xuất xử lý</th>
              <th>Tick 2 Cấp &amp; Ghi chú</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div class="mobile-cards-wrap">${cards}</div>
    `;
  }

  function renderTab2(items, stoppedParents) {
    const tableRows = items.map(it => {
      const done = isHandled('tab2', it);
      const stopped = Boolean(stoppedParents[it.parent_code]);
      const cls = done ? 'is-handled' : (stopped ? 'is-stopped-row' : '');
      return `
        <tr class="${cls}">
          <td><span class="badge ${badgeClassFromText(it.group)}">${escapeHtml(it.group)}</span></td>
          <td><span class="sku-tag">${escapeHtml(it.key)}</span></td>
          <td><div class="cell-main">${escapeHtml(it.detail)}</div></td>
          <td>${escapeHtml(it.hot)}</td>
          <td>${escapeHtml(it.stock)}</td>
          <td><div class="cell-main">${escapeHtml(it.cover)}</div></td>
          <td><div class="cell-main">${escapeHtml(it.call_hint)}</div></td>
          <td>${it.dkv_hint ? `<span class="badge ${badgeClassFromText(it.dkv_hint)}">${escapeHtml(it.dkv_hint)}</span>` : '—'}</td>
          <td>${renderTickControlsTab2(it, stoppedParents)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const done = isHandled('tab2', it);
      const stopped = Boolean(stoppedParents[it.parent_code]);
      const cls = `item-card${done ? ' is-handled' : ''}${stopped ? ' is-stopped-row' : ''}`;
      return `
        <article class="${cls}">
          <div class="card-top">
            <div class="card-title-col">
              <div class="card-title-row">
                <span class="badge ${badgeClassFromText(it.group)}">${escapeHtml(it.group)}</span>
                <span class="sku-tag">${escapeHtml(it.key)}</span>
                ${it.dkv_hint ? `<span class="badge ${badgeClassFromText(it.dkv_hint)}">${escapeHtml(it.dkv_hint)}</span>` : ''}
              </div>
              <div class="card-variant-name">${escapeHtml(it.detail)}</div>
            </div>
          </div>
          <div class="card-kv-grid">
            <div class="kv-cell"><span class="kv-label">Top / Tốc bán</span><span class="kv-val">${escapeHtml(it.hot)}</span></div>
            <div class="kv-cell"><span class="kv-label">Còn đủ bán</span><span class="kv-val">${escapeHtml(it.cover)}</span></div>
            <div class="kv-cell full"><span class="kv-label">Tồn kệ + DSX</span><span class="kv-val">${escapeHtml(it.stock)}</span></div>
            <div class="kv-cell full"><span class="kv-label">Gợi ý gọi / Hạn</span><span class="kv-val">${escapeHtml(it.call_hint)}</span></div>
          </div>
          <div class="card-actions">${renderTickControlsTab2(it, stoppedParents)}</div>
        </article>
      `;
    }).join('');

    return `
      <div class="desktop-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nhóm</th>
              <th>Mã SP / DSX</th>
              <th>Chi tiết</th>
              <th>Top / Tốc bán</th>
              <th>Tồn kệ + DSX</th>
              <th>Còn đủ bán</th>
              <th>Gợi ý gọi / Hạn</th>
              <th>Gợi ý DKV</th>
              <th>Tick 2 Cấp &amp; Ghi chú</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div class="mobile-cards-wrap">${cards}</div>
    `;
  }

  function renderTab3(items, stoppedParents) {
    const formatMultiline = str => escapeHtml(str).replace(/\n/g, '<br>');
    const formatActionBullets = str => {
      const parts = String(str || '').split(/\s+;\s+/).map(s => s.trim()).filter(Boolean);
      if (parts.length <= 1) return escapeHtml(str);
      return `<ul class="action-bullets">${parts.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`;
    };
    const tableRows = items.map(it => {
      const done = isHandled('tab3', it);
      const stopped = Boolean(stoppedParents[it.parent_code] || it.is_discontinued);
      const cls = done ? 'is-handled' : (stopped ? 'is-stopped-row' : '');
      return `
        <tr class="${cls}">
          <td><span class="badge ${badgeClassFromText(it.severity)}">${escapeHtml(it.severity)}</span></td>
          <td><span class="sku-tag">${escapeHtml(it.parent_code)}</span></td>
          <td>${formatMultiline(it.batches_text)}</td>
          <td>${formatMultiline(it.eta_text)}</td>
          <td>${escapeHtml(it.shopee_text)}</td>
          <td>${escapeHtml(it.tiktok_text)}</td>
          <td>${escapeHtml(it.fls_text)}</td>
          <td><div class="cell-main">${formatActionBullets(it.action_text)}</div></td>
          <td><span class="badge ${badgeClassFromText(it.stop_status)}">${escapeHtml(it.stop_status)}</span></td>
          <td>${renderTickControlsTab3(it, stoppedParents)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const done = isHandled('tab3', it);
      const cls = `item-card${done ? ' is-handled' : ''}`;
      return `
        <article class="${cls}">
          <div class="card-top">
            <div class="card-title-col">
              <div class="card-title-row">
                <span class="badge ${badgeClassFromText(it.severity)}">${escapeHtml(it.severity)}</span>
                <span class="sku-tag">${escapeHtml(it.parent_code)}</span>
                <span class="badge ${badgeClassFromText(it.stop_status)}">${escapeHtml(it.stop_status)}</span>
              </div>
            </div>
          </div>
          <div class="card-kv-grid">
            <div class="kv-cell full"><span class="kv-label">Biến thể đang Fake</span><span class="kv-val">${formatMultiline(it.batches_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">Hàng về DKV</span><span class="kv-val">${formatMultiline(it.eta_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">FLS / Chiến dịch</span><span class="kv-val">${escapeHtml(it.fls_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">Shopee</span><span class="kv-val">${escapeHtml(it.shopee_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">TikTok</span><span class="kv-val">${escapeHtml(it.tiktok_text)}</span></div>
            <div class="kv-cell full"><span class="kv-label">Cần xử lý</span><span class="kv-val">${formatActionBullets(it.action_text)}</span></div>
          </div>
          <div class="card-actions">${renderTickControlsTab3(it, stoppedParents)}</div>
        </article>
      `;
    }).join('');

    return `
      <div class="desktop-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mức độ</th>
              <th>Mã SP</th>
              <th>Biến thể đang Fake</th>
              <th>Hàng về DKV</th>
              <th>Shopee (PO &amp; Nhãn)</th>
              <th>TikTok (PO)</th>
              <th>FLS / CD</th>
              <th>Cần xử lý</th>
              <th>Trạng thái</th>
              <th>Xử lý &amp; Ghi chú</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div class="mobile-cards-wrap">${cards}</div>
    `;
  }

  function renderTab4(items) {
    const tableRows = items.map(it => {
      const cls = it.stopped ? 'is-stopped-row' : '';
      return `
        <tr class="${cls}">
          <td><span class="badge badge-slate">${escapeHtml(it.level)}</span></td>
          <td><span class="sku-tag">${escapeHtml(it.code)}</span></td>
          <td>${escapeHtml(it.parent_code)}</td>
          <td><span class="badge ${badgeClassFromText(it.open_hint === 'Không' ? '🟢 Không' : '⛔ ' + it.open_hint)}">${escapeHtml(it.open_hint)}</span></td>
          <td>${escapeHtml(it.reason || '—')}</td>
          <td>${escapeHtml(formatShortTime(it.updated_at) || it.updated_at)}</td>
          <td>${renderTickControlsTab4(it)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => `
      <article class="item-card ${it.stopped ? 'is-stopped-row' : ''}">
        <div class="card-top">
          <div class="card-title-row">
            <span class="badge badge-slate">${escapeHtml(it.level)}</span>
            <span class="sku-tag">${escapeHtml(it.code)}</span>
            <span class="badge ${badgeClassFromText(it.open_hint === 'Không' ? '🟢 Không' : '⛔ ' + it.open_hint)}">${escapeHtml(it.open_hint)}</span>
          </div>
        </div>
        <div class="card-kv-grid">
          <div class="kv-cell"><span class="kv-label">Mã cha</span><span class="kv-val">${escapeHtml(it.parent_code)}</span></div>
          <div class="kv-cell"><span class="kv-label">Cập nhật</span><span class="kv-val">${escapeHtml(formatShortTime(it.updated_at) || it.updated_at)}</span></div>
          <div class="kv-cell full"><span class="kv-label">Lý do / Ghi chú</span><span class="kv-val">${escapeHtml(it.reason || '—')}</span></div>
        </div>
        <div class="card-actions">${renderTickControlsTab4(it)}</div>
      </article>
    `).join('');

    return `
      <div class="desktop-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cấp độ</th>
              <th>Mã áp dụng</th>
              <th>Mã cha</th>
              <th>Còn Fake / DSX mở?</th>
              <th>Lý do / Ghi chú</th>
              <th>Cập nhật</th>
              <th>Trạng thái &amp; Mở lại</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div class="mobile-cards-wrap">${cards}</div>
    `;
  }

  function renderActiveBoard() {
    if (!state.data || !state.data.items) {
      els.boardContent.innerHTML = '<div class="empty-state">Chưa có dữ liệu.</div>';
      return;
    }
    const stoppedParents = getEffectiveStoppedParents();
    const stoppedVariants = getEffectiveStoppedVariants();
    const rawItems = state.activeTab === 'tab4'
      ? getEffectiveTab4Items()
      : (state.data.items[state.activeTab] || []);

    const filtered = rawItems.filter(it => matchesFilter(state.activeTab, it));
    els.visibleCountText.textContent = `Đang hiển thị ${filtered.length} / ${rawItems.length} mục`;

    if (filtered.length === 0) {
      els.boardContent.innerHTML = `
        <div class="empty-state">
          Không có mục nào khớp bộ lọc đang chọn (${escapeHtml(CHIP_LABELS[state.activeChip] || state.activeChip)}).
        </div>
      `;
      return;
    }

    if (state.activeTab === 'tab1') els.boardContent.innerHTML = renderTab1(filtered, stoppedParents, stoppedVariants);
    else if (state.activeTab === 'tab2') els.boardContent.innerHTML = renderTab2(filtered, stoppedParents);
    else if (state.activeTab === 'tab3') els.boardContent.innerHTML = renderTab3(filtered, stoppedParents);
    else els.boardContent.innerHTML = renderTab4(filtered);
  }

  function renderHeaderAndCounts() {
    const items = (state.data && state.data.items) || {};
    const t4 = getEffectiveTab4Items();
    els.cntTab1.textContent = String((items.tab1 || []).length);
    els.cntTab2.textContent = String((items.tab2 || []).length);
    els.cntTab3.textContent = String((items.tab3 || []).length);
    els.cntTab4.textContent = String(t4.length);

    if (state.data && state.data.spreadsheet_url) {
      els.btnSheetLink.href = state.data.spreadsheet_url;
    } else {
      els.btnSheetLink.href = DEFAULT_SHEET_URL;
    }

    const pendingCount = countPendingChanges();
    els.pendingCountBadge.textContent = String(pendingCount);
    els.pendingCountBadge.classList.toggle('hidden', pendingCount === 0);
    els.btnCopyChanges.classList.toggle('has-pending', pendingCount > 0);
    els.btnResetLocal.classList.toggle('hidden', pendingCount === 0);
    els.stickyPendingBar.classList.toggle('hidden', pendingCount === 0);
    els.stickyPendingText.textContent = `${pendingCount} thay đổi đã lưu trên máy`;
    document.body.classList.toggle('has-pending', pendingCount > 0);
    if (state.fabOpen) positionFabPopover();

    if (state.gasUrl) {
      els.syncDot.className = 'sync-dot live';
      els.syncModePill.className = 'mode-pill mode-gas';
      els.syncModePill.textContent = 'GAS Web App Đã Bật';
      els.syncModeDetail.textContent = 'Tick 2 cấp tự gửi về Google Sheet + lưu dự phòng trên máy.';
    } else {
      els.syncDot.className = 'sync-dot local';
      els.syncModePill.className = 'mode-pill mode-local';
      els.syncModePill.textContent = 'Lưu tạm trên máy';
      els.syncModeDetail.innerHTML = 'Tick 2 cấp tự lưu trên máy — xong chạm <strong>Copy thay đổi gửi Đạt/AI</strong> hoặc mở Sheet.';
    }

    const updatedLabel = formatShortTime((state.data && state.data.daily_checked_at) || (state.data && state.data.generated_at));
    els.syncText.textContent = updatedLabel
      ? `Dữ liệu ${updatedLabel} · ${(items.tab1 || []).length} Fake / ${(items.tab2 || []).length} Xưởng / ${(items.tab3 || []).length} Mở`
      : 'Sẵn sàng';
    renderFeedbackWidgetMeta();
  }

  function renderTabsAndChips() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const isAct = btn.getAttribute('data-tab') === state.activeTab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    document.querySelectorAll('.filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-chip') === state.activeChip);
    });
    els.btnClearSearch.classList.toggle('hidden', !state.searchQuery);
    updateFeedbackContextPreview();
  }

  function renderAll() {
    renderHeaderAndCounts();
    renderUrgentStrip();
    renderTabsAndChips();
    renderActiveBoard();
  }

  async function fetchData(silent = false) {
    try {
      const resp = await fetch('data.json?v=' + Date.now(), { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      state.data = data;
      state.gasUrl = resolveGasUrl(data.gasWebAppUrl || '');
      renderAll();
      if (!silent) showToast('Đã làm mới dữ liệu Fake Kho & Gọi Hàng.');
    } catch (err) {
      els.syncText.textContent = 'Lỗi tải data.json';
      els.boardContent.innerHTML = `<div class="empty-state">Không tải được data.json: ${escapeHtml(err.message)}</div>`;
    }
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-tab') || 'tab1';
        renderTabsAndChips();
        renderActiveBoard();
      });
    });

    els.chipRow.addEventListener('click', e => {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      state.activeChip = btn.getAttribute('data-chip') || 'all';
      renderTabsAndChips();
      renderActiveBoard();
    });

    els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      renderTabsAndChips();
      renderActiveBoard();
    });

    els.btnClearSearch.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      renderTabsAndChips();
      renderActiveBoard();
    });

    els.chkHideHandled.addEventListener('change', () => {
      state.hideHandled = Boolean(els.chkHideHandled.checked);
      updateFeedbackContextPreview();
      renderActiveBoard();
    });

    els.btnToggleUrgent.addEventListener('click', () => {
      state.urgentCollapsed = !state.urgentCollapsed;
      renderUrgentStrip();
    });

    els.urgentStripBody.addEventListener('click', e => {
      const btn = e.target.closest('[data-jump-tab]');
      if (!btn) return;
      state.activeTab = btn.getAttribute('data-jump-tab') || 'tab1';
      state.activeChip = btn.getAttribute('data-jump-chip') || 'all';
      state.searchQuery = btn.getAttribute('data-jump-search') || '';
      els.searchInput.value = state.searchQuery;
      renderTabsAndChips();
      renderActiveBoard();
      els.boardContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    els.boardContent.addEventListener('change', e => {
      const chk = e.target.closest('input[data-tick]');
      if (!chk) return;
      const tickKind = chk.getAttribute('data-tick');
      const code = chk.getAttribute('data-code') || '';
      const parentCode = chk.getAttribute('data-parent') || code;
      const checked = Boolean(chk.checked);

      if (tickKind === 'handled_fake') {
        recordChange('handled_fake', code, { checked, parent_code: parentCode });
        showToast(checked ? `Đã tick Fake: ${code}` : `Đã bỏ tick Fake: ${code}`);
      } else if (tickKind === 'handled_call') {
        recordChange('handled_call', code, { checked, parent_code: parentCode });
        showToast(checked ? `Đã tick Gọi Xưởng: ${code}` : `Đã bỏ tick: ${code}`);
      } else if (tickKind === 'handled_red') {
        recordChange('handled_red', code, { checked, parent_code: parentCode });
        showToast(checked ? `Đã xử lý Lỗi Đỏ: ${code}` : `Đã bỏ tick: ${code}`);
      } else if (tickKind === 'stopped_variant') {
        recordChange('stopped_variant', code, {
          stopped: checked,
          parent_code: parentCode,
          reason: checked ? 'Ngừng SX (Biến thể · tick trên Web)' : 'Mở bán lại (bỏ tick trên Web)',
        });
        showToast(checked ? `⛔ Ngừng SX Biến thể: ${code}` : `🔓 Mở lại Biến thể: ${code}`);
      } else if (tickKind === 'stopped_parent') {
        recordChange('stopped_parent', code, {
          stopped: checked,
          parent_code: code,
          reason: checked ? 'Ngừng SX (Mã cha · tick trên Web)' : 'Mở bán lại (bỏ tick trên Web)',
        });
        showToast(checked ? `⛔ Ngừng SX Mã cha: ${code}` : `🔓 Mở lại Mã cha: ${code}`);
      }
    });

    els.boardContent.addEventListener('click', e => {
      const btn = e.target.closest('button[data-note-key]');
      if (!btn) return;
      state.pendingNoteTarget = {
        key: btn.getAttribute('data-note-key'),
        title: btn.getAttribute('data-note-title') || 'Ghi chú',
      };
      els.noteModalTitle.textContent = state.pendingNoteTarget.title;
      els.noteModalDesc.textContent = `Lưu ghi chú cho ${state.pendingNoteTarget.key}`;
      els.noteInput.value = btn.getAttribute('data-note-current') || '';
      els.noteModal.classList.remove('hidden');
      els.noteInput.focus();
    });

    els.btnNoteCancel.addEventListener('click', () => {
      state.pendingNoteTarget = null;
      els.noteModal.classList.add('hidden');
    });
    els.noteModal.addEventListener('click', e => {
      if (e.target === els.noteModal) {
        state.pendingNoteTarget = null;
        els.noteModal.classList.add('hidden');
      }
    });
    els.btnNoteSave.addEventListener('click', () => {
      if (!state.pendingNoteTarget) return;
      const key = state.pendingNoteTarget.key;
      const note = els.noteInput.value.trim();
      state.pendingNoteTarget = null;
      els.noteModal.classList.add('hidden');
      recordChange('note', key, { note });
      showToast('Đã lưu ghi chú.');
    });

    els.btnCopyChanges.addEventListener('click', copyChangesToClipboard);
    els.btnCopyChangesInline.addEventListener('click', copyChangesToClipboard);
    els.btnStickyCopy.addEventListener('click', copyChangesToClipboard);

    els.btnResetLocal.addEventListener('click', () => {
      state.localState = emptyLocalState();
      saveLocalState();
      renderAll();
      showToast('Đã xóa các tick tạm trên máy.');
    });

    els.btnRefresh.addEventListener('click', () => fetchData(false));

    if (els.btnSettings) {
      els.btnSettings.addEventListener('click', () => {
        els.gasUrlInput.value = state.gasUrl || '';
        els.settingsModal.classList.remove('hidden');
      });
    }
    els.btnSettingsClose.addEventListener('click', () => els.settingsModal.classList.add('hidden'));
    els.settingsModal.addEventListener('click', e => {
      if (e.target === els.settingsModal) els.settingsModal.classList.add('hidden');
    });
    els.btnSettingsSave.addEventListener('click', () => {
      const nextUrl = els.gasUrlInput.value.trim();
      try {
        if (nextUrl) localStorage.setItem(STORAGE_GAS_URL_KEY, nextUrl);
        else localStorage.removeItem(STORAGE_GAS_URL_KEY);
      } catch (e) {}
      state.gasUrl = nextUrl || ((state.data && state.data.gasWebAppUrl) || '');
      els.settingsModal.classList.add('hidden');
      renderAll();
      showToast(state.gasUrl ? 'Đã lưu GAS Web App URL.' : 'Đã xóa GAS URL, dùng chế độ lưu tạm.');
    });

    bindFeedbackWidgetEvents();
    bindFabDragAndToggle();
  }

  function getCurrentBoardContext() {
    return {
      tabKey: state.activeTab,
      tabLabel: TAB_LABELS[state.activeTab] || state.activeTab,
      chipKey: state.activeChip,
      chipLabel: CHIP_LABELS[state.activeChip] || state.activeChip,
      searchQuery: state.searchQuery.trim(),
      hideHandled: Boolean(state.hideHandled),
    };
  }

  function formatFeedbackContext(ctx) {
    if (!ctx) return 'Chưa rõ ngữ cảnh';
    const parts = [
      ctx.tabLabel || TAB_LABELS[ctx.tabKey] || ctx.tabKey || 'Tab 1',
      `Lọc: ${ctx.chipLabel || CHIP_LABELS[ctx.chipKey] || 'Tất cả'}`,
    ];
    if (ctx.searchQuery) parts.push(`Tìm: "${ctx.searchQuery}"`);
    if (ctx.hideHandled) parts.push('Ẩn đã xử lý');
    return parts.join(' · ');
  }

  function updateFeedbackContextPreview() {
    if (!els.fabContextPreview) return;
    const ctxText = formatFeedbackContext(getCurrentBoardContext());
    els.fabContextPreview.textContent = `Ngữ cảnh tự bắt: ${ctxText}`;
  }

  function renderFeedbackWidgetMeta() {
    const count = state.feedbackLog.length;
    if (els.fabCountBadge) {
      els.fabCountBadge.textContent = String(count);
      els.fabCountBadge.classList.toggle('hidden', count === 0);
    }
    if (els.fabSyncPill) {
      if (state.gasUrl) {
        els.fabSyncPill.textContent = 'Sync Sheet ✓';
        els.fabSyncPill.classList.add('is-gas');
      } else {
        els.fabSyncPill.textContent = 'Lưu máy';
        els.fabSyncPill.classList.remove('is-gas');
      }
    }
  }

  function buildSingleFeedbackZaloText(entry) {
    const heading = entry.type === 'idea'
      ? '💡 Ý TƯỞNG BẢNG FAKE KHO'
      : '🐛 BÁO LỖI BẢNG FAKE KHO';
    const when = formatShortTime(entry.createdAt) || entry.createdAt;
    const lines = [`${heading} (${when})`];
    if (entry.sku) lines.push(`- Mã SP: ${entry.sku}`);
    lines.push(`- Ngữ cảnh: ${formatFeedbackContext(entry.context)}`);
    lines.push(`- Nội dung: ${entry.description}`);
    return lines.join('\n');
  }

  function buildAllFeedbackZaloText() {
    if (!state.feedbackLog.length) return 'Chưa có báo lỗi / ý tưởng nào.';
    return state.feedbackLog.map((entry, idx) => `${idx + 1}. ${buildSingleFeedbackZaloText(entry)}`).join('\n\n');
  }

  function renderFeedbackHistory() {
    if (!els.fbHistoryList) return;
    const items = state.feedbackLog;
    if (els.fbHistoryTitle) els.fbHistoryTitle.textContent = `Nhật ký đã lưu (${items.length})`;
    if (els.btnFbCopyAll) els.btnFbCopyAll.classList.toggle('hidden', items.length < 2);
    if (els.btnFbClearAll) els.btnFbClearAll.classList.toggle('hidden', items.length === 0);

    if (!items.length) {
      els.fbHistoryList.innerHTML = '<div class="fab-history-empty">Chưa có mục nào — ghi nhanh lỗi hoặc ý tưởng ở trên nhé!</div>';
      renderFeedbackWidgetMeta();
      return;
    }

    els.fbHistoryList.innerHTML = items.map(it => {
      const isIdea = it.type === 'idea';
      const badgeCls = isIdea ? 'fb-type-idea' : 'fb-type-bug';
      const badgeText = isIdea ? '💡 Ý tưởng' : '🐛 Lỗi';
      const syncTag = it.gasSynced ? ' · ✓ Sheet' : '';
      return `
        <article class="fab-history-item" data-fb-id="${escapeHtml(it.id)}">
          <div class="fab-item-top">
            <div class="fab-item-badges">
              <span class="fb-type-badge ${badgeCls}">${badgeText}</span>
              ${it.sku ? `<span class="fb-sku-pill">${escapeHtml(it.sku)}</span>` : ''}
              <span class="fb-time-meta">${escapeHtml(formatShortTime(it.createdAt))}${escapeHtml(syncTag)}</span>
            </div>
            <button class="fb-item-del" type="button" data-fb-delete="${escapeHtml(it.id)}" title="Xóa mục này" aria-label="Xóa mục này">✕</button>
          </div>
          <p class="fb-item-desc">${escapeHtml(it.description)}</p>
          <div class="fb-item-ctx">${escapeHtml(formatFeedbackContext(it.context))}</div>
          <button class="fb-item-copy" type="button" data-fb-copy="${escapeHtml(it.id)}">📋 Copy gửi Zalo Đạt</button>
        </article>
      `;
    }).join('');
    renderFeedbackWidgetMeta();
  }

  function renderFeedbackTabs() {
    const tab = state.feedbackTab;
    document.querySelectorAll('.fab-tab-btn').forEach(btn => {
      const isAct = btn.getAttribute('data-fb-tab') === tab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    const isGuide = tab === 'guide';
    if (els.fabPanelCompose) els.fabPanelCompose.classList.toggle('hidden', isGuide);
    if (els.fabPanelGuide) els.fabPanelGuide.classList.toggle('hidden', !isGuide);

    if (!isGuide && els.fbDescInput && els.btnFbSubmit) {
      if (tab === 'idea') {
        els.fbDescInput.placeholder = 'Ghi nhanh ý tưởng cải tiến quy trình hoặc tính năng mới cho bảng...';
        els.btnFbSubmit.textContent = '💡 Lưu & gửi ý tưởng';
        els.btnFbSubmit.classList.add('is-idea');
      } else {
        els.fbDescInput.placeholder = 'Mô tả nhanh lỗi gặp phải (vd: sai tồn kệ, nhầm màu, chưa ẩn mã ngừng SX)...';
        els.btnFbSubmit.textContent = '🐛 Gửi báo lỗi';
        els.btnFbSubmit.classList.remove('is-idea');
      }
    }
    updateFeedbackContextPreview();
    renderFeedbackHistory();
  }

  async function postFeedbackToGas(entry) {
    if (!state.gasUrl) return false;
    try {
      const resp = await fetch(state.gasUrl, {
        method: 'POST',
        credentials: 'omit',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify({
          action: 'feedback',
          source: 'web_fake_kho',
          feedbackId: entry.id,
          type: entry.type,
          typeLabel: entry.typeLabel,
          sku: entry.sku,
          description: entry.description,
          context: entry.context,
          contextText: formatFeedbackContext(entry.context),
          createdAt: entry.createdAt,
        }),
      });
      const json = await resp.json().catch(() => null);
      if (json && json.ok) {
        const target = state.feedbackLog.find(x => x.id === entry.id);
        if (target) {
          target.gasSynced = true;
          target.gasStatus = 'synced';
          saveFeedbackLog();
          renderFeedbackHistory();
        }
        showToast('Đã lưu & gửi lên Google Sheet (Góp Ý & Lỗi)!');
        return true;
      }
    } catch (err) {
      // Quiet fallback: item is preserved locally with 1-tap Copy
    }
    return false;
  }

  function clampFabPosition(left, top) {
    const btn = els.fabWidgetBtn;
    if (!btn) return { left: 16, top: 16 };
    const margin = 10;
    const rect = btn.getBoundingClientRect();
    const w = rect.width || 132;
    const h = rect.height || 42;
    const maxLeft = Math.max(margin, window.innerWidth - w - margin);
    const maxTop = Math.max(margin, window.innerHeight - h - margin);
    return {
      left: Math.round(Math.min(Math.max(margin, left), maxLeft)),
      top: Math.round(Math.min(Math.max(margin, top), maxTop)),
    };
  }

  function applyFabPosition() {
    const btn = els.fabWidgetBtn;
    if (!btn) return;
    if (!state.fabPos) {
      btn.classList.remove('has-custom-pos');
      btn.style.left = '';
      btn.style.top = '';
      btn.style.right = '';
      btn.style.bottom = '';
      return;
    }
    const clamped = clampFabPosition(state.fabPos.left, state.fabPos.top);
    state.fabPos = clamped;
    btn.classList.add('has-custom-pos');
    btn.style.right = 'auto';
    btn.style.bottom = 'auto';
    btn.style.left = `${clamped.left}px`;
    btn.style.top = `${clamped.top}px`;
  }

  function positionFabPopover() {
    const btn = els.fabWidgetBtn;
    const pop = els.fabPopover;
    if (!btn || !pop || !state.fabOpen) return;

    const margin = 10;
    const gap = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fab = btn.getBoundingClientRect();

    const maxAllowedH = vw < 600
      ? Math.max(240, Math.min(460, vh - fab.height - margin * 2 - gap))
      : Math.max(260, Math.min(540, vh - margin * 2));
    pop.style.maxHeight = `${Math.round(maxAllowedH)}px`;

    const popRect = pop.getBoundingClientRect();
    const popW = popRect.width || Math.min(376, vw - margin * 2);
    const popH = popRect.height || Math.min(440, maxAllowedH);

    const spaceAbove = fab.top - margin - gap;
    const spaceBelow = vh - fab.bottom - margin - gap;
    const spaceLeft = fab.left - margin - gap;
    const spaceRight = vw - fab.right - margin - gap;

    let left;
    let top;

    if (spaceAbove >= popH || spaceAbove >= spaceBelow) {
      top = fab.top - popH - gap;
      left = (fab.left + fab.width / 2 > vw / 2) ? (fab.right - popW) : fab.left;
    } else if (spaceBelow >= popH) {
      top = fab.bottom + gap;
      left = (fab.left + fab.width / 2 > vw / 2) ? (fab.right - popW) : fab.left;
    } else if (spaceLeft >= popW) {
      left = fab.left - popW - gap;
      top = fab.bottom - popH;
    } else if (spaceRight >= popW) {
      left = fab.right + gap;
      top = fab.bottom - popH;
    } else {
      top = spaceAbove >= spaceBelow ? (fab.top - popH - gap) : (fab.bottom + gap);
      left = (fab.left + fab.width / 2 > vw / 2) ? (fab.right - popW) : fab.left;
    }

    const maxLeft = Math.max(margin, vw - popW - margin);
    const maxTop = Math.max(margin, vh - popH - margin);
    left = Math.round(Math.min(Math.max(margin, left), maxLeft));
    top = Math.round(Math.min(Math.max(margin, top), maxTop));

    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    pop.style.right = 'auto';
    pop.style.bottom = 'auto';
  }

  function setFabOpen(isOpen) {
    state.fabOpen = Boolean(isOpen);
    if (els.fabWidgetBtn) {
      els.fabWidgetBtn.classList.toggle('is-open', state.fabOpen);
      els.fabWidgetBtn.setAttribute('aria-expanded', String(state.fabOpen));
    }
    if (els.fabPopover) {
      els.fabPopover.classList.toggle('hidden', !state.fabOpen);
    }
    if (state.fabOpen) {
      renderFeedbackTabs();
      positionFabPopover();
    }
  }

  function bindFeedbackWidgetEvents() {
    document.querySelectorAll('.fab-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-fb-tab') || 'bug';
        if (nextTab !== 'bug' && nextTab !== 'idea' && nextTab !== 'guide') return;
        state.feedbackTab = nextTab;
        saveFeedbackTab(nextTab);
        renderFeedbackTabs();
        positionFabPopover();
      });
    });

    if (els.btnCloseFabPopover) {
      els.btnCloseFabPopover.addEventListener('click', () => setFabOpen(false));
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.fabOpen) setFabOpen(false);
    });

    if (els.fabFeedbackForm) {
      els.fabFeedbackForm.addEventListener('submit', async e => {
        e.preventDefault();
        const desc = els.fbDescInput ? els.fbDescInput.value.trim() : '';
        if (!desc) {
          showToast('Nhập mô tả nhanh trước khi lưu nhé!');
          if (els.fbDescInput) els.fbDescInput.focus();
          return;
        }
        const sku = els.fbSkuInput ? els.fbSkuInput.value.trim().toUpperCase() : '';
        const type = state.feedbackTab === 'idea' ? 'idea' : 'bug';
        const entry = {
          id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type,
          typeLabel: type === 'idea' ? '💡 Ý tưởng' : '🐛 Lỗi',
          sku,
          description: desc,
          context: getCurrentBoardContext(),
          createdAt: new Date().toISOString(),
          gasSynced: false,
          gasStatus: state.gasUrl ? 'pending' : 'local_only',
        };
        state.feedbackLog = [entry, ...state.feedbackLog].slice(0, 50);
        saveFeedbackLog();
        if (els.fbSkuInput) els.fbSkuInput.value = '';
        if (els.fbDescInput) els.fbDescInput.value = '';
        renderFeedbackHistory();
        positionFabPopover();

        if (state.gasUrl) {
          const synced = await postFeedbackToGas(entry);
          if (!synced) showToast('Đã lưu trên máy — dùng nút Copy gửi Zalo Đạt nhé!');
        } else {
          showToast('Đã lưu trên máy — chạm 📋 Copy gửi Zalo Đạt nhé!');
        }
      });
    }

    if (els.fbHistoryList) {
      els.fbHistoryList.addEventListener('click', e => {
        const copyBtn = e.target.closest('[data-fb-copy]');
        if (copyBtn) {
          const id = copyBtn.getAttribute('data-fb-copy');
          const entry = state.feedbackLog.find(x => x.id === id);
          if (entry) {
            copyTextToClipboard(buildSingleFeedbackZaloText(entry), 'Đã copy — dán gửi Zalo Đạt nhé!');
          }
          return;
        }
        const delBtn = e.target.closest('[data-fb-delete]');
        if (delBtn) {
          const id = delBtn.getAttribute('data-fb-delete');
          state.feedbackLog = state.feedbackLog.filter(x => x.id !== id);
          saveFeedbackLog();
          renderFeedbackHistory();
          positionFabPopover();
          showToast('Đã xóa mục khỏi nhật ký.');
        }
      });
    }

    if (els.btnFbCopyAll) {
      els.btnFbCopyAll.addEventListener('click', () => {
        copyTextToClipboard(buildAllFeedbackZaloText(), 'Đã copy toàn bộ nhật ký gửi Zalo Đạt!');
      });
    }

    if (els.btnFbClearAll) {
      els.btnFbClearAll.addEventListener('click', () => {
        state.feedbackLog = [];
        saveFeedbackLog();
        renderFeedbackHistory();
        positionFabPopover();
        showToast('Đã xóa sạch nhật ký góp ý trên máy.');
      });
    }

    window.addEventListener('resize', () => {
      if (state.fabPos) applyFabPosition();
      if (state.fabOpen) positionFabPopover();
    });
  }

  function bindFabDragAndToggle() {
    const btn = els.fabWidgetBtn;
    if (!btn) return;

    let dragState = null;
    let suppressClickUntil = 0;
    let ignoreMouseUntil = 0;

    function startDrag(clientX, clientY, mode, touchId) {
      const rect = btn.getBoundingClientRect();
      dragState = {
        mode,
        touchId,
        startX: clientX,
        startY: clientY,
        startLeft: rect.left,
        startTop: rect.top,
        moved: false,
      };
    }

    function moveDrag(clientX, clientY, event) {
      if (!dragState) return;
      const dx = clientX - dragState.startX;
      const dy = clientY - dragState.startY;
      if (!dragState.moved) {
        if (Math.hypot(dx, dy) <= DRAG_THRESHOLD_PX) return;
        dragState.moved = true;
        btn.classList.add('is-dragging');
      }
      if (event && event.cancelable) event.preventDefault();
      const next = clampFabPosition(dragState.startLeft + dx, dragState.startTop + dy);
      state.fabPos = next;
      applyFabPosition();
      if (state.fabOpen) positionFabPopover();
    }

    function endDrag() {
      if (!dragState) return;
      const wasMoved = dragState.moved;
      const wasTouch = dragState.mode === 'touch';
      dragState = null;
      btn.classList.remove('is-dragging');
      if (wasMoved) {
        suppressClickUntil = Date.now() + 350;
        saveFabPosition(state.fabPos);
      }
      if (wasTouch) {
        ignoreMouseUntil = Date.now() + 500;
      }
    }

    btn.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      if (Date.now() < ignoreMouseUntil) return;
      startDrag(e.clientX, e.clientY, 'mouse', null);
    });

    document.addEventListener('mousemove', e => {
      if (!dragState || dragState.mode !== 'mouse') return;
      moveDrag(e.clientX, e.clientY, e);
    });

    document.addEventListener('mouseup', () => {
      if (!dragState || dragState.mode !== 'mouse') return;
      endDrag();
    });

    btn.addEventListener('touchstart', e => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const t = e.changedTouches[0];
      startDrag(t.clientX, t.clientY, 'touch', t.identifier);
    }, { passive: true });

    document.addEventListener('touchmove', e => {
      if (!dragState || dragState.mode !== 'touch') return;
      const touch = Array.from(e.touches).find(t => t.identifier === dragState.touchId) || e.touches[0];
      if (!touch) return;
      moveDrag(touch.clientX, touch.clientY, e);
    }, { passive: false });

    document.addEventListener('touchend', e => {
      if (!dragState || dragState.mode !== 'touch') return;
      const ended = Array.from(e.changedTouches || []).some(t => t.identifier === dragState.touchId);
      if (ended || e.touches.length === 0) endDrag();
    });

    document.addEventListener('touchcancel', () => {
      if (!dragState || dragState.mode !== 'touch') return;
      endDrag();
    });

    btn.addEventListener('click', () => {
      if (Date.now() < suppressClickUntil) return;
      setFabOpen(!state.fabOpen);
    });
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1' && els.btnSettings) {
      els.btnSettings.classList.remove('hidden');
    }
    bindEvents();
    applyFabPosition();
    renderFeedbackTabs();
    fetchData(true);
  }

  init();
})();
