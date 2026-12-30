// ==UserScript==
// @name         v0 Draft Chat Cleaner
// @name:zh-CN   v0 草稿会话清理器
// @namespace    https://github.com/zhishanqiongli/userscripts
// @version      0.2.0
// @description  在 v0 草稿会话列表中手动启动后，逐条归档会话。
// @author       Codex
// @homepageURL  https://github.com/zhishanqiongli/userscripts/tree/main/scripts/v0-draft-chat-cleaner
// @supportURL   https://github.com/zhishanqiongli/userscripts/issues
// @downloadURL  https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/v0-draft-chat-cleaner/v0-draft-chat-cleaner.user.js
// @updateURL    https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/v0-draft-chat-cleaner/v0-draft-chat-cleaner.user.js
// @license      MIT
// @match        https://v0.app/*/chats*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  const PANEL_ID = 'v0-draft-chat-cleaner';
  const STYLE_ID = `${PANEL_ID}-style`;
  const DELETE_LABELS = new Set(['删除', 'Delete']);
  const DEFAULT_MAX = 30;
  const DEFAULT_DELAY = 1800;

  let running = false;
  let archivedCount = 0;

  function sleep(milliseconds) {
    return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  }

  function textOf(element) {
    return (element?.innerText || element?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function isVisible(element) {
    if (!element) return false;

    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      style.display !== 'none' &&
      style.visibility !== 'hidden'
    );
  }

  function realClick(element) {
    element.scrollIntoView({ block: 'center', inline: 'center' });

    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      const EventClass = type.startsWith('pointer') && 'PointerEvent' in window
        ? window.PointerEvent
        : window.MouseEvent;

      element.dispatchEvent(
        new EventClass(type, {
          bubbles: true,
          cancelable: true,
          view: window,
        }),
      );
    }
  }

  async function waitFor(predicate, timeout) {
    const deadline = Date.now() + timeout;

    while (running && Date.now() < deadline) {
      const result = predicate();
      if (result) return result;
      await sleep(200);
    }

    return null;
  }

  function readNumber(inputId, fallback, minimum, maximum) {
    const input = document.getElementById(inputId);
    const parsed = Number(input?.value);

    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(maximum, Math.max(minimum, Math.floor(parsed)));
  }

  function getMaxCount() {
    return readNumber('v0-cleaner-max', DEFAULT_MAX, 1, 500);
  }

  function getDelay() {
    return readNumber('v0-cleaner-delay', DEFAULT_DELAY, 800, 60000);
  }

  function setStatus(message) {
    const status = document.getElementById('v0-cleaner-status');
    if (status) status.textContent = message;
  }

  function setControls(isRunning) {
    const startButton = document.getElementById('v0-cleaner-start');
    const stopButton = document.getElementById('v0-cleaner-stop');
    if (startButton) startButton.disabled = isRunning;
    if (stopButton) stopButton.disabled = !isRunning;
  }

  function isChatActionButton(button) {
    const label = `${button.getAttribute('aria-label') || ''} ${textOf(button)}`;
    return /open chat actions|打开聊天操作|会话操作/i.test(label);
  }

  function findActionButtonForLink(link) {
    let current = link.parentElement;

    for (let depth = 0; current && depth < 5; depth += 1, current = current.parentElement) {
      const actionButton = [...current.querySelectorAll('button')]
        .filter(isVisible)
        .find(isChatActionButton);

      if (actionButton) return actionButton;
    }

    return null;
  }

  function findTopChatActionButton() {
    const mainLinks = [...document.querySelectorAll('a[href*="/chat/"]')]
      .filter(isVisible)
      .filter((link) => {
        const rect = link.getBoundingClientRect();
        return rect.left > 260 && rect.top > 150;
      })
      .sort((left, right) => left.getBoundingClientRect().top - right.getBoundingClientRect().top);

    for (const link of mainLinks) {
      const actionButton = findActionButtonForLink(link);
      if (actionButton) return actionButton;
    }

    return null;
  }

  function findDeleteMenuItem() {
    return [...document.querySelectorAll('[role="menuitem"], button')]
      .filter(isVisible)
      .find((element) => {
        return !element.disabled && DELETE_LABELS.has(textOf(element));
      }) || null;
  }

  function findConfirmDeleteButton() {
    const dialogs = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')]
      .filter(isVisible)
      .filter((dialog) => /删除聊天|Delete chat/i.test(textOf(dialog)));

    for (const dialog of dialogs) {
      const button = [...dialog.querySelectorAll('button')]
        .filter(isVisible)
        .find((candidate) => !candidate.disabled && DELETE_LABELS.has(textOf(candidate)));

      if (button) return button;
    }

    return [...document.querySelectorAll('button')]
      .filter(isVisible)
      .find((button) => {
        if (button.disabled || !DELETE_LABELS.has(textOf(button))) return false;

        let parent = button.parentElement;
        for (let depth = 0; parent && depth < 5; depth += 1, parent = parent.parentElement) {
          if (/删除聊天|Delete chat/i.test(textOf(parent))) return true;
        }

        return false;
      }) || null;
  }

  async function deleteOne() {
    const actionButton = await waitFor(findTopChatActionButton, 8000);
    if (!actionButton) return '未找到下一条可处理的会话';

    setStatus(`正在打开第 ${archivedCount + 1} 条会话的菜单…`);
    realClick(actionButton);

    const deleteMenuItem = await waitFor(findDeleteMenuItem, 5000);
    if (!deleteMenuItem) return '没有找到“删除”菜单项';
    realClick(deleteMenuItem);

    const confirmButton = await waitFor(findConfirmDeleteButton, 6000);
    if (!confirmButton) return '没有找到删除确认按钮';
    realClick(confirmButton);

    const dialogClosed = await waitFor(() => !findConfirmDeleteButton(), 15000);
    if (!dialogClosed) return '确认后弹窗没有关闭';

    archivedCount += 1;
    setStatus(`已归档第 ${archivedCount} 条会话。`);

    if (archivedCount < getMaxCount()) {
      const delay = getDelay();
      setStatus(`已归档第 ${archivedCount} 条，等待 ${delay} ms 后继续…`);
      await sleep(delay);
    }

    return null;
  }

  function halt(message) {
    running = false;
    setStatus(message);
    setControls(false);
  }

  function stop() {
    if (!running) {
      setStatus('当前没有运行中的任务。');
      return;
    }

    running = false;
    setStatus(`已停止：本次共归档 ${archivedCount} 条会话。`);
    setControls(false);
  }

  async function start() {
    if (running) return;

    if (!/\/chats\/?$/.test(window.location.pathname)) {
      setStatus('请先打开 v0 的 Chats 列表页面。');
      return;
    }

    running = true;
    archivedCount = 0;
    setControls(true);
    setStatus('运行中…');

    try {
      while (running && archivedCount < getMaxCount()) {
        const failure = await deleteOne();
        if (!running) return;

        if (failure) {
          halt(`已暂停：${failure}。`);
          return;
        }
      }

      if (running) {
        halt(`已完成：达到本次上限 ${archivedCount} 条。`);
      }
    } catch (error) {
      console.error('[v0 Draft Chat Cleaner]', error);
      halt(`已暂停：${error instanceof Error ? error.message : '脚本发生未知错误'}`);
    }
  }

  function mount() {
    if (document.getElementById(PANEL_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${PANEL_ID} {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 2147483647;
        width: 292px;
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid #d4d4d8;
        border-radius: 10px;
        background: #ffffff;
        color: #18181b;
        box-shadow: 0 12px 34px rgba(0, 0, 0, 0.16);
        font: 12px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      #${PANEL_ID} .v0-cleaner-title {
        display: block;
        margin-bottom: 8px;
        font-size: 13px;
      }

      #${PANEL_ID} .v0-cleaner-fields {
        display: flex;
        gap: 10px;
      }

      #${PANEL_ID} label {
        display: flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
      }

      #${PANEL_ID} input {
        width: 62px;
        box-sizing: border-box;
        padding: 4px 6px;
        border: 1px solid #d4d4d8;
        border-radius: 6px;
        background: #ffffff;
        color: #18181b;
        font: inherit;
      }

      #${PANEL_ID} .v0-cleaner-actions {
        display: flex;
        gap: 6px;
        margin-top: 9px;
      }

      #${PANEL_ID} button {
        padding: 5px 12px;
        border: 1px solid #d4d4d8;
        border-radius: 6px;
        background: #fafafa;
        color: #18181b;
        font: inherit;
        cursor: pointer;
      }

      #${PANEL_ID} button:disabled {
        cursor: default;
        opacity: 0.48;
      }

      #${PANEL_ID} .v0-cleaner-status {
        min-height: 34px;
        margin-top: 8px;
        color: #52525b;
      }

      #${PANEL_ID} .v0-cleaner-note {
        margin-top: 4px;
        color: #71717a;
        font-size: 11px;
      }
    `;

    const panel = document.createElement('section');
    panel.id = PANEL_ID;
    panel.setAttribute('aria-label', 'v0 Draft Chat Cleaner');
    panel.innerHTML = `
      <strong class="v0-cleaner-title">v0 草稿会话清理器</strong>
      <div class="v0-cleaner-fields">
        <label>最多 <input id="v0-cleaner-max" type="number" min="1" max="500" value="${DEFAULT_MAX}"></label>
        <label>间隔 <input id="v0-cleaner-delay" type="number" min="800" max="60000" value="${DEFAULT_DELAY}"></label>
      </div>
      <div class="v0-cleaner-actions">
        <button id="v0-cleaner-start" type="button">Start</button>
        <button id="v0-cleaner-stop" type="button" disabled>Stop</button>
      </div>
      <div id="v0-cleaner-status" class="v0-cleaner-status" aria-live="polite">空闲。建议先用较小的上限试跑。</div>
      <div class="v0-cleaner-note">v0 会先将会话移入归档，30 天后永久删除。</div>
    `;

    document.head.appendChild(style);
    document.body.appendChild(panel);
    document.getElementById('v0-cleaner-start').addEventListener('click', start);
    document.getElementById('v0-cleaner-stop').addEventListener('click', stop);
  }

  mount();
})();
