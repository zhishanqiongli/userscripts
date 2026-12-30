// ==UserScript==
// @name         Chat01 发现页模型筛选器
// @namespace    https://chat01.ai/
// @version      1.1.3
// @description  在 Chat01 发现页按模型筛选公开问答卡片，兼容 SPA 站内跳转。
// @author       Codex
// @homepageURL  https://github.com/zhishanqiongli/userscripts/tree/main/scripts/chat01-model-filter
// @supportURL   https://github.com/zhishanqiongli/userscripts/issues
// @downloadURL  https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/chat01-model-filter/chat01-model-filter.user.js
// @updateURL    https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/chat01-model-filter/chat01-model-filter.user.js
// @license      MIT
// @match        https://chat01.ai/*
// @match        https://www.chat01.ai/*
// @run-at       document-idle
// @grant        GM_addStyle
// ==/UserScript==

(function () {
  'use strict';

  const PANEL_ID = 'chat01-model-filter';
  const HIDDEN_CLASS = 'chat01-model-filter-hidden';
  const STORAGE_KEY = 'chat01:model-filter:v1';
  const CARD_LINK_SELECTOR = 'main a[href*="/chat/"]';
  const DISCOVER_PATH = /^\/(?:[^/]+\/)?discover\/?$/;

  GM_addStyle(`
    .${HIDDEN_CLASS} {
      display: none !important;
    }
  `);

  const state = loadState();
  let refreshQueued = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved.all === 'boolean' && Array.isArray(saved.selected)) {
        return {
          all: saved.all,
          selected: new Set(saved.selected.filter((item) => typeof item === 'string')),
        };
      }
    } catch (error) {
      console.debug('[Chat01 模型筛选器] 无法读取已保存的筛选条件：', error);
    }

    return { all: true, selected: new Set() };
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ all: state.all, selected: [...state.selected] }),
      );
    } catch (error) {
      console.debug('[Chat01 模型筛选器] 无法保存筛选条件：', error);
    }
  }

  function normalizeText(value) {
    return (value || '').replace(/\s+/g, ' ').trim();
  }

  function getModelName(link) {
    const card = link.firstElementChild || link;
    const directChildren = [...card.children];

    const badge =
      directChildren.find((element) => element.classList.contains('absolute')) ||
      directChildren.find((element) => {
        const text = normalizeText(element.textContent);
        return (
          element.tagName !== 'H2' &&
          element.tagName !== 'P' &&
          text.length > 0 &&
          text.length <= 80 &&
          !/^\d{4}[-年/]/.test(text)
        );
      });

    return normalizeText(badge?.textContent) || '未知模型';
  }

  function getCardWrapper(link, grid) {
    if (link.parentElement?.parentElement === grid) return link.parentElement;
    if (link.parentElement === grid) return link;
    return link.closest(':scope > *') || link;
  }

  function collectCards() {
    const links = [...document.querySelectorAll(CARD_LINK_SELECTOR)].filter((link) => {
      return link.querySelector('h2') && link.firstElementChild;
    });

    if (!links.length) return { cards: [], grid: null };

    const possibleGrid = links[0].parentElement?.parentElement;
    const grid =
      possibleGrid && links.every((link) => possibleGrid.contains(link))
        ? possibleGrid
        : links[0].parentElement;

    const cards = links.map((link) => ({
      link,
      model: getModelName(link),
      wrapper: getCardWrapper(link, grid),
    }));

    return { cards, grid };
  }

  function isEnabled(model) {
    return state.all || state.selected.has(model);
  }

  function createPanel() {
    const host = document.createElement('section');
    host.id = PANEL_ID;
    host.setAttribute('aria-label', '模型筛选');

    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host {
          display: block;
          position: sticky;
          top: 12px;
          z-index: 30;
          margin: 0 0 18px;
          color-scheme: light dark;
        }

        .panel {
          box-sizing: border-box;
          width: 100%;
          padding: 14px 16px;
          border: 1px solid rgba(148, 163, 184, 0.32);
          border-radius: 14px;
          background: color-mix(in srgb, Canvas 92%, transparent);
          color: CanvasText;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.10);
          backdrop-filter: blur(14px);
          font: 14px/1.4 ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .topline,
        .actions,
        .models,
        .chip {
          display: flex;
          align-items: center;
        }

        .topline {
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 11px;
        }

        .title {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.01em;
        }

        .summary {
          margin-left: 7px;
          color: color-mix(in srgb, CanvasText 62%, transparent);
          font-size: 12px;
          font-weight: 500;
        }

        .actions {
          flex: 0 0 auto;
          gap: 7px;
        }

        button {
          appearance: none;
          border: 1px solid rgba(148, 163, 184, 0.42);
          border-radius: 8px;
          padding: 5px 9px;
          background: color-mix(in srgb, Canvas 82%, #64748b 18%);
          color: CanvasText;
          cursor: pointer;
          font: inherit;
          font-size: 12px;
        }

        button:hover {
          border-color: #f97316;
        }

        button:focus-visible,
        .chip:has(input:focus-visible) {
          outline: 2px solid #f97316;
          outline-offset: 2px;
        }

        .models {
          flex-wrap: wrap;
          gap: 8px;
        }

        .chip {
          gap: 7px;
          min-height: 30px;
          box-sizing: border-box;
          padding: 5px 10px;
          border: 1px solid rgba(148, 163, 184, 0.38);
          border-radius: 999px;
          background: color-mix(in srgb, Canvas 92%, #64748b 8%);
          cursor: pointer;
          user-select: none;
          transition: border-color 120ms ease, background 120ms ease, transform 120ms ease;
        }

        .chip:hover {
          border-color: #f97316;
          transform: translateY(-1px);
        }

        .chip:has(input:checked) {
          border-color: #f97316;
          background: color-mix(in srgb, Canvas 84%, #f97316 16%);
        }

        input {
          width: 14px;
          height: 14px;
          margin: 0;
          accent-color: #f97316;
        }

        .count {
          color: color-mix(in srgb, CanvasText 58%, transparent);
          font-size: 12px;
          font-variant-numeric: tabular-nums;
        }

        @media (max-width: 640px) {
          :host { top: 7px; margin-bottom: 13px; }
          .panel { padding: 12px; border-radius: 12px; }
          .topline { align-items: flex-start; }
          .title { display: block; }
          .summary { display: block; margin: 2px 0 0; }
          button { padding: 5px 7px; }
        }
      </style>
      <div class="panel">
        <div class="topline">
          <div>
            <span class="title">模型筛选</span>
            <span class="summary" aria-live="polite"></span>
          </div>
          <div class="actions">
            <button type="button" data-action="all">全选</button>
            <button type="button" data-action="none">清空</button>
          </div>
        </div>
        <div class="models" role="group" aria-label="选择要显示的模型"></div>
      </div>
    `;

    root.querySelector('[data-action="all"]').addEventListener('click', () => {
      state.all = true;
      state.selected.clear();
      saveState();
      refresh();
    });

    root.querySelector('[data-action="none"]').addEventListener('click', () => {
      state.all = false;
      state.selected.clear();
      saveState();
      refresh();
    });

    return host;
  }

  function updatePanel(host, modelCounts, visibleCount, totalCount) {
    const root = host.shadowRoot;
    const summary = root.querySelector('.summary');
    const models = root.querySelector('.models');
    const sortedModels = [...modelCounts.keys()].sort(
      new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare,
    );

    summary.textContent = `显示 ${visibleCount} / ${totalCount}`;
    models.replaceChildren();

    for (const model of sortedModels) {
      const label = document.createElement('label');
      label.className = 'chip';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isEnabled(model);
      checkbox.setAttribute('aria-label', `显示 ${model}`);
      checkbox.addEventListener('change', () => {
        if (state.all) {
          state.all = false;
          state.selected = new Set(sortedModels);
        }

        if (checkbox.checked) state.selected.add(model);
        else state.selected.delete(model);

        if (sortedModels.every((name) => state.selected.has(name))) {
          state.all = true;
          state.selected.clear();
        }

        saveState();
        refresh();
      });

      const name = document.createElement('span');
      name.textContent = model;

      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = String(modelCounts.get(model));

      label.append(checkbox, name, count);
      models.append(label);
    }
  }

  function refresh() {
    refreshQueued = false;

    if (!DISCOVER_PATH.test(location.pathname)) {
      document.querySelectorAll(`.${HIDDEN_CLASS}`).forEach((element) => {
        element.classList.remove(HIDDEN_CLASS);
      });
      document.getElementById(PANEL_ID)?.remove();
      return;
    }

    const { cards, grid } = collectCards();
    if (!cards.length || !grid) return;

    let host = document.getElementById(PANEL_ID);
    if (!host) host = createPanel();
    if (host.nextElementSibling !== grid) grid.before(host);

    const modelCounts = new Map();
    let visibleCount = 0;

    for (const card of cards) {
      modelCounts.set(card.model, (modelCounts.get(card.model) || 0) + 1);
      const visible = isEnabled(card.model);
      card.wrapper.classList.toggle(HIDDEN_CLASS, !visible);
      card.wrapper.dataset.chat01Model = card.model;
      if (visible) visibleCount += 1;
    }

    updatePanel(host, modelCounts, visibleCount, cards.length);
  }

  function queueRefresh() {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(refresh);
  }

  const observer = new MutationObserver((mutations) => {
    const pageCardsChanged = mutations.some((mutation) => {
      return [...mutation.addedNodes, ...mutation.removedNodes].some((node) => {
        if (!(node instanceof Element)) return false;
        return node.matches(CARD_LINK_SELECTOR) || Boolean(node.querySelector(CARD_LINK_SELECTOR));
      });
    });

    if (pageCardsChanged) queueRefresh();
  });

  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', queueRefresh);
  window.addEventListener('hashchange', queueRefresh);
  window.addEventListener('pageshow', queueRefresh);
  window.navigation?.addEventListener('currententrychange', queueRefresh);
  window.navigation?.addEventListener('navigatesuccess', queueRefresh);
  refresh();
})();
