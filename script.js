const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const navbar = $('#navbar');
const navToggle = $('#navToggle');
const navLinks = $('#navLinks');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('is-scrolled', window.scrollY > 20);
});

navToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

$$('#navLinks a').forEach(link => link.addEventListener('click', () => {
  navLinks.classList.remove('is-open');
  navToggle.setAttribute('aria-expanded', 'false');
}));

const glow = $('.cursor-glow');
document.addEventListener('pointermove', event => {
  if (!glow) return;
  glow.style.left = `${event.clientX}px`;
  glow.style.top = `${event.clientY}px`;
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.14 });
$$('.reveal').forEach(el => revealObserver.observe(el));

const countObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = Number(el.dataset.count || 0);
    let current = 0;
    const duration = 1100;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min((now - start) / duration, 1);
      current = Math.floor(progress * target);
      el.textContent = current;
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
    countObserver.unobserve(el);
  });
}, { threshold: .5 });
$$('[data-count]').forEach(el => countObserver.observe(el));

const tabButtons = $$('.tab');
const panels = $$('.program-panel');
const searchInput = $('#programSearch');

tabButtons.forEach(button => {
  button.addEventListener('click', () => {
    tabButtons.forEach(btn => btn.classList.remove('is-active'));
    panels.forEach(panel => panel.classList.remove('is-active'));
    button.classList.add('is-active');
    $(`[data-panel="${button.dataset.tab}"]`).classList.add('is-active');
    searchInput.value = '';
    filterPrograms('');
  });
});

function filterPrograms(query) {
  const activePanel = $('.program-panel.is-active');
  const normalized = query.trim().toLowerCase();
  $$('.program-card, .residency-list button', activePanel).forEach(card => {
    const text = card.textContent.toLowerCase();
    card.style.display = text.includes(normalized) ? '' : 'none';
  });
}
searchInput.addEventListener('input', event => filterPrograms(event.target.value));

const programMap = {
  'Bakalavr': ['Davolash ishi', 'Stomatologiya', 'Iqtisodiyot', 'Psixologiya', 'Boshlangʻich taʼlim', 'Filologiya va tillarni oʻqitish'],
  'Magistratura': ['Oʻzbek tili va adabiyoti', 'Terapevtik stomatologiya', 'Neyroxirurgiya', 'Akusherlik va ginekologiya', 'Travmatologiya va ortopediya', 'Ortopedik stomatologiya', 'Bolalar jarrohlik stomatologiya', 'Bolalar terapevtik stomatologiya', 'Yuz-jagʻ xirurgiyasi'],
  'Klinik ordinatura': ['Otorinolaringologiya', 'Urologiya', 'Kardiologiya', 'Nevrologiya', 'Neyroxirurgiya', 'Pediatriya', 'Pulmonologiya', 'Terapiya', 'Akusherlik va ginekologiya', 'Xirurgiya', 'Onkologiya', 'Travmatologiya-ortopediya', 'Anestiziologiya-ortopediya', 'Bolalar nevrologiyasi', 'Bolalar jarrohligi', 'Radiologiya', 'Endokrinologiya', 'Yuqumli kasalliklar', 'Laboratoriya ishi', 'Yuz-jagʻ xirurgiyasi', 'Dermatovenerologiya', 'Diyetologiya', 'Intervension kardiologiya', 'Terapevtik stomatologiya', 'Ortopedik stomatologiya', 'Ortodontiya', 'Bolalar stomatologiyasi', 'Neonatologiya']
};

const levelSelect = $('#levelSelect');
const programSelect = $('#programSelect');
levelSelect.addEventListener('change', () => {
  const values = programMap[levelSelect.value] || [];
  programSelect.innerHTML = values.length
    ? '<option value="">Yoʻnalishni tanlang</option>' + values.map(value => `<option>${value}</option>`).join('')
    : '<option value="">Avval bosqichni tanlang</option>';
});

$$('.mode').forEach(mode => {
  mode.addEventListener('click', () => {
    $$('.mode').forEach(btn => btn.classList.remove('is-active'));
    mode.classList.add('is-active');
    const foreign = mode.dataset.mode === 'foreign';
    const formTypeInput = document.getElementById('formTypeInput');
    if (formTypeInput) formTypeInput.value = foreign ? 'Xorijiy' : 'Mahalliy';
    $$('.foreign-only').forEach(el => el.classList.toggle('is-hidden', !foreign));
    $$('.local-only').forEach(el => el.classList.toggle('is-hidden', foreign));
    $$('.foreign-only input, .foreign-only select').forEach(field => field.required = foreign);
    $$('.local-only select').forEach(field => field.required = !foreign);
  });
});

$('#applyForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const note = $('#formNote');
  const submitButton = form.querySelector('button[type="submit"]');

  if (!form.checkValidity()) {
    note.textContent = 'Iltimos, majburiy maydonlarni toʻldiring.';
    note.style.color = '#dc2626';
    return;
  }

  const payload = Object.fromEntries(new FormData(form).entries());
  payload.page = window.location.href;
  payload.submittedAt = new Date().toLocaleString('uz-UZ', { hour12: false });

  note.style.color = '#b45309';
  note.textContent = 'Ariza Telegramga yuborilmoqda...';
  submitButton.disabled = true;
  submitButton.textContent = 'Yuborilmoqda...';

  try {
    const response = await fetch('/.netlify/functions/send-telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) {
      throw new Error(result.error || 'Telegramga yuborishda xatolik yuz berdi.');
    }

    note.style.color = '#0e9b78';
    note.textContent = 'Ariza muvaffaqiyatli yuborildi. Tez orada siz bilan bogʻlanamiz.';
    form.reset();
    const formTypeInput = document.getElementById('formTypeInput');
    if (formTypeInput) formTypeInput.value = 'Mahalliy';
    programSelect.innerHTML = '<option value="">Avval bosqichni tanlang</option>';
    $$('.mode').forEach(btn => btn.classList.remove('is-active'));
    $('.mode[data-mode="local"]')?.classList.add('is-active');
    $$('.foreign-only').forEach(el => el.classList.add('is-hidden'));
    $$('.local-only').forEach(el => el.classList.remove('is-hidden'));
    $$('.foreign-only input, .foreign-only select').forEach(field => field.required = false);
    $$('.local-only select').forEach(field => field.required = true);
  } catch (error) {
    console.error(error);
    note.style.color = '#dc2626';
    note.textContent = 'Ariza yuborilmadi. Netlify environment sozlamalarini tekshiring yoki keyinroq urinib koʻring.';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Ariza qoldirish';
  }
});

$$('.residency-list button').forEach(button => {
  button.addEventListener('click', () => {
    document.location.hash = '#apply';
    levelSelect.value = 'Klinik ordinatura';
    levelSelect.dispatchEvent(new Event('change'));
    const name = button.childNodes[0].textContent.trim();
    programSelect.value = [...programSelect.options].find(option => option.textContent === name)?.value || '';
  });
});


// Premium motion: staggered reveal, magnetic buttons, parallax depth and card tilt.
document.documentElement.classList.add('motion-ready');

$$('.quick-card, .program-card, .campus-card, .news-card').forEach((card, index) => {
  card.style.setProperty('--i', index % 12);
});

$$('.reveal').forEach((el, index) => {
  el.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 70}ms`);
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  $$('.btn, .quick-card, .program-card, .campus-card, .news-card, .contact-mini a').forEach(el => {
    el.addEventListener('pointermove', event => {
      const rect = el.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
    });
  });

  $$('.program-card, .quick-card, .news-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const rotateY = ((event.clientX - rect.left) / rect.width - 0.5) * 5;
      const rotateX = ((event.clientY - rect.top) / rect.height - 0.5) * -5;
      card.style.transform = `translateY(-8px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    $$('.orb--one, .orb--two, .floating-card').forEach((el, index) => {
      const speed = index % 2 === 0 ? 0.06 : -0.045;
      el.style.translate = `0 ${y * speed}px`;
    });
  }, { passive: true });
}


// ===== Site loader =====
(function(){
  const loader = document.getElementById('siteLoader');
  if (!loader) return;

  const startedAt = Date.now();
  const minVisible = 1450;
  let hidden = false;

  function hideLoader(){
    if (hidden) return;
    hidden = true;
    const elapsed = Date.now() - startedAt;
    const wait = Math.max(0, minVisible - elapsed);

    window.setTimeout(() => {
      loader.classList.add('is-hidden');
      document.body.classList.remove('is-loading');
      window.setTimeout(() => {
        loader.setAttribute('hidden', 'hidden');
      }, 800);
    }, wait);
  }

  window.addEventListener('load', hideLoader, { once: true });
  window.setTimeout(hideLoader, 5200);
})();

// ===== Telegram form submit: Netlify Function integration =====
(function(){
  const applyForm =
    document.querySelector("#apply form") ||
    document.querySelector(".apply-form") ||
    document.querySelector("form");

  if (!applyForm) return;

  function getField(form, selectors) {
    for (const selector of selectors) {
      const el = form.querySelector(selector);
      if (el && String(el.value || "").trim()) return String(el.value).trim();
    }
    return "";
  }

  function showFormMessage(text, type) {
    let box = applyForm.querySelector(".form-alert");
    if (!box) {
      box = document.createElement("div");
      box.className = "form-alert";
      box.setAttribute("role", "status");
      applyForm.appendChild(box);
    }
    box.textContent = text;
    box.classList.remove("is-success", "is-error");
    box.classList.add(type === "success" ? "is-success" : "is-error");
  }

  function setButtonLoading(isLoading) {
    const btn = applyForm.querySelector("button[type='submit'], .btn[type='submit'], input[type='submit']");
    if (!btn) return;
    if (isLoading) {
      btn.dataset.originalText = btn.textContent || btn.value || "Yuborish";
      if ("value" in btn) btn.value = "Yuborilmoqda...";
      else btn.textContent = "Yuborilmoqda...";
      btn.disabled = true;
    } else {
      const old = btn.dataset.originalText || "Ariza yuborish";
      if ("value" in btn) btn.value = old;
      else btn.textContent = old;
      btn.disabled = false;
    }
  }

  applyForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    const formData = new FormData(applyForm);
    const data = Object.fromEntries(formData.entries());

    data.name = data.name || data.fullName || data.full_name || getField(applyForm, [
      "input[name='name']",
      "input[name='fullName']",
      "input[name='full_name']",
      "input[placeholder*='Ism']",
      "input[placeholder*='ism']"
    ]);

    data.phone = data.phone || data.tel || getField(applyForm, [
      "input[name='phone']",
      "input[name='tel']",
      "input[type='tel']",
      "input[placeholder*='Telefon']",
      "input[placeholder*='telefon']"
    ]);

    data.program = data.program || data.direction || data.yonalish || getField(applyForm, [
      "select[name='program']",
      "select[name='direction']",
      "select[name='yonalish']",
      "select"
    ]);

    data.message = data.message || data.comment || data.note || getField(applyForm, [
      "textarea[name='message']",
      "textarea[name='comment']",
      "textarea[name='note']",
      "textarea"
    ]);

    if (!data.name || !data.phone) {
      showFormMessage("Iltimos, ism va telefon raqamni kiriting.", "error");
      return;
    }

    setButtonLoading(true);
    showFormMessage("Ariza Telegramga yuborilmoqda...", "success");

    try {
      const response = await fetch("/.netlify/functions/send-telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const result = await response.json().catch(() => ({
        ok: false,
        message: "Serverdan noto'g'ri javob keldi."
      }));

      if (!response.ok || !result.ok) {
        const details = result.details ? " Sabab: " + result.details : "";
        showFormMessage((result.message || "Ariza yuborilmadi.") + details, "error");
        return;
      }

      showFormMessage("Rahmat! Arizangiz Telegramga yuborildi. Tez orada aloqaga chiqamiz.", "success");
      applyForm.reset();
    } catch (error) {
      showFormMessage("Ariza yuborilmadi. Internet, Netlify Function yoki deploy sozlamalarini tekshiring. Sabab: " + error.message, "error");
    } finally {
      setButtonLoading(false);
    }
  }, true);
})();
