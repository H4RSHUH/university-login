// content.js

// Preprocess captcha image: grayscale + binarization
function preprocessCanvas(imgElement) {
  const canvas = document.createElement("canvas");
  canvas.width = imgElement.width;
  canvas.height = imgElement.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imgElement, 0, 0);

  let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const val = gray > 140 ? 255 : 0; // threshold
    data[i] = data[i + 1] = data[i + 2] = val;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function findElements() {
  const userIdInput = document.querySelector("#txtUserId");
  const nextButton = document.querySelector("#btnNext");
  const passwordInput = document.querySelector("#txtLoginPassword");
  const captchaImg = document.querySelector("#imgCaptcha");
  const captchaInput = document.querySelector("#txtcaptcha");
  const loginButton = document.querySelector("#btnLogin");
  return { userIdInput, nextButton, passwordInput, captchaImg, captchaInput, loginButton };
}

async function autoLogin() {
  const { userIdInput, nextButton, passwordInput, captchaImg, captchaInput, loginButton } = findElements();

  // Step 1: UID page
  if (userIdInput && nextButton) {
    const creds = await new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: "getCredentials" }, resolve);
    });
    if (!creds.userId) return;
    userIdInput.value = creds.userId;
    console.log("[content.js] UID filled.");
    nextButton.click();
    return;
  }

  // Step 2: Password + Captcha page
  if (passwordInput && captchaImg && captchaInput && loginButton) {
    const creds = await new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: "getCredentials" }, resolve);
    });
    if (!creds.password) return;
    passwordInput.value = creds.password;
    console.log("[content.js] Password filled.");

    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        const processedCanvas = preprocessCanvas(captchaImg);
        const result = await Tesseract.recognize(processedCanvas, "eng", {
          tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
          tessedit_pageseg_mode: Tesseract.PSM.SINGLE_WORD
        });

        let captchaText = (result.data.text.match(/[A-Za-z0-9]/g) || []).join("").slice(0, 4);
        console.log(`[Captcha] Attempt ${attempt}: "${captchaText}"`);

        if (captchaText.length === 4) {
          captchaInput.value = captchaText;
          loginButton.click();
          console.log("[content.js] Captcha solved and login submitted.");
          return;
        }

        throw new Error("Invalid captcha result");
      } catch (err) {
        console.warn(`[Captcha] Attempt ${attempt} failed:`, err.message);
        const refreshBtn = document.querySelector("#refreshCaptcha, #btnRefreshCaptcha, .refresh-captcha");
        if (refreshBtn) refreshBtn.click();
        await new Promise(r => setTimeout(r, 1500));
      }
    }

    console.error("[content.js] All captcha attempts failed.");
    return;
  }

  console.log("[content.js] No known login fields found.");
}

window.addEventListener("load", autoLogin);
