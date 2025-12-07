let tasks = [];

const els = {
  title: document.getElementById('title'),
  descToggle: document.getElementById('descToggle'),
  descBox: document.getElementById('descBox'),
  dueDate: document.getElementById('dueDate'),
  addBtn: document.getElementById('addBtn'),
  list: document.getElementById('list'),
  search: document.getElementById('search'),
  filter: document.getElementById('filter'),
  empty: document.getElementById('empty'),
  titleErr: document.getElementById('titleErr')
};

function loadTasks() {
  try {
    const stored = localStorage.getItem('tasks');
    if (stored) {
      tasks = JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load tasks', e);
    tasks = [];
  }
}

function save() {
  try {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  } catch (e) {
    console.error('Failed to save tasks', e);
  }
}

function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmt(d) {
  if (!d) return '';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString();
  } catch (e) {
    return '';
  }
}

els.descToggle.onchange = () => {
  els.descBox.innerHTML = els.descToggle.checked ? 
    '<div class="mb-3"><label class="form-label">Description</label><textarea class="form-control" id="desc" rows="3"></textarea></div>' : '';
};

els.addBtn.onclick = () => {
  const title = els.title.value.trim();
  if (!title) {
    els.titleErr.textContent = 'Required';
    return;
  }
  els.titleErr.textContent = '';
  
  const desc = els.descToggle.checked && document.getElementById('desc') ? 
    document.getElementById('desc').value.trim() : '';
  const statusEl = document.querySelector('input[name="status"]:checked');
  const status = statusEl ? statusEl.value : 'pending';
  
  tasks.push({
    title: title,
    desc: desc,
    dueDate: els.dueDate.value,
    status: status
  });
  
  save();
  reset();
  render();
};

function reset() {
  els.title.value = '';
  els.dueDate.value = '';
  els.descToggle.checked = false;
  els.descBox.innerHTML = '';
  const pendingRadio = document.getElementById('sPending');
  if (pendingRadio) pendingRadio.checked = true;
  els.titleErr.textContent = '';
}

els.title.oninput = () => els.titleErr.textContent = '';

function render() {
  const q = els.search.value ? els.search.value.toLowerCase() : '';
  const f = els.filter.value;
  
  const filtered = tasks
    .map((t, i) => ({...t, idx: i}))
    .filter(t => {
      const matchStatus = (f === 'all' || t.status === f);
      const matchSearch = (!q || (t.title && t.title.toLowerCase().includes(q)));
      return matchStatus && matchSearch;
    });

  if (!filtered.length) {
    els.empty.classList.remove('d-none');
    els.list.innerHTML = '';
    return;
  }
  
  els.empty.classList.add('d-none');
  
  const rows = filtered.map(t => {
    const done = t.status === 'completed';
    const dis = done ? 'disabled' : '';
    const titleHtml = done ? `<del>${esc(t.title)}</del>` : esc(t.title);
    
    return `
      <tr>
        <td>${t.idx + 1}</td>
        <td>${titleHtml}</td>
        <td>${esc(t.desc)}</td>
        <td>${fmt(t.dueDate)}</td>
        <td><span class="badge bg-${done ? 'success' : 'warning'}">${done ? 'Done' : 'Pending'}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-success" onclick="markDone(${t.idx})" ${dis} title="Mark as done"><i class="fa-solid fa-check"></i></button>
          <button class="btn btn-sm btn-outline-primary" onclick="openEdit(${t.idx})" ${dis} title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-sm btn-outline-secondary" onclick="openView(${t.idx})" title="View"><i class="fa-regular fa-eye"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="openDelete(${t.idx})" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  });
  
  els.list.innerHTML = rows.join('');
}

window.markDone = function(i) {
  if (i >= 0 && i < tasks.length) {
    tasks[i].status = 'completed';
    save();
    render();
  }
};

window.openView = function(i) {
  if (i < 0 || i >= tasks.length) return;
  
  const t = tasks[i];
  document.getElementById('vTitle').textContent = t.title || '';
  document.getElementById('vDesc').textContent = t.desc || '';
  const descWrap = document.getElementById('vDescWrap');
  if (descWrap) {
    descWrap.style.display = t.desc ? 'block' : 'none';
  }
  document.getElementById('vDue').textContent = fmt(t.dueDate);
  document.getElementById('vStatus').textContent = t.status === 'completed' ? 'Done' : 'Pending';
  
  const modal = new bootstrap.Modal(document.getElementById('viewModal'));
  modal.show();
};

window.openEdit = function(i) {
  if (i < 0 || i >= tasks.length) return;
  
  const t = tasks[i];
  document.getElementById('eIdx').value = i;
  document.getElementById('eTitle').value = t.title || '';
  document.getElementById('eDesc').value = t.desc || '';
  document.getElementById('eDue').value = t.dueDate || '';
  
  if (t.status === 'completed') {
    document.getElementById('eCompleted').checked = true;
  } else {
    document.getElementById('ePending').checked = true;
  }
  
  const done = t.status === 'completed';
  document.getElementById('eTitle').disabled = done;
  document.getElementById('eDesc').disabled = done;
  document.getElementById('eDue').disabled = done;
  document.getElementById('ePending').disabled = done;
  document.getElementById('eCompleted').disabled = done;
  document.getElementById('saveEdit').disabled = done;
  
  const modal = new bootstrap.Modal(document.getElementById('editModal'));
  modal.show();
};

document.getElementById('saveEdit').onclick = function() {
  const title = document.getElementById('eTitle').value.trim();
  if (!title) {
    document.getElementById('eTitleErr').classList.remove('d-none');
    return;
  }
  document.getElementById('eTitleErr').classList.add('d-none');
  
  const i = Number(document.getElementById('eIdx').value);
  if (isNaN(i) || i < 0 || i >= tasks.length) return;
  
  const t = tasks[i];
  if (t.status === 'completed') {
    const modalEl = document.getElementById('editModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    return;
  }
  
  t.title = title;
  t.desc = document.getElementById('eDesc').value.trim();
  t.dueDate = document.getElementById('eDue').value || '';
  const statusEl = document.querySelector('input[name="eStatus"]:checked');
  if (statusEl) {
    t.status = statusEl.value;
  }
  
  save();
  render();
  
  const modalEl = document.getElementById('editModal');
  const modal = bootstrap.Modal.getInstance(modalEl);
  if (modal) modal.hide();
};

window.openDelete = function(i) {
  document.getElementById('delIdx').value = i;
  const modal = new bootstrap.Modal(document.getElementById('delModal'));
  modal.show();
};

document.getElementById('confirmDel').onclick = function() {
  const i = Number(document.getElementById('delIdx').value);
  if (!isNaN(i) && i >= 0 && i < tasks.length) {
    tasks.splice(i, 1);
    save();
    render();
  }
  
  const modalEl = document.getElementById('delModal');
  const modal = bootstrap.Modal.getInstance(modalEl);
  if (modal) modal.hide();
};

document.getElementById('clearAll').onclick = function() {
  if (!confirm('Delete all tasks? This cannot be undone.')) return;
  tasks = [];
  save();
  render();
};

els.search.oninput = render;
els.filter.onchange = render;

loadTasks();
render();