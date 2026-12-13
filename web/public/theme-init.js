try {
  if (localStorage.getItem('nortly-theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {}
