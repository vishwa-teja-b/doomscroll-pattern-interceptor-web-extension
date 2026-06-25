/**
 * popup.js — Popup logic
 * 
 * Communicates with background.js and content scripts to:
 * - Display today's stats
 * - Toggle active/paused state
 * - Handle "Pause 30 min" quick action
 * - Show pause timer countdown
 */

document.addEventListener('DOMContentLoaded', () => {
  // ─── DOM Elements ─────────────────────────────────────────────────────
  const toggleBtn = document.getElementById('toggle-btn');
  const toggleIndicator = document.getElementById('toggle-indicator');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const statTotal = document.getElementById('stat-total');
  const statEduPct = document.getElementById('stat-edu-pct');
  const statInterventions = document.getElementById('stat-interventions');
  const pause30Btn = document.getElementById('pause-30-btn');
  const pauseTimer = document.getElementById('pause-timer');
  const pauseTimerText = document.getElementById('pause-timer-text');
  const resumeBtn = document.getElementById('resume-btn');

  let countdownInterval = null;

  // ─── Initialize ─────────────────────────────────────────────────────────
  loadPausedState();
  loadStats();

  // ─── Toggle Active/Paused ─────────────────────────────────────────────
  toggleBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_PAUSE' }, (response) => {
      if (response) {
        updateToggleUI(response.paused);
      }
    });
  });

  // ─── Pause 30 Minutes ─────────────────────────────────────────────────
  pause30Btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: 'PAUSE_TIMED',
      duration: 30 * 60 * 1000,
    }, (response) => {
      if (response && response.paused) {
        updateToggleUI(true);
        showPauseTimer(response.until);
      }
    });
  });

  // ─── Resume from Pause ────────────────────────────────────────────────
  resumeBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_PAUSE' }, (response) => {
      if (response) {
        updateToggleUI(response.paused);
        hidePauseTimer();
      }
    });
  });

  // ─── Load Current State ───────────────────────────────────────────────

  function loadPausedState() {
    chrome.runtime.sendMessage({ type: 'GET_PAUSED_STATE' }, (response) => {
      if (response) {
        updateToggleUI(response.paused);
        if (response.paused && response.pauseUntil) {
          showPauseTimer(response.pauseUntil);
        }
      }
    });
  }

  function loadStats() {
    // Try to get stats from the active YouTube tab's content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].url && tabs[0].url.includes('youtube.com')) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_STATS' }, (response) => {
          if (chrome.runtime.lastError || !response) {
            // Content script not loaded — try storage directly
            loadStatsFromStorage();
            return;
          }
          updateStatsUI(response);
        });
      } else {
        // Not on YouTube — load from storage
        loadStatsFromStorage();
      }
    });
  }

  function loadStatsFromStorage() {
    chrome.storage.local.get(['doomscroll_sessions'], (result) => {
      const entries = result.doomscroll_sessions || [];
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayTimestamp = todayStart.getTime();

      const todayEntries = entries.filter(e => e.timestamp >= todayTimestamp);

      const stats = {
        totalShorts: todayEntries.length,
        educationalCount: todayEntries.filter(e => e.category === 'educational').length,
        interventionCount: todayEntries.filter(e =>
          e.escalation_level !== 'silent'
        ).length,
      };

      stats.educationalPercent = stats.totalShorts > 0
        ? Math.round((stats.educationalCount / stats.totalShorts) * 100)
        : 0;

      updateStatsUI(stats);
    });
  }

  // ─── UI Updates ───────────────────────────────────────────────────────

  function updateToggleUI(isPaused) {
    if (isPaused) {
      toggleBtn.classList.remove('active');
      statusDot.classList.add('paused');
      statusText.textContent = 'Paused';
      pause30Btn.style.display = 'none';
    } else {
      toggleBtn.classList.add('active');
      statusDot.classList.remove('paused');
      statusText.textContent = 'Active — monitoring YouTube Shorts';
      pause30Btn.style.display = 'flex';
      hidePauseTimer();
    }
  }

  function updateStatsUI(stats) {
    if (!stats) return;
    statTotal.textContent = stats.totalShorts || 0;
    statEduPct.textContent = (stats.educationalPercent || 0) + '%';
    statInterventions.textContent = stats.interventionCount || 0;
  }

  function showPauseTimer(untilTimestamp) {
    pauseTimer.style.display = 'flex';
    pause30Btn.style.display = 'none';

    // Clear existing countdown
    if (countdownInterval) clearInterval(countdownInterval);

    function updateCountdown() {
      const remaining = untilTimestamp - Date.now();
      if (remaining <= 0) {
        hidePauseTimer();
        updateToggleUI(false);
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      pauseTimerText.textContent = `Resumes in ${minutes}m ${seconds.toString().padStart(2, '0')}s`;
    }

    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  function hidePauseTimer() {
    pauseTimer.style.display = 'none';
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }
});
