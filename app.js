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
    urgent_0_3d: 'Cháy kệ 0–3 ngày',
    topup_30: '🔴 Bơm thêm kho fake',
    new_open: '🟠 Cần bật Fake mới',
    hero: 'Bán chạy',
    clearance: 'Xả tồn',
    slow: 'Chậm bán',
  };

  const DONE_TICK_TOOLTIP = 'Chỉ ẩn tạm trên màn hình cho gọn; số liệu thật tự cập nhật từ DKV lúc 09:15 & 14:15 (bỏ tick sẽ hiện lại)';
  const TOPUP_TOOLTIP = 'Đợt fake đang mở sắp cạn, cần cộng thêm số lượng';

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
    autoSyncPill: document.getElementById('autoSyncPill'),
    localModeBanner: document.getElementById('localModeBanner'),
    btnCopyChanges: document.getElementById('btnCopyChanges'),
    btnCopyChangesInline: document.getElementById('btnCopyChangesInline'),
    inlinePendingBadge: document.getElementById('inlinePendingBadge'),
    btnEnableAutoSync: document.getElementById('btnEnableAutoSync'),
    btnStickyCopy: document.getElementById('btnStickyCopy'),
    pendingCountBadge: document.getElementById('pendingCountBadge'),
    stickyPendingBar: document.getElementById('stickyPendingBar'),
    stickyPendingText: document.getElementById('stickyPendingText'),
    btnResetLocal: document.getElementById('btnResetLocal'),
    btnRefresh: document.getElementById('btnRefresh'),
    btnSettings: document.getElementById('btnSettings'),
    syncModePill: document.getElementById('syncModePill'),
    syncModeDetail: document.getElementById('syncModeDetail'),
    gasTestStatus: document.getElementById('gasTestStatus'),
    btnSettingsDisconnect: document.getElementById('btnSettingsDisconnect'),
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

  function humanizeUiText(raw) {
    let s = String(raw || '');
    if (!s) return s;
    s = s.replace(/🔴\s*Đắp\s*\+30\s*\(Đợt mở\)/gi, '🔴 Bơm thêm kho fake');
    s = s.replace(/🔥\s*Đắp\s*\+30\s*Gấp\s*\(Đợt Mở\)/gi, '🔴 Bơm thêm kho fake');
    s = s.replace(/Chủ lực/g, 'Bán chạy').replace(/chủ lực/g, 'bán chạy');
    s = s.replace(/Xả hàng/g, 'Xả tồn').replace(/xả hàng/g, 'xả tồn');
    s = s.replace(/Bán chậm/g, 'Chậm bán').replace(/bán chậm/g, 'chậm bán');
    s = s.replace(/\bHero\b/g, 'Bán chạy');
    return s;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
    if (typeof AbortController === 'undefined') {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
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
      const resp = await fetchWithTimeout(
        state.gasUrl,
        {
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
        },
        8000
      );
      const json = await resp.json().catch(() => null);
      if (json && json.ok) {
        showToast('Đã tự động đồng bộ về Sheet & AI!');
        return true;
      }
    } catch (err) {
      // Quiet fallback to localStorage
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
      lines.push('☑ ĐÃ ĐÁNH DẤU ĐÃ LÀM (FAKE KHO):');
      fakeDone.forEach(([vc, v]) => lines.push(`- ${vc}${v.parent_code ? ` (${v.parent_code})` : ''}`));
    }

    const callDone = Object.entries(ls.handled_call || {}).filter(([, v]) => v.checked);
    if (callDone.length) {
      lines.push('');
      lines.push('☑ ĐÃ ĐÁNH DẤU ĐÃ GỌI XƯỞNG:');
      callDone.forEach(([k]) => lines.push(`- ${k}`));
    }

    const redDone = Object.entries(ls.handled_red || {}).filter(([, v]) => v.checked);
    if (redDone.length) {
      lines.push('');
      lines.push('✅ ĐÃ ĐÁNH DẤU ĐÃ XỬ LÝ:');
      redDone.forEach(([k]) => lines.push(`- ${k}`));
    }

    const stopParents = Object.entries(ls.stopped_parents || {}).filter(([, v]) => v.stopped);
    if (stopParents.length) {
      lines.push('');
      lines.push('⛔ NGỪNG SX CẢ MÃ:');
      stopParents.forEach(([p, v]) => lines.push(`- ${p}${v.reason ? `: ${v.reason}` : ''}`));
    }

    const stopVars = Object.entries(ls.stopped_variants || {}).filter(([, v]) => v.stopped);
    if (stopVars.length) {
      lines.push('');
      lines.push('⛔ NGỪNG SX MÀU/SIZE:');
      stopVars.forEach(([vc, v]) => lines.push(`- ${vc}${v.reason ? `: ${v.reason}` : ''}`));
    }

    const reopened = [
      ...Object.entries(ls.stopped_parents || {}).filter(([, v]) => v.stopped === false).map(([k]) => `Cả mã ${k}`),
      ...Object.entries(ls.stopped_variants || {}).filter(([, v]) => v.stopped === false).map(([k]) => `Màu/size ${k}`),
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
    await copyTextToClipboard(buildCopySummaryText(), 'Đã copy thay đổi — dán gửi Zalo Đạt nhé!');
  }

  function fmtQty(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return String(n || '0');
    return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function extractShortDate(text) {
    const m = String(text || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '';
    return `${m[3]}/${m[2]}`;
  }

  function extractRateShort(text) {
    const m = String(text || '').match(/([\d.]+)\s*cái\/ngày/i);
    return m ? `${m[1]}/ngày` : '';
  }

  function summarizeRedError(actionText) {
    const s = humanizeUiText(actionText || '');
    const tags = [];
    const poMatch = s.match(/hẹn giao\s*(\d+)\s*ngày\s*>\s*mức tối đa\s*(\d+)/i);
    if (poMatch) tags.push(`TikTok ${poMatch[1]}N>${poMatch[2]}N`);
    const dtsMatch = s.match(/days_to_ship=(\d+)\s*<\s*yêu cầu\s*(\d+)/i);
    if (dtsMatch) tags.push(`Shopee ${dtsMatch[1]}N<${dtsMatch[2]}N`);
    const overMatch = s.match(/còn\s*(\d+)\s*ngày\s*\(vượt trần/i);
    if (overMatch) tags.push(`Hẹn ${overMatch[1]}N>15N`);
    if (/khuyến mãi Shopee ngoài giá ngày/i.test(s)) tags.push('Dính KM');
    if (/ngoặc|lệch dấu/i.test(s)) tags.push('Lỗi ngoặc nhãn');
    else if (/cần ghi chú dạng/i.test(s)) tags.push('Thiếu note sẵn');
    if (/pre_order_ship_day=(\d+)/i.test(s) && !dtsMatch) {
      const m = s.match(/pre_order_ship_day=(\d+)/i);
      tags.push(`TT ${m[1]}N`);
    }
    return tags.length ? tags.join(' · ') : s.slice(0, 52);
  }

  function parseTab1Summary(it) {
    const prop = String(it.proposal || '');
    const dsx = String(it.dsx || '');
    const shelf = String(it.shelf || '');
    const grp = humanizeUiText(it.group || '');
    const isTopup = (it.chips || []).includes('topup_30') || /Bơm thêm/i.test(grp) || /Bơm thêm/i.test(prop);

    const qtyMatch = prop.match(/(?:Bơm thêm|Đề xuất)\s*\+?(\d+)\s*(?:c|cái)/i);
    const dayMatch = prop.match(/\/\s*(\d+)\s*ngày/i);
    const fakeQty = qtyMatch ? `+${qtyMatch[1]}c` : 'Check';
    const fakeDays = dayMatch ? `${dayMatch[1]}N` : '';
    const fakeMain = isTopup
      ? `${fakeQty}${fakeDays ? ` · ${fakeDays}` : ''}`
      : `${qtyMatch ? `Mở ${qtyMatch[1]}c` : 'Bật mới'}${fakeDays ? ` · ${fakeDays}` : ''}`;

    const batchMatch = prop.match(/Đợt\s*#(\d+)\s*\(([^)]+)\)/i);
    const fakeSub = batchMatch
      ? `Đợt #${batchMatch[1]}: ${batchMatch[2].replace(/\s*->\s*/g, '→')}`
      : (isTopup ? 'Cộng vào đợt đang mở' : 'Tạo đợt đặt trước mới');
    const overEta = /Quá 15 ngày|>\s*15 ngày/i.test(prop + ' ' + dsx);

    const shelfQtyMatch = shelf.match(/Kệ còn\s*(-?\d+)c/i);
    const shelfDaysMatch = shelf.match(/\(([\d.]+)\s*ngày\)/i);
    const curFakeMatch = shelf.match(/Đang Fake\s*(\d+)c/i);
    const shelfQtyNum = shelfQtyMatch ? Number(shelfQtyMatch[1]) : null;
    const shelfMain = shelfQtyNum !== null ? `Kệ ${fmtQty(shelfQtyNum)}c` : (shelf || '—');
    const shelfSub = [
      curFakeMatch ? `Fake ${fmtQty(curFakeMatch[1])}c` : '',
      shelfDaysMatch ? `${shelfDaysMatch[1]}N` : '',
    ].filter(Boolean).join(' · ');

    const dsxQtyMatch = dsx.match(/\+(\d+)c/i);
    const incQtyMatch = prop.match(/đang về\s*(\d+)/i);
    const calledNum = dsxQtyMatch ? Number(dsxQtyMatch[1]) : (incQtyMatch ? Number(incQtyMatch[1]) : 0);
    const calledMain = calledNum > 0 ? `${fmtQty(calledNum)}c` : '0c';
    const etaProp = prop.match(/hẹn giao\s*(\d{4}-\d{2}-\d{2})/i);
    const etaDsx = dsx.match(/Hẹn về:\s*(\d{4}-\d{2}-\d{2})/i);
    const etaShort = extractShortDate((etaProp && etaProp[1]) || (etaDsx && etaDsx[1]) || '');
    const needByShort = extractShortDate((dsx.match(/Cần về:\s*(\d{4}-\d{2}-\d{2})/i) || [])[1] || '');
    const noDate = /Chưa hẹn ngày/i.test(dsx);
    const calledSub = etaShort
      ? `Về ${etaShort}`
      : (noDate ? `Chưa hẹn${needByShort ? ` (cần ${needByShort})` : ''}` : '');
    const dsxCodes = (dsx.match(/DSX-[\w-]+/gi) || []).map(c => c.replace(/^DSX-29FEB-/i, '')).join(', ');
    const rateShort = extractRateShort(it.hot || prop);

    return {
      isTopup,
      grp,
      fakeMain,
      fakeSub,
      overEta,
      shelfMain,
      shelfSub,
      shelfQtyNum,
      calledNum,
      calledMain,
      calledSub,
      dsxCodes,
      rateShort,
    };
  }

  function parseTab2Summary(it) {
    const stock = String(it.stock || '');
    const cover = String(it.cover || '');
    const callHint = String(it.call_hint || '');
    const grp = humanizeUiText(it.group || '');

    const shelfMatch = stock.match(/Kệ\s*(-?\d+)c/i);
    const calledMatch = stock.match(/Đơn xưởng\s*(\d+)c/i);
    const coverMatch = cover.match(/([\d.]+)\s*ngày/i);
    const targetMatch = cover.match(/\/\s*([\d.]+)\s*ngày/i);

    const shelfNum = shelfMatch ? Number(shelfMatch[1]) : null;
    const calledNum = calledMatch ? Number(calledMatch[1]) : 0;
    const shelfMain = shelfNum !== null ? `${fmtQty(shelfNum)}c` : (stock || '—');
    const shelfSub = coverMatch ? `Đủ ${coverMatch[1]}N${targetMatch ? `/${targetMatch[1]}N` : ''}` : '';

    const calledMain = `${fmtQty(calledNum)}c`;
    const isUrgentNoOrder = /Gọi xưởng ngay/i.test(grp) || /chưa có ngày hẹn/i.test(grp);

    let needNum = Number(it.suggested_order_qty || 0);
    if (!needNum) {
      const m = callHint.match(/\+(\d+)c/i);
      if (m) needNum = Number(m[1]);
    }
    const needMain = needNum > 0
      ? `+${fmtQty(needNum)}c`
      : (/chờ hẹn/i.test(grp) ? 'Chờ hẹn' : 'Theo dõi');

    const splitCompact = String(it.size_split_vi || '')
      .replace(/\s*\(\d+%\)/g, '')
      .replace(/c\b/g, '')
      .trim();
    const leadShort = it.expected_lead_days ? `~${it.expected_lead_days}N` : '';
    const needSub = [splitCompact, leadShort].filter(Boolean).join(' · ');
    const rateShort = extractRateShort(it.hot || '');
    const dsxCodes = (String(it.key || '').match(/DSX-[\w-]+/gi) || []).map(c => c.replace(/^DSX-29FEB-/i, '')).join(', ');
    const calledSub = calledNum === 0
      ? 'Chưa đặt xưởng'
      : (/chờ hẹn/i.test(grp) ? 'Đang chờ hẹn' : (/chưa có ngày hẹn/i.test(grp) ? 'Chưa hẹn về' : 'Đang về'));

    return {
      grp,
      shelfNum,
      shelfMain,
      shelfSub,
      calledNum,
      calledMain,
      calledSub,
      needNum,
      needMain,
      needSub,
      isUrgentNoOrder,
      rateShort,
      dsxCodes,
    };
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
      els.urgentStripBody.innerHTML = '<div class="urgent-empty">Không có lỗi đỏ hay mã sắp cháy kệ 0–3 ngày.</div>';
      return;
    }

    const renderBucket = (title, count, items, emptyText, rowBuilder, subtitle = '') => `
      <div class="urgent-bucket">
        <div class="urgent-bucket-head">
          <span class="urgent-bucket-title">${escapeHtml(title)}</span>
          <span class="urgent-bucket-count">${count}</span>
        </div>
        ${subtitle ? `<div class="urgent-bucket-sub">${escapeHtml(subtitle)}</div>` : ''}
        <div class="urgent-list">
          ${items.length ? items.map(rowBuilder).join('') : `<span class="urgent-empty">${escapeHtml(emptyText)}</span>`}
        </div>
      </div>
    `;

    const redHtml = renderBucket(
      '🔴 Lỗi đỏ cần sửa',
      reds.length,
      reds,
      'Không có lỗi đỏ',
      it => {
        const cleanAction = humanizeUiText(String(it.action || '').replace(new RegExp('^' + escapeHtml(it.parent_code) + '\\s*[:\\-]?\\s*', 'i'), ''));
        const shortErr = summarizeRedError(cleanAction || it.action);
        return `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab3" data-jump-chip="all" data-jump-search="${escapeHtml(it.parent_code)}">
          <span class="urgent-sku">${escapeHtml(it.parent_code)}</span>
          <span class="urgent-desc" title="${escapeHtml(cleanAction || it.action)}">${escapeHtml(shortErr)}</span>
        </button>
      `;
      }
    );

    const topupHtml = renderBucket(
      '🔴 Bơm thêm kho fake',
      topups.length,
      topups,
      'Chưa có đợt nào cần bơm thêm',
      it => {
        const sm = parseTab1Summary(it);
        const fullTip = humanizeUiText((it.shelf || '') + ' · ' + (it.proposal || ''));
        return `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab1" data-jump-chip="topup_30" data-jump-search="${escapeHtml(it.parent_code)}" title="${escapeHtml(fullTip)}">
          <span class="urgent-sku">${escapeHtml(it.variant_code || it.parent_code)}</span>
          <span class="urgent-desc"><span class="urgent-kpi-pill">${escapeHtml(sm.fakeMain)}</span>${escapeHtml(sm.shelfMain)} · Đã gọi ${escapeHtml(sm.calledMain)}</span>
        </button>
      `;
      },
      TOPUP_TOOLTIP
    );

    const u03Html = renderBucket(
      '⚡ Cháy kệ 0–3 ngày',
      urgents.length,
      urgents,
      'Không có mã sắp cháy kệ 0–3 ngày',
      it => {
        const sm = parseTab1Summary(it);
        const fullTip = humanizeUiText((it.shelf || '') + ' · ' + (it.dsx || ''));
        return `
        <button class="urgent-item-btn" type="button" data-jump-tab="tab1" data-jump-chip="urgent_0_3d" data-jump-search="${escapeHtml(it.parent_code)}">
          <span class="urgent-sku">${escapeHtml(it.variant_code || it.parent_code)}</span>
          <span class="urgent-desc" title="${escapeHtml(fullTip)}"><span class="urgent-kpi-pill">${escapeHtml(sm.shelfMain)}</span>${escapeHtml(sm.fakeMain)} · Đã gọi ${escapeHtml(sm.calledMain)}</span>
        </button>
      `;
      }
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
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}" title="${escapeHtml(DONE_TICK_TOOLTIP)}">
          <input type="checkbox" data-tick="handled_fake" data-code="${escapeHtml(vc)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đánh dấu đã làm</span>
        </label>
        <label class="tick-pill tick-stop ${stopVar ? 'is-on' : ''}" title="Chỉ ẩn riêng màu/size này sang Tab 4; các màu khác vẫn bán bình thường">
          <input type="checkbox" data-tick="stopped_variant" data-code="${escapeHtml(vc)}" data-parent="${escapeHtml(pc)}" ${stopVar ? 'checked' : ''} />
          <span>⛔ Ngừng màu/size này</span>
        </label>
        <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}" title="Ẩn toàn bộ mã ${escapeHtml(pc)} sang Tab 4 Đã Ngừng SX">
          <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
          <span>⛔ Ngừng cả mã ${escapeHtml(pc)}</span>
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
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}" title="${escapeHtml(DONE_TICK_TOOLTIP)}">
          <input type="checkbox" data-tick="handled_call" data-code="${escapeHtml(key)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đánh dấu đã gọi</span>
        </label>
        ${pc ? `
          <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}" title="Ẩn toàn bộ mã ${escapeHtml(pc)} sang Tab 4 Đã Ngừng SX">
            <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
            <span>⛔ Ngừng cả mã ${escapeHtml(pc)}</span>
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
        <label class="tick-pill tick-done ${done ? 'is-on' : ''}" title="${escapeHtml(DONE_TICK_TOOLTIP)}">
          <input type="checkbox" data-tick="handled_red" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${done ? 'checked' : ''} />
          <span>☑ Đánh dấu đã xử lý</span>
        </label>
        <label class="tick-pill tick-parent ${stopPar ? 'is-on' : ''}" title="Ẩn toàn bộ mã ${escapeHtml(pc)} sang Tab 4 Đã Ngừng SX">
          <input type="checkbox" data-tick="stopped_parent" data-code="${escapeHtml(pc)}" data-parent="${escapeHtml(pc)}" ${stopPar ? 'checked' : ''} />
          <span>⛔ Ngừng cả mã ${escapeHtml(pc)}</span>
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
          <span>${checked ? '⛔ Đang ngừng SX' : '🔓 Đã mở bán lại'}</span>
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
      const sm = parseTab1Summary(it);
      const dkvText = humanizeUiText(it.dkv_hint);
      const fullTip = humanizeUiText([it.hot, it.shelf, it.dsx, it.proposal].filter(Boolean).join(' | '));
      return `
        <tr class="${cls}" title="${escapeHtml(fullTip)}">
          <td>
            <div class="sku-meta-row">
              <span class="sku-tag">${escapeHtml(it.parent_code)}</span>
              <span class="badge ${badgeClassFromText(sm.grp)}" ${sm.isTopup ? `title="${escapeHtml(TOPUP_TOOLTIP)}"` : ''}>${escapeHtml(sm.isTopup ? '🔴 Bơm thêm' : (/0–3/.test(sm.grp) ? '🔴 Cháy 0–3N' : '🟠 Mở mới'))}</span>
              ${sm.rateShort ? `<span class="rate-pill">${escapeHtml(sm.rateShort)}</span>` : ''}
            </div>
            <div class="cell-main" style="margin-top:4px">${escapeHtml(it.variant_label)}</div>
            ${dkvText ? `<div class="cell-sub"><span class="badge ${badgeClassFromText(dkvText)}">${escapeHtml(dkvText)}</span></div>` : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi ${sm.shelfQtyNum !== null && sm.shelfQtyNum <= 0 ? 'num-kpi-red' : ''}">${escapeHtml(sm.shelfMain)}</div>
            ${sm.shelfSub ? `<div class="num-sub">${escapeHtml(sm.shelfSub)}</div>` : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi ${sm.isTopup ? 'num-kpi-red' : 'num-kpi-orange'}">${escapeHtml(sm.fakeMain)}</div>
            <div class="num-sub">${escapeHtml(sm.fakeSub)}</div>
            ${sm.overEta ? '<div class="num-sub num-sub-alert">⚠ Hẹn &gt; 15 ngày</div>' : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi ${sm.calledNum > 0 ? 'num-kpi-blue' : 'num-kpi-muted'}">${escapeHtml(sm.calledMain)}</div>
            ${sm.calledSub ? `<div class="num-sub">${escapeHtml(sm.calledSub)}</div>` : ''}
            ${sm.dsxCodes ? `<div class="num-sub-muted">${escapeHtml(sm.dsxCodes)}</div>` : ''}
          </td>
          <td>${renderTickControlsTab1(it, stoppedParents, stoppedVariants)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const done = isHandled('tab1', it);
      const stopped = Boolean(stoppedParents[it.parent_code] || stoppedVariants[it.variant_code]);
      const cls = `item-card${done ? ' is-handled' : ''}${stopped ? ' is-stopped-row' : ''}`;
      const sm = parseTab1Summary(it);
      const dkvText = humanizeUiText(it.dkv_hint);
      return `
        <article class="${cls}">
          <div class="card-top">
            <div class="card-title-col">
              <div class="card-title-row">
                <span class="sku-tag">${escapeHtml(it.parent_code)}</span>
                <span class="badge ${badgeClassFromText(sm.grp)}">${escapeHtml(sm.isTopup ? '🔴 Bơm thêm' : (/0–3/.test(sm.grp) ? '🔴 Cháy 0–3N' : '🟠 Mở mới'))}</span>
                ${sm.rateShort ? `<span class="rate-pill">${escapeHtml(sm.rateShort)}</span>` : ''}
                ${dkvText ? `<span class="badge ${badgeClassFromText(dkvText)}">${escapeHtml(dkvText)}</span>` : ''}
              </div>
              <div class="card-variant-name">${escapeHtml(it.variant_label)}</div>
            </div>
          </div>
          <div class="card-kpi-strip">
            <div class="card-kpi-box">
              <span class="card-kpi-label">Cần Fake</span>
              <span class="card-kpi-val ${sm.isTopup ? 'is-red' : 'is-orange'}">${escapeHtml(sm.fakeMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.fakeSub)}</span>
            </div>
            <div class="card-kpi-box">
              <span class="card-kpi-label">Đã gọi xưởng</span>
              <span class="card-kpi-val ${sm.calledNum > 0 ? 'is-blue' : 'is-muted'}">${escapeHtml(sm.calledMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.calledSub || sm.dsxCodes || '—')}</span>
            </div>
            <div class="card-kpi-box">
              <span class="card-kpi-label">Tồn kệ</span>
              <span class="card-kpi-val ${sm.shelfQtyNum !== null && sm.shelfQtyNum <= 0 ? 'is-red' : ''}">${escapeHtml(sm.shelfMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.shelfSub || '—')}</span>
            </div>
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
              <th>Mã &amp; Màu / Size</th>
              <th>Tồn kệ / Fake</th>
              <th>Cần Fake</th>
              <th>Đã gọi xưởng</th>
              <th>Đánh dấu &amp; Ghi chú</th>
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
      const sm = parseTab2Summary(it);
      const dkvText = humanizeUiText(it.dkv_hint);
      const fullTip = humanizeUiText([it.why_call_vi, it.history_basis_vi, it.call_hint].filter(Boolean).join(' | '));
      return `
        <tr class="${cls}" title="${escapeHtml(fullTip)}">
          <td>
            <div class="sku-meta-row">
              <span class="sku-tag">${escapeHtml(it.key)}</span>
              <span class="badge ${badgeClassFromText(sm.grp)}">${escapeHtml(sm.grp)}</span>
              ${sm.rateShort ? `<span class="rate-pill">${escapeHtml(sm.rateShort)}</span>` : ''}
            </div>
            ${it.detail ? `<div class="cell-detail-compact">${escapeHtml(humanizeUiText(it.detail))}</div>` : ''}
            ${dkvText ? `<div class="cell-sub"><span class="badge ${badgeClassFromText(dkvText)}">${escapeHtml(dkvText)}</span></div>` : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi">${escapeHtml(sm.shelfMain)}</div>
            ${sm.shelfSub ? `<div class="num-sub">${escapeHtml(sm.shelfSub)}</div>` : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi ${sm.calledNum > 0 ? 'num-kpi-blue' : 'num-kpi-muted'}">${escapeHtml(sm.calledMain)}</div>
            <div class="num-sub">${escapeHtml(sm.calledSub)}</div>
            ${sm.dsxCodes ? `<div class="num-sub-muted">${escapeHtml(sm.dsxCodes)}</div>` : ''}
          </td>
          <td class="num-kpi-cell">
            <div class="num-kpi ${sm.needNum > 0 ? (sm.isUrgentNoOrder ? 'num-kpi-red' : 'num-kpi-orange') : 'num-kpi-muted'}">${escapeHtml(sm.needMain)}</div>
            ${sm.needSub ? `<div class="num-sub">${escapeHtml(sm.needSub)}</div>` : ''}
          </td>
          <td>${renderTickControlsTab2(it, stoppedParents)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const done = isHandled('tab2', it);
      const stopped = Boolean(stoppedParents[it.parent_code]);
      const cls = `item-card${done ? ' is-handled' : ''}${stopped ? ' is-stopped-row' : ''}`;
      const sm = parseTab2Summary(it);
      const dkvText = humanizeUiText(it.dkv_hint);
      return `
        <article class="${cls}" title="${escapeHtml(it.why_call_vi || '')}">
          <div class="card-top">
            <div class="card-title-col">
              <div class="card-title-row">
                <span class="sku-tag">${escapeHtml(it.key)}</span>
                <span class="badge ${badgeClassFromText(sm.grp)}">${escapeHtml(sm.grp)}</span>
                ${sm.rateShort ? `<span class="rate-pill">${escapeHtml(sm.rateShort)}</span>` : ''}
                ${dkvText ? `<span class="badge ${badgeClassFromText(dkvText)}">${escapeHtml(dkvText)}</span>` : ''}
              </div>
              ${it.detail ? `<div class="card-variant-name" style="font-size:12.5px">${escapeHtml(humanizeUiText(it.detail))}</div>` : ''}
            </div>
          </div>
          <div class="card-kpi-strip">
            <div class="card-kpi-box">
              <span class="card-kpi-label">Cần gọi</span>
              <span class="card-kpi-val ${sm.needNum > 0 ? (sm.isUrgentNoOrder ? 'is-red' : 'is-orange') : 'is-muted'}">${escapeHtml(sm.needMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.needSub || '—')}</span>
            </div>
            <div class="card-kpi-box">
              <span class="card-kpi-label">Đã gọi</span>
              <span class="card-kpi-val ${sm.calledNum > 0 ? 'is-blue' : 'is-muted'}">${escapeHtml(sm.calledMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.calledSub)}</span>
            </div>
            <div class="card-kpi-box">
              <span class="card-kpi-label">Tồn kệ</span>
              <span class="card-kpi-val">${escapeHtml(sm.shelfMain)}</span>
              <span class="card-kpi-sub">${escapeHtml(sm.shelfSub || '—')}</span>
            </div>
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
              <th>Mã &amp; Màu sắp hết</th>
              <th>Tồn kệ</th>
              <th>Đã gọi</th>
              <th>Cần gọi</th>
              <th>Đánh dấu &amp; Ghi chú</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div class="mobile-cards-wrap">${cards}</div>
    `;
  }

  function renderTab3(items, stoppedParents) {
    const formatMultiline = str => escapeHtml(humanizeUiText(str)).replace(/\n/g, '<br>');
    const formatActionBullets = str => {
      const parts = String(humanizeUiText(str) || '').split(/\s+;\s+/).map(s => s.trim()).filter(Boolean);
      if (parts.length <= 1) return escapeHtml(humanizeUiText(str));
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
          <td>${escapeHtml(humanizeUiText(it.shopee_text))}</td>
          <td>${escapeHtml(humanizeUiText(it.tiktok_text))}</td>
          <td>${escapeHtml(humanizeUiText(it.fls_text))}</td>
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
            <div class="kv-cell full"><span class="kv-label">Màu/Size đang bật Fake</span><span class="kv-val">${formatMultiline(it.batches_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">Ngày hàng về</span><span class="kv-val">${formatMultiline(it.eta_text)}</span></div>
            <div class="kv-cell"><span class="kv-label">Flash Sale / Khuyến mãi</span><span class="kv-val">${escapeHtml(humanizeUiText(it.fls_text))}</span></div>
            <div class="kv-cell"><span class="kv-label">Shopee (Đặt trước &amp; Nhãn)</span><span class="kv-val">${escapeHtml(humanizeUiText(it.shopee_text))}</span></div>
            <div class="kv-cell"><span class="kv-label">TikTok (Đặt trước)</span><span class="kv-val">${escapeHtml(humanizeUiText(it.tiktok_text))}</span></div>
            <div class="kv-cell full"><span class="kv-label">Việc cần sửa</span><span class="kv-val">${formatActionBullets(it.action_text)}</span></div>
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
              <th>Mã hàng</th>
              <th>Màu/Size đang bật Fake</th>
              <th>Ngày hàng về</th>
              <th>Shopee (Đặt trước &amp; Nhãn)</th>
              <th>TikTok (Đặt trước)</th>
              <th>Flash Sale / Khuyến mãi</th>
              <th>Việc cần sửa</th>
              <th>Tình trạng bán</th>
              <th>Đánh dấu &amp; Ghi chú</th>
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
      const lvlLabel = it.level === 'Mã cha' ? 'Cả mã' : 'Màu / Size';
      return `
        <tr class="${cls}">
          <td><span class="badge badge-slate">${escapeHtml(lvlLabel)}</span></td>
          <td><span class="sku-tag">${escapeHtml(it.code)}</span></td>
          <td>${escapeHtml(it.parent_code)}</td>
          <td><span class="badge ${badgeClassFromText(it.open_hint === 'Không' ? '🟢 Không' : '⛔ ' + it.open_hint)}">${escapeHtml(humanizeUiText(it.open_hint))}</span></td>
          <td>${escapeHtml(humanizeUiText(it.reason || '—'))}</td>
          <td>${escapeHtml(formatShortTime(it.updated_at) || it.updated_at)}</td>
          <td>${renderTickControlsTab4(it)}</td>
        </tr>
      `;
    }).join('');

    const cards = items.map(it => {
      const lvlLabel = it.level === 'Mã cha' ? 'Cả mã' : 'Màu / Size';
      return `
      <article class="item-card ${it.stopped ? 'is-stopped-row' : ''}">
        <div class="card-top">
          <div class="card-title-row">
            <span class="badge badge-slate">${escapeHtml(lvlLabel)}</span>
            <span class="sku-tag">${escapeHtml(it.code)}</span>
            <span class="badge ${badgeClassFromText(it.open_hint === 'Không' ? '🟢 Không' : '⛔ ' + it.open_hint)}">${escapeHtml(humanizeUiText(it.open_hint))}</span>
          </div>
        </div>
        <div class="card-kv-grid">
          <div class="kv-cell"><span class="kv-label">Mã gốc</span><span class="kv-val">${escapeHtml(it.parent_code)}</span></div>
          <div class="kv-cell"><span class="kv-label">Cập nhật</span><span class="kv-val">${escapeHtml(formatShortTime(it.updated_at) || it.updated_at)}</span></div>
          <div class="kv-cell full"><span class="kv-label">Lý do / Ghi chú</span><span class="kv-val">${escapeHtml(humanizeUiText(it.reason || '—'))}</span></div>
        </div>
        <div class="card-actions">${renderTickControlsTab4(it)}</div>
      </article>
    `;
    }).join('');

    return `
      <div class="desktop-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Áp dụng cho</th>
              <th>Mã áp dụng</th>
              <th>Mã gốc</th>
              <th>Còn Fake / Đơn xưởng mở?</th>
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
    const hasGas = Boolean(state.gasUrl);

    if (els.pendingCountBadge) {
      els.pendingCountBadge.textContent = String(pendingCount);
      els.pendingCountBadge.classList.toggle('hidden', pendingCount === 0 || hasGas);
    }
    if (els.btnCopyChanges) {
      els.btnCopyChanges.classList.toggle('hidden', hasGas || pendingCount === 0);
      els.btnCopyChanges.classList.toggle('has-pending', !hasGas && pendingCount > 0);
    }
    if (els.btnResetLocal) {
      els.btnResetLocal.classList.toggle('hidden', pendingCount === 0);
    }
    if (els.btnSettingsDisconnect) {
      els.btnSettingsDisconnect.classList.toggle('hidden', !hasGas);
    }

    if (hasGas) {
      els.syncDot.className = 'sync-dot live';
      if (els.autoSyncPill) els.autoSyncPill.classList.remove('hidden');
      if (els.localModeBanner) els.localModeBanner.classList.add('hidden');
      if (els.stickyPendingBar) els.stickyPendingBar.classList.add('hidden');
      document.body.classList.remove('has-pending');
    } else {
      els.syncDot.className = 'sync-dot local';
      if (els.autoSyncPill) els.autoSyncPill.classList.add('hidden');
      if (els.localModeBanner) els.localModeBanner.classList.remove('hidden');
      if (els.btnCopyChangesInline) {
        els.btnCopyChangesInline.classList.toggle('hidden', pendingCount === 0);
        els.btnCopyChangesInline.classList.toggle('has-pending', pendingCount > 0);
      }
      if (els.inlinePendingBadge) {
        els.inlinePendingBadge.textContent = String(pendingCount);
        els.inlinePendingBadge.classList.toggle('hidden', pendingCount === 0);
      }
      if (els.syncModeDetail) {
        els.syncModeDetail.textContent = pendingCount > 0
          ? `Có ${pendingCount} thay đổi mới trên máy`
          : 'Chưa bật đồng bộ tự động — tick lưu tạm trên máy';
      }
      if (els.stickyPendingBar) {
        els.stickyPendingBar.classList.toggle('hidden', pendingCount === 0);
      }
      if (els.stickyPendingText) {
        els.stickyPendingText.textContent = `${pendingCount} thay đổi mới chưa gửi`;
      }
      document.body.classList.toggle('has-pending', pendingCount > 0);
    }
    if (state.fabOpen) positionFabPopover();

    const updatedLabel = formatShortTime((state.data && state.data.daily_checked_at) || (state.data && state.data.generated_at));
    els.syncText.textContent = updatedLabel
      ? `Cập nhật ${updatedLabel} · ${(items.tab1 || []).length} cần fake / ${(items.tab2 || []).length} gọi xưởng / ${(items.tab3 || []).length} đang mở`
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
        showToast(checked ? `Đã đánh dấu làm xong: ${code}` : `Đã bỏ đánh dấu: ${code}`);
      } else if (tickKind === 'handled_call') {
        recordChange('handled_call', code, { checked, parent_code: parentCode });
        showToast(checked ? `Đã đánh dấu đã gọi: ${code}` : `Đã bỏ đánh dấu: ${code}`);
      } else if (tickKind === 'handled_red') {
        recordChange('handled_red', code, { checked, parent_code: parentCode });
        showToast(checked ? `Đã đánh dấu xử lý: ${code}` : `Đã bỏ đánh dấu: ${code}`);
      } else if (tickKind === 'stopped_variant') {
        recordChange('stopped_variant', code, {
          stopped: checked,
          parent_code: parentCode,
          reason: checked ? 'Ngừng SX (Màu/Size · tick trên Web)' : 'Mở bán lại (bỏ tick trên Web)',
        });
        showToast(checked ? `⛔ Ngừng bán màu/size: ${code}` : `🔓 Mở bán lại màu/size: ${code}`);
      } else if (tickKind === 'stopped_parent') {
        recordChange('stopped_parent', code, {
          stopped: checked,
          parent_code: code,
          reason: checked ? 'Ngừng SX (Cả mã · tick trên Web)' : 'Mở bán lại (bỏ tick trên Web)',
        });
        showToast(checked ? `⛔ Ngừng bán cả mã: ${code}` : `🔓 Mở bán lại cả mã: ${code}`);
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

    if (els.btnCopyChanges) els.btnCopyChanges.addEventListener('click', copyChangesToClipboard);
    if (els.btnCopyChangesInline) els.btnCopyChangesInline.addEventListener('click', copyChangesToClipboard);
    if (els.btnStickyCopy) els.btnStickyCopy.addEventListener('click', copyChangesToClipboard);

    if (els.btnResetLocal) {
      els.btnResetLocal.addEventListener('click', () => {
        state.localState = emptyLocalState();
        saveLocalState();
        renderAll();
        showToast('Đã xóa các tick lưu tạm trên máy.');
      });
    }

    els.btnRefresh.addEventListener('click', () => fetchData(false));

    function openAutoSyncModal() {
      els.gasUrlInput.value = state.gasUrl || '';
      if (els.gasTestStatus) {
        els.gasTestStatus.textContent = '';
        els.gasTestStatus.className = 'gas-test-status hidden';
      }
      els.settingsModal.classList.remove('hidden');
      setTimeout(() => els.gasUrlInput.focus(), 40);
    }

    if (els.btnEnableAutoSync) els.btnEnableAutoSync.addEventListener('click', openAutoSyncModal);
    if (els.autoSyncPill) els.autoSyncPill.addEventListener('click', openAutoSyncModal);
    if (els.btnSettings) els.btnSettings.addEventListener('click', openAutoSyncModal);

    els.btnSettingsClose.addEventListener('click', () => els.settingsModal.classList.add('hidden'));
    els.settingsModal.addEventListener('click', e => {
      if (e.target === els.settingsModal) els.settingsModal.classList.add('hidden');
    });

    if (els.btnSettingsDisconnect) {
      els.btnSettingsDisconnect.addEventListener('click', () => {
        try { localStorage.removeItem(STORAGE_GAS_URL_KEY); } catch (e) {}
        state.gasUrl = ((state.data && state.data.gasWebAppUrl) || '').trim();
        els.settingsModal.classList.add('hidden');
        renderAll();
        showToast('Đã tắt đồng bộ tự động, quay về lưu tạm trên máy.');
      });
    }

    els.btnSettingsSave.addEventListener('click', async () => {
      const nextUrl = els.gasUrlInput.value.trim();
      const setTestStatus = (tone, msg) => {
        if (!els.gasTestStatus) return;
        els.gasTestStatus.textContent = msg;
        els.gasTestStatus.className = `gas-test-status tone-${tone}`;
      };

      if (!nextUrl) {
        try { localStorage.removeItem(STORAGE_GAS_URL_KEY); } catch (e) {}
        state.gasUrl = ((state.data && state.data.gasWebAppUrl) || '').trim();
        els.settingsModal.classList.add('hidden');
        renderAll();
        showToast('Đã xóa link, quay về chế độ lưu tạm trên máy.');
        return;
      }

      if (!/^https:\/\/script\.google\.com\/.+/i.test(nextUrl) || !nextUrl.includes('/exec')) {
        setTestStatus('error', 'Link chưa đúng — nhớ chọn đúng link Web App có đuôi /exec (không phải link /edit).');
        els.gasUrlInput.focus();
        return;
      }

      els.btnSettingsSave.disabled = true;
      els.btnSettingsSave.textContent = 'Đang kiểm tra...';
      setTestStatus('pending', '⏳ Đang kiểm tra kết nối tới Google Apps Script...');

      try {
        localStorage.setItem(STORAGE_GAS_URL_KEY, nextUrl);
      } catch (e) {}
      state.gasUrl = nextUrl;

      let connected = false;
      try {
        const resp = await fetchWithTimeout(
          nextUrl,
          { method: 'GET', credentials: 'omit', redirect: 'follow' },
          8000
        );
        if (resp.ok) {
          const json = await resp.json().catch(() => null);
          if (json && typeof json === 'object') {
            connected = true;
          }
        }
      } catch (e) {
        connected = false;
      }

      els.btnSettingsSave.disabled = false;
      els.btnSettingsSave.textContent = 'Lưu & Kiểm tra';
      renderAll();

      if (connected) {
        setTestStatus('ok', '🟢 Kết nối thành công! Đã bật đồng bộ tự động về Sheet & AI.');
        showToast('🟢 Đã bật đồng bộ tự động về Sheet & AI!');
        setTimeout(() => {
          els.settingsModal.classList.add('hidden');
        }, 700);
      } else {
        setTestStatus('warn', '🟡 Đã lưu link trên máy, nhưng kiểm tra nhanh chưa thấy phản hồi JSON — hãy kiểm tra mục Triển khai → Quyền truy cập là "Bất kỳ ai".');
      }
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
    els.fabContextPreview.textContent = `Đang xem ở mục: ${ctxText}`;
  }

  function renderFeedbackWidgetMeta() {
    const count = state.feedbackLog.length;
    if (els.fabCountBadge) {
      els.fabCountBadge.textContent = String(count);
      els.fabCountBadge.classList.toggle('hidden', count === 0);
    }
    if (els.fabSyncPill) {
      if (state.gasUrl) {
        els.fabSyncPill.textContent = '🟢 Tự đồng bộ Sheet';
        els.fabSyncPill.classList.add('is-gas');
      } else {
        els.fabSyncPill.textContent = 'Lưu tạm trên máy';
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
