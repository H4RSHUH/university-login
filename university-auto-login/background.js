// background.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getCredentials") {
    chrome.storage.local.get(["userId", "password"], (result) => {
      sendResponse({ userId: result.userId || "", password: result.password || "" });
    });
    return true;
  } else if (request.action === "setCredentials") {
    const { userId, password } = request;
    chrome.storage.local.set({ userId, password }, () => {
      console.log("[background.js] Credentials saved.");
      sendResponse({ success: true });
    });
    return true;
  }
});
