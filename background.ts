/**
 * background.ts — Service worker for the Chrome extension
 * 
 * Responsibilities:
 * - Message relay between popup and content scripts
 * - Periodic sync timer via chrome.alarms
 * - Extension state management (active/paused)
 * - Badge text updates (shows current status)
 */

import { DEFAULT_EXTENSION_CONFIG } from './src/config';

// ─── Extension Installation ─────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener((details) => {
  console.log('[DoomscrollInterrupter] Extension installed:', details.reason);

  // Set default config on first install
  if (details.reason === 'install') {
    chrome.storage.local.set({
      doomscroll_paused: false,
      doomscroll_config: DEFAULT_EXTENSION_CONFIG,
    });

    // Set initial badge
    chrome.action.setBadgeText({ text: '' });
    chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });
  }

  // Set up periodic sync alarm
  chrome.alarms.create('doomscroll-sync', {
    periodInMinutes: 5,
  });
});

// ─── Alarm Handler (periodic sync) ──────────────────────────────────────────

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'doomscroll-sync') {
    // Send flush message to all content scripts
    chrome.tabs.query({ url: '*://www.youtube.com/*' }, (tabs) => {
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'FLUSH_SYNC' }).catch(() => {
            // Tab might not have content script loaded
          });
        }
      }
    });
  }

  if (alarm.name === 'doomscroll-unpause') {
    // Auto-unpause after timed pause
    chrome.storage.local.set({
      doomscroll_paused: false,
    });
    chrome.storage.local.remove('doomscroll_pause_until');

    // Notify all content scripts to resume
    chrome.tabs.query({ url: '*://www.youtube.com/*' }, (tabs) => {
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'UNPAUSE' }).catch(() => {
            // Tab might not have content script loaded
          });
        }
      }
    });

    chrome.action.setBadgeText({ text: '✓' });
  }
});

// ─── Message Relay ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const type = message.type as string | undefined;

  if (type === 'PAUSE') {
    // Pause the extension for a duration
    const duration = (message.duration as number | undefined) || 30 * 60 * 1000; // 30 min default
    chrome.storage.local.set({
      doomscroll_paused: true,
      doomscroll_pause_until: Date.now() + duration,
    });

    // Update badge
    chrome.action.setBadgeText({ text: 'P' });

    // Set alarm to auto-unpause
    chrome.alarms.create('doomscroll-unpause', {
      delayInMinutes: duration / 60000,
    });

    sendResponse({ success: true });
  } else if (type === 'UNPAUSE') {
    // Unpause immediately
    chrome.storage.local.set({
      doomscroll_paused: false,
    });
    chrome.storage.local.remove('doomscroll_pause_until');

    // Clear any pending unpause alarm
    chrome.alarms.clear('doomscroll-unpause');

    // Update badge
    chrome.action.setBadgeText({ text: '✓' });

    // Notify all content scripts
    chrome.tabs.query({ url: '*://www.youtube.com/*' }, (tabs) => {
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'UNPAUSE' }).catch(() => {
            // Silently fail
          });
        }
      }
    });

    sendResponse({ success: true });
  } else if (type === 'GET_STATUS') {
    // Return current status
    chrome.storage.local.get(
      ['doomscroll_paused', 'doomscroll_pause_until'],
      (result) => {
        sendResponse({
          paused: result.doomscroll_paused || false,
          pauseUntil: result.doomscroll_pause_until || null,
        });
      }
    );
    return true; // Keep channel open for async response
  }
});

// ─── Update Badge on Startup ────────────────────────────────────────────────

chrome.storage.local.get(['doomscroll_paused'], (result) => {
  if (result.doomscroll_paused) {
    chrome.action.setBadgeText({ text: 'P' });
  } else {
    chrome.action.setBadgeText({ text: '✓' });
  }
});

console.log('[DoomscrollInterrupter] Background service worker loaded');
