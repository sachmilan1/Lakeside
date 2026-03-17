async function loadSidebar() {
  // Find the placeholder div in the current page
  const placeholder = document.getElementById('sidebar-placeholder');
  if (!placeholder) return;

  // Figure out how deep the current page is
  // Pages in subfolders need '../sidebar.html'
  // Pages in root need './sidebar.html'
  const depth = window.location.pathname.split('/').length;
  const path = depth > 2 ? '../sidebar.html' : './sidebar.html';

  // Fetch the sidebar HTML file
  const response = await fetch(path);
  const html = await response.text();

  // Inject it into the placeholder
  placeholder.innerHTML = html;

  // Handle button clicks
  placeholder.querySelectorAll('.sidebar-btn').forEach(btn => {
  const href = btn.getAttribute('data-href');
  
//   console.log("URL:", window.location.href);
//   console.log("href after replace:", href.replace('../', ''));
  
  const folder = href.replace('../', '').split('/')[0];
    if (window.location.href.includes(folder)) {
        // console.log("red");
      btn.classList.add('bg-red-600', 'hover:bg-red-700');
    } else {
        // console.log("grey");
      btn.classList.add('bg-gray-800/50', 'hover:bg-white/10');
    }

    // Navigate on click
    btn.addEventListener('click', () => {
      window.location.href = href;
    });
  });

  // ── Logout button ──
  const logoutBtn = placeholder.querySelector('#logoutBtn');
  if (logoutBtn) {
    const landingPage = depth > 2 ? '../index.html' : './index.html';
    logoutBtn.addEventListener('click', () => {
      sessionStorage.clear();
      window.location.href = landingPage;
    });
  }
}

loadSidebar();