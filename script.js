/* ============================================
   KAIZEEN — script.js
   Cursor personalizado, navegación, portafolio dinámico
============================================ */

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Custom cursor ---------- */
(function cursor(){
  const ring = document.getElementById('cursorRing');
  if (!ring || window.matchMedia('(max-width: 860px)').matches) return;

  let x = window.innerWidth/2, y = window.innerHeight/2;
  let rx = x, ry = y;

  window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });

  function loop(){
    rx += (x - rx) * 0.2;
    ry += (y - ry) * 0.2;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  }
  loop();

  document.querySelectorAll('[data-focus]').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('active'));
    el.addEventListener('mouseleave', () => ring.classList.remove('active'));
  });

  document.addEventListener('mouseleave', () => ring.style.opacity = 0);
  document.addEventListener('mouseenter', () => ring.style.opacity = 1);
})();

/* ---------- Mobile menu ---------- */
(function mobileMenu(){
  const btn = document.getElementById('menuBtn');
  const menu = document.getElementById('mobileMenu');
  if (!btn) return;
  btn.addEventListener('click', () => {
    menu.classList.toggle('open');
    btn.classList.toggle('open');
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));
})();

/* ---------- Active dot on scroll ---------- */
(function activeDots(){
  const sections = document.querySelectorAll('main section[id]');
  const dots = document.querySelectorAll('.rail-dots .dot');
  if (!sections.length) return;

  const map = {};
  dots.forEach(d => { map[d.getAttribute('href').slice(1)] = d; });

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
  const targets = document.querySelectorAll(
    '.manifiesto-card, .proceso-step, .card, .contacto-title'
  );
  targets.forEach(t => t.classList.add('reveal'));

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting){
        e.target.classList.add('in');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach(t => obs.observe(t));
})();

/* ============================================
   PORTAFOLIO — datos, render, filtros, modal
============================================ */

const STORAGE_KEY = 'kaizeen_projects_v1';

// Proyectos base — edita este arreglo directamente para publicar
// proyectos fijos en el sitio (no dependen del navegador del visitante).
const BASE_PROJECTS = [
  {
    id: 'kaizeen-branding',
    title: 'Kaizeen',
    category: 'Branding',
    description: 'Sistema de identidad de marca personal: paleta cromática, tipografía, simbología y manual de marca completo.',
    image: '',
    link: ''
  },
  {
    id: 'deluxe',
    title: 'Deluxe',
    category: 'Identidad Visual',
    description: 'Sistema gráfico y dirección de arte para estudio creativo de producción musical.',
    image: '',
    link: ''
  },
  {
    id: 'teffy',
    title: 'Teffy — Once Senpai',
    category: 'Dirección de Arte',
    description: 'Concepto estético y dirección de arte para pieza audiovisual, explorando emoción y narrativa visual.',
    image: '',
    link: ''
  }
];

function loadUserProjects(){
  try{
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  }catch(e){ return []; }
}
function saveUserProjects(list){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let userProjects = loadUserProjects();
let activeFilter = 'all';

function allProjects(){
  return [...BASE_PROJECTS, ...userProjects];
}

function buildFilters(){
  const filters = document.getElementById('filters');
  const cats = ['all', ...new Set(allProjects().map(p => p.category))];
  filters.innerHTML = cats.map(c => `
    <button class="filter-btn ${c === activeFilter ? 'active' : ''}" data-filter="${escapeHtml(c)}" data-focus>
      ${c === 'all' ? 'Todos' : escapeHtml(c)}
    </button>`).join('');

  filters.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      buildFilters();
      renderGrid();
      attachCursorToNew();
    });
  });
}

function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function renderGrid(){
  const grid = document.getElementById('projectGrid');
  const empty = document.getElementById('emptyState');
  const list = allProjects().filter(p => activeFilter === 'all' || p.category === activeFilter);

  empty.hidden = list.length !== 0;
  grid.innerHTML = list.map(p => `
    <article class="card reveal in" data-id="${p.id}" data-focus tabindex="0">
      ${p.image
        ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy">`
        : `<div class="card-fallback">${escapeHtml(p.title)}</div>`}
      <div class="card-info">
        <span class="card-cat">${escapeHtml(p.category)}</span>
        <h3 class="card-title">${escapeHtml(p.title)}</h3>
      </div>
      ${p.userAdded ? `<button class="card-del" data-del="${p.id}" aria-label="Eliminar proyecto" data-focus>✕</button>` : ''}
    </article>
  `).join('');

  grid.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-del]')) return;
      openProjectModal(card.dataset.id);
    });
    card.addEventListener('keypress', (e) => { if (e.key === 'Enter') openProjectModal(card.dataset.id); });
  });

  grid.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.del;
      userProjects = userProjects.filter(p => p.id !== id);
      saveUserProjects(userProjects);
      buildFilters();
      renderGrid();
      attachCursorToNew();
    });
  });
}

function openProjectModal(id){
  const p = allProjects().find(p => p.id === id);
  if (!p) return;
  document.getElementById('modalCat').textContent = p.category;
  document.getElementById('modalTitle').textContent = p.title;
  document.getElementById('modalDesc').textContent = p.description || 'Sin descripción todavía.';
  const media = document.getElementById('modalMedia');
  media.innerHTML = p.image ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}">` : '';
  const link = document.getElementById('modalLink');
  if (p.link){ link.href = p.link; link.hidden = false; } else { link.hidden = true; }
  openModal('projectModal');
}

function attachCursorToNew(){
  if (window.matchMedia('(max-width: 860px)').matches) return;
  const ring = document.getElementById('cursorRing');
  document.querySelectorAll('[data-focus]').forEach(el => {
    el.removeEventListener('mouseenter', () => {});
    el.addEventListener('mouseenter', () => ring.classList.add('active'));
    el.addEventListener('mouseleave', () => ring.classList.remove('active'));
  });
}

/* ---------- Modal open/close (shared) ---------- */
function openModal(id){
  document.getElementById(id).classList.add('open');
  document.getElementById(id).setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeModal(id){
  document.getElementById(id).classList.remove('open');
  document.getElementById(id).setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
document.querySelectorAll('[data-close]').forEach(el => {
  el.addEventListener('click', () => {
    closeModal('projectModal');
    closeModal('addModal');
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){ closeModal('projectModal'); closeModal('addModal'); }
});

/* ---------- Add project form ---------- */
document.getElementById('openAddProject').addEventListener('click', () => openModal('addModal'));

document.getElementById('projectForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('fTitle').value.trim();
  const category = document.getElementById('fCategory').value.trim();
  const description = document.getElementById('fDesc').value.trim();
  const image = document.getElementById('fImage').value.trim();
  const link = document.getElementById('fLink').value.trim();

  if (!title || !category) return;

  const project = {
    id: 'user-' + Date.now(),
    title, category, description, image, link,
    userAdded: true
  };

  userProjects.push(project);
  saveUserProjects(userProjects);
  e.target.reset();
  closeModal('addModal');
  buildFilters();
  renderGrid();
  attachCursorToNew();
});

/* ---------- init ---------- */
buildFilters();
renderGrid();
attachCursorToNew();