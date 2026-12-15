// ==UserScript==
// @name         JSON - Visualizer
// @namespace    local.userscript
// @version      1.0.0
// @description  Render JSON files as a syntax-free hierarchical tree with accordions and Inline/Stacked layout toggle.
// @match        file:///*.json
// @updateURL    https://raw.githubusercontent.com/joel-edegran/json-visualizer/main/json-visualizer.user.js
// @downloadURL  https://raw.githubusercontent.com/joel-edegran/json-visualizer/main/json-visualizer.user.js
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const DEFAULT_VIEW_MODE = 'inline';
    const ROOT_DEPTH = 0;
    const EMPTY_COUNT = 0;
    const INDEX_DISPLAY_OFFSET = 1;
    const ADDRESS_PREFIX_PATTERN = /^(https?:\/\/|\/)/i;

    function classifyValue(value) {
        if (typeof value === 'boolean') {
            return 'bool';
        }

        if (typeof value === 'number') {
            return 'number';
        }

        if (ADDRESS_PREFIX_PATTERN.test(String(value))) {
            return 'url';
        }

        return 'string';
    }

    function injectStyles() {
        const styleElement = document.createElement('style');
        styleElement.id = 'json-visualizer-style';
        styleElement.textContent = `
            body {
                margin: 0;
                padding: 28px 20px;
                background: #121417;
                color: #e6edf3;
                font-family: Calibri, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif;
                font-weight: 400;
                font-size: 15px;
                line-height: 1.5;
            }
            .json-tree {
                max-width: 960px;
                margin: 0 auto;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .json-toolbar {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 12px;
                border-radius: 6px;
                background: #1b1f24;
                border: 1px solid rgba(255, 255, 255, 0.1);
                font-size: 13px;
            }
            .json-toolbar-label {
                color: #8b949e;
                margin-right: 4px;
            }
            .json-view-button {
                background: #121417;
                color: #9da7b3;
                border: 1px solid rgba(255, 255, 255, 0.16);
                border-radius: 4px;
                padding: 4px 10px;
                font-size: 13px;
                cursor: pointer;
            }
            .json-view-button:hover {
                color: #e6edf3;
                border-color: rgba(255, 255, 255, 0.35);
            }
            .json-view-button[aria-pressed="true"] {
                background: #252b33;
                color: #e6edf3;
                border-color: #79c0ff;
            }
            .json-root {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .json-accordion {
                border-radius: 6px;
                background: #161a1f;
                border: 1px solid rgba(255, 255, 255, 0.08);
                padding: 6px 12px;
            }
            .json-accordion > summary {
                cursor: pointer;
                font-size: 13px;
                font-weight: 700;
                letter-spacing: 0.03em;
                color: #9da7b3;
                padding: 4px 0;
                user-select: none;
            }
            .json-accordion > summary:hover {
                color: #e6edf3;
            }
            .json-accordion-body {
                margin-top: 6px;
                margin-left: 8px;
                padding-left: 12px;
                border-left: 1px solid rgba(255, 255, 255, 0.14);
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .json-leaf {
                padding: 8px 12px;
                border-radius: 6px;
                background: #1b1f24;
                border-left: 3px solid #6e7681;
            }
            .json-label {
                font-size: 13px;
                font-weight: 600;
                color: #8b949e;
            }
            .json-value {
                overflow-wrap: anywhere;
            }
            .json-tree[data-view="inline"] .json-leaf {
                display: flex;
                align-items: baseline;
                gap: 14px;
            }
            .json-tree[data-view="inline"] .json-label {
                min-width: 150px;
                flex-shrink: 0;
            }
            .json-tree[data-view="inline"] .json-value {
                flex: 1;
            }
            .json-tree[data-view="stacked"] .json-leaf {
                display: block;
            }
            .json-tree[data-view="stacked"] .json-label {
                font-size: 12px;
                margin-bottom: 2px;
            }
            .json-empty {
                font-size: 13px;
                font-style: italic;
                color: #6e7681;
                padding: 4px 0;
            }
            .json-leaf[data-kind="string"] { border-left-color: #79c0ff; }
            .json-leaf[data-kind="string"] .json-value { color: #d2e8ff; }
            .json-leaf[data-kind="url"]    { border-left-color: #7ee787; }
            .json-leaf[data-kind="url"] .json-value    { color: #aff5b4; }
            .json-leaf[data-kind="number"] { border-left-color: #ffa657; }
            .json-leaf[data-kind="number"] .json-value { color: #ffd8b5; }
            .json-leaf[data-kind="bool"]   { border-left-color: #d2a8ff; }
            .json-leaf[data-kind="bool"] .json-value   { color: #ebd6ff; }
        `;
        document.head.append(styleElement);
    }

    function createViewButton(labelText, mode, treeContainer, buttons) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'json-view-button';
        button.textContent = labelText;
        button.setAttribute('aria-pressed', String(DEFAULT_VIEW_MODE === mode));

        button.addEventListener('click', () => {
            treeContainer.dataset.view = mode;

            for (const viewButton of buttons) {
                const isSelected = viewButton === button;
                viewButton.setAttribute('aria-pressed', String(isSelected));
            }
        });

        return button;
    }

    function createViewToolbar(treeContainer) {
        const toolbar = document.createElement('div');
        toolbar.className = 'json-toolbar';

        const label = document.createElement('span');
        label.className = 'json-toolbar-label';
        label.textContent = 'Layout:';

        const buttons = [];
        const inlineButton = createViewButton('Inline', 'inline', treeContainer, buttons);
        const stackedButton = createViewButton('Stacked', 'stacked', treeContainer, buttons);
        buttons.push(inlineButton, stackedButton);

        toolbar.append(label, inlineButton, stackedButton);
        return toolbar;
    }

    function createLeafNode(value, keyLabel) {
        const leaf = document.createElement('div');
        leaf.className = 'json-leaf';
        leaf.dataset.kind = classifyValue(value);

        if (keyLabel !== undefined) {
            const label = document.createElement('div');
            label.className = 'json-label';
            label.textContent = String(keyLabel);
            leaf.append(label);
        }

        const valueElement = document.createElement('div');
        valueElement.className = 'json-value';
        valueElement.textContent = String(value);
        leaf.append(valueElement);

        return leaf;
    }

    function getEntries(value) {
        if (Array.isArray(value)) {
            return value.map((item, index) => [`#${index + INDEX_DISPLAY_OFFSET}`, item]);
        }

        return Object.entries(value);
    }

    function appendChildNodes(container, value, depth) {
        const entries = getEntries(value);

        if (entries.length === EMPTY_COUNT) {
            const emptyState = document.createElement('div');
            emptyState.className = 'json-empty';
            emptyState.textContent = 'Empty';
            container.append(emptyState);
            return;
        }

        const fragment = document.createDocumentFragment();

        for (const [key, entryValue] of entries) {
            const childNode = buildTreeNode(entryValue, key, depth + INDEX_DISPLAY_OFFSET);

            if (childNode !== null) {
                fragment.append(childNode);
            }
        }

        container.append(fragment);
    }

    function attachLazyAccordion(detailsElement, bodyElement, value, depth) {
        let hasRenderedChildren = false;

        detailsElement.addEventListener('toggle', () => {
            if (!detailsElement.open || hasRenderedChildren) {
                return;
            }

            hasRenderedChildren = true;
            appendChildNodes(bodyElement, value, depth);
        });
    }

    function buildTreeNode(value, keyLabel, depth = ROOT_DEPTH) {
        if (value === null || value === undefined) {
            return null;
        }

        if (typeof value !== 'object') {
            return createLeafNode(value, keyLabel);
        }

        if (depth === ROOT_DEPTH) {
            const rootContainer = document.createElement('div');
            rootContainer.className = 'json-root';
            appendChildNodes(rootContainer, value, depth);
            return rootContainer;
        }

        const itemCount = Array.isArray(value) ? value.length : Object.keys(value).length;
        const details = document.createElement('details');
        details.className = 'json-accordion';
        details.open = false;

        const summary = document.createElement('summary');
        summary.textContent = `${keyLabel} (${itemCount})`;

        const body = document.createElement('div');
        body.className = 'json-accordion-body';

        attachLazyAccordion(details, body, value, depth);
        details.append(summary, body);
        return details;
    }

    function clearDocumentBody() {
        if (document.body === null) {
            return;
        }

        document.body.replaceChildren();
    }

    function renderJsonTree(parsedData) {
        injectStyles();
        clearDocumentBody();

        const treeContainer = document.createElement('div');
        treeContainer.className = 'json-tree';
        treeContainer.dataset.view = DEFAULT_VIEW_MODE;

        const treeContent = buildTreeNode(parsedData, undefined, ROOT_DEPTH);
        treeContainer.append(createViewToolbar(treeContainer));

        if (treeContent !== null) {
            treeContainer.append(treeContent);
        }

        document.body.append(treeContainer);
    }

    function getRawJsonSource() {
        const preElement = document.querySelector('pre');

        if (preElement !== null) {
            return preElement.textContent.replace(/^Pretty-print\s*/i, '').trim();
        }

        if (document.body === null) {
            return '';
        }

        return document.body.textContent.replace(/^Pretty-print\s*/i, '').trim();
    }

    try {
        const parsedJson = JSON.parse(getRawJsonSource());
        renderJsonTree(parsedJson);
    } catch (error) {
        console.error('JSON - Visualizer failed:', error);
    }
})();