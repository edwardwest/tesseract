/* Inquiry modal for tesseract.city.
 *
 * Every "Inquire now" link on the site points at the Typeform below. When
 * ENDPOINT is set, this script opens a modal form instead and posts the answers
 * to a Google Apps Script web app, which appends a row to the inquiries Google
 * Sheet (see reference/inquiries-apps-script.gs). When ENDPOINT is empty, or
 * JavaScript fails, the links keep working as plain Typeform links.
 */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbz3tMpmjkaGqtlVN8q7GA9T-KnCJLNQ_Lgzz_y-AkKJHt8l__6hMHwsy8C346kIyk1DSA/exec';
  var TYPEFORM = 'https://form.typeform.com/to/fPFUU89i';
  var FONT = '"Helvetica Neue", HelveticaNeue, Helvetica, Arial, sans-serif';

  function endpoint() { return window.TESSERACT_INQUIRE_URL || ENDPOINT; }

  var overlay = null;
  var opener = null;

  function el(tag, attrs, css, text) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (css) n.style.cssText = css;
    if (text != null) n.textContent = text;
    return n;
  }

  function field(id, label, type, required, autocomplete) {
    var wrap = el('div', null, 'display:flex;flex-direction:column;gap:6px;');
    var lab = el('label', { for: id }, 'font-size:13px;font-weight:500;color:#000;', label + (required ? '' : ' (optional)'));
    var input;
    var base = 'width:100%;box-sizing:border-box;padding:12px 14px;font:400 16px/1.4 ' + FONT + ';color:#000;background:#fff;border:1px solid #a2a3a5;border-radius:4px;';
    if (type === 'textarea') {
      input = el('textarea', { id: id, name: id, rows: '4' }, base + 'resize:vertical;min-height:96px;');
    } else {
      input = el('input', { id: id, name: id, type: type }, base + 'height:48px;');
    }
    if (required) input.setAttribute('required', '');
    if (autocomplete) input.setAttribute('autocomplete', autocomplete);
    wrap.appendChild(lab);
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  function close() {
    if (!overlay) return;
    document.removeEventListener('keydown', onKey, true);
    overlay.parentNode.removeChild(overlay);
    overlay = null;
    document.documentElement.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  }

  function onKey(e) {
    if (!overlay) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var items = overlay.querySelectorAll('button, input, textarea, a[href]');
    var list = [];
    for (var i = 0; i < items.length; i++) if (items[i].offsetParent !== null && items[i].tabIndex !== -1) list.push(items[i]);
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(prefillNote) {
    if (overlay) return;
    opener = document.activeElement;

    overlay = el('div', null, 'position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,0.72);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:max(24px,6vh) 16px 24px;font-family:' + FONT + ';-webkit-font-smoothing:antialiased;');
    var card = el('div', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tq-title' }, 'position:relative;width:100%;max-width:480px;background:#fff;color:#000;border-radius:8px;padding:32px 28px 28px;box-sizing:border-box;');
    var x = el('button', { type: 'button', 'aria-label': 'Close' }, 'position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;font:400 26px/1 ' + FONT + ';color:#5c5e62;cursor:pointer;', '×');
    x.addEventListener('click', close);

    var title = el('h2', { id: 'tq-title' }, 'margin:0 40px 8px 0;font:500 26px/1.2 ' + FONT + ';color:#000;', 'Inquire now');
    var intro = el('p', null, 'margin:0 0 22px;font:400 15px/1.45 ' + FONT + ';color:#5c5e62;', 'Tell us how to reach you and what you have in mind. We will be in touch.');

    var form = el('form', { novalidate: '' }, 'display:flex;flex-direction:column;gap:16px;');
    var name = field('tq-name', 'Name', 'text', true, 'name');
    var email = field('tq-email', 'Email', 'email', true, 'email');
    var phone = field('tq-phone', 'Phone', 'tel', false, 'tel');
    var note = field('tq-note', 'Note', 'textarea', false);
    if (prefillNote) note.input.value = prefillNote;
    // Honeypot: hidden from people, tempting to bots.
    var trap = el('input', { type: 'text', name: 'company', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' }, 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0;');

    var status = el('p', { role: 'alert' }, 'margin:0;min-height:20px;font:400 14px/1.4 ' + FONT + ';color:#9a1c1c;');
    var submit = el('button', { type: 'submit' }, 'height:52px;border:3px solid #000;background:#000;color:#fff;border-radius:4px;font:500 14px/1 ' + FONT + ';cursor:pointer;', 'Send inquiry');

    [name, email, phone, note].forEach(function (f) { form.appendChild(f.wrap); });
    form.appendChild(trap);
    form.appendChild(status);
    form.appendChild(submit);

    function fail(message, withFallback) {
      status.textContent = message + ' ';
      if (withFallback) {
        var a = el('a', { href: TYPEFORM, 'data-tq-fallback': '' }, 'color:#9a1c1c;text-decoration:underline;', 'Use our inquiry form instead.');
        status.appendChild(a);
      }
      submit.disabled = false;
      submit.textContent = 'Send inquiry';
      submit.style.opacity = '1';
    }

    form.addEventListener('input', function () { if (!submit.disabled) status.textContent = ''; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {
        name: name.input.value.trim(),
        email: email.input.value.trim(),
        phone: phone.input.value.trim(),
        note: note.input.value.trim(),
        page: location.pathname
      };
      if (!data.name) { fail('Please enter your name.'); name.input.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { fail('Please enter a valid email address.'); email.input.focus(); return; }

      status.textContent = '';
      submit.disabled = true;
      submit.textContent = 'Sending…';
      submit.style.opacity = '0.6';

      function done() {
        card.removeChild(form);
        title.textContent = 'Thank you.';
        intro.textContent = 'We received your inquiry and will be in touch soon.';
        var ok = el('button', { type: 'button' }, 'margin-top:8px;height:52px;padding:0 40px;border:3px solid #000;background:#000;color:#fff;border-radius:4px;font:500 14px/1 ' + FONT + ';cursor:pointer;', 'Close');
        ok.addEventListener('click', close);
        card.appendChild(ok);
        ok.focus();
      }

      if (trap.value) { done(); return; }

      // text/plain keeps this a "simple" request, so the browser sends no preflight.
      fetch(endpoint(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) done();
          else fail('We could not save your inquiry.', true);
        })
        .catch(function () { fail('We could not send your inquiry.', true); });
    });

    card.appendChild(x);
    card.appendChild(title);
    card.appendChild(intro);
    card.appendChild(form);
    overlay.appendChild(card);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey, true);
    name.input.focus();
  }

  document.addEventListener('click', function (e) {
    if (!endpoint()) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href*="form.typeform.com/to/fPFUU89i"]') : null;
    if (!a || a.hasAttribute('data-tq-fallback')) return;
    e.preventDefault();
    var addr = document.getElementById('addr');
    var prefill = addr && addr.value.trim() && a.closest('#parcel') ? 'Parcel estimate for: ' + addr.value.trim() : '';
    open(prefill);
  }, true);
})();
