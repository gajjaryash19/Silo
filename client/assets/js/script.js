document.addEventListener("DOMContentLoaded", () => {
  // 1. Expandable Search Bar Functionality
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

  // 2. Profile Dropdown Functionality
  const avatarBtn = document.getElementById("avatarBtn");
  const profileDropdown = document.getElementById("profileDropdown");

  if (avatarBtn && profileDropdown) {
    avatarBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      profileDropdown.classList.toggle("show");
    });
  }

  // 3. Mobile Navigation Drawer Functionality
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const menuToggleIcon = menuToggleBtn
    ? menuToggleBtn.querySelector("span")
    : null;

  if (menuToggleBtn && mobileDrawer) {
    menuToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      mobileDrawer.classList.toggle("open");
      if (menuToggleIcon) {
        if (mobileDrawer.classList.contains("open")) {
          menuToggleIcon.textContent = "close";
        } else {
          menuToggleIcon.textContent = "menu";
        }
      }
    });
  }

  // 4. Click Outside to Close Dropdown and Mobile Drawer
  document.addEventListener("click", (e) => {
    // Close profile dropdown if clicked outside
    if (profileDropdown && profileDropdown.classList.contains("show")) {
      if (!profileDropdown.contains(e.target) && e.target !== avatarBtn) {
        profileDropdown.classList.remove("show");
      }
    }

    // Close mobile drawer if clicked outside
    if (mobileDrawer && mobileDrawer.classList.contains("open")) {
      if (
        !mobileDrawer.contains(e.target) &&
        (!menuToggleBtn || !menuToggleBtn.contains(e.target))
      ) {
        mobileDrawer.classList.remove("open");
        if (menuToggleIcon) {
          menuToggleIcon.textContent = "menu";
        }
      }
    }
  });

  // 5. Global Wishlist Toggle Click Handler
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".wishlist-card-btn, .btn-wishlist-detail");
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();

    const productId = btn.getAttribute("data-product-id");
    if (!productId) return;

    const siteRootMeta = document.querySelector('meta[name="site-root"]');
    const csrfToken = document
      .querySelector('meta[name="csrf-token"]')
      ?.getAttribute("content");

    let apiPath = "";
    if (siteRootMeta) {
      apiPath = siteRootMeta.getAttribute("content") + "api/wishlist/index.php";
    } else {
      const isUserFolder = window.location.pathname.includes("/user/");
      apiPath = isUserFolder
        ? "../api/wishlist/index.php"
        : "api/wishlist/index.php";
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
          const root = siteRootMeta
            ? siteRootMeta.getAttribute("content")
            : window.location.pathname.includes("/user/")
              ? "../"
              : "";
          window.location.href = root + "user/login.php";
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

          // If we are on the profile page, dynamically remove the card from the wishlist grid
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
        } else {
          alert(data.message || "Failed to update wishlist.");
        }
      })
      .catch((err) => {
        if (err.message !== "Login required") {
          console.error(err);
          alert("An error occurred. Please try again.");
        }
      });
  });

  // 6. FAQ Accordion Toggle
  const faqQuestions = document.querySelectorAll(".faq-question");
  faqQuestions.forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const isActive = item.classList.contains("active");

      // Close all items
      document
        .querySelectorAll(".faq-item")
        .forEach((el) => el.classList.remove("active"));

      // Toggle current
      if (!isActive) {
        item.classList.add("active");
      }
    });
  });
});