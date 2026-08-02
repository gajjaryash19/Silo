document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.querySelector(".search-form-wrapper");
  const searchInput = document.querySelector(".search-input");
  const searchBtn = document.querySelector(".search-submit-btn");
  if (searchForm && searchInput && searchBtn) {
    searchBtn.addEventListener("click", (e) => {
      if (document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }
  const avatarBtn = document.getElementById("avatarBtn");
  const profileDropdown = document.getElementById("profileDropdown");
  if (avatarBtn && profileDropdown) {
    avatarBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      profileDropdown.classList.toggle("show");
    });
  }
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const drawerOverlay = document.getElementById("drawerOverlay");
  const drawerCloseBtn = document.getElementById("drawerCloseBtn");
  const openDrawer = () => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.add("open");
    if (drawerOverlay) drawerOverlay.classList.add("open");
    if (menuToggleBtn) menuToggleBtn.setAttribute("aria-expanded", "true");
    mobileDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const closeDrawer = () => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove("open");
    if (drawerOverlay) drawerOverlay.classList.remove("open");
    if (menuToggleBtn) menuToggleBtn.setAttribute("aria-expanded", "false");
    mobileDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  if (menuToggleBtn) {
    menuToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (mobileDrawer && mobileDrawer.classList.contains("open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });
  }
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeDrawer();
    });
  }
  if (drawerOverlay) {
    drawerOverlay.addEventListener("click", closeDrawer);
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      mobileDrawer &&
      mobileDrawer.classList.contains("open")
    ) {
      closeDrawer();
    }
  });
  if (mobileDrawer) {
    mobileDrawer.querySelectorAll(".drawer-link").forEach((link) => {
      link.addEventListener("click", () => {
        closeDrawer();
      });
    });
  }
  window.addEventListener("resize", () => {
    if (
      window.innerWidth > 992 &&
      mobileDrawer &&
      mobileDrawer.classList.contains("open")
    ) {
      closeDrawer();
    }
  });
  document.addEventListener("click", (e) => {
    if (profileDropdown && profileDropdown.classList.contains("show")) {
      if (!profileDropdown.contains(e.target) && e.target !== avatarBtn) {
        profileDropdown.classList.remove("show");
      }
    }
  });
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".wishlist-card-btn, .btn-wishlist-detail");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const productId = btn.getAttribute("data-product-id");
    if (!productId) return;
    const siteRootMeta = document.querySelector('meta[name="server-api-root"]');
    const csrfToken = document
      .querySelector('meta[name="csrf-token"]')
      ?.getAttribute("content");
    let apiPath = "";
    if (siteRootMeta) {
      apiPath = siteRootMeta.getAttribute("content") + "wishlist/index.php";
    } else {
      const isUserFolder = window.location.pathname.includes("/views/user/");
      apiPath = isUserFolder
        ? "../../../server/api/wishlist/index.php"
        : "../server/api/wishlist/index.php";
    }
    const formData = new FormData();
    formData.append("product_id", productId);
    formData.append("action", "toggle");
    if (csrfToken) {
      formData.append("csrf_token", csrfToken);
    }
    fetch(apiPath, {
      method: "POST",
      body: formData,
      headers: {
        "X-Requested-With": "XMLHttpRequest",
      },
    })
      .then((res) => {
        if (res.status === 401) {
          const siteRootMeta = document.querySelector('meta[name="site-root"]');
          const clientRoot = siteRootMeta
            ? siteRootMeta.getAttribute("content")
            : window.location.pathname.includes("/views/user/")
              ? "../../../"
              : "../";
          window.location.href = clientRoot + "views/user/login.php";
          throw new Error("Login required");
        }
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          if (data.added) {
            btn.classList.add("active");
          } else {
            btn.classList.remove("active");
          }
          if (window.location.pathname.includes("profile.php") && !data.added) {
            const card = btn.closest(".product-item-card");
            if (card) {
              card.remove();
              const grid = document.querySelector(
                "#my-wishlist .products-grid",
              );
              if (grid && grid.children.length === 0) {
                window.location.reload();
              }
            }
          }
          if (window.showToast) {
            window.showToast(
              data.added ? "Added to wishlist" : "Removed from wishlist",
              data.added ? "success" : "remove",
            );
          }
        } else {
          if (window.showToast) {
            window.showToast(
              data.message || "Failed to update wishlist.",
              "error",
            );
          } else {
            alert(data.message || "Failed to update wishlist.");
          }
        }
      })
      .catch((err) => {
        if (err.message !== "Login required") {
          console.error(err);
          if (window.showToast) {
            window.showToast("An error occurred. Please try again.", "error");
          } else {
            alert("An error occurred. Please try again.");
          }
        }
      });
  });
  const faqQuestions = document.querySelectorAll(".faq-question");
  faqQuestions.forEach((btn) => {
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const isActive = item.classList.contains("active");
      document.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("active");
        const qBtn = el.querySelector(".faq-question");
        if (qBtn) qBtn.setAttribute("aria-expanded", "false");
      });
      if (!isActive) {
        item.classList.add("active");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
  const newsletterForm = document.getElementById("newsletter-form");
  const newsletterFeedback = document.getElementById("newsletter-feedback");
  if (newsletterForm && newsletterFeedback) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      newsletterFeedback.style.display = "block";
      newsletterFeedback.textContent =
        "Thank you for subscribing! Check your inbox for exclusive offers.";
      newsletterForm.reset();
      setTimeout(() => {
        newsletterFeedback.style.display = "none";
      }, 5000);
    });
  }
  window.showToast = (message, type = "info", duration = 3500) => {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    const iconMap = {
      success: "check_circle",
      remove: "heart_minus",
      error: "error",
      danger: "error",
      warning: "warning",
      info: "info",
    };
    toast.innerHTML = `
      <span class="toast-icon">${iconMap[type] || "info"}</span>
      <span class="toast-message">${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("toast-removing");
      toast.addEventListener("animationend", () => toast.remove());
    }, duration);
  };
  const profileTabBtns = document.querySelectorAll(".profile-tabs-menu .tab-btn");
  const profileTabContents = document.querySelectorAll(".profile-tab-content");

  if (profileTabBtns.length > 0 && profileTabContents.length > 0) {
    const switchProfileTab = (targetId) => {
      profileTabBtns.forEach((btn) => {
        if (btn.getAttribute("data-target") === targetId) {
          btn.classList.add("active");
        } else {
          btn.classList.remove("active");
        }
      });
      profileTabContents.forEach((content) => {
        if (content.id === targetId) {
          content.classList.add("active");
        } else {
          content.classList.remove("active");
        }
      });
    };

    profileTabBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const target = btn.getAttribute("data-target");
        if (target) {
          switchProfileTab(target);
          const url = new URL(window.location);
          url.searchParams.set("tab", target);
          window.history.pushState({}, "", url);
        }
      });
    });

    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get("tab");
    if (tabParam) {
      const paramLower = tabParam.toLowerCase().trim();
      let targetId = null;
      if (["orders", "order-history", "my-orders"].includes(paramLower)) {
        targetId = "order-history";
      } else if (["wishlist", "my-wishlist", "favorites"].includes(paramLower)) {
        targetId = "my-wishlist";
      } else if (["password", "change-password"].includes(paramLower)) {
        targetId = "change-password";
      } else if (["personal-info", "profile"].includes(paramLower)) {
        targetId = "personal-info";
      }
      if (targetId) {
        switchProfileTab(targetId);
      }
    }
  }

  const backToTopBtn = document.getElementById("backToTopBtn");
  if (backToTopBtn) {
    const toggleBackToTop = () => {
      if (window.scrollY > 300) {
        backToTopBtn.classList.add("visible");
      } else {
        backToTopBtn.classList.remove("visible");
      }
    };
    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    toggleBackToTop();
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    });
  }
});
