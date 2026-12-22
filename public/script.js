/**
 * LPO Performance — script.js v2
 * Depende de config.js (carregado antes deste arquivo)
 */

/* ══════════════════════════════════════════
   Helpers
══════════════════════════════════════════ */
function buildWhatsAppUrl(msg) {
    const num = CONFIG.whatsappNumber.replace(/\D/g, '');
    return `https://wa.me/${num}?text=${encodeURIComponent(msg || CONFIG.whatsappMessage)}`;
}

function linkWhatsApp(el, service) {
    if (!el) return;
    const msg = service
        ? `Olá! Conheci seu site e gostaria de saber mais sobre ${service}.`
        : CONFIG.whatsappMessage;
    el.href   = buildWhatsAppUrl(msg);
    el.target = '_blank';
    el.rel    = 'noopener noreferrer';
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function setImg(id, src, alt) {
    const el = document.getElementById(id);
    if (el && src) { el.src = src; if (alt) el.alt = alt; }
}

/* ══════════════════════════════════════════
   Aplicar CONFIG na página
══════════════════════════════════════════ */
function applyConfig() {

    /* ── Logo / nome ───────────────────────── */
    const displayName = CONFIG.name && !CONFIG.name.startsWith('[')
        ? CONFIG.name.toUpperCase()
        : 'MICHEL BRITO';

    document.querySelectorAll('.logo-name').forEach(el => el.textContent = displayName);
    setText('footerBrandName', CONFIG.name && !CONFIG.name.startsWith('[') ? CONFIG.name : 'Michel Brito');

    /* ── Sobre ─────────────────────────────── */
    setText('aboutDegree', CONFIG.degree);
    setText('aboutCref', 'CREF: ' + CONFIG.cref);
    setText('aboutExperience', CONFIG.experienceYears + ' anos em treinamento de força e LPO');

    const specList = document.getElementById('aboutSpecializations');
    if (specList) {
        specList.innerHTML = CONFIG.specializations.map(s => `<li>${s}</li>`).join('');
    }

    /* ── Contato ───────────────────────────── */
    setText('contactPhone',    formatPhone(CONFIG.whatsappNumber));
    setText('contactInstagram', CONFIG.instagramHandle);
    setText('contactEmail',    CONFIG.email);
    setText('contactLocation', CONFIG.location);
    setText('contactSchedule', CONFIG.schedule);

    /* ── Footer ────────────────────────────── */
    setText('footerCref',     'CREF: ' + CONFIG.cref);
    setText('footerLocation', CONFIG.location);
    setText('footerDescription',
        `Treinamento personalizado e Levantamento de Peso Olímpico com foco em técnica, força e desenvolvimento atlético.${CONFIG.cref && !CONFIG.cref.startsWith('[') ? ' CREF: ' + CONFIG.cref : ''}`
    );

    /* ── Imagens ───────────────────────────── */
    // Hero: fundo + foto portrait
    const heroBg = document.getElementById('heroBg');
    if (heroBg && CONFIG.images.hero) {
        heroBg.style.backgroundImage = `url('${CONFIG.images.hero}')`;
    }
    setImg('heroPhoto',             CONFIG.images.heroPortrait   || CONFIG.images.about,            'Profissional de Educação Física');
    setImg('aboutImage',            CONFIG.images.about,                                             'Profissional de Educação Física');
    setImg('imgPersonalTraining',   CONFIG.images.personalTraining,                                  'Personal Training');
    setImg('imgLpoTraining',        CONFIG.images.lpoTraining,                                       'Levantamento de Peso Olímpico');
    setImg('imgStrengthConditioning', CONFIG.images.strengthConditioning,                            'Strength & Conditioning');
    setImg('imgSnatch',             CONFIG.images.snatch,                                            'Arranco — Snatch');
    setImg('imgCleanJerk',          CONFIG.images.cleanJerk,                                         'Arremesso — Clean & Jerk');

    /* ── Galeria ───────────────────────────── */
    buildGallery();

    /* ── Depoimentos ───────────────────────── */
    buildTestimonials();

    /* ── WhatsApp buttons ──────────────────── */
    [
        { id: 'navCtaBtn',          service: null },
        { id: 'heroCtaBtn',         service: null },
        { id: 'lpoCtaBtn',          service: 'LPO' },
        { id: 'contactWhatsappBtn', service: null },
        { id: 'whatsappFloat',      service: null },
        { id: 'footerWhatsapp',     service: null },
    ].forEach(({ id, service }) => linkWhatsApp(document.getElementById(id), service));

    document.querySelectorAll('.service-cta').forEach(btn => {
        linkWhatsApp(btn, btn.getAttribute('data-service'));
    });

    /* ── Instagram ─────────────────────────── */
    const instaFooter = document.getElementById('footerInstagram');
    if (instaFooter) {
        instaFooter.href        = CONFIG.instagramUrl;
        instaFooter.textContent = CONFIG.instagramHandle;
        instaFooter.target      = '_blank';
        instaFooter.rel         = 'noopener noreferrer';
    }

    /* ── Email ─────────────────────────────── */
    const emailEl = document.getElementById('footerEmail');
    if (emailEl) {
        emailEl.href        = 'mailto:' + CONFIG.email;
        emailEl.textContent = CONFIG.email;
    }

    /* ── Ano ───────────────────────────────── */
    setText('currentYear', new Date().getFullYear());
}

function formatPhone(raw) {
    const d = raw.replace(/\D/g, '');
    // "5511999999999" → "+55 (11) 99999-9999"
    const m = d.match(/^(\d{2})(\d{2})(\d{4,5})(\d{4})$/);
    return m ? `+${m[1]} (${m[2]}) ${m[3]}-${m[4]}` : raw;
}

/* ══════════════════════════════════════════
   Galeria
══════════════════════════════════════════ */
function buildGallery() {
    const grid = document.getElementById('galleryGrid');
    if (!grid || !CONFIG.gallery || !CONFIG.gallery.length) return;

    grid.innerHTML = CONFIG.gallery.map(item => `
        <div class="gallery-item reveal">
            <img src="${item.src}"
                 alt="${item.alt}"
                 loading="lazy"
                 onerror="this.closest('.gallery-item').style.display='none'">
        </div>
    `).join('');
}

/* ══════════════════════════════════════════
   Depoimentos
══════════════════════════════════════════ */
function buildTestimonials() {
    const grid = document.getElementById('testimonialsGrid');
    if (!grid) return;

    const real = (CONFIG.testimonials || []).filter(t =>
        t.name && !t.name.startsWith('[') &&
        t.text && !t.text.startsWith('[')
    );

    if (!real.length) {
        grid.innerHTML = `
            <div class="testimonials-neutral reveal">
                <h3>Conheça a metodologia de treinamento</h3>
                <p>
                    Cada aluno evolui de forma individual, com programação personalizada,
                    acompanhamento profissional e foco em desenvolvimento técnico e físico.
                    <a href="#contato" style="color:var(--accent)">Entre em contato</a> e
                    saiba como o treinamento pode funcionar para você.
                </p>
            </div>`;
        return;
    }

    grid.innerHTML = real.map(t => `
        <div class="testimonial-card reveal">
            <div class="testimonial-quote">"</div>
            <p class="testimonial-text">${t.text}</p>
            <div class="testimonial-author">
                <div class="testimonial-avatar">
                    ${t.photo
                        ? `<img src="${t.photo}" alt="${t.name}" style="width:100%;height:100%;object-fit:cover">`
                        : '👤'}
                </div>
                <span class="testimonial-name">${t.name}</span>
            </div>
        </div>
    `).join('');
}

/* ══════════════════════════════════════════
   Navbar: scroll effect + active link
══════════════════════════════════════════ */
function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    const update = () => navbar.classList.toggle('scrolled', window.scrollY > 50);
    window.addEventListener('scroll', update, { passive: true });
    update();
}

function initActiveLinks() {
    const sections = document.querySelectorAll('section[id]');
    const links    = document.querySelectorAll('.nav-link');

    const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                links.forEach(l => l.classList.remove('active'));
                const a = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
                if (a) a.classList.add('active');
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(s => io.observe(s));
}

/* ══════════════════════════════════════════
   Mobile menu
══════════════════════════════════════════ */
function initMobileMenu() {
    const btn   = document.getElementById('hamburger');
    const links = document.getElementById('navLinks');
    if (!btn || !links) return;

    const close = () => {
        links.classList.remove('open');
        btn.classList.remove('open');
        document.body.style.overflow = '';
    };

    btn.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        btn.classList.toggle('open', open);
        document.body.style.overflow = open ? 'hidden' : '';
    });

    links.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
}

/* ══════════════════════════════════════════
   Scroll-reveal
══════════════════════════════════════════ */
function initReveal() {
    const targets = document.querySelectorAll(
        '.reveal, .service-card, .benefit-card, .movement-card, .testimonial-card'
    );

    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), i * 55);
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    targets.forEach(el => { el.classList.add('reveal'); io.observe(el); });
}

/* ══════════════════════════════════════════
   Formulário de contato → /api/contato
══════════════════════════════════════════ */
function initContactForm() {
    const form      = document.getElementById('contactForm');
    const submitBtn = document.getElementById('formSubmitBtn');
    const feedback  = document.getElementById('formFeedback');
    if (!form) return;

    const setFeedback = (msg, type) => {
        feedback.textContent = msg;
        feedback.className   = 'form-feedback' + (type ? ' ' + type : '');
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nome     = document.getElementById('formNome').value.trim();
        const telefone = document.getElementById('formTelefone').value.trim();

        if (!nome || !telefone) {
            setFeedback('Por favor, preencha nome e telefone.', 'error');
            return;
        }

        submitBtn.disabled    = true;
        submitBtn.textContent = 'ENVIANDO…';
        setFeedback('', '');

        const payload = {
            nome,
            telefone,
            email:    document.getElementById('formEmail').value.trim(),
            servico:  document.getElementById('formServico').value,
            mensagem: document.getElementById('formMensagem').value.trim(),
        };

        try {
            const res  = await fetch('/api/contato', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(payload),
            });
            const data = await res.json();

            if (data.ok) {
                setFeedback('✅ ' + data.mensagem, 'success');
                form.reset();
            } else {
                setFeedback('❌ ' + (data.erro || 'Erro ao enviar. Tente pelo WhatsApp.'), 'error');
            }
        } catch {
            setFeedback('❌ Sem conexão. Tente pelo WhatsApp.', 'error');
        } finally {
            submitBtn.disabled    = false;
            submitBtn.textContent = 'ENVIAR MENSAGEM';
        }
    });
}

/* ══════════════════════════════════════════
   Boot
══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
    applyConfig();
    initNavbar();
    initActiveLinks();
    initMobileMenu();
    initContactForm();
    initWodlithTabs();

    // Aguarda galeria/depoimentos serem injetados antes de observar
    requestAnimationFrame(() => requestAnimationFrame(initReveal));
});

/* ══════════════════════════════════════════
   WODLITH Tabs
══════════════════════════════════════════ */
function initWodlithTabs() {
    const tabs   = document.querySelectorAll('.wod-tab');
    const panels = document.querySelectorAll('.wod-panel');
    if (!tabs.length) return;

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-tab');
            tabs.forEach(t   => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            const panel = document.getElementById('panel-' + target);
            if (panel) {
                panel.classList.add('active');
                // re-trigger reveals in the newly shown panel
                panel.querySelectorAll('.wod-feature-card').forEach((el, i) => {
                    el.classList.remove('visible');
                    setTimeout(() => el.classList.add('visible'), i * 60);
                });
            }
        });
    });
}
