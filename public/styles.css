const $ = (selector) => document.querySelector(selector);

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
  return data;
}

function showMessage(selector, message, isError = false) {
  const element = $(selector);
  element.textContent = message;
  element.style.color = isError ? "#ff9baf" : "#70e0ae";
}

function showAccount(user) {
  $("#accountPanel").hidden = false;
  $("#displayName").textContent = user.display_name;
  $("#accountEmail").textContent = user.email;
  $("#accountBio").textContent = user.bio || "Todavía no agregaste una descripción.";
  $("#profileForm").elements.display_name.value = user.display_name;
  $("#profileForm").elements.bio.value = user.bio || "";
  loadApiKeys();
}

async function refreshAccount() {
  try {
    const data = await api("/api/profile/me");
    showAccount(data.user);
  } catch {
    $("#accountPanel").hidden = true;
  }
}

$("#registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    showMessage("#registerMessage", data.message);
    showAccount(data.user);
  } catch (error) {
    showMessage("#registerMessage", error.message, true);
  }
});

$("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    showMessage("#loginMessage", data.message);
    showAccount(data.user);
  } catch (error) {
    showMessage("#loginMessage", error.message, true);
  }
});

$("#logoutButton").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  $("#accountPanel").hidden = true;
});

$("#profileForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/api/profile/me", {
      method: "PATCH",
      body: JSON.stringify(Object.fromEntries(form))
    });
    showAccount(data.user);
  } catch (error) {
    alert(error.message);
  }
});

$("#uploadForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  try {
    const data = await api("/api/upload", { method: "POST", body: formData });
    $("#uploadedResult").innerHTML = "";
    const link = document.createElement("a");
    link.href = data.file.url;
    link.textContent = data.file.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    $("#uploadedResult").append("Archivo subido: ", link);
    showMessage("#uploadMessage", "¡Tu archivo se subió correctamente!");
  } catch (error) {
    showMessage("#uploadMessage", error.message, true);
  }
});

refreshAccount();



// API Keys: la llave completa solo se muestra en el momento de crearla.
async function loadApiKeys() {
  const list = $("#apiKeyList");
  if (!list || $("#accountPanel").hidden) return;
  try {
    const data = await api("/api/keys");
    list.replaceChildren();
    if (!data.keys.length) {
      const empty = document.createElement("p");
      empty.className = "empty-keys";
      empty.textContent = "Todavía no tienes API Keys.";
      list.append(empty);
      return;
    }
    for (const item of data.keys) {
      const row = document.createElement("div");
      row.className = "api-key-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.name;
      const prefix = document.createElement("code");
      prefix.textContent = `${item.key_prefix}••••••••••••`;
      const date = document.createElement("small");
      date.textContent = `Creada: ${new Date(item.created_at).toLocaleDateString()}`;
      info.append(name, prefix, date);
      const revoke = document.createElement("button");
      revoke.type = "button";
      revoke.className = "revoke-key-button";
      revoke.textContent = "Revocar";
      revoke.addEventListener("click", async () => {
        if (!confirm(`¿Revocar la llave "${item.name}"? Los bots que la usen dejarán de poder subir archivos.`)) return;
        try {
          await api(`/api/keys/${item.id}`, { method: "DELETE" });
          showMessage("#apiKeyMessage", "API Key revocada.");
          loadApiKeys();
        } catch (error) {
          showMessage("#apiKeyMessage", error.message, true);
        }
      });
      row.append(info, revoke);
      list.append(row);
    }
  } catch (error) {
    showMessage("#apiKeyMessage", error.message, true);
  }
}

$("#apiKeyForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/api/keys", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    $("#newApiKey").hidden = false;
    $("#newApiKeyValue").textContent = data.key;
    $("#copyApiKey").onclick = async () => {
      try {
        await navigator.clipboard.writeText(data.key);
        showMessage("#apiKeyMessage", "API Key copiada.");
      } catch {
        showMessage("#apiKeyMessage", "No se pudo copiar automáticamente. Mantén pulsada la llave para copiarla.", true);
      }
    };
    event.currentTarget.reset();
    showMessage("#apiKeyMessage", data.message);
    loadApiKeys();
  } catch (error) {
    showMessage("#apiKeyMessage", error.message, true);
  }
});

// Cambia entre registro e inicio de sesión sin recargar la página.
document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach((tab) => {
      const active = tab.dataset.tab === selected;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    $("#registerForm").hidden = selected !== "register";
    $("#loginForm").hidden = selected !== "login";
    $("#registerForm").classList.toggle("active-form", selected === "register");
    $("#loginForm").classList.toggle("active-form", selected === "login");
  });
});

// Ilustración Canvas: puntos y trazos suaves. Se adapta al tamaño de la pantalla.
(() => {
  const canvas = document.getElementById("ambientCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0, height = 0, dots = [], frame = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(48, Math.floor(width / 24));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.5 + 0.4,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      tint: Math.random()
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const gradient = ctx.createRadialGradient(width * 0.72, height * 0.12, 0, width * 0.72, height * 0.12, Math.max(width, height) * 0.75);
    gradient.addColorStop(0, "rgba(91, 57, 135, 0.13)");
    gradient.addColorStop(0.55, "rgba(34, 95, 103, 0.045)");
    gradient.addColorStop(1, "rgba(11, 9, 18, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      if (!reducedMotion) {
        dot.x += dot.vx;
        dot.y += dot.vy;
        if (dot.x < 0 || dot.x > width) dot.vx *= -1;
        if (dot.y < 0 || dot.y > height) dot.vy *= -1;
      }
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      ctx.fillStyle = dot.tint > 0.66 ? "rgba(131,230,189,.55)" : dot.tint > 0.33 ? "rgba(130,212,255,.42)" : "rgba(189,145,255,.5)";
      ctx.fill();

      for (let j = i + 1; j < dots.length; j++) {
        const other = dots[j];
        const dx = dot.x - other.x, dy = dot.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 115) {
          ctx.beginPath();
          ctx.moveTo(dot.x, dot.y);
          ctx.lineTo(other.x, other.y);
          ctx.strokeStyle = `rgba(174, 145, 220, ${(1 - distance / 115) * 0.09})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    if (!reducedMotion) frame = requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  draw();
})();
