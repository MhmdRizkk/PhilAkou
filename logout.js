document.addEventListener("DOMContentLoaded", function () {
  const logoutLink = document.querySelector("a[href='login.html']");
  if (logoutLink) {
    logoutLink.addEventListener("click", function (e) {
      localStorage.removeItem("userEmail");
    });
  }
});