document.addEventListener("DOMContentLoaded", () => {
    // URL do Web App do Google Apps Script (vamos preencher na Task 5)
    const GOOGLE_SCRIPT_URL = "";

    // =========================================================================
    // 1. Menu Mobile
    // =========================================================================
    const navToggle = document.getElementById("nav-toggle");
    const navMenu = document.getElementById("nav-menu");

    if (navToggle && navMenu) {
        navToggle.addEventListener("click", () => {
            const isOpen = navMenu.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });

        navMenu.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                navMenu.classList.remove("is-open");
                navToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // =========================================================================
    // 2. Acordeão do FAQ
    // =========================================================================
    const faqButtons = document.querySelectorAll(".faq-question");

    faqButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const isExpanded = button.getAttribute("aria-expanded") === "true";
            const answer = button.nextElementSibling;

            button.setAttribute("aria-expanded", String(!isExpanded));
            if (answer) {
                answer.hidden = isExpanded;
            }
        });
    });

    // =========================================================================
    // 3. Máscara de Telefone (BR automática para +55, livre para outros DDIs)
    // =========================================================================
    const ddiSelect = document.getElementById("ddi");
    const telefoneInput = document.getElementById("telefone");

    function formatPhone() {
        if (!telefoneInput) return;
        const isBrazil = !ddiSelect || ddiSelect.value === "+55";

        if (isBrazil) {
            let digits = telefoneInput.value.replace(/\D/g, "").slice(0, 11);
            if (digits.length > 10) {
                digits = digits.replace(/^(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
            } else if (digits.length > 6) {
                digits = digits.replace(/^(\d{2})(\d{4})(\d{1,4})/, "($1) $2-$3");
            } else if (digits.length > 2) {
                digits = digits.replace(/^(\d{2})(\d{1,4})/, "($1) $2");
            }
            telefoneInput.value = digits;
        } else {
            telefoneInput.value = telefoneInput.value.replace(/[^\d\s()+-]/g, "").slice(0, 20);
        }
    }

    if (telefoneInput) {
        telefoneInput.addEventListener("input", formatPhone);
    }
    if (ddiSelect) {
        ddiSelect.addEventListener("change", formatPhone);
    }

    // =========================================================================
    // 3.1 Máscara de Moeda (R$) para Patrimônio e Renda Mensal
    // =========================================================================
    const brlFormatter = new Intl.NumberFormat("pt-BR");
    const currencyInputs = [
        document.getElementById("patrimonio"),
        document.getElementById("renda_mensal"),
    ];

    currencyInputs.forEach((input) => {
        if (!input) return;
        input.addEventListener("input", (event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 12);
            if (!digits) {
                event.target.value = "";
                return;
            }
            const amount = Number(digits);
            event.target.value = `R$ ${brlFormatter.format(amount)}`;
        });
    });

    // =========================================================================
    // 4. Validação e Envio do Formulário
    const form = document.getElementById("lead-form");
    const submitBtn = document.getElementById("submit-btn");
    const formStatus = document.getElementById("form-status");

    function setStatus(message, type) {
        formStatus.textContent = message;
        formStatus.className = "form-status";
        if (type) {
            formStatus.classList.add(`form-status--${type}`);
        }
    }

    if (form) {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            // Anti-spam (honeypot): se preenchido, ignora silenciosamente
            if (form.website && form.website.value.trim() !== "") {
                form.reset();
                setStatus("Solicitação recebida! Em breve entraremos em contato.", "success");
                return;
            }

            const nome = form.nome.value.trim();
            const ddi = form.ddi ? form.ddi.value.trim() : "";
            const telefone = form.telefone.value.trim();
            const email = form.email.value.trim();
            const lgpd = form.lgpd.checked;
            const minDigits = ddi === "+55" ? 10 : 8;

            if (!nome || telefone.replace(/\D/g, "").length < minDigits || !email.includes("@")) {
                setStatus("Por favor, preencha nome, telefone e um e-mail válido.", "error");
                return;
            }

            if (!lgpd) {
                setStatus("Você precisa concordar com a Política de Privacidade.", "error");
                return;
            }

            // Modo de teste enquanto o Google Apps Script ainda não foi conectado
            if (!GOOGLE_SCRIPT_URL) {
                setStatus("Formulário validado! (Conecte o Google Sheets na Task 5 para salvar).", "success");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Enviando...";
            setStatus("Enviando seus dados...", "");

            try {
                const payload = new FormData(form);
                payload.delete("website");
                payload.set("telefone", ddi ? `${ddi} ${telefone}` : telefone);

                await fetch(GOOGLE_SCRIPT_URL, {
                    method: "POST",
                    body: payload,
                    mode: "no-cors",
                });

                form.reset();
                setStatus("Solicitação enviada com sucesso! Entrarei em contato em breve.", "success");
            } catch (error) {
                setStatus("Não foi possível enviar agora. Tente novamente em instantes.", "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = "Solicitar agendamento";
            }
        });
    }
    // =========================================================================
    // 5. Animação suave ao rolar a página (Scroll Reveal)
    // =========================================================================
    const revealElements = document.querySelectorAll(
        ".section__header, .card, .compare-table, .step-card, .faq-item, .about__media, .about__content, .varos-stat"
    );
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12 }
        );

        revealElements.forEach((el) => {
            el.classList.add("reveal");
            observer.observe(el);
        });
    }

    // =========================================================================
    // 6. Modal de Agendamento (<dialog>)
    // =========================================================================
    const openModalButtons = document.querySelectorAll("[data-open-modal]");

    openModalButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const modal = document.getElementById(button.dataset.openModal);
            if (modal) {
                modal.showModal();
            }
        });
    });

    const modals = document.querySelectorAll("dialog.modal");

    modals.forEach((modal) => {
        const closeBtn = modal.querySelector("[data-close-modal]");
        if (closeBtn) {
            closeBtn.addEventListener("click", () => modal.close());
        }

        // Fecha ao clicar fora do card (no backdrop)
        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                modal.close();
            }
        });
    });

    // =========================================================================
    // 7. Animação de Contagem (Count-Up nos números da seção Varos)
    // =========================================================================
    const counters = document.querySelectorAll("[data-count-to]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (counters.length > 0 && !prefersReducedMotion && "IntersectionObserver" in window) {
        const animateCounter = (el) => {
            const target = Number(el.dataset.countTo);
            const prefix = el.dataset.prefix || "";
            const suffix = el.dataset.suffix || "";
            const duration = 2000;
            const start = performance.now();

            const tick = (now) => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3); // ease-out suave
                const current = Math.round(eased * target);
                el.textContent = `${prefix}${current}${suffix}`;

                if (progress < 1) {
                    requestAnimationFrame(tick);
                }
            };

            requestAnimationFrame(tick);
        };

        const counterObserver = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.4 }
        );

        counters.forEach((counter) => counterObserver.observe(counter));
    }
    // =========================================================================
    // Botão Flutuante (FAB): aparece fora do Hero e fora da seção #agendar
    // =========================================================================
    const fabCta = document.getElementById("fab-cta");
    const heroSection = document.getElementById("inicio");
    const ctaSection = document.getElementById("agendar");

    if (fabCta && heroSection && "IntersectionObserver" in window) {
        let heroVisible = true;
        let ctaVisible = false;

        const updateFab = () => {
            fabCta.classList.toggle("is-visible", !heroVisible && !ctaVisible);
        };

        const fabObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.target === heroSection) heroVisible = entry.isIntersecting;
                    if (entry.target === ctaSection) ctaVisible = entry.isIntersecting;
                });
                updateFab();
            },
            { threshold: 0.15 }
        );

        fabObserver.observe(heroSection);
        if (ctaSection) fabObserver.observe(ctaSection);
    }
    // Efeito glass na navbar ao rolar a página
    const navbar = document.querySelector(".navbar");
    if (navbar) {
        const toggleNavbarGlass = () => {
            navbar.classList.toggle("is-scrolled", window.scrollY > 20);
        };
        window.addEventListener("scroll", toggleNavbarGlass, { passive: true });
        toggleNavbarGlass();
    }
});