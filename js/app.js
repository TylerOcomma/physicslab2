/**
 * app.js — Tab routing, LocalStorage Auto-Save, and responsive graph refresh
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cmu_physics_lab2_state_v1';
  const saveBadge = document.getElementById('save-status');
  let saveTimer = null;

  function loadAllState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      console.warn('LocalStorage unavailable:', err);
      return {};
    }
  }

  let appState = loadAllState();

  function persistState() {
    if (saveBadge) {
      saveBadge.classList.add('saving');
      saveBadge.innerHTML = '<span class="dot"></span> กำลังบันทึก...';
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        if (saveBadge) {
          saveBadge.classList.remove('saving');
          saveBadge.innerHTML = '<span class="dot"></span> บันทึกอัตโนมัติแล้ว';
        }
      } catch (err) {
        console.warn('Could not save state:', err);
      }
    }, 250);
  }

  function makeLabAccessors(key) {
    return {
      get: () => appState[key] || null,
      save: (data) => {
        appState[key] = data;
        persistState();
      }
    };
  }

  // Initialize all 5 labs
  const controllers = {};
  const labs = [
    { id: 'lab1', mod: global.Lab1 },
    { id: 'lab2', mod: global.Lab2 },
    { id: 'lab3', mod: global.Lab3 },
    { id: 'lab4', mod: global.Lab4 },
    { id: 'lab6', mod: global.Lab6 }
  ];

  labs.forEach(({ id, mod }) => {
    const panel = document.getElementById(`panel-${id}`);
    const acc = makeLabAccessors(id);
    if (panel && mod) {
      controllers[id] = mod.init(panel, acc.get, acc.save);
    }
  });

  // Tab navigation
  const tabBtns = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');
  let activeTab = appState._activeTab || 'lab1';

  function activateTab(tabId) {
    activeTab = tabId;
    appState._activeTab = tabId;
    persistState();

    tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabId;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    panels.forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${tabId}`);
    });

    // Refresh canvas dimensions now that the tab panel is visible
    requestAnimationFrame(() => {
      if (controllers[tabId] && controllers[tabId].refresh) {
        controllers[tabId].refresh();
      }
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  // Reset all button
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    if (!confirm('ต้องการล้างข้อมูลที่บันทึกไว้ทั้งหมดในทุกการทดลองใช่หรือไม่?')) return;
    appState = { _activeTab: activeTab };
    Object.values(controllers).forEach((c) => c && c.reset && c.reset());
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  });

  // Responsive canvas redraw on window resize
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (controllers[activeTab] && controllers[activeTab].refresh) {
        controllers[activeTab].refresh();
      }
    }, 150);
  });

  // Restore last active tab
  activateTab(activeTab);
})(window);
