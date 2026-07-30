document.addEventListener("DOMContentLoaded", () => {
  
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  if (typeof gsap !== "undefined") {
    
    if (typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }

    gsap.fromTo(
      ".header",
      { y: -20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", clearProps: "transform,opacity" }
    );

    if (document.querySelector(".hero")) {
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .fromTo(".hero-badge-wrapper", { y: -15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, clearProps: "all" })
        .fromTo(".hero-title", { y: 25, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, clearProps: "all" }, "-=0.3")
        .fromTo(".hero-description", { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, clearProps: "all" }, "-=0.4")
        .fromTo(".hero-btn", { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.1, clearProps: "all" }, "-=0.4")
        .fromTo(".hero-highlights .highlight-pill", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.08, clearProps: "all" }, "-=0.3")
        .fromTo(".hero-image-wrapper", { scale: 0.95, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, clearProps: "all" }, "-=0.6");
    }

    const animateSection = (triggerSelector, targetSelector, fromVars, toVars) => {
      if (document.querySelector(triggerSelector)) {
        if (typeof ScrollTrigger !== "undefined") {
          gsap.fromTo(
            targetSelector,
            fromVars,
            Object.assign({}, toVars, {
              scrollTrigger: {
                trigger: triggerSelector,
                start: "top 92%",
                once: true
              },
              clearProps: "transform,opacity"
            })
          );
        } else {
          gsap.fromTo(targetSelector, fromVars, Object.assign({}, toVars, { clearProps: "transform,opacity" }));
        }
      }
    };

    animateSection(
      ".categories-grid",
      ".categories-grid .category-card",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power2.out" }
    );

    animateSection(
      ".brands-grid",
      ".brand-card",
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power2.out" }
    );

    animateSection(
      ".section-featured .products-grid",
      ".section-featured .product-item-card",
      { y: 25, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: "power2.out" }
    );

    animateSection(
      ".section-promo-banner",
      ".promo-card",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }
    );

    animateSection(
      ".trust-grid",
      ".trust-item",
      { y: 25, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.1, ease: "power2.out" }
    );

    animateSection(
      ".testimonials-grid",
      ".testimonial-card",
      { y: 25, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power2.out" }
    );

    animateSection(
      ".faq-accordion",
      ".faq-item",
      { y: 15, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: "power2.out" }
    );

    animateSection(
      ".section-newsletter",
      ".newsletter-container",
      { scale: 0.96, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.7, ease: "power3.out" }
    );

    if (document.querySelector(".catalog-layout")) {
      gsap.fromTo(".catalog-filters", { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: "power3.out", clearProps: "all" });
      gsap.fromTo(".catalog-layout .product-item-card", { y: 25, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: "power2.out", delay: 0.1, clearProps: "all" });
    }

    if (document.querySelector(".detail-container")) {
      const detailsTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      detailsTl
        .fromTo(".detail-breadcrumb", { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, clearProps: "all" })
        .fromTo(".product-gallery-column", { x: -25, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, clearProps: "all" }, "-=0.2")
        .fromTo(".product-info-column", { x: 25, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, clearProps: "all" }, "-=0.7");
    }

    if (document.querySelector(".cart-page-container")) {
      gsap.fromTo(".cart-page-title", { y: -15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, clearProps: "all" });
      gsap.fromTo(".cart-layout", { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.1, clearProps: "all" });
    }

    if (document.querySelector(".checkout-page-container")) {
      gsap.fromTo(".checkout-page-title", { y: -15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, clearProps: "all" });
      gsap.fromTo(".checkout-layout", { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.1, clearProps: "all" });
    }

    if (document.querySelector(".success-card")) {
      const successTl = gsap.timeline({ defaults: { ease: "back.out(1.5)" } });
      successTl
        .fromTo(".success-card", { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, clearProps: "all" })
        .fromTo(".success-icon-wrapper", { scale: 0 }, { scale: 1, duration: 0.4, clearProps: "all" }, "-=0.2")
        .fromTo(".success-title", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "power3.out", clearProps: "all" }, "-=0.1")
        .fromTo(".receipt-table", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out", clearProps: "all" }, "-=0.1");
    }

    if (document.querySelector(".profile-page-container")) {
      gsap.fromTo(".profile-sidebar", { x: -25, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power3.out", clearProps: "all" });
      gsap.fromTo(".profile-content-area", { x: 25, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, delay: 0.1, ease: "power3.out", clearProps: "all" });
    }
  }

  setTimeout(() => {
    document.querySelectorAll(".hero-btn, .category-card, .brand-card, .product-item-card, .promo-card, .trust-item, .testimonial-card, .faq-item").forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.opacity === "0" || el.style.opacity === "0") {
        el.style.opacity = "1";
        el.style.transform = "none";
      }
    });
  }, 800);
});