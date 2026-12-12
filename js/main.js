(function () {
  "use strict";

  const isArchive = document.body.classList.contains("archive");
  const config = window.SITE_CONFIG || {};

  const ICONS = {
    github:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>',
    x:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    blog:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h6"/><path d="M8 11h8"/></svg>',
    email:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    link:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  };

  function applyConfig() {
    document.title = isArchive ? `Moments — ${config.name}` : config.pageTitle;

    const bindMap = {
      name: config.name,
      signature: config.signature,
      bio: config.bio,
    };

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (bindMap[key]) {
        el.textContent = bindMap[key];
      }
    });

    const email = document.getElementById("emailLink");
    if (email) {
      email.textContent = config.email;
      email.href = `mailto:${config.email}`;
    }

    const socialLinks = document.getElementById("socialLinks");
    if (socialLinks && Array.isArray(config.socials)) {
      socialLinks.innerHTML = "";
      config.socials.forEach((item) => {
        const isCopyEmail = item.action === "copy-email";
        const el = document.createElement(isCopyEmail ? "button" : "a");
        el.className = "social-link";

        if (isCopyEmail) {
          el.type = "button";
          el.addEventListener("click", copyEmail);
        } else {
          el.href = item.url || "#";
          el.target = "_blank";
          el.rel = "noopener noreferrer";
        }

        el.innerHTML = ICONS[item.icon] || ICONS.link;
        el.title = isCopyEmail ? "复制邮箱" : item.name;
        el.setAttribute("aria-label", el.title);
        socialLinks.appendChild(el);
      });

      document.querySelectorAll("[data-social]").forEach((link) => {
        const item = config.socials.find((social) => social.icon === link.dataset.social);
        if (item?.url) link.href = item.url;
      });
    }

    const yearEl = document.getElementById("currentYear");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function initNavigation() {
    if (isArchive) return;
    const bar = document.querySelector(".topbar");
    const links = bar.querySelectorAll('nav a[href^="#"]');
    const about = document.getElementById("about");

    function update() {
      const introTop = about.getBoundingClientRect().top;
      bar.classList.toggle("scrolled", introTop <= bar.offsetHeight);
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const active = window.scrollY > 0 && (atEnd || introTop <= window.innerHeight * .4)
        ? "#about" : "#home";
      links.forEach((link) => {
        if (link.hash === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  function initMoments() {
    const all = window.MOMENTS || [];
    const photos = isArchive ? all : all.slice(0, 3);
    const grid = document.getElementById("photos");
    document.querySelector(".credit").hidden = !photos.some((photo) => photo.sample);
    if (!photos.length) {
      grid.textContent = "还没有发布照片。";
      return;
    }

    const viewer = document.createElement("dialog");
    viewer.id = "viewer";
    viewer.setAttribute("aria-labelledby", "caption");
    viewer.innerHTML = `
      <button class="close" type="button" aria-label="关闭大图" autofocus>×</button>
      <div class="shot">
        <img alt="" />
        <p id="caption" aria-live="polite"></p>
        <time class="photo-time" hidden></time>
        <div class="controls">
          <button type="button" aria-label="上一张" data-step="-1">←</button>
          <p id="count"></p>
          <button type="button" aria-label="下一张" data-step="1">→</button>
        </div>
      </div>`;
    document.body.append(viewer);
    const image = viewer.querySelector("img");
    const caption = document.getElementById("caption");
    const timestamp = viewer.querySelector(".photo-time");
    const count = document.getElementById("count");
    let viewerPhotos = photos;
    let current = 0;

    function show(index) {
      current = (index + viewerPhotos.length) % viewerPhotos.length;
      const photo = viewerPhotos[current];
      image.src = photo.src;
      image.alt = photo.alt || photo.caption || photo.title || `照片 ${current + 1}`;
      caption.textContent = photo.caption || photo.title || "";
      timestamp.hidden = !photo.addedAt;
      timestamp.dateTime = photo.addedAt || "";
      timestamp.textContent = photo.addedAt ? `添加于 ${photo.addedAt.replace("T", " ")}` : "";
      count.textContent = `${current + 1} / ${viewerPhotos.length}`;
    }

    function openViewer(index) {
      // The cover can move beyond the three homepage thumbnails.
      viewerPhotos = index < photos.length ? photos : all;
      show(index);
      viewer.showModal();
    }

    const hero = document.querySelector(".hero");
    if (hero) {
      const src = hero.querySelector("img").getAttribute("src");
      const index = all.findIndex((photo) => photo.src === src);
      if (index !== -1) {
        hero.disabled = false;
        hero.addEventListener("click", () => openViewer(index));
      }
    }

    photos.forEach((photo, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.style.setProperty("--ratio", photo.width / photo.height);
      const label = photo.caption || photo.title || photo.alt || `照片 ${index + 1}`;
      button.setAttribute("aria-label", `查看大图：${label}`);
      const thumb = new Image();
      thumb.loading = "lazy";
      thumb.width = photo.width;
      thumb.height = photo.height;
      thumb.src = photo.thumb || photo.src;
      thumb.alt = photo.alt || photo.title || "";
      button.append(thumb);
      button.addEventListener("click", () => openViewer(index));
      grid.append(button);
    });

    viewer.querySelectorAll("[data-step]").forEach((button) => {
      button.hidden = photos.length === 1;
      button.addEventListener("click", () => show(current + Number(button.dataset.step)));
    });
    viewer.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") show(current - 1);
      if (event.key === "ArrowRight") show(current + 1);
    });
    let start;
    image.addEventListener("touchstart", (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    });
    image.addEventListener("touchend", (event) => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
        show(current + (dx < 0 ? 1 : -1));
      }
      start = null;
    });
    viewer.querySelector(".close").addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) viewer.close();
    });
  }

  // Toast & Copy Email
  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2000);
  }

  async function copyEmail() {
    const email = config.email || "hello@example.com";
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch (e) {}
    }

    if (!copied) {
      const input = document.createElement("textarea");
      input.value = email;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      try {
        copied = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(input);
    }

    showToast(copied ? "已复制邮箱：" + email : "邮箱：" + email);
  }

  applyConfig();
  initMoments();
  initNavigation();
})();
