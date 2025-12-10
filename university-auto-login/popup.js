const form = document.getElementById("credentials-form");
const userIdInput = document.getElementById("userId");
const passwordInput = document.getElementById("password");
const statusDiv = document.getElementById("status");

function loadCredentials() {
  chrome.runtime.sendMessage({ action: "getCredentials" }, (response) => {
    if (response && response.userId) userIdInput.value = response.userId;
    if (response && response.password) passwordInput.value = response.password;
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const userId = userIdInput.value.trim();
  const password = passwordInput.value;
  if (!userId || !password) {
    statusDiv.textContent = "Both fields are required.";
    statusDiv.style.color = "red";
    return;
  }
  chrome.runtime.sendMessage({ action: "setCredentials", userId, password }, (response) => {
    if (response && response.success) {
      statusDiv.textContent = "Credentials saved successfully.";
      statusDiv.style.color = "green";
    } else {
      statusDiv.textContent = "Failed to save credentials.";
      statusDiv.style.color = "red";
    }
  });
});
loadCredentials();
