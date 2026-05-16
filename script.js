(() => {
  const APP_USER = 'reyansh';
  const APP_PASS = 'reyansh';
  localStorage.setItem('appUsername', APP_USER);
  localStorage.setItem('appPassword', APP_PASS);

  const path = location.pathname.split('/').pop();

  function applyTheme() {
    const theme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    const t = document.getElementById('themeSwitch');
    if (t) t.checked = theme === 'dark';
  }
  applyTheme();

  if (path === 'index.html' || path === '') initLogin();
  if (path === 'dashboard.html') initDashboard();

  function initLogin() {
    if (localStorage.getItem('loggedIn') === 'true') location.href = 'dashboard.html';
    const form = document.getElementById('loginForm');
    if (!form) return;
    const user = document.getElementById('username');
    const pass = document.getElementById('password');
    const err = document.getElementById('loginError');

    pass.addEventListener('keydown', (e) => { if (e.key === 'Enter') form.requestSubmit(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (user.value.trim() === APP_USER && pass.value === APP_PASS) {
        localStorage.setItem('loggedIn', 'true');
        location.href = 'dashboard.html';
      } else {
        err.textContent = 'Invalid username or password.';
      }
    });
  }

  function initDashboard() {
    if (localStorage.getItem('loggedIn') !== 'true') {
      location.href = 'index.html';
      return;
    }
    document.getElementById('usernameDisplay').textContent = `Hi, ${APP_USER}`;
    document.getElementById('logoutBtn').onclick = () => {
      localStorage.setItem('loggedIn', 'false');
      location.href = 'index.html';
    };
    document.getElementById('themeSwitch').addEventListener('change', (e) => {
      localStorage.setItem('theme', e.target.checked ? 'dark' : 'light');
      applyTheme();
    });

    initTabs();
    initAttendance();
    initHomework();
    initAbout();
  }

  function initTabs() {
    const btns = [...document.querySelectorAll('.tab-btn')];
    btns.forEach((btn) => btn.addEventListener('click', () => {
      btns.forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    }));
  }

  function initAttendance() {
    const root = document.getElementById('attendance');
    root.innerHTML = `
      <div id="attSummary" class="grid-4"></div>
      <section class="card" style="padding:16px; margin-bottom:12px;">
        <h3 id="attFormTitle">Add Subject</h3>
        <form id="attForm" class="forms">
          <input id="subjectName" placeholder="Subject Name" required />
          <input id="totalClasses" type="number" min="1" placeholder="Total Classes Conducted" required />
          <input id="attendedClasses" type="number" min="0" placeholder="Classes Attended" required />
          <button class="btn btn-primary" type="submit">Save Subject</button>
        </form>
      </section>
      <div id="subjectList"></div>
    `;
    let subjects = JSON.parse(localStorage.getItem('subjects') || '[]');
    let editing = -1;

    const form = document.getElementById('attForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = subjectName.value.trim();
      const total = Number(totalClasses.value);
      const attended = Number(attendedClasses.value);
      if (!name || total < 1 || attended < 0 || attended > total) return alert('Please enter valid values.');
      const payload = { name, total, attended };
      if (editing >= 0) subjects[editing] = payload;
      else subjects.push(payload);
      editing = -1;
      form.reset();
      localStorage.setItem('subjects', JSON.stringify(subjects));
      render();
    });

    function render() {
      const safe = subjects.filter((s) => pct(s) >= 75).length;
      const avg = subjects.length ? subjects.reduce((a, s) => a + pct(s), 0) / subjects.length : 0;
      document.getElementById('attSummary').innerHTML = [
        ['Total Subjects', subjects.length], ['Safe', safe], ['At Risk', subjects.length - safe], ['Overall Avg', `${avg.toFixed(1)}%`]
      ].map(([k, v]) => `<div class="chip"><strong>${v}</strong><br><span>${k}</span></div>`).join('');

      subjectList.innerHTML = subjects.map((s, i) => {
        const p = pct(s); const missed = s.total - s.attended;
        const state = p === 100 ? 'perfect' : p >= 75 ? 'safe' : 'risk';
        const border = state === 'perfect' ? '#4f7ef7' : state === 'safe' ? '#22a06b' : '#e5484d';
        return `<article class="card subject-card" style="border-left-color:${border}">
          <h3>${s.name}</h3>
          <p>Total: ${s.total} · Attended: ${s.attended} · Missed: ${missed} · <strong>${p.toFixed(2)}%</strong></p>
          <div class="progress-wrap"><div class="progress" style="width:${Math.min(100, p)}%"></div><span class="marker"></span></div>
          <p class="advice">${advice(s, p)}</p>
          <div class="row">
            <button class="btn btn-ghost" onclick="window.__editSub(${i})">✏️ Edit</button>
            <button class="btn btn-danger" onclick="window.__delSub(${i})">🗑 Delete</button>
          </div>
        </article>`;
      }).join('') || '<p>No subjects added yet.</p>';
    }

    window.__editSub = (i) => {
      const s = subjects[i]; editing = i;
      subjectName.value = s.name; totalClasses.value = s.total; attendedClasses.value = s.attended;
      attFormTitle.textContent = 'Edit Subject'; window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.__delSub = (i) => {
      if (!confirm('Delete this subject?')) return;
      subjects.splice(i, 1); localStorage.setItem('subjects', JSON.stringify(subjects)); render();
    };
    const pct = (s) => (s.attended / s.total) * 100;
    const advice = (s, p) => {
      if (p === 100) return '🏆 Perfect attendance';
      if (p >= 75) return `✅ You can skip ${Math.max(0, Math.floor((4 * s.attended - 3 * s.total) / 3))} more classes`;
      const need = Math.max(0, Math.ceil(3 * s.total - 4 * s.attended));
      if (p >= 60) return `⚠️ Attend the next ${need} consecutive classes`;
      return `🚨 Critically low — attend ${need} classes`;
    };
    render();
  }

  function initHomework() {
    const root = document.getElementById('homework');
    root.innerHTML = `
      <div id="hwSummary" class="grid-4"></div>
      <section class="card" style="padding:16px; margin-bottom:12px;">
        <h3 id="hwFormTitle">Add Homework</h3>
        <form id="hwForm" class="forms">
          <input id="hwSubject" placeholder="Subject Name" required />
          <input id="hwTitle" placeholder="Assignment Title" required />
          <input id="hwDue" type="date" required />
          <textarea id="hwNotes" placeholder="Description / Notes"></textarea>
          <button class="btn btn-primary" type="submit">Save Homework</button>
        </form>
      </section>
      <div class="filters">
        <button class="filter-btn active" data-filter="all">All</button>
        <button class="filter-btn" data-filter="pending">Pending</button>
        <button class="filter-btn" data-filter="completed">Completed</button>
        <button class="filter-btn" data-filter="overdue">⚠ Overdue</button>
      </div>
      <div id="hwList"></div>
    `;
    let list = JSON.parse(localStorage.getItem('homeworkList') || '[]');
    let editing = -1; let filter = 'all';
    const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
    const overdue = (h) => !h.done && new Date(h.due) < today();

    hwForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const subject = hwSubject.value.trim(); const title = hwTitle.value.trim(); const due = hwDue.value;
      if (!subject || !title || !due) return alert('Subject, title, and due date are required.');
      const item = { subject, title, due, notes: hwNotes.value.trim(), done: false };
      if (editing >= 0) item.done = list[editing].done;
      if (editing >= 0) list[editing] = item; else list.push(item);
      editing = -1; hwForm.reset(); localStorage.setItem('homeworkList', JSON.stringify(list)); render();
    });

    document.querySelectorAll('.filter-btn').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active'); filter = b.dataset.filter; render();
    }));

    window.__hwDone = (i, done) => { list[i].done = done; localStorage.setItem('homeworkList', JSON.stringify(list)); render(); };
    window.__hwEdit = (i) => {
      const h = list[i]; editing = i; hwSubject.value = h.subject; hwTitle.value = h.title; hwDue.value = h.due; hwNotes.value = h.notes || '';
      hwFormTitle.textContent = 'Edit Homework'; window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.__hwDel = (i) => {
      if (!confirm('Delete this homework?')) return;
      list.splice(i, 1); localStorage.setItem('homeworkList', JSON.stringify(list)); render();
    };

    function render() {
      const pend = list.filter((h) => !h.done).length;
      const comp = list.filter((h) => h.done).length;
      const over = list.filter(overdue).length;
      hwSummary.innerHTML = [['Total Tasks', list.length], ['Pending', pend], ['Completed', comp], ['Overdue', over]].map(([k,v]) => `<div class="chip"><strong>${v}</strong><br>${k}</div>`).join('');
      const shown = list.filter((h) => filter === 'all' || (filter === 'pending' && !h.done && !overdue(h)) || (filter === 'completed' && h.done) || (filter === 'overdue' && overdue(h)));
      hwList.innerHTML = shown.map((h) => {
        const idx = list.indexOf(h);
        const st = h.done ? 'completed' : overdue(h) ? 'overdue' : 'pending';
        const border = st === 'completed' ? '#22a06b' : st === 'overdue' ? '#e5484d' : '#d99000';
        const badge = st === 'completed' ? '✅ Completed' : st === 'overdue' ? '🚨 Overdue' : '⏳ Pending';
        const dueFmt = new Date(h.due).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
        return `<article class="card hw-card" style="border-left-color:${border}">
          <div class="row" style="justify-content:space-between;align-items:center;">
            <span class="badge badge-subject">${h.subject}</span><span class="badge">${badge}</span>
          </div>
          <h3 style="text-decoration:${h.done ? 'line-through' : 'none'}">${h.title}</h3>
          <p>Due: ${dueFmt}</p>
          ${h.notes ? `<p>${h.notes}</p>` : ''}
          <div class="row">
            ${h.done ? `<button class='btn btn-ghost' onclick='window.__hwDone(${idx}, false)'>↩ Undo</button>` : `<button class='btn btn-primary' onclick='window.__hwDone(${idx}, true)'>✔ Mark Done</button>`}
            <button class="btn btn-ghost" onclick="window.__hwEdit(${idx})">✏️ Edit</button>
            <button class="btn btn-danger" onclick="window.__hwDel(${idx})">🗑 Delete</button>
          </div>
        </article>`;
      }).join('') || '<p>No homework items for this filter.</p>';
    }
    render();
  }

  function initAbout() {
    const root = document.getElementById('about');
    root.innerHTML = `
      <h2>About the Developer</h2>
      <section class="card about-card">
        <img src="photo.jpg" alt="Reyansh Gautam" class="profile-photo" onerror="this.style.display='none'; document.getElementById('fallbackAvatar').style.display='grid';" />
        <div id="fallbackAvatar" class="fallback-avatar" style="display:none;">RG</div>
        <h3>Reyansh Gautam</h3>
        <p><strong>Bachelor of Technology — Computer Science & Engineering</strong></p>
        <p>I am a student developer focused on building practical tools that simplify everyday academic workflows.</p>
        <p>This Smart Classroom Assistant was designed to help students make better attendance decisions and keep homework organized.</p>
        <p>My goal is to blend clear UI design with useful logic so students can stay informed, consistent, and confident throughout the semester.</p>
        <div class="divider"></div>
        <h4>Connect with me</h4>
        <div class="social">
          <a class="btn btn-primary" target="_blank" rel="noopener" href="https://instagram.com/reyansh.66">📸 Instagram</a>
          <button class="btn btn-ghost coming-soon">💼 LinkedIn · Coming Soon</button>
        </div>
        <p style="margin-top:16px;color:var(--muted)">Made with ❤️ for students · Smart Classroom Project</p>
      </section>
    `;
  }
})();
