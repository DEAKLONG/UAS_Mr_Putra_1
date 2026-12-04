async function initSidebar(activePage) {
  const sidebarSlot = document.getElementById("sidebar-slot");
  if (!sidebarSlot) return;

  const res = await fetch("../components/sidebar/sidebar.html");
  sidebarSlot.innerHTML = await res.text();

  const activeLink = sidebarSlot.querySelector(`[data-page="${activePage}"]`);
  if (activeLink) activeLink.classList.add("active");

  const navItems = sidebarSlot.querySelectorAll(".nav-item[href]");
  navItems.forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        link.dataset.page === activePage ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        link.target === "_blank"
      ) {
        return;
      }

      e.preventDefault();
      sidebarSlot.querySelectorAll(".nav-item").forEach((el) => {
        el.style.pointerEvents = "none";
      });

      const splash = document.createElement("div");
      splash.className = "page-splash";
      splash.setAttribute("aria-hidden", "true");
      splash.innerHTML = `
        <div class="splash-brand">
          <div class="splash-icon">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5">
              <rect x="4" y="7" width="24" height="20" rx="5" />
              <path d="M11 7V5a5 5 0 0 1 10 0v2" />
              <path d="M11 16h10M11 21h6" />
            </svg>
          </div>
          <span class="splash-title">MyBarang</span>
        </div>
      `;
      document.body.appendChild(splash);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          splash.classList.add("is-visible");
        });
      });

      setTimeout(() => {
        window.location.href = href;
      }, 420);
    });
  });

  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      btnLogout.disabled = true;

      const splash = document.createElement("div");
      splash.className = "logout-splash";
      splash.setAttribute("aria-hidden", "true");
      splash.innerHTML = `
        <div class="logout-brand">
          <div class="logout-icon">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5">
              <rect x="4" y="7" width="24" height="20" rx="5" />
              <path d="M11 7V5a5 5 0 0 1 10 0v2" />
              <path d="M11 16h10M11 21h6" />
            </svg>
          </div>
          <span class="logout-title">MyBarang</span>
        </div>
      `;
      document.body.appendChild(splash);

      setTimeout(() => {
        sessionStorage.removeItem("user");
        window.location.replace("../login/login.html");
      }, 1200);
    });
  }
}