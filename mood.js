document.addEventListener("DOMContentLoaded", function () {
  const moodForm = document.getElementById("moodForm");
  if (!moodForm) {
    console.error("Mood form with ID 'moodForm' not found.");
    return;
  }

  moodForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const moodSelect = document.getElementById("moodSelect");
    const moodNote = document.getElementById("moodNote");
    
    if (!moodSelect || !moodNote) {
        console.error("Mood select or note input not found.");
        alert("An error occurred. Could not find form elements.");
        return;
    }

    const mood = moodSelect.value;
    const note = moodNote.value;
    const email = localStorage.getItem("userEmail");

    if (!email) {
      alert("Error: Not logged in. Please log in to submit your mood.");
      window.location.href = "login.html";
      return;
    }

    try {
      const res = await fetch("router.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_mood",
          mood,
          note,
          email
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const result = await res.json();
      if (result.success) {
        alert("Mood submitted successfully!");
        window.location.href = "dashboard.html";
      } else {
        throw new Error(result.message || "Failed to submit mood");
      }
    } catch (error) {
      console.error("Error submitting mood:", error);
      alert("An error occurred while submitting your mood. Please try again.");
    }
  });
});


