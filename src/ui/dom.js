/**
 * @fileoverview Safe declarative DOM builders (strictly zero innerHTML).
 */

/**
 * Create an HTML element with optional attributes/events and children.
 * @param {string} tag
 * @param {string | Record<string, any> | null} [attrs]
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (typeof attrs === 'string') {
    if (attrs) node.className = attrs;
  } else if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'className' || k === 'class') {
        node.className = String(v);
      } else if (k === 'text') {
        node.textContent = String(v);
      } else if (k === 'dataset' && typeof v === 'object') {
        for (const [dk, dv] of Object.entries(v)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (k === 'style' && typeof v === 'object') {
        Object.assign(node.style, v);
      } else if (k.startsWith('on') && typeof v === 'function') {
        const evt = k.slice(2).toLowerCase();
        node.addEventListener(evt, v, attrs.signal ? { signal: attrs.signal } : undefined);
      } else if (k === 'title') {
        const tip = String(v).trim();
        if (tip) node.setAttribute('data-tip', tip);
      } else if (k === 'signal') {
        // consumed above
      } else if (k === 'value') {
        node.setAttribute('value', String(v));
        if ('value' in node) node.value = String(v);
      } else if (k in node && typeof v === 'boolean') {
        node[k] = v;
      } else if (v === true) {
        node.setAttribute(k, '');
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(parent, list) {
  for (const ch of list) {
    if (ch === null || ch === undefined || ch === false) continue;
    if (Array.isArray(ch)) {
      appendChildren(parent, ch);
    } else if (ch instanceof globalThis.Node) {
      parent.appendChild(ch);
    } else {
      parent.appendChild(document.createTextNode(String(ch)));
    }
  }
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/**
 * Fine-grained keyed DOM list reconciliation.
 * Reuses matching direct children keyed by `data-key`, updates changed entries
 * in place, preserves untouched sibling identity/focus, and drops stale nodes.
 * @template T
 * @param {HTMLElement} container
 * @param {T[]} items
 * @param {(item: T) => string} getKey
 * @param {(item: T) => HTMLElement} createNode
 * @param {(node: HTMLElement, item: T) => HTMLElement | void} [updateNode]
 */
export function patchKeyedList(container, items, getKey, createNode, updateNode) {
  if (!container) return;
  const existing = new Map();
  for (const ch of Array.from(container.children || [])) {
    const k = ch.getAttribute?.('data-key');
    if (k) existing.set(k, ch);
    else container.removeChild(ch);
  }

  const desiredKeys = new Set();
  const targetNodes = items.map((item) => {
    const k = String(getKey(item));
    desiredKeys.add(k);
    let node = existing.get(k);
    if (node) {
      if (typeof updateNode === 'function') {
        const next = updateNode(node, item);
        if (next && next !== node) {
          container.insertBefore(next, node);
          container.removeChild(node);
          node = next;
        }
      }
    } else {
      node = createNode(item);
    }
    if (node && node.getAttribute?.('data-key') !== k) {
      node.setAttribute?.('data-key', k);
    }
    return node;
  });

  for (const [k, oldNode] of existing) {
    if (!desiredKeys.has(k) && oldNode.parentNode === container) {
      container.removeChild(oldNode);
    }
  }

  for (let i = 0; i < targetNodes.length; i++) {
    const node = targetNodes[i];
    if (!node) continue;
    const ref = container.children[i] || null;
    if (ref !== node) container.insertBefore(node, ref);
  }
}
