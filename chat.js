document.addEventListener("DOMContentLoaded", function () {
  const chatBox = document.getElementById("chat-box");
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const typingIndicator = document.getElementById("typing-indicator");
  const clearChatButton = document.getElementById("clear-chat");

  // Scroll to bottom of chat
  function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  // Add a message to the chat
  function addMessage(message, isBot = false) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${isBot ? "bot" : "user"}`;
    
    // Format time as HH:MM
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const formattedTime = `${hours}:${minutes}`;

    messageDiv.innerHTML = `
      ${message}
      <span class="timestamp">${formattedTime}</span>
    `;
    chatBox.insertBefore(messageDiv, typingIndicator);
    scrollToBottom();
  }

  // Show/hide typing indicator
  function toggleTypingIndicator(show) {
    typingIndicator.style.display = show ? "flex" : "none";
    scrollToBottom();
  }

  // Handle form submission
  chatForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const message = userInput.value.trim();
    if (!message) return;

    // Clear input
    userInput.value = "";

    // Add user message to chat
    addMessage(message);

    // Show typing indicator
    toggleTypingIndicator(true);

    try {
      const response = await fetch("chat_api.php", {
      method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
      body: JSON.stringify({
          message: message,
        email: localStorage.getItem("userEmail")
      })
    });

      const data = await response.json();

      if (data.success) {
        // Add bot response to chat
        addMessage(data.data.message, true);
      } else {
        throw new Error(data.message || "Failed to get response");
      }
    } catch (error) {
      addMessage("Sorry, I encountered an error. Please try again later.", true);
      console.error("Error:", error);
    } finally {
      toggleTypingIndicator(false);
    }
  });

  // Clear chat history
  clearChatButton.addEventListener("click", function () {
    const confirmation = confirm("Are you sure you want to clear the chat history?");
    if (confirmation) {
      // Keep only the welcome message
      const welcomeMessage = chatBox.firstElementChild;
    chatBox.innerHTML = "";
      chatBox.appendChild(welcomeMessage);
      chatBox.appendChild(typingIndicator);
    }
  });

  // Handle Enter key
  userInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      chatForm.dispatchEvent(new Event("submit"));
    }
  });
});