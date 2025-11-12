async function apiCall(action, data = {}) {
  const response = await fetch('router.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data })
  });
  return await response.json();
}
const loginForm = document.querySelector('.login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const result = await apiCall('login', { email, password });
    console.log(result);
    alert(result.message || result.error);
    if (result.success) {
      localStorage.setItem('userEmail', result.email);
      window.location.href = 'chat.html';
    }
  });
}

// Navigation control
document.addEventListener("DOMContentLoaded", () => {
  const email = localStorage.getItem("userEmail");
  const nav = document.querySelector("nav");
  
  if (email) {
    // User is logged in
    const loggedInLinksToShow = ["dashboard.html", "mood.html", "profile.html", "chat.html", "#"]; // # for logout

    document.querySelectorAll("nav a").forEach(link => {
      const href = link.getAttribute("href");
      // Hide login, register, and home (index.html)
      if (href === "login.html" || href === "register.html" || href === "index.html") {
        link.style.display = "none";
      } else if (loggedInLinksToShow.includes(href)) {
        link.style.display = "inline-block"; // Ensure specified links are shown
      } else {
        // This case might apply to other links not explicitly handled, hide them too.
        // For now, the primary concern is showing the correct ones and hiding home/login/register.
        // If there are other static links that should be hidden, they would be caught here or need specific rules.
        link.style.display = "none"; 
      }
    });
    
    // Add logout button if not already present
    if (!document.querySelector('nav a[onclick="logoutUser()"]')) {
      const logoutLink = document.createElement('a');
      logoutLink.href = "#"; // This will be caught by loggedInLinksToShow
      logoutLink.innerHTML = '<i class="fas fa-sign-out-alt"></i> Logout';
      logoutLink.onclick = logoutUser;
      nav.appendChild(logoutLink);
      logoutLink.style.display = "inline-block"; // Explicitly show it after adding
    }
     // Ensure theme toggle button is always visible for logged-in users if it exists
    const themeButton = document.getElementById('toggle-theme');
    if (themeButton) {
      themeButton.style.display = "inline-block";
    }

  } else {
    // User is not logged in
    document.querySelectorAll("nav a").forEach(link => {
      const href = link.getAttribute("href");
      // Only show home, login, register when not logged in
      if (href === "index.html" || href === "login.html" || href === "register.html") {
        link.style.display = "inline-block";
      } else {
        link.style.display = "none";
      }
    });
    
    // Ensure theme toggle button is always visible for non-logged-in users if it exists
    const themeButton = document.getElementById('toggle-theme');
    if (themeButton) {
      themeButton.style.display = "inline-block";
    }
  }
});

// Logout function
function logoutUser() {
  localStorage.clear();
  window.location.href = "index.html";
}

// Theme toggle and initialization logic
document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme or default theme
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.body.classList.remove('purple-theme', 'blue-theme'); // Remove any default
    document.body.classList.add(savedTheme);
  } else if (!document.body.classList.contains('purple-theme') && !document.body.classList.contains('blue-theme')) {
    document.body.classList.add('purple-theme'); // Default theme if none is set and no body class already applied
  }

  // Theme toggle button event listener
  const themeToggleButton = document.getElementById('toggle-theme');
  if (themeToggleButton) {
    themeToggleButton.addEventListener('click', () => {
      const body = document.body;
      const currentTheme = body.classList.contains('purple-theme') ? 'purple-theme' : 'blue-theme';
      const newTheme = currentTheme === 'purple-theme' ? 'blue-theme' : 'purple-theme';
      body.classList.remove(currentTheme);
      body.classList.add(newTheme);
      localStorage.setItem('theme', newTheme);
    });
  }
});


