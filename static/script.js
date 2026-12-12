// ============================================
// LingoX - Gemini AI Language Translator
// ============================================

// HTML Elements
const inputText = document.getElementById("inputText");
const outputText = document.getElementById("outputText");

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");

const translateButton = document.getElementById("translateButton");
const translateButtonText = document.getElementById("translateButtonText");

const charCount = document.getElementById("charCount");
const translationStatus = document.getElementById("translationStatus");

const copyButton = document.getElementById("copyButton");
const speakInputButton = document.getElementById("speakInputButton");
const speakOutputButton = document.getElementById("speakOutputButton");

const historyList = document.getElementById("historyList");
const toast = document.getElementById("toast");

const HISTORY_KEY = "lingox_translation_history";
const MAX_HISTORY = 20;

let lastTranslation = "";
let detectedSourceLanguage = null;
let languageNames = {};


// ============================================
// Toast Notification
// ============================================

let toastTimer;

function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


// ============================================
// Load Supported Languages
// ============================================

async function loadLanguages() {
    try {
        const response = await fetch("/api/languages");

        if (!response.ok) {
            throw new Error("Unable to load languages.");
        }

        const data = await response.json();

        // Backend returns:
        // { success: true, languages: [{code, name}, ...] }

        const languages = data.languages;

        if (!Array.isArray(languages)) {
            throw new Error("Invalid language data received.");
        }

        languageNames = {};

        sourceLanguage.innerHTML = "";
        targetLanguage.innerHTML = "";

        languages.forEach(language => {
            const code = language.code;
            const name = language.name;

            languageNames[code] = name;

            const sourceOption = document.createElement("option");
            sourceOption.value = code;
            sourceOption.textContent = name;

            const targetOption = document.createElement("option");
            targetOption.value = code;
            targetOption.textContent = name;

            // Auto Detect is only valid as a source language.
            if (code === "auto") {
                sourceLanguage.appendChild(sourceOption);
            } else {
                sourceLanguage.appendChild(sourceOption);
                targetLanguage.appendChild(targetOption);
            }
        });

        sourceLanguage.value = "auto";
        targetLanguage.value = "kn";

        console.log("LingoX languages loaded successfully.");

    } catch (error) {
        console.error("Language loading error:", error);
        showToast(error.message);
    }
}


// ============================================
// Check Gemini API Connection
// ============================================

async function checkConnection() {
    const status = document.getElementById("connectionStatus");
    const dot = document.querySelector(".status-dot");

    try {
        const response = await fetch("/api/health");
        const data = await response.json();

        if (!response.ok) {
            throw new Error("Server unavailable.");
        }

        if (data.translator_configured) {
            if (status) status.textContent = "Gemini AI Connected";
            if (dot) dot.style.background = "#3ed39a";
        } else {
            if (status) status.textContent = "Gemini API Setup Required";
            if (dot) dot.style.background = "#ffb84c";
        }

    } catch (error) {
        if (status) status.textContent = "Server Offline";
        if (dot) dot.style.background = "#ff6464";

        console.error("Connection error:", error);
    }
}


// ============================================
// Character Counter
// ============================================

inputText.addEventListener("input", () => {
    const length = inputText.value.length;

    charCount.textContent = `${length} / 5000`;
});


// ============================================
// Translate Text Using Gemini
// ============================================

async function translateText() {

    const text = inputText.value.trim();
    const source = sourceLanguage.value;
    const target = targetLanguage.value;

    if (!text) {
        showToast("Please enter some text first.");
        inputText.focus();
        return;
    }

    if (text.length > 5000) {
        showToast("Text cannot exceed 5000 characters.");
        return;
    }

    if (!target) {
        showToast("Please select a target language.");
        return;
    }

    if (source === target) {
        showToast("Choose two different languages.");
        return;
    }

    translateButton.disabled = true;
    translateButtonText.textContent = "Translating...";

    translationStatus.textContent = "PROCESSING";

    outputText.textContent = "Gemini AI is translating your text...";

    copyButton.disabled = true;
    speakOutputButton.disabled = true;

    try {

        const response = await fetch("/api/translate", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            // IMPORTANT:
            // These keys must match app.py
            body: JSON.stringify({
                text: text,
                source_language: source,
                target_language: target
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.error || "Translation failed."
            );
        }

        lastTranslation = data.translated_text;
        detectedSourceLanguage = data.source_language;

        outputText.textContent = lastTranslation;

        translationStatus.textContent = "COMPLETED";

        copyButton.disabled = false;
        speakOutputButton.disabled = false;

        saveHistory({
            original: data.original_text,
            translated: data.translated_text,
            source: data.source_language_name,
            target: data.target_language_name,
            timestamp: new Date().toISOString()
        });

        showToast("Translation completed successfully!");

    } catch (error) {

        console.error("Translation error:", error);

        outputText.textContent = "Translation could not be completed.";

        translationStatus.textContent = "ERROR";

        showToast(error.message);

    } finally {

        translateButton.disabled = false;
        translateButtonText.textContent = "Translate Now";

    }
}


// ============================================
// Translate Button
// ============================================

translateButton.addEventListener("click", translateText);


// ============================================
// Keyboard Shortcut: Ctrl + Enter
// ============================================

inputText.addEventListener("keydown", event => {

    if (event.ctrlKey && event.key === "Enter") {
        event.preventDefault();
        translateText();
    }

});


// ============================================
// Clear Input
// ============================================

document.getElementById("clearButton").addEventListener("click", () => {

    inputText.value = "";
    charCount.textContent = "0 / 5000";

    outputText.textContent =
        "Your translated text will appear here...";

    translationStatus.textContent = "READY";

    lastTranslation = "";
    detectedSourceLanguage = null;

    copyButton.disabled = true;
    speakOutputButton.disabled = true;

    showToast("Text cleared.");

});


// ============================================
// Swap Languages
// ============================================

document.getElementById("swapButton").addEventListener("click", () => {

    if (sourceLanguage.value === "auto") {
        showToast("Select a source language before swapping.");
        return;
    }

    const previousSource = sourceLanguage.value;
    const previousTarget = targetLanguage.value;

    sourceLanguage.value = previousTarget;
    targetLanguage.value = previousSource;

    const previousInput = inputText.value;

    inputText.value = lastTranslation;

    outputText.textContent = previousInput ||
        "Your translated text will appear here...";

    charCount.textContent = `${inputText.value.length} / 5000`;

    lastTranslation = previousInput;

    const canSpeak = Boolean(previousInput);

    copyButton.disabled = !canSpeak;
    speakOutputButton.disabled = !canSpeak;

    showToast("Languages swapped.");

});


// ============================================
// Copy Translation
// ============================================

copyButton.addEventListener("click", async () => {

    if (!lastTranslation) return;

    try {
        await navigator.clipboard.writeText(lastTranslation);
        showToast("Translation copied!");
    } catch (error) {
        showToast("Unable to copy. Check browser permissions.");
    }

});


// ============================================
// Text to Speech
// ============================================

function speakText(text, languageCode) {

    if (!("speechSynthesis" in window)) {
        showToast("Speech is not supported in this browser.");
        return;
    }

    if (!text) {
        showToast("No text available to play.");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    const speechLanguage = {
        "zh": "zh-CN",
        "zh-Hans": "zh-CN"
    };

    speech.lang = speechLanguage[languageCode] || languageCode || "en";
    speech.rate = 0.95;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}


speakInputButton.addEventListener("click", () => {

    const language = sourceLanguage.value === "auto"
        ? detectedSourceLanguage
        : sourceLanguage.value;

    speakText(inputText.value, language || "en");

});


speakOutputButton.addEventListener("click", () => {

    speakText(lastTranslation, targetLanguage.value);

});


// ============================================
// Translation History
// ============================================

function getHistory() {

    try {
        return JSON.parse(
            localStorage.getItem(HISTORY_KEY)
        ) || [];
    } catch {
        return [];
    }

}


function saveHistory(item) {

    const history = getHistory();

    history.unshift(item);
    history.splice(MAX_HISTORY);

    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history)
        );
    } catch (error) {
        console.error("Unable to save history:", error);
    }

    renderHistory();

}


function renderHistory() {

    const history = getHistory();

    historyList.replaceChildren();

    if (history.length === 0) {

        const empty = document.createElement("div");
        empty.className = "empty-history";

        const icon = document.createElement("div");
        icon.className = "empty-history-icon";
        icon.textContent = "◷";

        const heading = document.createElement("p");
        heading.textContent = "No translations yet.";

        const description = document.createElement("span");
        description.textContent =
            "Your recent translations will appear here.";

        empty.append(icon, heading, description);

        historyList.appendChild(empty);

        return;
    }

    history.forEach(item => {

        const card = document.createElement("article");
        card.className = "history-item";

        const content = document.createElement("div");
        content.className = "history-content";

        const languages = document.createElement("div");
        languages.className = "history-languages";
        languages.textContent = `${item.source} → ${item.target}`;

        const original = document.createElement("p");
        original.className = "history-original";
        original.textContent = item.original;

        const translated = document.createElement("p");
        translated.className = "history-translated";
        translated.textContent = item.translated;

        content.append(languages, original, translated);

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const copy = document.createElement("button");
        copy.type = "button";
        copy.textContent = "Copy";

        copy.addEventListener("click", async () => {

            try {
                await navigator.clipboard.writeText(item.translated);
                showToast("History translation copied!");
            } catch {
                showToast("Unable to copy.");
            }

        });

        actions.appendChild(copy);
        card.append(content, actions);
        historyList.appendChild(card);

    });

}


// ============================================
// Clear Translation History
// ============================================

document.getElementById("clearHistoryButton")
    .addEventListener("click", () => {

        localStorage.removeItem(HISTORY_KEY);

        renderHistory();

        showToast("Translation history cleared.");

    });


// ============================================
// Initialize LingoX
// ============================================

async function initializeApp() {

    await loadLanguages();

    renderHistory();

    await checkConnection();

}

initializeApp();