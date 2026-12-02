/* ============================================
   KAIZEEN — script.js
   - Sitio público = solo lectura
   - Modo edición privado (solo Isa) con contraseña
   - Fotos y videos dentro de cada proyecto
   - "Exportar cambios" genera site-data.js para publicar
============================================ */

/* ---------------------------------------------------------
   CONFIGURACIÓN — CAMBIA ESTA CONTRASEÑA
   Para entrar al modo edición abre cualquier página con ?admin
   Ej: index.html?admin
--------------------------------------------------------- */
const ADMIN_PASSWORD = 'Bell@1221';

const ADMIN_FLAG = 'kaizeen_is_admin';
const DRAFT_KEY = 'kaizeen_draft_v1';

/* ---------- helpers ---------- */
function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str == null ? '' : str;
  return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function uid(prefix){ return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7); }
function $(id){ return document.getElementById(id); }
function clone(o){ return JSON.parse(JSON.stringify(o)); }

/* Detecta si un enlace/ruta es imagen, video propio o video de YouTube/Vimeo */
function classifyMedia(src){
  const u = (src || '').trim();
  let m = u.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/);
  if (m) return { type: 'embed', src: 'https://www.youtube.com/embed/' + m[1] };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return { type: 'embed', src: 'https://player.vimeo.com/video/' + m[1] };
  if (/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(u)) return { type: 'video', src: u };
  return { type: 'image', src: u };
}

/* Carga site-data.js (tus cambios publicados) y luego arranca el sitio */
(function loadPublished(){
  const s = document.createElement('script');
  s.src = 'site-data.js';
  s.onload = s.onerror = boot;
  document.head.appendChild(s);
})();

function boot(){
  if (boot.done) return;
  boot.done = true;

  const PUBLISHED = window.SITE_DATA || {};
  const CATEGORY_LABELS = { fotografia: 'Fotografía', publicidad: 'Publicidad', ilustraciones: 'Ilustraciones' };

  /* ======================================================
     MODO ADMIN
  ====================================================== */
  let isAdmin = false;
  try { isAdmin = localStorage.getItem(ADMIN_FLAG) === '1'; } catch(e){}

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('admin')){
    if (!isAdmin){
      const pw = prompt('Contraseña de edición:');
      if (pw === ADMIN_PASSWORD){
        isAdmin = true;
        try { localStorage.setItem(ADMIN_FLAG, '1'); } catch(e){}
      } else if (pw !== null){
        alert('Contraseña incorrecta.');
      }
    }
    urlParams.delete('admin');
    const q = urlParams.toString();
    history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash);
  }
  document.body.classList.toggle('is-admin', isAdmin);

  /* Estilos del modo edición y de la galería (inyectados aquí) */
  const css = document.createElement('style');
  css.textContent = `
    body:not(.is-admin) .admin-only{ display:none !important; }
    .admin-bar{
      position:fixed; bottom:18px; left:50%; transform:translateX(-50%); z-index:900;
      display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:center;
      background:#000; color:#EADCB9; padding:10px 16px; border-radius:40px;
      font-size:.72rem; letter-spacing:.06em; text-transform:uppercase;
      box-shadow:0 10px 30px rgba(0,0,0,.4); max-width:94vw;
    }
    .admin-bar .dot-live{ width:8px; height:8px; border-radius:50%; background:#EA9C3F; display:inline-block; margin-right:6px; }
    .admin-bar button{ cursor:pointer; padding:7px 13px; border-radius:30px; border:1px solid rgba(234,220,185,.4); font-size:.68rem; letter-spacing:.06em; text-transform:uppercase; }
    .admin-bar button:hover{ background:#EA9C3F; color:#4D0E13; border-color:#EA9C3F; }
    .media-item{ margin:0; }
    .media-cover{
      position:absolute; top:10px; left:10px; z-index:2; font-size:.65rem; letter-spacing:.06em; text-transform:uppercase;
      background:rgba(0,0,0,.6); color:#fff; padding:6px 10px; border-radius:30px; opacity:0; transition:opacity .2s ease; cursor:pointer;
    }
    .media-item:hover .media-cover, .media-item:hover .media-remove{ opacity:1; }
    .media-cover.is-cover{ background:#EA9C3F; color:#4D0E13; opacity:1; }
    .media-item video{ background:#000; }
    .media-item.is-embed iframe{ aspect-ratio:16/9; }
    .project-form input[type=file]{ background:#fff; padding:10px; }
    .card img.card-cover{ opacity:.85; }
  `;
  document.head.appendChild(css);

  /* ======================================================
     DATOS (públicos = solo lectura; admin = borrador local)
  ====================================================== */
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

  const DEFAULT_PROJECTS = {
    fotografia: [
      { id: 'proj-maquillaje', title: 'Maquillaje Artístico', description: 'Proyecto de maquillaje editorial inspirado en el surrealismo. Una exploración de texturas, colores y formas que desafían los límites del maquillaje convencional.', cover: '', media: [] },
      { id: 'proj-boudoir', title: 'Galería Boudoir', description: 'Sesión de fotografía boudoir que celebra la intimidad, la luz y la belleza natural. Un espacio donde la vulnerabilidad se convierte en fortaleza.', cover: '', media: [] },
      { id: 'proj-casuales', title: 'Casuales', description: 'Fotografía de retrato en entornos cotidianos. Capturando la esencia de las personas en su día a día, sin artificios.', cover: '', media: [] }
    ],
    publicidad: [
      { id: 'proj-ad-1', title: 'Campaña Editorial', description: 'Campaña publicitaria para revista de moda. Dirección de arte y fotografía para editorial de lujo.', cover: '', media: [] }
    ],
    ilustraciones: [
      { id: 'proj-ill-1', title: 'Serie Digital', description: 'Ilustraciones digitales que exploran el surrealismo y la identidad visual contemporánea.', cover: '', media: [] }
    ]
  };

  function readDraft(){
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch(e){ return null; }
  }
  // Si ya tenías cambios guardados con la versión anterior, los recupera (solo en modo admin)
  function readOldData(){
    let about = null, projects = null;
    try { about = JSON.parse(localStorage.getItem('kaizeen_about_v1')); } catch(e){}
    try { projects = JSON.parse(localStorage.getItem('kaizeen_projects_v3')); } catch(e){}
    return (about || projects) ? { about, projects } : null;
  }

  function loadState(){
    const base = { about: { ...defaultAbout, ...(PUBLISHED.about || {}) }, projects: clone(DEFAULT_PROJECTS) };
    if (PUBLISHED.projects){
      Object.keys(PUBLISHED.projects).forEach(c => { base.projects[c] = clone(PUBLISHED.projects[c]); });
    }
    if (isAdmin){
      const d = readDraft() || readOldData();
      if (d){
        if (d.about) base.about = { ...base.about, ...d.about };
        if (d.projects) Object.keys(d.projects).forEach(c => {
          if (Array.isArray(d.projects[c])) base.projects[c] = d.projects[c];
        });
      }
    }
    return base;
  }

  const state = loadState();

  // Solo el admin guarda. Un visitante nunca persiste nada.
  function save(){
    if (!isAdmin) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ about: state.about, projects: state.projects })); } catch(e){
      alert('No se pudo guardar el borrador (almacenamiento lleno).');
    }
  }

  function exportData(){
    const txt = '/* Generado desde el modo edición de Kaizeen.\n   Reemplaza el archivo site-data.js de tu carpeta con este y vuelve a publicar. */\nwindow.SITE_DATA = ' +
      JSON.stringify({ about: state.about, projects: state.projects }, null, 2) + ';\n';
    const blob = new Blob([txt], { type: 'text/javascript' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'site-data.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  if (isAdmin){
    const bar = document.createElement('div');
    bar.className = 'admin-bar';
    bar.innerHTML = `
      <span><span class="dot-live"></span>Modo edición</span>
      <button type="button" id="admExport">Exportar cambios</button>
      <button type="button" id="admDiscard">Descartar borrador</button>
      <button type="button" id="admExit">Salir</button>`;
    document.body.appendChild(bar);
    $('admExport').addEventListener('click', exportData);
    $('admDiscard').addEventListener('click', () => {
      if (!confirm('Se descartarán los cambios que no hayas exportado y se volverá a lo publicado. ¿Continuar?')) return;
      try {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.removeItem('kaizeen_about_v1');
        localStorage.removeItem('kaizeen_projects_v3');
      } catch(e){}
      location.reload();
    });
    $('admExit').addEventListener('click', () => {
      try { localStorage.removeItem(ADMIN_FLAG); } catch(e){}
      location.reload();
    });
  }

  // Marca los controles de edición como solo-admin
  ['editAboutBtn', 'addPhotoBtn', 'delPhotoBtn', 'openAddProject', 'toggleEdit', 'deleteProject', 'openAddMedia']
    .forEach(id => { const el = $(id); if (el) el.classList.add('admin-only'); });

  const yearEl = $('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Custom cursor ---------- */
  (function cursor(){
    const ring = $('cursorRing');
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
    document.querySelectorAll('[data-focus]').forEach(el => { el.dataset.cursorBound = '1'; bind(el); });

    const mo = new MutationObserver(() => {
      document.querySelectorAll('[data-focus]').forEach(el => {
        if (!el.dataset.cursorBound){ el.dataset.cursorBound = '1'; bind(el); }
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('mouseleave', () => ring.style.opacity = 0);
    document.addEventListener('mouseenter', () => ring.style.opacity = 1);
  })();

  /* ---------- Mobile menu ---------- */
  (function mobileMenu(){
    const btn = $('menuBtn');
    const menu = $('mobileMenu');
    if (!btn || !menu) return;
    btn.addEventListener('click', () => {
      menu.classList.toggle('open');
      btn.classList.toggle('open');
    });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));
  })();

  /* ---------- Active dot on scroll (home) ---------- */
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
        if (e.isIntersecting){ e.target.classList.add('in'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(t => obs.observe(t));
  })();

  /* ---------- Modales ---------- */
  function openModal(id){
    const m = $(id);
    if (!m) return;
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id){
    const m = $(id);
    if (!m) return;
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')){
      document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id));
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id));
  });

  /* ============================================
     SOBRE MÍ (home) — editable solo en modo admin
  ============================================ */
  (function aboutMe(){
    const display = $('aboutDisplay');
    if (!display) return;

    let about = state.about;
    let slideIndex = 0;
    let slideTimer = null;

    // Permite rutas como images/foto.jpg además de https://
    const pUrl = $('pUrl');
    if (pUrl){ pUrl.type = 'text'; pUrl.placeholder = 'images/mi-foto.jpg  o  https://...'; }

    function renderDisplay(){
      display.innerHTML = `
        <h3>${escapeHtml(about.name)}</h3>
        <span class="role">${escapeHtml(about.role)}</span>
        <span class="location">${escapeHtml(about.location)}</span>
        <p class="bio ${about.bio ? '' : 'placeholder'}">${about.bio ? escapeHtml(about.bio) : 'Aún no hay biografía.'}</p>
      `;
    }

    function renderSlides(){
      const track = $('aboutSlides');
      const dots = $('aboutDots');
      const empty = $('aboutSlidesEmpty');
      const delBtn = $('delPhotoBtn');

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
      if (about.photos && about.photos.length > 1) slideTimer = setInterval(nextSlide, 4200);
    }

    if (isAdmin){
      $('addPhotoBtn').addEventListener('click', () => openModal('photoModal'));
      $('photoForm').addEventListener('submit', e => {
        e.preventDefault();
        const url = $('pUrl').value.trim();
        if (!url) return;
        about.photos.push(url);
        save();
        slideIndex = about.photos.length - 1;
        renderSlides();
        restartTimer();
        e.target.reset();
        closeModal('photoModal');
      });

      $('delPhotoBtn').addEventListener('click', () => {
        if (!about.photos || !about.photos.length) return;
        about.photos.splice(slideIndex, 1);
        save();
        renderSlides();
        restartTimer();
      });

      const editBtn = $('editAboutBtn');
      const form = $('aboutForm');
      editBtn.addEventListener('click', () => {
        $('aName').value = about.name;
        $('aRole').value = about.role;
        $('aLocation').value = about.location;
        $('aBio').value = about.bio;
        display.hidden = true;
        editBtn.hidden = true;
        form.hidden = false;
      });
      $('cancelAbout').addEventListener('click', () => {
        form.hidden = true; display.hidden = false; editBtn.hidden = false;
      });
      form.addEventListener('submit', e => {
        e.preventDefault();
        about.name = $('aName').value.trim() || defaultAbout.name;
        about.role = $('aRole').value.trim();
        about.location = $('aLocation').value.trim();
        about.bio = $('aBio').value.trim();
        save();
        renderDisplay();
        form.hidden = true; display.hidden = false; editBtn.hidden = false;
      });
    }

    renderDisplay();
    renderSlides();
    restartTimer();
  })();

  /* ============================================
     HOME — contadores por categoría
  ============================================ */
  (function categoryCounts(){
    const counters = document.querySelectorAll('[data-cat-count]');
    if (!counters.length) return;
    counters.forEach(el => {
      const n = (state.projects[el.dataset.catCount] || []).length;
      el.textContent = n === 0 ? 'Sin proyectos aún' : (n === 1 ? '1 proyecto' : `${n} proyectos`);
    });
  })();

  /* ============================================
     PÁGINA DE CATEGORÍA — portafolio-*.html
  ============================================ */
  function projectCover(p){
    if (p.cover) return p.cover;
    const img = (p.media || []).find(m => m.type === 'image');
    return img ? img.src : '';
  }

  (function categoryPage(){
    if (document.body.dataset.page !== 'category') return;

    const category = document.body.dataset.category;
    const grid = $('projectGrid');
    const empty = $('emptyState');
    const countEl = $('projectCount');
    const data = state.projects;

    function render(){
      const list = data[category] || [];
      if (countEl) countEl.textContent = list.length === 0 ? 'Sin proyectos aún' : (list.length === 1 ? '1 proyecto' : `${list.length} proyectos`);
      if (empty) empty.hidden = list.length !== 0;

      grid.innerHTML = list.map(p => {
        const cover = projectCover(p);
        return `
        <article class="card reveal in" data-id="${escapeHtml(p.id)}" data-focus tabindex="0">
          ${cover
            ? `<img class="card-cover" src="${escapeHtml(cover)}" alt="${escapeHtml(p.title)}" loading="lazy">`
            : `<div class="card-fallback">${escapeHtml(p.title)}</div>`}
          <div class="card-info">
            <span class="card-cat">${escapeHtml(CATEGORY_LABELS[category] || category)}</span>
            <h3 class="card-title">${escapeHtml(p.title)}</h3>
          </div>
          <button class="card-del admin-only" data-del="${escapeHtml(p.id)}" aria-label="Eliminar proyecto" data-focus>✕</button>
        </article>`;
      }).join('');

      const go = id => { window.location.href = `proyecto.html?cat=${encodeURIComponent(category)}&id=${encodeURIComponent(id)}`; };
      grid.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', e => {
          if (e.target.closest('[data-del]')) return;
          go(card.dataset.id);
        });
        card.addEventListener('keypress', e => { if (e.key === 'Enter') go(card.dataset.id); });
      });

      grid.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          if (!isAdmin) return;
          if (!confirm('¿Eliminar este proyecto? Esta acción no se puede deshacer.')) return;
          data[category] = data[category].filter(p => p.id !== btn.dataset.del);
          save();
          render();
        });
      });
    }

    const addBtn = $('openAddProject');
    if (addBtn && isAdmin) addBtn.addEventListener('click', () => openModal('addModal'));

    const form = $('projectForm');
    if (form && isAdmin){
      form.addEventListener('submit', e => {
        e.preventDefault();
        const title = $('fTitle').value.trim();
        const description = $('fDesc') ? $('fDesc').value.trim() : '';
        if (!title) return;
        data[category] = data[category] || [];
        data[category].push({ id: uid('proj'), title, description, cover: '', media: [] });
        save();
        e.target.reset();
        closeModal('addModal');
        render();
      });
    }

    render();
  })();

  /* ============================================
     PÁGINA DE PROYECTO — proyecto.html
     (fotos y videos dentro del proyecto)
  ============================================ */
  (function projectPage(){
    if (document.body.dataset.page !== 'project') return;

    const params = new URLSearchParams(window.location.search);
    const category = params.get('cat');
    const id = params.get('id');

    const missingEl = $('projectMissing');
    const contentEl = $('projectContent');

    const list = state.projects[category] || [];
    const project = list.find(p => p.id === id);

    if (!category || !id || !project){
      if (missingEl) missingEl.hidden = false;
      if (contentEl) contentEl.hidden = true;
      return;
    }
    if (missingEl) missingEl.hidden = true;
    if (contentEl) contentEl.hidden = false;
    project.media = project.media || [];

    document.title = `${project.title} — Kaizeen`;
    $('backLink').textContent = `← Volver a ${CATEGORY_LABELS[category] || category}`;
    $('backLink').href = `portafolio-${category}.html`;
    $('pCategory').textContent = CATEGORY_LABELS[category] || category;

    const gallery = $('mediaGallery');
    const emptyMedia = $('mediaEmpty');
    const toolbar = $('mediaToolbar');
    let editing = false;

    function renderHeader(){
      $('pTitle').textContent = project.title;
      $('pDesc').textContent = project.description || '';
    }

    function mediaHtml(m){
      const src = escapeHtml(m.src);
      let inner;
      if (m.type === 'video') inner = `<video src="${src}" controls preload="metadata" playsinline></video>`;
      else if (m.type === 'embed') inner = `<iframe src="${src}" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
      else inner = `<img src="${src}" alt="${escapeHtml(m.caption || project.title)}" loading="lazy">`;

      const tools = editing ? `
        <button class="media-remove" data-rm="${escapeHtml(m.id)}" aria-label="Quitar" type="button">✕</button>
        ${m.type === 'image' ? `<button class="media-cover ${project.cover === m.src ? 'is-cover' : ''}" data-cover="${escapeHtml(m.id)}" type="button">${project.cover === m.src ? 'Portada ✓' : 'Usar de portada'}</button>` : ''}` : '';

      return `<figure class="media-item ${m.type === 'embed' ? 'is-embed' : ''}">
        ${inner}${tools}
        ${m.caption ? `<figcaption class="media-caption">${escapeHtml(m.caption)}</figcaption>` : ''}
      </figure>`;
    }

    function renderGallery(){
      if (emptyMedia) emptyMedia.hidden = project.media.length !== 0;
      gallery.innerHTML = project.media.map(mediaHtml).join('');
    }

    gallery.addEventListener('click', e => {
      if (!isAdmin) return;
      const rm = e.target.closest('[data-rm]');
      const cv = e.target.closest('[data-cover]');
      if (rm){
        if (!confirm('¿Quitar este elemento del proyecto?')) return;
        const item = project.media.find(m => m.id === rm.dataset.rm);
        project.media = project.media.filter(m => m.id !== rm.dataset.rm);
        if (item && project.cover === item.src) project.cover = '';
        save(); renderGallery();
      } else if (cv){
        const item = project.media.find(m => m.id === cv.dataset.cover);
        if (item){ project.cover = item.src; save(); renderGallery(); }
      }
    });

    function setEditing(state_){
      if (!isAdmin) return;
      editing = state_;
      if (toolbar) toolbar.hidden = !editing;
      $('toggleEdit').textContent = editing ? '✕ Salir de edición' : '✎ Editar proyecto';
      $('editForm').hidden = !editing;
      $('pDesc').hidden = editing;
      if (editing){
        $('eTitle').value = project.title;
        $('eDesc').value = project.description || '';
      }
      renderGallery();
    }

    /* ----- Ventana "Agregar fotos / videos" (creada aquí) ----- */
    function ensureMediaModal(){
      let m = $('mediaModalJS');
      if (m) return m;
      m = document.createElement('div');
      m.className = 'modal';
      m.id = 'mediaModalJS';
      m.setAttribute('aria-hidden', 'true');
      m.innerHTML = `
        <div class="modal-backdrop" data-close></div>
        <div class="modal-panel" role="dialog" aria-modal="true">
          <button class="modal-close" data-close aria-label="Cerrar" type="button">✕</button>
          <span class="modal-cat">Proyecto</span>
          <h3 class="modal-title">Agregar fotos o videos</h3>
          <form id="mediaFormJS" class="project-form">
            <label>Archivos de tu computador (varios a la vez)
              <input type="file" id="mFiles" accept="image/*,video/*" multiple>
            </label>
            <label>…o un enlace / ruta (imagen, video .mp4, YouTube o Vimeo)
              <input type="text" id="mUrl" placeholder="https://youtu.be/...  o  media/mi-video.mp4">
            </label>
            <label>Descripción (opcional)
              <input type="text" id="mCaption" placeholder="Pie de foto o video">
            </label>
            <button type="submit" class="btn-ghost">Agregar</button>
          </form>
          <p class="form-hint">Los archivos que elijas del computador deben estar copiados en la carpeta <code>media/</code> de tu proyecto (junto a index.html) para verse al publicar. Para videos pesados es mejor subirlos a YouTube o Vimeo y pegar el enlace.</p>
        </div>`;
      document.body.appendChild(m);

      $('mediaFormJS').addEventListener('submit', e => {
        e.preventDefault();
        const caption = $('mCaption').value.trim();
        const items = [];
        Array.from($('mFiles').files).forEach(f => {
          items.push({ id: uid('m'), caption, ...classifyMedia('media/' + f.name) });
        });
        const url = $('mUrl').value.trim();
        if (url) items.push({ id: uid('m'), caption, ...classifyMedia(url) });
        if (!items.length){ alert('Elige un archivo o pega un enlace.'); return; }
        project.media.push(...items);
        save();
        e.target.reset();
        closeModal('mediaModalJS');
        renderGallery();
      });
      return m;
    }

    if (isAdmin){
      ensureMediaModal();

      let addBtn = $('openAddMedia');
      if (!addBtn && toolbar){
        addBtn = document.createElement('button');
        addBtn.id = 'openAddMedia';
        addBtn.type = 'button';
        addBtn.className = 'btn-add';
        toolbar.appendChild(addBtn);
      }
      if (addBtn){
        addBtn.textContent = '+ Agregar fotos / videos';
        addBtn.style.display = '';
        addBtn.classList.add('admin-only');
        addBtn.addEventListener('click', () => openModal('mediaModalJS'));
      }

      $('toggleEdit').addEventListener('click', () => setEditing(!editing));

      $('editForm').addEventListener('submit', e => {
        e.preventDefault();
        project.title = $('eTitle').value.trim() || project.title;
        project.description = $('eDesc').value.trim();
        save();
        renderHeader();
        document.title = `${project.title} — Kaizeen`;
      });

      $('deleteProject').addEventListener('click', () => {
        if (!confirm('¿Eliminar este proyecto por completo? Esta acción no se puede deshacer.')) return;
        state.projects[category] = state.projects[category].filter(p => p.id !== project.id);
        save();
        window.location.href = `portafolio-${category}.html`;
      });
    } else {
      if (toolbar) toolbar.hidden = true;
      const ef = $('editForm'); if (ef) ef.hidden = true;
    }

    renderHeader();
    renderGallery();
  })();
}