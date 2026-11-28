document.querySelectorAll('input[type="file"][data-preview]').forEach((input) => {
  input.addEventListener('change', () => {
    const frame = input.closest('.upload-card').querySelector('.preview-frame');
    const file = input.files && input.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      input.value = '';
      window.alert('Selecciona una imagen JPG, PNG o WEBP de máximo 5 MB.');
      return;
    }
    const image = document.createElement('img');
    image.className = 'image-preview';
    image.alt = 'Vista previa de imagen';
    image.src = URL.createObjectURL(file);
    image.onload = () => URL.revokeObjectURL(image.src);
    frame.replaceChildren(image);
  });
});

document.querySelectorAll('form[data-confirm]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});

document.querySelectorAll('[data-modal-open]').forEach((button) => {
  button.addEventListener('click', () => {
    const modal = document.getElementById(button.dataset.modalOpen);
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  });
});
document.querySelectorAll('[data-modal-close]').forEach((button) => {
  button.addEventListener('click', () => {
    const modal = button.closest('.modal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    document.querySelectorAll('.modal.is-open').forEach((modal) => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    });
  }
});

const chartElement = document.getElementById('chart-data');
const chartData = chartElement ? {
  stars: JSON.parse(chartElement.dataset.stars),
  businessNames: JSON.parse(chartElement.dataset.businessNames),
  businessRatings: JSON.parse(chartElement.dataset.businessRatings)
} : null;
if (chartData && window.Chart) {
  const colors = ['#d8a443', '#edbd5b', '#f4cc72', '#9fa76a', '#627b57'];
  const starsCanvas = document.getElementById('starsChart');
  if (starsCanvas) {
    new Chart(starsCanvas, {
      type: 'bar',
      data: { labels: ['1 estrella', '2 estrellas', '3 estrellas', '4 estrellas', '5 estrellas'], datasets: [{ data: chartData.stars, backgroundColor: colors, borderRadius: 8, maxBarThickness: 42 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  }
  const businessCanvas = document.getElementById('businessChart');
  if (businessCanvas) {
    new Chart(businessCanvas, {
      type: 'bar',
      data: { labels: chartData.businessNames, datasets: [{ label: 'Promedio de estrellas', data: chartData.businessRatings, backgroundColor: '#627b57', borderRadius: 8, maxBarThickness: 44 }] },
      options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { min: 0, max: 5 } } }
    });
  }
}
