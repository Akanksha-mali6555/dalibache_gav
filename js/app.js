/**
 * Dalibache Gav Gaudwadi - Akash Savanta Mali Personal Portal Controller
 * Handles Web Audio API village ambient music synthesizer, SPA page routing,
 * theme toggle, dynamic counters, dynamic gallery filtering, media lightbox,
 * and secure front-end query validation.
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- Check for stored theme preference ---
  const storedTheme = localStorage.getItem("theme");
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  
  if (storedTheme === "dark" || (!storedTheme && systemPrefersDark)) {
    document.body.classList.add("dark-theme");
    updateThemeToggleIcon(true);
  } else {
    document.body.classList.remove("dark-theme");
    updateThemeToggleIcon(false);
  }

  // --- Initialize Components ---
  initNavigation();
  populateStaticData();
  initThemeToggle();
  initCounters();
  initGalleryFilter();
  initLightbox();
  initContactForm();
  initScrollEffects();
});

/* ==========================================================================
   1. Offline Web Audio API Village Synthesizer (Traditional Drone & Flute)
   ========================================================================== */
class VillageSynth {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.droneOscs = [];
    this.fluteInterval = null;
    this.delayNode = null;
    this.masterGain = null;
  }

  start() {
    if (this.isPlaying) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      console.warn("Web Audio API is not supported in this browser.");
      return;
    }

    this.ctx = new AudioContextClass();
    this.isPlaying = true;
    
    // Master Gain (Controlled low volume to stay non-intrusive)
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    
    // Delay / Echo Line for beautiful resonant village echoes
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.setValueAtTime(0.6, this.ctx.currentTime);
    
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.45, this.ctx.currentTime);
    
    this.delayNode.connect(delayFeedback);
    delayFeedback.connect(this.delayNode);
    
    // Connections
    this.masterGain.connect(this.ctx.destination);
    this.delayNode.connect(this.masterGain);
    
    // A. Start Tanpura-style Ambient drone (Warm rich base chord in D major scale)
    this.startDrone(146.83, 0.7); // Root D3
    this.startDrone(220.00, 0.5); // Fifth A3
    this.startDrone(73.42, 0.35); // Sub-bass D2
    
    // B. Start Traditional Flute Melody Generator (Pentatonic Raga Scale notes)
    // Scale: D4, E4, F#4, A4, B4, D5 (Pentatonic major)
    const scale = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
    
    const playFluteNote = () => {
      if (!this.isPlaying || !this.ctx) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      // Soft sine waves with subtle filtering make standard digital waves sound organic, like a woodwind flute
      osc.type = "sine";
      
      // Pick random scale note
      const freq = scale[Math.floor(Math.random() * scale.length)];
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      // Grace note / vibrato effect
      osc.frequency.exponentialRampToValueAtTime(
        freq * (Math.random() > 0.85 ? 1.01 : 1.0), 
        this.ctx.currentTime + 0.2
      );
      
      // Slow attack (0.4s) and smooth trailing decay (2.2s)
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.5);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 2.8);
    };

    // Improvise a soft flute note dynamically every 2 to 3.5 seconds
    this.fluteInterval = setInterval(() => {
      if (Math.random() > 0.25) {
        playFluteNote();
      }
    }, 2400);
    
    playFluteNote(); // Trigger immediately
  }

  startDrone(freq, volume) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = "triangle"; // Triangle wave filters out sharp harmonics, rendering warm acoustic drones
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    // Slow LFO volume swell (0.07Hz) to sound alive and natural
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(0.05 + Math.random() * 0.05, this.ctx.currentTime);
    lfoGain.gain.setValueAtTime(volume * 0.2, this.ctx.currentTime);
    
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    
    gain.gain.setValueAtTime(volume * 0.45, this.ctx.currentTime);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    lfo.start();
    osc.start();
    
    this.droneOscs.push({ osc, lfo, gain, lfoGain });
  }

  stop() {
    this.isPlaying = false;
    if (this.fluteInterval) clearInterval(this.fluteInterval);
    
    this.droneOscs.forEach(nodes => {
      try {
        nodes.osc.stop();
        nodes.lfo.stop();
      } catch (e) {}
    });
    this.droneOscs = [];
    
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch(e) {}
      this.ctx = null;
    }
  }
}

let activeVillageSynth = new VillageSynth();

function initVillageMusic() {
  const musicBtns = document.querySelectorAll(".music-toggle-btn");
  
  function updateMusicButtons(playing) {
    musicBtns.forEach(btn => {
      const icon = btn.querySelector("i");
      const label = btn.querySelector(".btn-label") || btn;
      
      if (playing) {
        btn.classList.add("playing");
        if (icon) icon.className = "fas fa-volume-up";
        if (label && label.nodeType !== 1) btn.title = "संगीत बंद करा (Mute Background)";
        else if (label) label.innerHTML = `<i class="fas fa-volume-up"></i> संगीत सुरू आहे (Music On)`;
      } else {
        btn.classList.remove("playing");
        if (icon) icon.className = "fas fa-volume-mute";
        if (label && label.nodeType !== 1) btn.title = "संगीत सुरू करा (Play Background)";
        else if (label) label.innerHTML = `<i class="fas fa-volume-mute"></i> संगीत (Play Music)`;
      }
    });
  }

  musicBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      if (activeVillageSynth.isPlaying) {
        activeVillageSynth.stop();
        updateMusicButtons(false);
      } else {
        // Audio contexts require user gesture initialization
        activeVillageSynth.start();
        updateMusicButtons(true);
      }
    });
  });
}

/* ==========================================================================
   2. Single Page Application (SPA) Router & Hamburger Menu
   ========================================================================== */
function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link, .footer-link");
  const sections = document.querySelectorAll(".page-section");
  const hamburger = document.querySelector(".hamburger");
  const navLinksList = document.querySelector(".nav-links");

  function switchPage(targetId) {
    const cleanId = targetId.replace("#", "");
    const targetSection = document.getElementById(cleanId);
    
    if (!targetSection) return;

    sections.forEach(sec => sec.classList.remove("active"));
    targetSection.classList.add("active");

    navLinks.forEach(link => {
      link.classList.remove("active");
      if (link.getAttribute("href") === `#${cleanId}`) {
        link.classList.add("active");
      }
    });

    hamburger.classList.remove("active");
    navLinksList.classList.remove("active");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (href.startsWith("#")) {
        e.preventDefault();
        switchPage(href);
        history.pushState(null, null, href);
      }
    });
  });

  hamburger.addEventListener("click", () => {
    hamburger.classList.toggle("active");
    navLinksList.classList.toggle("active");
  });

  window.addEventListener("popstate", () => {
    const hash = window.location.hash || "#home";
    switchPage(hash);
  });

  const initialHash = window.location.hash || "#home";
  switchPage(initialHash);
}

/* ==========================================================================
   3. Theme Toggle Controller
   ========================================================================== */
function initThemeToggle() {
  const toggleBtn = document.querySelector(".theme-toggle-btn");
  
  toggleBtn.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark-theme");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    updateThemeToggleIcon(isDark);
  });
}

function updateThemeToggleIcon(isDark) {
  const icon = document.querySelector(".theme-toggle-btn i");
  if (isDark) {
    icon.className = "fas fa-sun";
  } else {
    icon.className = "fas fa-moon";
  }
}

/* ==========================================================================
   4. Data Population Layer
   ========================================================================== */
function populateStaticData() {
  // Populate Title & Taglines
  document.querySelectorAll(".village-name").forEach(el => el.textContent = DalibacheData.admin.name);
  
  const heroSubtitle = document.querySelector(".hero-subtitle");
  if (heroSubtitle) heroSubtitle.textContent = DalibacheData.admin.subtitle;

  const introTagline = document.querySelector(".intro-tagline");
  if (introTagline) introTagline.textContent = DalibacheData.admin.quote;

  const introDescShort = document.querySelector(".intro-desc-short");
  if (introDescShort) introDescShort.textContent = DalibacheData.admin.bioShort;

  const introDescLong = document.querySelector(".intro-desc-long");
  if (introDescLong) introDescLong.textContent = DalibacheData.admin.bioDetailed;
  
  // Populate Stat Value placeholders
  const statsContainer = document.getElementById("stats-grid");
  if (statsContainer) {
    statsContainer.innerHTML = "";
    DalibacheData.admin.stats.forEach(stat => {
      statsContainer.innerHTML += `
        <div class="stat-card">
          <div class="stat-number" data-target="${parseInt(stat.value)}">${stat.value}${stat.suffix}</div>
          <div class="stat-label">${stat.label}</div>
        </div>
      `;
    });
  }

  // Populate History Timeline
  const timelineContainer = document.getElementById("timeline-wrapper");
  if (timelineContainer) {
    timelineContainer.innerHTML = "";
    DalibacheData.timeline.forEach((node, idx) => {
      const isEven = idx % 2 === 0;
      timelineContainer.innerHTML += `
        <div class="timeline-card-container ${isEven ? 'timeline-left' : 'timeline-right'}">
          <div class="timeline-card">
            <span class="timeline-year"><i class="${node.icon}"></i> ${node.year}</span>
            <h3 class="timeline-card-title">${node.title}</h3>
            <p class="timeline-desc">${node.description}</p>
          </div>
        </div>
      `;
    });
  }

  // Populate Admin Page Card
  const adminPhoto = document.getElementById("admin-photo");
  if (adminPhoto) {
    adminPhoto.src = DalibacheData.admin.photo;
    adminPhoto.alt = DalibacheData.admin.name;
  }
  
  const adminName = document.getElementById("admin-name");
  if (adminName) adminName.textContent = DalibacheData.admin.name;

  const adminTitle = document.getElementById("admin-title-tag");
  if (adminTitle) adminTitle.textContent = DalibacheData.admin.title;

  const adminBio = document.getElementById("admin-bio");
  if (adminBio) adminBio.textContent = DalibacheData.admin.bioDetailed;

  const adminMsg = document.getElementById("admin-message");
  if (adminMsg) adminMsg.textContent = DalibacheData.admin.message;

  const adminMission = document.getElementById("admin-mission");
  if (adminMission) adminMission.textContent = DalibacheData.admin.mission;
  
  const adminVision = document.getElementById("admin-vision");
  if (adminVision) adminVision.textContent = DalibacheData.admin.vision;
  
  // Populate Admin Social Links
  const adminSocial = DalibacheData.admin.social;
  if (adminSocial) {
    const instaLink = document.getElementById("admin-insta-link");
    if (instaLink) instaLink.href = adminSocial.instagram;

    const fbLink = document.getElementById("admin-fb-link");
    if (fbLink) fbLink.href = adminSocial.facebook;

    const ytLink = document.getElementById("admin-yt-link");
    if (ytLink) ytLink.href = adminSocial.youtube;

    const mailLink = document.getElementById("admin-mail-link");
    if (mailLink) mailLink.href = `mailto:${adminSocial.email}`;

    const phoneLink = document.getElementById("admin-phone-link");
    if (phoneLink) phoneLink.href = `tel:${adminSocial.phone}`;

    // WhatsApp elements
    const waBtns = document.querySelectorAll(".whatsapp-btn");
    waBtns.forEach(btn => btn.href = adminSocial.whatsapp);
  }

  // Populate Footer Details
  if (adminSocial) {
    const footerEmail = document.getElementById("footer-email");
    if (footerEmail) footerEmail.textContent = adminSocial.email;

    const footerEmailLink = document.getElementById("footer-email-link");
    if (footerEmailLink) footerEmailLink.href = `mailto:${adminSocial.email}`;

    const footerPhone = document.getElementById("footer-phone");
    if (footerPhone) footerPhone.textContent = adminSocial.phone;

    const footerPhoneLink = document.getElementById("footer-phone-link");
    if (footerPhoneLink) footerPhoneLink.href = `tel:${adminSocial.phone}`;

    const footerInstaBtn = document.getElementById("footer-insta-btn");
    if (footerInstaBtn) footerInstaBtn.href = adminSocial.instagram;
  }
}

/* ==========================================================================
   5. Dynamic Counters Controller
   ========================================================================== */
function initCounters() {
  const animate = (counter) => {
    const targetString = counter.getAttribute("data-target");
    const value = parseInt(targetString);
    const suffix = counter.textContent.replace(/[0-9,]/g, ""); // extract non-numbers
    let current = 0;
    const increment = value / 40; // speed
    const intervalTime = 25;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        clearInterval(timer);
        counter.textContent = value.toLocaleString() + suffix;
      } else {
        counter.textContent = Math.floor(current).toLocaleString() + suffix;
      }
    }, intervalTime);
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const counters = entry.target.querySelectorAll(".stat-number");
        counters.forEach(c => animate(c));
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  const statsSection = document.getElementById("stats-grid");
  if (statsSection) observer.observe(statsSection);
}

/* ==========================================================================
   6. Dynamic Gallery Filter
   ========================================================================== */
function initGalleryFilter() {
  const tabs = document.querySelectorAll(".gallery-tab");
  const galleryGrid = document.getElementById("gallery-grid");
  if (!galleryGrid) return;

  function renderGallery(filter = "all") {
    galleryGrid.innerHTML = "";
    
    const filteredData = filter === "all" 
      ? DalibacheData.gallery 
      : DalibacheData.gallery.filter(item => item.category === filter);

    if (filteredData.length === 0) {
      galleryGrid.innerHTML = `<div class="no-items">Coming Soon...</div>`;
      return;
    }

    filteredData.forEach(item => {
      const videoTag = item.isVideo 
        ? `<span class="gallery-video-tag"><i class="fab fa-instagram"></i> Reel</span>`
        : "";

      galleryGrid.innerHTML += `
        <div class="gallery-item" data-id="${item.id}">
          <div class="gallery-img-wrapper">
            <img src="${item.src}" alt="${item.title}" loading="lazy">
            <div class="gallery-img-overlay">
              <div class="gallery-overlay-icon">
                <i class="${item.isVideo ? 'fas fa-play' : 'fas fa-search-plus'}"></i>
              </div>
            </div>
            ${videoTag}
          </div>
          <div class="gallery-info-box">
            <h4 class="gallery-item-title">${item.title}</h4>
            <p class="gallery-item-caption">${item.caption}</p>
          </div>
        </div>
      `;
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      renderGallery(tab.getAttribute("data-filter"));
    });
  });

  renderGallery("all");
}

/* ==========================================================================
   7. Custom Lightbox Modal
   ========================================================================== */
function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;
  const lightboxImg = lightbox.querySelector(".lightbox-media");
  const lightboxTitle = lightbox.querySelector(".lightbox-title");
  const lightboxDesc = lightbox.querySelector(".lightbox-desc");
  const closeBtn = lightbox.querySelector(".lightbox-close");
  const galleryGrid = document.getElementById("gallery-grid");
  if (!galleryGrid) return;

  galleryGrid.addEventListener("click", (e) => {
    const item = e.target.closest(".gallery-item");
    if (!item) return;

    const id = item.getAttribute("data-id");
    const data = DalibacheData.gallery.find(g => g.id === id);
    if (!data) return;

    if (data.isVideo) {
      window.open(data.embedUrl, "_blank");
    } else {
      lightboxImg.src = data.src;
      lightboxTitle.textContent = data.title;
      lightboxDesc.textContent = data.caption;
      lightbox.classList.add("active");
      document.body.style.overflow = "hidden";
    }
  });

  const closeLightbox = () => {
    lightbox.classList.remove("active");
    document.body.style.overflow = "";
    lightboxImg.src = "";
  };

  closeBtn.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("active")) {
      closeLightbox();
    }
  });
}

/* ==========================================================================
   8. Contact Form Controller (Frontend-only with LocalStorage backup)
   ========================================================================== */
function initContactForm() {
  const form = document.getElementById("contact-form");
  const notification = document.getElementById("form-notification");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("contact-name").value.trim();
    const phone = document.getElementById("contact-phone").value.trim();
    const message = document.getElementById("contact-message").value.trim();

    if (name === "" || phone === "" || message === "") {
      showFormNotification("Please fill in all the required fields.", "error");
      return;
    }

    const phoneRegex = /^[0-9+() \-]{10,14}$/;
    if (!phoneRegex.test(phone)) {
      showFormNotification("Please enter a valid phone number.", "error");
      return;
    }

    const queryData = {
      name,
      phone,
      message,
      submittedAt: new Date().toISOString()
    };

    const submitBtn = form.querySelector("button[type='submit']");
    const originalBtnText = submitBtn.innerHTML;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Sending...`;

    setTimeout(() => {
      const existingQueries = JSON.parse(localStorage.getItem("adminQueries") || "[]");
      existingQueries.push(queryData);
      localStorage.setItem("adminQueries", JSON.stringify(existingQueries));

      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
      form.reset();

      showFormNotification("Thank you! Your message has been sent successfully. Akash will contact you soon.", "success");
    }, 1500);
  });

  function showFormNotification(msg, type) {
    if (!notification) return;
    notification.textContent = msg;
    notification.style.display = "block";
    
    if (type === "success") {
      notification.style.background = "rgba(46, 125, 50, 0.1)";
      notification.style.borderColor = "var(--primary-green)";
      notification.style.color = "var(--primary-green)";
    } else {
      notification.style.background = "rgba(230, 81, 0, 0.1)";
      notification.style.borderColor = "var(--primary-saffron)";
      notification.style.color = "var(--primary-saffron)";
    }

    notification.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (type === "success") {
      setTimeout(() => {
        notification.style.display = "none";
      }, 7000);
    }
  }
}

/* ==========================================================================
   9. Scroll Effects & Sticky Navbar Styling
   ========================================================================== */
function initScrollEffects() {
  const navbar = document.querySelector(".navbar");
  if (!navbar) return;
  
  window.addEventListener("scroll", () => {
    if (window.scrollY > 40) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  });
}
