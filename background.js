// Background service worker: handles alarms, notifications, context menu, and badge updates

// Ensure context menu exists (avoid duplicate id errors across reloads)
function ensureContextMenu() {
  // Remove any existing menus for this extension, then recreate
  chrome.contextMenus.removeAll(() => {
    // Ignore errors from removeAll; then create our menu
    chrome.contextMenus.create({
      id: 'add-selection',
      title: 'Add to To-Do',
      contexts: ['selection']
    }, () => {
      // Swallow duplicate-id errors if any
      // eslint-disable-next-line no-unused-expressions
      chrome.runtime?.lastError; // access to clear Unchecked runtime.lastError warnings
    });
  });
}

// Create/restore menus on install/update and on browser startup
chrome.runtime.onInstalled.addListener(() => {
  ensureContextMenu();
  updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
  ensureContextMenu();
  updateBadge();
});

// Context menu click -> add selected text as task
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'add-selection' && info.selectionText) {
    chrome.storage.local.get(['tasks'], (res) => {
      const tasks = Array.isArray(res.tasks) ? res.tasks : [];
      const id = 't_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
      const task = { id, text: info.selectionText.trim(), completed: false, created: Date.now() };
      tasks.unshift(task);
      chrome.storage.local.set({ tasks }, () => {
        updateBadge();
      });
    });
  }
});

// Handle alarms: name format 'todo_<id>'
// Background service worker: handles alarms, notifications, context menu, and badge updates

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'add-selection',
    title: 'Add to To-Do',
    contexts: ['selection']
  });
  updateBadge();
});

// Context menu click -> add selected text as task
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'add-selection' && info.selectionText) {
    chrome.storage.local.get(['tasks'], (res) => {
      const tasks = Array.isArray(res.tasks) ? res.tasks : [];
      const id = 't_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
      const task = { id, text: info.selectionText.trim(), completed: false, created: Date.now() };
      tasks.unshift(task);
      chrome.storage.local.set({ tasks }, () => {
        updateBadge();
      });
    });
  }
});

// Handle alarms: name format 'todo_<id>'
chrome.alarms.onAlarm.addListener((alarm) => {
  const name = alarm.name || '';
  if (!name.startsWith('todo_')) return;
  const id = name.substring(5);

  chrome.storage.local.get(['tasks'], (res) => {
    const tasks = Array.isArray(res.tasks) ? res.tasks : [];
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Show notification
    const notifId = 'notif_' + id + '_' + Date.now();
    chrome.notifications.create(notifId, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'To‑Do reminder',
      message: task.text,
      priority: 2,
      buttons: [
        { title: 'Snooze 10m' },
        { title: 'Mark done' }
      ]
    }, () => {});
  });
});

// Notification button actions: snooze or mark done
chrome.notifications.onButtonClicked.addListener((notifId, btnIdx) => {
  // extract id from notifId if possible
  // notifId format used above: 'notif_<taskId>_<ts>'
  try {
    const parts = notifId.split('_');
    if (parts.length < 2) return;
    const taskId = parts[1];
    chrome.storage.local.get(['tasks'], (res) => {
      let tasks = Array.isArray(res.tasks) ? res.tasks : [];
      const idx = tasks.findIndex(t => t.id === taskId);
      if (idx === -1) return;
      if (btnIdx === 0) {
        // Snooze 10 minutes
        const when = Date.now() + 10 * 60 * 1000;
        chrome.alarms.create('todo_' + taskId, { when });
      } else if (btnIdx === 1) {
        // Mark done
        tasks[idx].completed = true;
        chrome.storage.local.set({ tasks }, () => {
          updateBadge();
        });
      }
    });
  } catch (e) {
    // ignore
  }
});

// Update badge based on pending tasks
function updateBadge() {
  chrome.storage.local.get(['tasks'], (res) => {
    const tasks = Array.isArray(res.tasks) ? res.tasks : [];
    const pending = tasks.filter(t => !t.completed).length;
    const text = pending > 0 ? (pending > 99 ? '99+' : String(pending)) : '';
    chrome.action.setBadgeText({ text });
    chrome.action.setBadgeBackgroundColor({ color: '#4a90e2' });
  });
}

// Keep badge updated when storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.tasks) {
    updateBadge();
  }
});

// Omnibox: add query as task when entered
chrome.omnibox.onInputEntered.addListener((text) => {
  const trimmed = (text || '').trim();
  if (!trimmed) return;
  chrome.storage.local.get(['tasks'], (res) => {
    const tasks = Array.isArray(res.tasks) ? res.tasks : [];
    const id = 't_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const task = { id, text: trimmed, completed: false, created: Date.now() };
    tasks.unshift(task);
    chrome.storage.local.set({ tasks }, () => {
      updateBadge();
    });
  });
});

// Open popup when command executed is the default action - chrome handles this for _execute_action