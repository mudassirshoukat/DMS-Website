// Navigation, the blue band, the scanner's motion controls and the demo form. No dependencies.
(() => {
  // The app's address for this deployment (portal-config.js). The Sign in links open its
  // /login. Without an address, or with anything that is not a web address, they stay as they are.
  const portal =
    typeof window.DOXYLE_PORTAL_URL === 'string'
      ? window.DOXYLE_PORTAL_URL.trim().replace(/\/+$/, '').replace(/\/login$/i, '')
      : '';
  if (/^https?:\/\/[^\s"'<>]+$/i.test(portal)) {
    document.querySelectorAll('[data-portal-link]').forEach((link) => {
      link.href = `${portal}/login`;
    });
  }

  const OPEN_DELAY = 90;
  const CLOSE_DELAY = 220;
  const items = [...document.querySelectorAll('.has-menu')];

  const closeAll = (except) => {
    items.forEach((item) => {
      if (item === except) return;
      item.classList.remove('is-open');
      item.dataset.pinned = '';
      item.querySelector('.nav-top').setAttribute('aria-expanded', 'false');
    });
  };

  const openItem = (item) => {
    closeAll(item);
    item.classList.add('is-open');
    item.querySelector('.nav-top').setAttribute('aria-expanded', 'true');
  };

  const closeItem = (item) => {
    item.classList.remove('is-open');
    item.dataset.pinned = '';
    item.querySelector('.nav-top').setAttribute('aria-expanded', 'false');
  };

  items.forEach((item) => {
    const button = item.querySelector('.nav-top');
    const links = () => [...item.querySelectorAll('.menu a')];
    let timer;

    // Hover opens after a short wait and closes after a longer one, so a diagonal move does not lose the menu.
    item.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(() => openItem(item), OPEN_DELAY);
    });
    item.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(timer);
      if (item.dataset.pinned === 'true') return;
      timer = setTimeout(() => closeItem(item), CLOSE_DELAY);
    });

    // A click pins an open menu, or closes a pinned one.
    button.addEventListener('click', () => {
      clearTimeout(timer);
      const isOpen = item.classList.contains('is-open');
      if (isOpen && item.dataset.pinned === 'true') {
        closeItem(item);
      } else {
        openItem(item);
        item.dataset.pinned = 'true';
      }
    });

    button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        openItem(item);
        item.dataset.pinned = 'true';
        links()[0]?.focus();
      }
    });

    item.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && item.classList.contains('is-open')) {
        event.stopPropagation();
        closeItem(item);
        button.focus();
        return;
      }
      if (!event.target.closest('.menu')) return;
      const list = links();
      const at = list.indexOf(event.target);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        list[(at + 1) % list.length].focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (at === 0) button.focus();
        else list[at - 1].focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        list[0].focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        list[list.length - 1].focus();
      }
    });

    // Moving the focus out of the menu closes it.
    item.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !item.contains(event.relatedTarget)) closeItem(item);
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.has-menu')) closeAll();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAll();
  });

  // ---------- The drawer ----------
  const drawer = document.getElementById('drawer');
  const scrim = document.querySelector('.drawer-scrim');
  const toggle = document.querySelector('.drawer-toggle');
  const closeButton = document.querySelector('.drawer-close');
  const background = () => [document.querySelector('.site-head'), document.getElementById('main'), document.querySelector('.site-foot')];

  const focusable = () => [...drawer.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null);

  function openDrawer() {
    drawer.hidden = false;
    scrim.hidden = false;
    document.body.classList.add('drawer-open');
    toggle.setAttribute('aria-expanded', 'true');
    background().forEach((el) => el && el.setAttribute('inert', ''));
    // A frame later, so the slide starts from its closed place.
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      closeButton.focus();
    });
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    scrim.hidden = true;
    document.body.classList.remove('drawer-open');
    toggle.setAttribute('aria-expanded', 'false');
    background().forEach((el) => el && el.removeAttribute('inert'));
    const done = () => {
      drawer.hidden = true;
    };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) done();
    else setTimeout(done, 260);
    toggle.focus();
  }

  toggle?.addEventListener('click', openDrawer);
  closeButton?.addEventListener('click', closeDrawer);
  scrim?.addEventListener('click', closeDrawer);

  drawer?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeDrawer();
      return;
    }
    if (event.key !== 'Tab') return;
    const list = focusable();
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  drawer?.querySelectorAll('.drawer-group > .drawer-top').forEach((button) => {
    button.addEventListener('click', () => {
      const sub = document.getElementById(button.getAttribute('aria-controls'));
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      sub.hidden = open;
    });
  });

  // A link inside the drawer may lead to a section of this same page.
  drawer?.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeDrawer();
  });

  matchMedia('(min-width: 992px)').addEventListener('change', (event) => {
    if (event.matches && drawer && !drawer.hidden) closeDrawer();
  });

  // ---------- The blue band: stuck state and the current section ----------
  const band = document.querySelector('.band');
  const sentinel = document.querySelector('.band-sentinel');
  if (band && sentinel && 'IntersectionObserver' in window) {
    const stuck = new IntersectionObserver(([entry]) => {
      band.classList.toggle('is-stuck', !entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    stuck.observe(sentinel);

    const pageLinks = [...band.querySelectorAll('.band-links a')].filter((a) => a.pathname === location.pathname && a.hash);
    const sections = pageLinks.map((a) => document.querySelector(a.hash)).filter(Boolean);
    if (sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            pageLinks.forEach((a) => {
              if (a.hash === `#${entry.target.id}`) a.setAttribute('aria-current', 'true');
              else a.removeAttribute('aria-current');
            });
          });
        },
        { rootMargin: '-30% 0px -60% 0px' }
      );
      sections.forEach((section) => spy.observe(section));
    }
  }

  // ---------- The band on narrow screens: fade the edge with more behind it, and a button to reach it ----------
  const bandLinks = band && band.querySelector('.band-links');
  const bandMore = band && band.querySelector('.band-more');
  if (bandLinks) {
    const updateBand = () => {
      const max = bandLinks.scrollWidth - bandLinks.clientWidth;
      band.classList.toggle('can-left', bandLinks.scrollLeft > 4);
      band.classList.toggle('can-right', max > 4 && bandLinks.scrollLeft < max - 4);
    };
    bandLinks.addEventListener('scroll', updateBand, { passive: true });
    window.addEventListener('resize', updateBand);
    updateBand();
    bandMore?.addEventListener('click', () => {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      bandLinks.scrollBy({ left: bandLinks.clientWidth * 0.7, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  // ---------- The scanner: pauses off screen, on request and for reduced motion ----------
  const scanner = document.querySelector('[data-scanner]');
  if (scanner) {
    const button = scanner.querySelector('[data-scanner-toggle]');
    const label = scanner.querySelector('[data-scanner-label]');
    let userPaused = false;
    let offScreen = false;
    let hidden = document.hidden;
    const apply = () => scanner.classList.toggle('is-paused', userPaused || offScreen || hidden);

    button.addEventListener('click', () => {
      userPaused = !userPaused;
      button.setAttribute('aria-pressed', String(userPaused));
      label.textContent = userPaused ? 'Play animation' : 'Pause animation';
      apply();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        offScreen = !entry.isIntersecting;
        apply();
      }).observe(scanner);
    }

    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden;
      apply();
    });
    apply();
  }

  // ---------- The demo form ----------
  const form = document.querySelector('[data-demo-form]');
  if (form) {
    // With JavaScript the page checks the fields itself; without it the browser's own checks stay on.
    form.noValidate = true;
    const status = form.querySelector('[data-form-status]');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const rules = {
      name: (v) => (v.length < 2 ? 'Enter your name.' : ''),
      // Also refuses two dots in a row, a dot at the end and letters outside a to z.
      email: (v) => (!v ? 'Enter your work email.' : emailPattern.test(v) && !/\.\.|\.$|[^\x21-\x7e]/.test(v) ? '' : 'Enter an email address like name@company.com.'),
      company: (v) => (!v ? 'Enter your company name.' : ''),
      message: (v) => (v.length < 10 ? 'Tell us a little about your documents, in a sentence or two.' : '')
    };

    const check = (field) => {
      const error = rules[field.name](field.value.trim());
      const slot = document.getElementById(`${field.id}-error`);
      slot.textContent = error;
      if (error) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
      return !error;
    };

    const fields = Object.keys(rules).map((name) => form.elements[name]);
    let tried = false;

    fields.forEach((field) => {
      field.addEventListener('blur', () => {
        if (tried || field.value.trim()) check(field);
      });
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') check(field);
      });
    });

    const send = form.querySelector('[data-send]');
    const contact = form.dataset.contact;
    // The live site address (site.config.json siteUrl). Once set, it is sent as _url, which FormSubmit
    // shows as the form's page in each email (browsers only send the bare domain as the Referer).
    const site = form.dataset.site || '';
    let sending = false;

    // Shows the note under the button: a bold first line, then the details, built as text (never as HTML).
    const say = (ok, title, text, withEmail) => {
      status.replaceChildren();
      const strong = document.createElement('strong');
      strong.textContent = title;
      status.append(strong, text);
      if (withEmail) {
        const link = document.createElement('a');
        link.href = `mailto:${contact}`;
        link.textContent = contact;
        status.append(link, '.');
      }
      status.classList.toggle('is-error', !ok);
      status.hidden = false;
      status.focus();
    };

    // The request is emailed to the team straight from the page through FormSubmit (formsubmit.co),
    // a free form-to-email service, so the site needs no server code. FormSubmit needs a one-time
    // "Activate form" click in the inbox at go-live. "Thanks" shows only when FormSubmit confirms.
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sending) return;
      tried = true;
      status.hidden = true;
      const results = fields.map(check);
      const firstBad = fields[results.indexOf(false)];
      if (firstBad) {
        firstBad.focus();
        return;
      }
      // Offline, the request cannot leave this device, so it is surely not sent.
      if (navigator.onLine === false) {
        say(false, 'Your request was not sent.', 'This device seems to be offline. Check your internet connection and try again, or write to us at ', true);
        return;
      }
      sending = true;
      send.disabled = true;
      // While it sends, the button reads "Sending" with a turning ring (page-request-a-demo.css) and keeps its width.
      send.style.minWidth = `${send.offsetWidth}px`;
      send.setAttribute('aria-busy', 'true');
      const label = send.firstChild;
      const labelText = label.nodeValue;
      label.nodeValue = 'Sending';
      const started = Date.now();
      say(true, 'Sending your request.', ' This can take a minute or two. Please keep this page open.');
      const value = (name) => form.elements[name].value.trim();
      const email = value('email');
      // Sent as plain form fields (the browser labels them application/x-www-form-urlencoded) with only an
      // Accept header. That keeps it a simple request, so the browser skips the extra permission check
      // (the CORS preflight) it makes before a JSON post. That check alone took 13 to 42 seconds on 17 Nov 2026.
      const body = new URLSearchParams({
        name: value('name'),
        email,
        company: value('company'),
        message: value('message'),
        _subject: `Doxyle demo request: ${value('name')} (${value('company')})`,
        _replyto: email,
        _template: 'table',
        _captcha: 'false',
        _honey: form.elements._honey.value
      });
      if (site) body.set('_url', site);
      const controller = new AbortController();
      // FormSubmit can take more than half a minute to answer (34 seconds measured on 12 Nov 2026), so the
      // page waits up to 90 seconds (Cloudflare, in front of FormSubmit, usually stops waiting at 100 seconds).
      const timer = setTimeout(() => controller.abort(), 90000);
      // After 20 seconds the first line says it is still sending. Only the text changes, so the focus stays put.
      const slow = setTimeout(() => {
        const title = status.querySelector('strong');
        if (title) title.textContent = 'Still sending your request.';
      }, 20000);
      // "sent" and "failed" come only from FormSubmit's own answer. No answer in time, a dropped connection
      // or an answer the page cannot read stays "unknown": FormSubmit may still deliver the email.
      let outcome = 'unknown';
      try {
        const response = await fetch(`https://formsubmit.co/ajax/${contact}`, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body,
          // The browser's normal Referer header stays on: FormSubmit refuses requests without it.
          signal: controller.signal
        });
        const answer = await response.json().catch(() => null);
        const success = answer && answer.success != null ? String(answer.success) : '';
        // FormSubmit answers {"success": "true"}. Its "false" (for example "needs activation") or a refusal (4xx) is not sent.
        if (response.ok && success === 'true') outcome = 'sent';
        else if (success !== 'true' && (success || (response.status >= 400 && response.status < 500))) outcome = 'failed';
        // FormSubmit's own reason (for example "This form needs Activation") for whoever checks the console.
        if (outcome !== 'sent' && answer && answer.message) console.info(`FormSubmit: ${answer.message}`);
      } catch {
        outcome = 'unknown';
      } finally {
        clearTimeout(timer);
        clearTimeout(slow);
      }
      // FormSubmit takes seconds to accept a request. No usable answer within 5 seconds means the service
      // itself is down (error 521 on 7 Dec 2026), so the request did not go through.
      const took = Date.now() - started;
      const down = outcome === 'unknown' && took < 5000;
      // A very quick answer still shows the ring for a moment, so the button never just flickers.
      if (took < 800) await new Promise((done) => setTimeout(done, 800 - took));
      sending = false;
      label.nodeValue = labelText;
      send.style.minWidth = '';
      send.disabled = false;
      send.removeAttribute('aria-busy');
      if (outcome === 'sent') {
        form.reset();
        tried = false;
        say(true, 'Thanks, your request was sent.', `The Doxyle team will write back to ${email}.`);
      } else if (outcome === 'failed' || down) {
        say(false, 'Your request was not sent.', 'Our form is not working right now. What you typed is still here. Please try again later, or write to us at ', true);
      } else {
        // The blue note, not the red one: the request may well have arrived (it did on 17 Nov 2026).
        // The fields stay filled in, so the visitor can copy them into an email.
        say(true, 'This is taking too long.', 'Your request may have reached us, but we did not get an answer. To be sure, please write to us at ', true);
      }
    });
  }
})();
