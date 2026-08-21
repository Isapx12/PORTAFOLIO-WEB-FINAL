/* ============================================
   KAIZEEN — script.js
   Cursor, navegación, Sobre Mí, portafolio por categorías, detalle de proyecto
============================================ */

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- helpers ---------- */
function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str == null ? '' : str;
  return d.innerHTML;
}
function uid(prefix){ return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7); }

/* ---------- Custom cursor ---------- */
(function cursor(){
  const ring = document.getElementById('cursorRing');
  if (!ring || window.matchMedia('(max-width: 860px)').matches) return;

  let x = window.innerWidth / 2, y = window.innerHeight / 2;
  let rx = x, ry = y;

  window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });

  function loop(){
    rx += (x - rx) * 0.2;
    ry += (y - ry) * 0.2;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  }
  loop();

  function bind(el){
    el.addEventListener('mouseenter', () => ring.classList.add('active'));
    el.addEventListener('mouseleave', () => ring.classList.remove('active'));
  }
  document.querySelectorAll('[data-focus]').forEach(bind);

  const mo = new MutationObserver(() => {
    document.querySelectorAll('[data-focus]').forEach(el => {
      if (!el.dataset.cursorBound){
        el.dataset.cursorBound = '1';
        bind(el);
      }
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });

  document.addEventListener('mouseleave', () => ring.style.opacity = 0);
  document.addEventListener('mouseenter', () => ring.style.opacity = 1);
})();

/* ---------- Mobile menu ---------- */
(function mobileMenu(){
  const btn = document.getElementById('menuBtn');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => {
    menu.classList.toggle('open');
    btn.classList.toggle('open');
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));
})();

/* ---------- Active dot on scroll (home page only) ---------- */
(function activeDots(){
  const sections = document.querySelectorAll('main section[id]');
  const dots = document.querySelectorAll('.rail-dots .dot');
  if (!sections.length || document.body.dataset.page !== 'home') return;

  const map = {};
  dots.forEach(d => { map[d.getAttribute('href').replace('#', '')] = d; });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        dots.forEach(d => d.classList.remove('is-active'));
        const dot = map[entry.target.id];
        if (dot) dot.classList.add('is-active');
      }
    });
  }, { threshold: 0.5 });

  sections.forEach(s => obs.observe(s));
})();

/* ---------- Reveal on scroll ---------- */
(function revealOnScroll(){
  const targets = document.querySelectorAll('.manifiesto-card, .card, .cat-card, .contacto-title');
  targets.forEach(t => t.classList.add('reveal'));

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting){
        e.target.classList.add('in');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(t => obs.observe(t));
})();

/* ---------- Shared modal open/close ---------- */
function openModal(id){
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeModal(id){
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
document.querySelectorAll('[data-close]').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id));
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id));
});


/* ============================================
   SOBRE MÍ — home page (CON DATOS POR DEFECTO)
============================================ */
(function aboutMe(){
  const display = document.getElementById('aboutDisplay');
  if (!display) return;

  const ABOUT_KEY = 'kaizeen_about_v1';
  
  // ===== DATOS POR DEFECTO (SIEMPRE VISIBLES EN GITHUB PAGES) =====
  const defaultAbout = {
    name: 'Isabella Vásquez Castro',
    role: 'Diseñadora · Fotógrafa · Cineasta · Directora de Arte',
    location: 'Bogotá, Colombia',
    bio: 'Soy Isabella Vásquez Castro — diseñadora, fotógrafa y directora de arte. Desde Bogotá, construyo narrativas visuales que no se explican, se sienten. Mi trabajo no busca la perfección técnica; busca la memoria. Cada proyecto es un acto de equilibrio entre la estrategia, la intuición y la estética, donde el detalle es tan importante como el concepto. Creo firmemente que una imagen poderosa no necesita palabras, y que una marca duradera debe despertar preguntas, no solo dar respuestas. Mi proceso es tan obsesivo como intuitivo: investigar, experimentar, romper y reconstruir hasta que la historia cobre vida. No diseño para adornar; diseño para trascender.',
    photos: [
      'images/DSC_0006.JPG',
      'images/DSC_0010.JPG',
      'images/DSC_0020.JPG',
      'images/DSC_0042.JPG',
      'images/DSC_0043.JPG',
      'images/DSC_0059.JPG',
      'images/DSC_0066.JPG'
    ]
  };

  function loadAbout(){
    try{
      const raw = JSON.parse(localStorage.getItem(ABOUT_KEY));
      if (raw && raw.photos && raw.photos.length > 0){
        // Si hay datos guardados, combinarlos con los por defecto
        return { ...defaultAbout, ...raw };
      }
    }catch(e){}
    // Si no hay datos guardados, usar los por defecto
    return { ...defaultAbout };
  }
  
  function saveAbout(data){ 
    localStorage.setItem(ABOUT_KEY, JSON.stringify(data)); 
  }

  let about = loadAbout();
  let slideIndex = 0;
  let slideTimer = null;

  function renderDisplay(){
    display.innerHTML = `
      <h3>${escapeHtml(about.name)}</h3>
      <span class="role">${escapeHtml(about.role)}</span>
      <span class="location">${escapeHtml(about.location)}</span>
      <p class="bio ${about.bio ? '' : 'placeholder'}">${about.bio ? escapeHtml(about.bio) : 'Aún no has escrito tu biografía. Haz clic en "Editar información" para agregarla.'}</p>
    `;
  }

  function renderSlides(){
    const track = document.getElementById('aboutSlides');
    const dots = document.getElementById('aboutDots');
    const empty = document.getElementById('aboutSlidesEmpty');
    const delBtn = document.getElementById('delPhotoBtn');

    if (!about.photos || !about.photos.length){
      track.innerHTML = '';
      dots.innerHTML = '';
      empty.hidden = false;
      delBtn.hidden = true;
      return;
    }
    empty.hidden = true;
    if (slideIndex >= about.photos.length) slideIndex = 0;

    track.innerHTML = about.photos.map((url, i) =>
      `<img src="${escapeHtml(url)}" alt="Foto de ${escapeHtml(about.name)}" class="${i === slideIndex ? 'is-active' : ''}">`
    ).join('');

    dots.innerHTML = about.photos.map((_, i) =>
      `<button data-goto="${i}" class="${i === slideIndex ? 'is-active' : ''}" aria-label="Foto ${i + 1}" data-focus></button>`
    ).join('');

    dots.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        slideIndex = parseInt(btn.dataset.goto, 10);
        renderSlides();
        restartTimer();
      });
    });

    delBtn.hidden = false;
  }

  function nextSlide(){
    if (!about.photos || !about.photos.length) return;
    slideIndex = (slideIndex + 1) % about.photos.length;
    renderSlides();
  }

  function restartTimer(){
    clearInterval(slideTimer);
    if (about.photos && about.photos.length > 1){
      slideTimer = setInterval(nextSlide, 4200);
    }
  }

  // Add photo
  document.getElementById('addPhotoBtn').addEventListener('click', () => openModal('photoModal'));
  document.getElementById('photoForm').addEventListener('submit', e => {
    e.preventDefault();
    const url = document.getElementById('pUrl').value.trim();
    if (!url) return;
    about.photos.push(url);
    saveAbout(about);
    slideIndex = about.photos.length - 1;
    renderSlides();
    restartTimer();
    e.target.reset();
    closeModal('photoModal');
  });

  // Remove current photo
  document.getElementById('delPhotoBtn').addEventListener('click', () => {
    if (!about.photos || !about.photos.length) return;
    about.photos.splice(slideIndex, 1);
    saveAbout(about);
    renderSlides();
    restartTimer();
  });

  // Edit info
  const editBtn = document.getElementById('editAboutBtn');
  const form = document.getElementById('aboutForm');
  editBtn.addEventListener('click', () => {
    document.getElementById('aName').value = about.name;
    document.getElementById('aRole').value = about.role;
    document.getElementById('aLocation').value = about.location;
    document.getElementById('aBio').value = about.bio;
    display.hidden = true;
    editBtn.hidden = true;
    form.hidden = false;
  });
  document.getElementById('cancelAbout').addEventListener('click', () => {
    form.hidden = true;
    display.hidden = false;
    editBtn.hidden = false;
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    about.name = document.getElementById('aName').value.trim() || defaultAbout.name;
    about.role = document.getElementById('aRole').value.trim();
    about.location = document.getElementById('aLocation').value.trim();
    about.bio = document.getElementById('aBio').value.trim();
    saveAbout(about);
    renderDisplay();
    form.hidden = true;
    display.hidden = false;
    editBtn.hidden = false;
  });

  renderDisplay();
  renderSlides();
  restartTimer();
})();


/* ============================================
   DATA LAYER — proyectos por categoría (CON DATOS POR DEFECTO)
============================================ */
const PROJECTS_KEY = 'kaizeen_projects_v3';
const CATEGORY_LABELS = { fotografia: 'Fotografía', publicidad: 'Publicidad', ilustraciones: 'Ilustraciones' };

// ===== DATOS POR DEFECTO DE PROYECTOS (SIEMPRE VISIBLES EN GITHUB PAGES) =====
const DEFAULT_PROJECTS = {
  fotografia: [
    {
      id: 'proj-maquillaje',
      title: 'Maquillaje Artístico',
      description: 'Proyecto de maquillaje editorial inspirado en el surrealismo. Una exploración de texturas, colores y formas que desafían los límites del maquillaje convencional.',
      cover: 'images/maquillajeartistico/DSC_0033.JPG',
      media: [
        { id: 'media-1', type: 'image', url: 'images/maquillajeartistico/DSC_0033.JPG', caption: 'Maquillaje editorial - Sesión 1' },
        { id: 'media-2', type: 'image', url: 'images/maquillajeartistico/DSC_0052.JPG', caption: 'Maquillaje editorial - Sesión 2' },
        { id: 'media-3', type: 'image', url: 'images/maquillajeartistico/DSC_0054.JPG', caption: 'Maquillaje editorial - Sesión 3' },
        { id: 'media-4', type: 'image', url: 'images/maquillajeartistico/DSC_0057.JPG', caption: 'Maquillaje editorial - Sesión 4' },
        { id: 'media-5', type: 'image', url: 'images/maquillajeartistico/DSC_0058.JPG', caption: 'Maquillaje editorial - Sesión 5' },
        { id: 'media-6', type: 'image', url: 'images/maquillajeartistico/DSC_0060.JPG', caption: 'Maquillaje editorial - Sesión 6' },
        { id: 'media-7', type: 'image', url: 'images/maquillajeartistico/DSC_0062.JPG', caption: 'Maquillaje editorial - Sesión 7' },
        { id: 'media-8', type: 'image', url: 'images/maquillajeartistico/DSC_0063.JPG', caption: 'Maquillaje editorial - Sesión 8' },
        { id: 'media-9', type: 'image', url: 'images/maquillajeartistico/DSC_0065.JPG', caption: 'Maquillaje editorial - Sesión 9' },
        { id: 'media-10', type: 'image', url: 'images/maquillajeartistico/DSC_0067.JPG', caption: 'Maquillaje editorial - Sesión 10' },
        { id: 'media-11', type: 'image', url: 'images/maquillajeartistico/DSC_0068.JPG', caption: 'Maquillaje editorial - Sesión 11' },
        { id: 'media-12', type: 'image', url: 'images/maquillajeartistico/DSC_0070.JPG', caption: 'Maquillaje editorial - Sesión 12' },
        { id: 'media-13', type: 'image', url: 'images/maquillajeartistico/DSC_0072.JPG', caption: 'Maquillaje editorial - Sesión 13' }
      ]
    },
    {
      id: 'proj-boudoir',
      title: 'Galería Boudoir',
      description: 'Sesión de fotografía boudoir que celebra la intimidad, la luz y la belleza natural. Un espacio donde la vulnerabilidad se convierte en fortaleza.',
      cover: 'images/DSC_0010.JPG',
      media: [
        { id: 'media-b1', type: 'image', url: 'images/DSC_0010.JPG', caption: 'Boudoir - Luz natural' },
        { id: 'media-b2', type: 'image', url: 'images/DSC_0020.JPG', caption: 'Boudoir - Juego de sombras' },
        { id: 'media-b3', type: 'image', url: 'images/DSC_0042.JPG', caption: 'Boudoir - Intimidad' }
      ]
    },
    {
      id: 'proj-casuales',
      title: 'Casuales',
      description: 'Fotografía de retrato en entornos cotidianos. Capturando la esencia de las personas en su día a día, sin artificios.',
      cover: 'images/DSC_0043.JPG',
      media: [
        { id: 'media-c1', type: 'image', url: 'images/DSC_0043.JPG', caption: 'Retrato casual 1' },
        { id: 'media-c2', type: 'image', url: 'images/DSC_0059.JPG', caption: 'Retrato casual 2' },
        { id: 'media-c3', type: 'image', url: 'images/DSC_0066.JPG', caption: 'Retrato casual 3' }
      ]
    }
  ],
  publicidad: [
    {
      id: 'proj-ad-1',
      title: 'Campaña Editorial',
      description: 'Campaña publicitaria para revista de moda. Dirección de arte y fotografía para editorial de lujo.',
      cover: 'images/DSC_0006.JPG',
      media: [
        { id: 'media-ad1', type: 'image', url: 'images/DSC_0006.JPG', caption: 'Editorial - Portada' },
        { id: 'media-ad2', type: 'image', url: 'images/DSC_0010.JPG', caption: 'Editorial - Interior' }
      ]
    }
  ],
  ilustraciones: [
    {
      id: 'proj-ill-1',
      title: 'Serie Digital',
      description: 'Ilustraciones digitales que exploran el surrealismo y la identidad visual contemporánea.',
      cover: 'images/Dibujando.png',
      media: [
        { id: 'media-ill1', type: 'image', url: 'images/Dibujando.png', caption: 'Ilustración 1' },
        { id: 'media-ill2', type: 'image', url: 'images/saltando.png', caption: 'Ilustración 2' }
      ]
    }
  ]
};

function loadProjects(){
  try{
    const raw = JSON.parse(localStorage.getItem(PROJECTS_KEY));
    if (raw) {
      // Combinar datos guardados con los por defecto
      const merged = { ...DEFAULT_PROJECTS };
      // Para cada categoría, si hay datos guardados, los usamos
      Object.keys(raw).forEach(cat => {
        if (raw[cat] && raw[cat].length > 0) {
          merged[cat] = raw[cat];
        }
      });
      return merged;
    }
  }catch(e){}
  return JSON.parse(JSON.stringify(DEFAULT_PROJECTS)); // Copia profunda
}

function saveProjects(data){ 
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(data)); 
}


/* ============================================
   HOME — contadores de proyectos por categoría
============================================ */
(function categoryCounts(){
  const counters = document.querySelectorAll('[data-cat-count]');
  if (!counters.length) return;
  const data = loadProjects();
  counters.forEach(el => {
    const cat = el.dataset.catCount;
    const n = (data[cat] || []).length;
    el.textContent = n === 0 ? 'Sin proyectos aún' : (n === 1 ? '1 proyecto' : `${n} proyectos`);
  });
})();


/* ============================================
   CATEGORY PAGE — portafolio-*.html
============================================ */
(function categoryPage(){
  if (document.body.dataset.page !== 'category') return;

  const category = document.body.dataset.category;
  const grid = document.getElementById('projectGrid');
  const empty = document.getElementById('emptyState');
  const countEl = document.getElementById('projectCount');

  let data = loadProjects();

  function render(){
    const list = data[category] || [];
    countEl.textContent = list.length === 0 ? 'Sin proyectos aún' : (list.length === 1 ? '1 proyecto' : `${list.length} proyectos`);
    empty.hidden = list.length !== 0;

    grid.innerHTML = list.map(p => `
      <article class="card reveal in" data-id="${p.id}" data-focus tabindex="0">
        ${p.cover
          ? `<img src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.title)}" loading="lazy">`
          : `<div class="card-fallback">${escapeHtml(p.title)}</div>`}
        <div class="card-info">
          <span class="card-cat">${escapeHtml(CATEGORY_LABELS[category] || category)}</span>
          <h3 class="card-title">${escapeHtml(p.title)}</h3>
        </div>
        <button class="card-del" data-del="${p.id}" aria-label="Eliminar proyecto" data-focus>✕</button>
      </article>
    `).join('');

    grid.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target.closest('[data-del]')) return;
        window.location.href = `proyecto.html?cat=${encodeURIComponent(category)}&id=${encodeURIComponent(card.dataset.id)}`;
      });
      card.addEventListener('keypress', e => {
        if (e.key === 'Enter') window.location.href = `proyecto.html?cat=${encodeURIComponent(category)}&id=${encodeURIComponent(card.dataset.id)}`;
      });
    });

    grid.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        if (!confirm('¿Eliminar este proyecto? Esta acción no se puede deshacer.')) return;
        data[category] = data[category].filter(p => p.id !== btn.dataset.del);
        saveProjects(data);
        render();
      });
    });
  }

  const addBtn = document.getElementById('openAddProject');
  if (addBtn) {
    addBtn.addEventListener('click', () => openModal('addModal'));
  }

  const form = document.getElementById('projectForm');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('fTitle').value.trim();
      const description = document.getElementById('fDesc').value.trim();
      const cover = document.getElementById('fImage').value.trim();
      if (!title) return;

      const project = { id: uid('proj'), title, description, cover, media: [] };
      data[category] = data[category] || [];
      data[category].push(project);
      saveProjects(data);
      e.target.reset();
      closeModal('addModal');
      render();
    });
  }

  render();
})();


/* ============================================
   PROJECT DETAIL PAGE — proyecto.html
============================================ */
(function projectPage(){
  if (document.body.dataset.page !== 'project') return;

  const params = new URLSearchParams(window.location.search);
  const category = params.get('cat');
  const id = params.get('id');

  const missingEl = document.getElementById('projectMissing');
  const contentEl = document.getElementById('projectContent');

  let data = loadProjects();
  const list = data[category] || [];
  const project = list.find(p => p.id === id);

  if (!category || !id || !project){
    missingEl.hidden = false;
    contentEl.hidden = true;
    return;
  }

  missingEl.hidden = true;
  contentEl.hidden = false;

  document.title = `${project.title} — Kaizeen`;
  document.getElementById('backLink').textContent = `← Volver a ${CATEGORY_LABELS[category] || category}`;
  document.getElementById('backLink').href = `portafolio-${category}.html`;
  document.getElementById('pCategory').textContent = CATEGORY_LABELS[category] || category;

  let editing = false;

  function renderHeader(){
    document.getElementById('pTitle').textContent = project.title;
    document.getElementById('pDesc').textContent = project.description || 'Sin descripción todavía.';
  }

  function mediaEmbed(item){
    const url = escapeHtml(item.url);
    if (item.type === 'video'){
      const yt = item.url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{6,})/);
      const vimeo = item.url.match(/vimeo\.com\/(\d+)/);
      if (yt) return `<iframe src="https://www.youtube.com/embed/${yt[1]}" allowfullscreen loading="lazy"></iframe>`;
      if (vimeo) return `<iframe src="https://player.vimeo.com/video/${vimeo[1]}" allowfullscreen loading="lazy"></iframe>`;
      return `<video src="${url}" controls preload="metadata"></video>`;
    }
    return `<img src="${url}" alt="${escapeHtml(item.caption || project.title)}" loading="lazy">`;
  }

  function renderGallery(){
    const gallery = document.getElementById('mediaGallery');
    const emptyMedia = document.getElementById('mediaEmpty');
    const media = project.media || [];
    emptyMedia.hidden = media.length !== 0;

    gallery.innerHTML = media.map(item => `
      <div class="media-item" data-media-id="${item.id}">
        ${mediaEmbed(item)}
        ${editing ? `<button class="media-remove" data-remove-media="${item.id}" aria-label="Quitar" data-focus>✕</button>` : ''}
        ${item.caption ? `<p class="media-caption">${escapeHtml(item.caption)}</p>` : ''}
      </div>
    `).join('');

    gallery.querySelectorAll('[data-remove-media]').forEach(btn => {
      btn.addEventListener('click', () => {
        project.media = project.media.filter(m => m.id !== btn.dataset.removeMedia);
        persist();
        renderGallery();
      });
    });
  }

  function persist(){
    const idx = data[category].findIndex(p => p.id === project.id);
    if (idx > -1) data[category][idx] = project;
    saveProjects(data);
  }

  function setEditing(state){
    editing = state;
    document.getElementById('mediaToolbar').hidden = !editing;
    document.getElementById('toggleEdit').textContent = editing ? '✕ Salir de edición' : '✎ Editar proyecto';
    document.getElementById('editForm').hidden = !editing;
    document.getElementById('pDesc').hidden = editing;
    if (editing){
      document.getElementById('eTitle').value = project.title;
      document.getElementById('eDesc').value = project.description || '';
    }
    renderGallery();
  }

  document.getElementById('toggleEdit').addEventListener('click', () => setEditing(!editing));

  document.getElementById('editForm').addEventListener('submit', e => {
    e.preventDefault();
    project.title = document.getElementById('eTitle').value.trim() || project.title;
    project.description = document.getElementById('eDesc').value.trim();
    persist();
    renderHeader();
    document.title = `${project.title} — Kaizeen`;
  });

  document.getElementById('deleteProject').addEventListener('click', () => {
    if (!confirm('¿Eliminar este proyecto por completo? Esta acción no se puede deshacer.')) return;
    data[category] = data[category].filter(p => p.id !== project.id);
    saveProjects(data);
    window.location.href = `portafolio-${category}.html`;
  });

  document.getElementById('openAddMedia').addEventListener('click', () => openModal('addMediaModal'));

  document.getElementById('mediaForm').addEventListener('submit', e => {
    e.preventDefault();
    const type = document.getElementById('mType').value;
    const url = document.getElementById('mUrl').value.trim();
    const caption = document.getElementById('mCaption').value.trim();
    if (!url) return;

    project.media = project.media || [];
    project.media.push({ id: uid('media'), type, url, caption });
    persist();
    e.target.reset();
    closeModal('addMediaModal');
    renderGallery();
  });

  renderHeader();
  renderGallery();
})();