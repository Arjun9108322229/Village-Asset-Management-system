/**
 * VAMS Demonstration Authentication Module
 * Uses sessionStorage for demonstration session persistence.
 * NOT intended for production security.
 */
const VAMS_AUTH_KEY = "vams_session";

const VamsAuth = {
  DEMO_USER: "admin",
  DEMO_PASS: "admin123",

  isAuthenticated() {
    try {
      const raw = sessionStorage.getItem(VAMS_AUTH_KEY);
      if (!raw) return false;
      const session = JSON.parse(raw);
      return Boolean(session && session.authenticated === true && session.username);
    } catch {
      return false;
    }
  },

  getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(VAMS_AUTH_KEY)) || null;
    } catch {
      return null;
    }
  },

  login(username, password) {
    if (username === this.DEMO_USER && password === this.DEMO_PASS) {
      sessionStorage.setItem(
        VAMS_AUTH_KEY,
        JSON.stringify({
          authenticated: true,
          username: username,
          displayName: "Administrator",
          loginTime: new Date().toISOString()
        })
      );
      return true;
    }
    return false;
  },

  logout() {
    sessionStorage.removeItem(VAMS_AUTH_KEY);
    window.location.href = "login.html";
  },

  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = "login.html";
      return false;
    }
    return true;
  }
};

// Login page initialization
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  if (!loginForm) return;

  if (VamsAuth.isAuthenticated()) {
    window.location.href = "index.html";
    return;
  }

  const langSelect = document.getElementById("loginLangSelect");
  if (langSelect) {
    langSelect.value = getCurrentLang();
    langSelect.addEventListener("change", (e) => {
      setCurrentLang(e.target.value);
      applyTranslations();
    });
  }
  applyTranslations();

  const toggleBtn = document.getElementById("togglePasswordBtn");
  const passwordInput = document.getElementById("password");
  const toggleIcon = document.getElementById("togglePasswordIcon");
  if (toggleBtn && passwordInput && toggleIcon) {
    toggleBtn.addEventListener("click", () => {
      const isPass = passwordInput.type === "password";
      passwordInput.type = isPass ? "text" : "password";
      toggleIcon.className = isPass ? "bi bi-eye-slash" : "bi bi-eye";
    });
  }

  const loginError = document.getElementById("loginError");
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loginForm.classList.add("was-validated");
    const username = document.getElementById("username").value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
      return;
    }

    if (VamsAuth.login(username, password)) {
      window.location.href = "index.html";
    } else {
      loginError.textContent = t("err_invalid_credentials");
      loginError.classList.remove("d-none");
    }
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
