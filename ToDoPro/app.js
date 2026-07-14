/* ============================================
   TO DO PRO - APP
   ============================================ */

let currentUser = null;
let tasks = [];
let editingTaskId = null;
let deleteTaskId = null;
let currentCategory = 'all';

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    createTestAccount();
    checkSession();
    const rp = document.getElementById('register-password');
    if (rp) rp.addEventListener('input', checkPasswordStrength);
});

/* ---------- Theme ---------- */
function initTheme() {
    const t = localStorage.getItem('todoProTheme') || 'light';
    document.documentElement.setAttribute('data-theme', t);
    updateThemeIcon(t);
}

function toggleTheme() {
    const c = document.documentElement.getAttribute('data-theme');
    const n = c === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', n);
    localStorage.setItem('todoProTheme', n);
    updateThemeIcon(n);
}

function updateThemeIcon(t) {
    document.querySelectorAll('.theme-toggle i').forEach(i => {
        i.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    });
}

/* ---------- Pages ---------- */
function showPage(p) {
    document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('page-' + p);
    if (el) { el.classList.add('active'); window.scrollTo(0, 0); }
}

function toggleMobileMenu() {
    document.getElementById('mobile-nav').classList.toggle('show');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

/* ---------- Test Account ---------- */
function createTestAccount() {
    let users = JSON.parse(localStorage.getItem('todoProUsers') || '[]');
    if (users.length === 0) {
        users.push({
            id: '1000',
            name: 'Mohamed',
            email: 'mohamed@gmail.com',
            password: btoa('123456')
        });
        localStorage.setItem('todoProUsers', JSON.stringify(users));
    }
}

/* ---------- Session ---------- */
function checkSession() {
    const s = localStorage.getItem('todoProSession');
    if (s) {
        currentUser = JSON.parse(s);
        loadTasks();
        enterDashboard(currentUser);
    }
}

/* ---------- Auth: Register ---------- */
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim().toLowerCase();
    const pass = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;

    if (pass !== confirm) { showNotification('Les mots de passe ne correspondent pas', 'error'); return; }
    if (pass.length < 6) { showNotification('Minimum 6 caracteres', 'error'); return; }

    let users = JSON.parse(localStorage.getItem('todoProUsers') || '[]');
    if (users.find(u => u.email === email)) { showNotification('Ce compte existe deja', 'error'); return; }

    users.push({ id: Date.now().toString(), name, email, password: btoa(pass) });
    localStorage.setItem('todoProUsers', JSON.stringify(users));
    document.getElementById('register-form').reset();
    showNotification('Compte cree ! Connectez-vous.', 'success');
    setTimeout(() => showPage('login'), 1200);
}

/* ---------- Auth: Login ---------- */
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const pass = document.getElementById('login-password').value;
    const users = JSON.parse(localStorage.getItem('todoProUsers') || '[]');
    const user = users.find(u => u.email === email && atob(u.password) === pass);

    if (!user) { showNotification('Email ou mot de passe incorrect', 'error'); return; }

    currentUser = { id: user.id, name: user.name, email: user.email };
    localStorage.setItem('todoProSession', JSON.stringify(currentUser));
    loadTasks();
    enterDashboard(currentUser);
    document.getElementById('login-form').reset();
    showNotification('Bienvenue ' + user.name + ' !', 'success');
}

/* ---------- Auth: Google ---------- */
function handleGoogleLogin() {
    const email = prompt('Entrez votre adresse email :');
    if (!email || !email.includes('@')) { showNotification('Email invalide', 'error'); return; }

    const autoName = email.split('@')[0].replace(/[._]/g, ' ');
    const name = prompt('Votre nom d\'affichage :', autoName.charAt(0).toUpperCase() + autoName.slice(1)) || autoName;

    let users = JSON.parse(localStorage.getItem('todoProUsers') || '[]');
    let user = users.find(u => u.email === email.toLowerCase());

    if (!user) {
        user = { id: Date.now().toString(), name, email: email.toLowerCase(), password: btoa('google_' + Date.now()) };
        users.push(user);
        localStorage.setItem('todoProUsers', JSON.stringify(users));
    }

    currentUser = { id: user.id, name: name || user.name, email: user.email };
    localStorage.setItem('todoProSession', JSON.stringify(currentUser));
    loadTasks();
    enterDashboard(currentUser);
    showNotification('Connecte en tant que ' + (name || user.name), 'success');
}

/* ---------- Auth: Logout ---------- */
function handleLogout() {
    localStorage.removeItem('todoProSession');
    currentUser = null;
    tasks = [];
    showPage('accueil');
    showNotification('Deconnexion reussie', 'info');
}

/* ---------- Dashboard ---------- */
function enterDashboard(user) {
    const ini = user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('user-avatar').textContent = ini;
    document.getElementById('user-avatar-top').textContent = ini;
    document.getElementById('user-name-display').textContent = user.name;
    document.getElementById('user-email-display').textContent = user.email;
    document.getElementById('user-name-top').textContent = user.name.split(' ')[0];
    showPage('dashboard');
    renderTasks();
    updateStats();
}

/* ---------- Tasks: Load/Save ---------- */
function loadTasks() { tasks = JSON.parse(localStorage.getItem('tasks_' + currentUser.id) || '[]'); }
function saveTasks() { localStorage.setItem('tasks_' + currentUser.id, JSON.stringify(tasks)); }

/* ---------- Tasks: Render ---------- */
function renderTasks() {
    const container = document.getElementById('tasks-container');
    const empty = document.getElementById('empty-state');
    const filtered = getFiltered();

    container.querySelectorAll('.task-card').forEach(c => c.remove());

    if (filtered.length === 0) { empty.style.display = 'block'; return; }
    empty.style.display = 'none';

    const catLabels = { work: 'Travail', personal: 'Personnel', health: 'Sante', study: 'Etudes', other: 'Autre' };
    const priLabels = { high: 'Haute', medium: 'Moyenne', low: 'Basse' };
    const statLabels = { pending: 'En attente', progress: 'En cours', done: 'Terminee' };

    filtered.forEach(t => {
        const card = document.createElement('div');
        card.className = 'task-card' + (t.status === 'done' ? ' completed' : '');

        const dateStr = t.dueDate ? `<span class="task-date"><i class="fas fa-calendar-alt"></i> ${fmtDate(t.dueDate)}</span>` : '';

        card.innerHTML = `
            <div class="task-check ${t.status === 'done' ? 'checked' : ''}" onclick="toggleStatus('${t.id}')">
                ${t.status === 'done' ? '<i class="fas fa-check"></i>' : ''}
            </div>
            <div class="task-body">
                <div class="task-title">${esc(t.title)}</div>
                ${t.description ? `<div class="task-desc">${esc(t.description)}</div>` : ''}
                <div class="task-meta">
                    <span class="badge badge-cat"><i class="fas fa-tag"></i> ${catLabels[t.category] || t.category}</span>
                    <span class="badge badge-${t.priority}"><i class="fas fa-flag"></i> ${priLabels[t.priority]}</span>
                    <span class="badge badge-${t.status}"><i class="fas fa-circle"></i> ${statLabels[t.status]}</span>
                    ${dateStr}
                </div>
            </div>
            <div class="task-actions">
                <button class="task-btn" onclick="editTask('${t.id}')" title="Modifier"><i class="fas fa-pen"></i></button>
                <button class="task-btn del" onclick="confirmDelete('${t.id}')" title="Supprimer"><i class="fas fa-trash"></i></button>
            </div>`;
        container.appendChild(card);
    });

    updateStats();
}

function fmtDate(d) {
    const dt = new Date(d);
    return dt.getDate().toString().padStart(2, '0') + '/' + (dt.getMonth() + 1).toString().padStart(2, '0') + '/' + dt.getFullYear();
}

function esc(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

/* ---------- Tasks: CRUD ---------- */
function openTaskModal(id) {
    editingTaskId = id || null;
    const form = document.getElementById('task-form');
    const title = document.getElementById('modal-title');
    const btn = document.getElementById('task-submit-btn');
    form.reset();

    if (editingTaskId) {
        const t = tasks.find(x => x.id === editingTaskId);
        if (t) {
            title.innerHTML = '<i class="fas fa-edit"></i> Modifier la tache';
            btn.innerHTML = '<i class="fas fa-save"></i> Enregistrer';
            document.getElementById('task-title').value = t.title;
            document.getElementById('task-description').value = t.description || '';
            document.getElementById('task-category').value = t.category;
            document.getElementById('task-priority').value = t.priority;
            document.getElementById('task-status').value = t.status;
            document.getElementById('task-date').value = t.dueDate || '';
            document.getElementById('task-edit-id').value = t.id;
        }
    } else {
        title.innerHTML = '<i class="fas fa-plus-circle"></i> Nouvelle tache';
        btn.innerHTML = '<i class="fas fa-plus"></i> Ajouter';
    }

    document.getElementById('task-modal').classList.add('show');
}

function closeTaskModal() { document.getElementById('task-modal').classList.remove('show'); editingTaskId = null; }

function handleTaskSubmit(e) {
    e.preventDefault();
    const data = {
        title: document.getElementById('task-title').value.trim(),
        description: document.getElementById('task-description').value.trim(),
        category: document.getElementById('task-category').value,
        priority: document.getElementById('task-priority').value,
        status: document.getElementById('task-status').value,
        dueDate: document.getElementById('task-date').value
    };
    const editId = document.getElementById('task-edit-id').value;

    if (editId) {
        const idx = tasks.findIndex(t => t.id === editId);
        if (idx !== -1) { tasks[idx] = { ...tasks[idx], ...data, updatedAt: new Date().toISOString() }; }
        showNotification('Tache modifiee', 'success');
    } else {
        tasks.unshift({ id: Date.now().toString(), ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        showNotification('Tache ajoutee', 'success');
    }

    saveTasks(); renderTasks(); closeTaskModal();
}

function editTask(id) { openTaskModal(id); }

function confirmDelete(id) {
    deleteTaskId = id;
    document.getElementById('delete-modal').classList.add('show');
    document.getElementById('confirm-delete-btn').onclick = doDelete;
}

function closeDeleteModal() { document.getElementById('delete-modal').classList.remove('show'); deleteTaskId = null; }

function doDelete() {
    tasks = tasks.filter(t => t.id !== deleteTaskId);
    saveTasks(); renderTasks(); closeDeleteModal();
    showNotification('Tache supprimee', 'warning');
}

function toggleStatus(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.status = t.status === 'done' ? 'pending' : 'done';
    t.updatedAt = new Date().toISOString();
    saveTasks(); renderTasks();
    if (t.status === 'done') showNotification('Tache terminee !', 'success');
}

/* ---------- Filters ---------- */
function filterByCategory(cat, el) {
    currentCategory = cat;
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(n => n.classList.remove('active'));
    if (el) el.classList.add('active');
    const titles = { all: 'Toutes les taches', work: 'Travail', personal: 'Personnel', health: 'Sante', study: 'Etudes', other: 'Autre' };
    document.getElementById('page-title').textContent = titles[cat] || 'Toutes les taches';
    renderTasks();
    if (window.innerWidth <= 900) toggleSidebar();
}

function getFiltered() {
    let r = [...tasks];
    if (currentCategory !== 'all') r = r.filter(t => t.category === currentCategory);
    const sf = document.getElementById('filter-status').value;
    if (sf !== 'all') r = r.filter(t => t.status === sf);
    const pf = document.getElementById('filter-priority').value;
    if (pf !== 'all') r = r.filter(t => t.priority === pf);
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    if (q) r = r.filter(t => t.title.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q)));
    r.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    r.sort((a, b) => (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0));
    return r;
}

/* ---------- Stats ---------- */
function updateStats() {
    animateNum('stat-total', tasks.length);
    animateNum('stat-done', tasks.filter(t => t.status === 'done').length);
    animateNum('stat-progress', tasks.filter(t => t.status === 'progress').length);
    animateNum('stat-pending', tasks.filter(t => t.status === 'pending').length);
}

function animateNum(id, target) {
    const el = document.getElementById(id);
    const cur = parseInt(el.textContent) || 0;
    if (cur === target) return;
    const diff = target - cur;
    const steps = Math.min(Math.abs(diff), 12);
    let step = 0;
    const iv = setInterval(() => {
        step++;
        if (step >= steps) { el.textContent = target; clearInterval(iv); }
        else { el.textContent = Math.round(cur + (diff / steps) * step); }
    }, 30);
}

/* ---------- Password ---------- */
function togglePasswordVisibility(id) {
    const inp = document.getElementById(id);
    const icon = inp.nextElementSibling.querySelector('i');
    if (inp.type === 'password') { inp.type = 'text'; icon.className = 'fas fa-eye-slash'; }
    else { inp.type = 'password'; icon.className = 'fas fa-eye'; }
}

function checkPasswordStrength() {
    const p = document.getElementById('register-password').value;
    const bar = document.getElementById('password-strength');
    let s = 0;
    if (p.length >= 6) s++;
    if (p.length >= 10) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    const w = (s / 5) * 100;
    const c = s <= 1 ? '#e17055' : s <= 3 ? '#fdcb6e' : '#00b894';
    bar.style.width = w + '%';
    bar.style.background = c;
}

/* ---------- Notifications ---------- */
function showNotification(msg, type) {
    const container = document.getElementById('notification-container');
    const icons = { success: 'fas fa-check-circle', error: 'fas fa-times-circle', warning: 'fas fa-exclamation-triangle', info: 'fas fa-info-circle' };
    const n = document.createElement('div');
    n.className = 'notification ' + (type || 'info');
    n.innerHTML = `<div class="notif-icon"><i class="${icons[type] || icons.info}"></i></div><span class="notif-text">${msg}</span><button class="notif-close" onclick="removeNotif(this.parentElement)"><i class="fas fa-times"></i></button>`;
    container.appendChild(n);
    setTimeout(() => removeNotif(n), 4000);
}

function removeNotif(n) {
    if (!n || !n.parentElement) return;
    n.classList.add('removing');
    setTimeout(() => { if (n.parentElement) n.parentElement.removeChild(n); }, 300);
}

/* ---------- Modal Close ---------- */
document.getElementById('task-modal').addEventListener('click', function(e) { if (e.target === this) closeTaskModal(); });
document.getElementById('delete-modal').addEventListener('click', function(e) { if (e.target === this) closeDeleteModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeTaskModal(); closeDeleteModal(); } });
