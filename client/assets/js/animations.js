document.addEventListener("DOMContentLoaded", () => {
  // GreenSock Animation Platform (GSAP) & ScrollTrigger Animations
  if (typeof gsap !== "undefined") {
    // Register ScrollTrigger plugin
    if (typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }

    // A. Header Navbar Load
    gsap.from(".header", {
      y: -25,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    });

    // B. Homepage Specific Animations
    if (document.querySelector(".hero")) {
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl.from(".hero-badge", { y: -20, opacity: 0, duration: 0.6 })
            .from(".hero-title", { y: 35, opacity: 0, duration: 0.8 }, "-=0.4")
            .from(".hero-description", { y: 20, opacity: 0, duration: 0.8 }, "-=0.6")
            .from(".hero-btn", { y: 20, opacity: 0, duration: 0.6, stagger: 0.15 }, "-=0.6")
            .from(".hero-image-wrapper", { x: 40, scale: 0.95, opacity: 0, duration: 1.0 }, "-=0.8");
    }

    if (document.querySelector(".brands-grid")) {
      gsap.from(".brand-card", {
        scrollTrigger: {
          trigger: ".brands-grid",
          start: "top 85%",
          toggleActions: "play none none none"
        },
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power2.out"
      });
    }

    if (document.querySelector(".spotlight-grid")) {
      gsap.from(".spotlight-card", {
        scrollTrigger: {
          trigger: ".spotlight-grid",
          start: "top 85%"
        },
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power3.out"
      });
    }

    if (document.querySelector(".section-featured .products-grid")) {
      gsap.from(".section-featured .product-item-card", {
        scrollTrigger: {
          trigger: ".section-featured .products-grid",
          start: "top 85%"
        },
        y: 40,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power2.out"
      });
    }

    if (document.querySelector(".trust-grid")) {
      gsap.from(".trust-item", {
        scrollTrigger: {
          trigger: ".trust-grid",
          start: "top 85%"
        },
        scale: 0.9,
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.15,
        ease: "back.out(1.5)"
      });
    }

    if (document.querySelector(".testimonials-grid")) {
      gsap.from(".testimonial-card", {
        scrollTrigger: {
          trigger: ".testimonials-grid",
          start: "top 85%"
        },
        y: 30,
        opacity: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: "power2.out"
      });
    }

    if (document.querySelector(".faq-accordion")) {
      gsap.from(".faq-item", {
        scrollTrigger: {
          trigger: ".faq-accordion",
          start: "top 85%"
        },
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out"
      });
    }

    if (document.querySelector(".section-newsletter")) {
      gsap.from(".newsletter-container", {
        scrollTrigger: {
          trigger: ".section-newsletter",
          start: "top 90%"
        },
        scale: 0.95,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out"
      });
    }

    // C. Catalog Page Animations
    if (document.querySelector(".catalog-layout")) {
      gsap.from(".catalog-filters", {
        x: -40,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out"
      });
      
      gsap.from(".catalog-layout .product-item-card", {
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power2.out",
        delay: 0.2
      });
    }

    // D. Product Details Page Animations
    if (document.querySelector(".detail-container")) {
      const detailsTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      detailsTl.from(".detail-breadcrumb", { y: -10, opacity: 0, duration: 0.5 })
               .from(".gallery-column", { x: -30, opacity: 0, duration: 0.8 }, "-=0.3")
               .from(".info-column", { x: 30, opacity: 0, duration: 0.8 }, "-=0.8")
               .from(".info-column > *", { y: 15, opacity: 0, duration: 0.5, stagger: 0.1 }, "-=0.6");
    }

    // E. Cart Page Animations
    if (document.querySelector(".cart-page-container")) {
      gsap.from(".cart-page-title", { y: -20, opacity: 0, duration: 0.6 });
      gsap.from(".cart-layout", { y: 20, opacity: 0, duration: 0.8, delay: 0.1 });
    }

    // F. Checkout Page Animations
    if (document.querySelector(".checkout-page-container")) {
      gsap.from(".checkout-page-title", { y: -20, opacity: 0, duration: 0.6 });
      gsap.from(".checkout-layout", { y: 20, opacity: 0, duration: 0.8, delay: 0.1 });
    }

    // G. Order Success Card Pop Animation
    if (document.querySelector(".success-card")) {
      const successTl = gsap.timeline({ defaults: { ease: "back.out(1.7)" } });
      successTl.from(".success-card", { scale: 0.8, opacity: 0, duration: 0.8 })
               .from(".success-icon-circle", { scale: 0, duration: 0.6 }, "-=0.4")
               .from(".success-card h1", { y: 20, opacity: 0, duration: 0.5, ease: "power3.out" }, "-=0.2")
               .from(".success-card p", { y: 15, opacity: 0, duration: 0.5, ease: "power3.out" }, "-=0.3")
               .from(".order-summary-box", { y: 20, opacity: 0, duration: 0.6, ease: "power3.out" }, "-=0.3")
               .from(".success-actions", { y: 15, opacity: 0, duration: 0.5, ease: "power3.out" }, "-=0.4");
    }
  }
});
