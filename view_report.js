/* Report list, live search, filters, statistics, and accessible details dialog. */
document.addEventListener('DOMContentLoaded', () => {
  const table = document.querySelector('table');
  if (!table) return;
  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  const categoryNames = { electricity: 'Electricity', cleanliness: 'Cleanliness', internet: 'Internet / Wi-Fi', furniture: 'Furniture', other: 'Other' };
  const search = document.getElementById('report-search');
  const categoryFilter = document.getElementById('category-filter');
  const statusFilter = document.getElementById('status-filter');
  const areaFilter = document.getElementById('area-filter');
  const clearButton = document.getElementById('clear-filters');

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function dateText(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
  }
  function statusCell(status) {
    const td = element('td', 'px-6 py-4 text-sm font-medium text-stone-900');
    const wrap = element('span', 'inline-flex items-center gap-2');
    const dotColor = status === 'Resolved' ? 'bg-emerald-700' : status === 'In Progress' ? 'bg-teal-700' : 'bg-amber-600';
    wrap.append(element('span', `size-2 shrink-0 rounded-full ${dotColor}`), element('span', '', status || 'Pending'));
    td.append(wrap);
    return td;
  }

  let allReports = window.ResolveItStore.readReports();
  const totalNode = document.getElementById('stat-total');
  const pendingNode = document.getElementById('stat-pending');
  const resolvedNode = document.getElementById('stat-resolved');

  function updateStats(reports) {
    if (totalNode) totalNode.textContent = reports.length;
    if (pendingNode) pendingNode.textContent = reports.filter(r => (r.status || 'Pending') === 'Pending').length;
    if (resolvedNode) resolvedNode.textContent = reports.filter(r => r.status === 'Resolved').length;
  }

  function openDetails(report) {
    let dialog = document.getElementById('report-details-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'report-details-dialog';
      dialog.className = 'm-auto w-[min(92vw,38rem)] max-h-[85vh] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-0 shadow-2xl backdrop:bg-stone-950/50';
      document.body.append(dialog);
    }
    dialog.replaceChildren();
    const content = element('div', 'space-y-4 p-6');
    const top = element('div', 'flex items-start justify-between gap-4');
    top.append(element('h2', 'text-lg font-semibold text-stone-900', report.title));
    const close = element('button', 'rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100', 'Close');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    top.append(close);
    content.append(top);
    const details = [
      ['Report ID', report.id], ['Category', categoryNames[report.category] || report.category],
      ['Area type', report.areaType], ['Location', report.location],
      ['Submitted', dateText(report.submittedAt)], ['Status', report.status || 'Pending'],
      ['Description', report.description]
    ];
    details.forEach(([label, value]) => {
      const block = element('div', 'space-y-1');
      block.append(element('p', 'text-xs font-semibold uppercase tracking-wide text-stone-500', label));
      block.append(element('p', 'whitespace-pre-wrap break-words text-sm text-stone-800', value || '—'));
      content.append(block);
    });
    if (report.imageKey) {
      const imageArea = element('div', 'space-y-2');
      imageArea.append(element('p', 'text-xs font-semibold uppercase tracking-wide text-stone-500', 'Attached image'));
      window.ResolveItStore.getImage(report.imageKey).then(blob => {
        if (blob && dialog.isConnected) {
          const img = element('img', 'max-h-72 w-auto max-w-full rounded-lg border border-stone-200 object-contain');
          img.alt = 'Uploaded image for this report';
          img.src = URL.createObjectURL(blob);
          img.addEventListener('load', () => URL.revokeObjectURL(img.src), { once: true });
          imageArea.append(img);
        }
      }).catch(err => console.warn('Could not load report image:', err));
      content.append(imageArea);
    }
    dialog.append(content);
    if (!dialog.open) dialog.showModal();
  }

  function render() {
    const query = (search?.value || '').trim().toLowerCase();
    const filtered = allReports.filter(report => {
      const searchable = [report.id, report.title, categoryNames[report.category] || report.category, report.location].join(' ').toLowerCase();
      return searchable.includes(query)
        && (!categoryFilter?.value || report.category === categoryFilter.value)
        && (!statusFilter?.value || (report.status || 'Pending') === statusFilter.value)
        && (!areaFilter?.value || report.areaType === areaFilter.value);
    });
    tbody.replaceChildren();
    if (!filtered.length) {
      const row = element('tr');
      const cell = element('td', 'px-6 py-10 text-center text-sm text-stone-600', allReports.length ? 'No matching reports found. Try changing your search or filters.' : 'No reports have been submitted yet.');
      cell.colSpan = 7;
      row.append(cell);
      tbody.append(row);
      return;
    }
    filtered.forEach(report => {
      const row = element('tr', 'transition-colors duration-200 ease-out hover:bg-stone-50/90');
      const id = element('td', 'px-6 py-4 text-xs font-medium text-stone-600', report.id);
      const titleCell = element('td', 'px-6 py-4 text-sm font-medium text-stone-900');
      const detailsButton = element('button', 'text-left text-teal-800 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700', report.title);
      detailsButton.type = 'button';
      detailsButton.addEventListener('click', () => openDetails(report));
      titleCell.append(detailsButton);
      row.append(id, titleCell,
        element('td', 'px-6 py-4 text-sm text-stone-700', categoryNames[report.category] || report.category),
        element('td', 'px-6 py-4 text-sm text-stone-700', report.location),
        element('td', 'px-6 py-4 text-xs text-stone-600', dateText(report.submittedAt)),
        statusCell(report.status || 'Pending'));
      const action = element('td', 'px-6 py-4 text-sm');
      const view = element('button', 'font-medium text-teal-800 hover:underline', 'View details');
      view.type = 'button';
      view.addEventListener('click', () => openDetails(report));
      action.append(view);
      row.append(action);
      tbody.append(row);
    });
  }

  [search, categoryFilter, statusFilter, areaFilter].filter(Boolean).forEach(control => control.addEventListener('input', render));
  clearButton?.addEventListener('click', () => {
    if (search) search.value = '';
    if (categoryFilter) categoryFilter.value = '';
    if (statusFilter) statusFilter.value = '';
    if (areaFilter) areaFilter.value = '';
    render();
  });

  window.addEventListener('storage', event => {
    if (event.key === window.ResolveItStore.STORAGE_KEY) {
      allReports = window.ResolveItStore.readReports();
      updateStats(allReports);
      render();
    }
  });
  updateStats(allReports);
  render();
});
