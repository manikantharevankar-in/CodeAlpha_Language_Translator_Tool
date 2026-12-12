import os
import json
import re
import time
from pathlib import Path

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types


# ----------------------------------
# CONFIGURATION
# ----------------------------------

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE, override=True)

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

MAX_TEXT_LENGTH = 5000

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

# Faster translation-focused model
GEMINI_MODEL = "gemini-3.1-flash-lite"

client = None

if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)

print("----------------------------------")
print("LINGOX TRANSLATION TOOL")
print("----------------------------------")
print("Environment file exists:", ENV_FILE.exists())
print("Gemini API key loaded:", bool(GEMINI_API_KEY))
print("Gemini client initialized:", client is not None)
print("Gemini model:", GEMINI_MODEL)
print("----------------------------------")


# ----------------------------------
# SUPPORTED LANGUAGES
# ----------------------------------

LANGUAGES = [
    {"code": "auto", "name": "Auto Detect"},
    {"code": "en", "name": "English"},
    {"code": "kn", "name": "Kannada"},
    {"code": "hi", "name": "Hindi"},
    {"code": "ta", "name": "Tamil"},
    {"code": "te", "name": "Telugu"},
    {"code": "ml", "name": "Malayalam"},
    {"code": "mr", "name": "Marathi"},
    {"code": "bn", "name": "Bengali"},
    {"code": "gu", "name": "Gujarati"},
    {"code": "pa", "name": "Punjabi"},
    {"code": "ur", "name": "Urdu"},
    {"code": "fr", "name": "French"},
    {"code": "de", "name": "German"},
    {"code": "es", "name": "Spanish"},
    {"code": "it", "name": "Italian"},
    {"code": "pt", "name": "Portuguese"},
    {"code": "ru", "name": "Russian"},
    {"code": "ja", "name": "Japanese"},
    {"code": "ko", "name": "Korean"},
    {"code": "zh", "name": "Chinese"},
    {"code": "ar", "name": "Arabic"},
    {"code": "tr", "name": "Turkish"},
    {"code": "th", "name": "Thai"},
    {"code": "id", "name": "Indonesian"},
    {"code": "vi", "name": "Vietnamese"}
]

LANGUAGE_NAMES = {
    language["code"]: language["name"]
    for language in LANGUAGES
}


# ----------------------------------
# HELPER FUNCTIONS
# ----------------------------------

def get_language_name(code):
    return LANGUAGE_NAMES.get(code, code)


def extract_json(text):
    text = text.strip()

    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)

    return json.loads(text)


# ----------------------------------
# GEMINI TRANSLATION
# ----------------------------------

def translate_with_gemini(text, source_language, target_language):

    if client is None:
        raise RuntimeError(
            "Gemini API key is missing. "
            "Check your .env file."
        )

    source_name = (
        "automatically detect the source language"
        if source_language == "auto"
        else get_language_name(source_language)
    )

    target_name = get_language_name(target_language)

    prompt = f"""
Translate the following text into {target_name}.

Source language: {source_name}

Instructions:
- Preserve the original meaning and tone.
- Use natural and grammatically correct language.
- Preserve names, numbers and formatting.
- Do not summarize or explain.
- Detect the source language.

Return valid JSON only:
{{
    "detected_language": "two-letter language code",
    "translated_text": "complete translation"
}}

Text:
{text}
"""

    # Measure Gemini API response time
    start_time = time.perf_counter()

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.2,
            response_mime_type="application/json"
        )
    )

    response_time = time.perf_counter() - start_time

    print(
        f"Gemini response time: {response_time:.2f} seconds"
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    result = extract_json(response.text)

    translated_text = result.get(
        "translated_text", ""
    ).strip()

    detected_language = result.get(
        "detected_language", ""
    ).strip().lower()

    if not translated_text:
        raise RuntimeError("Translation could not be generated.")

    if detected_language not in LANGUAGE_NAMES:
        detected_language = (
            source_language
            if source_language != "auto"
            else "auto"
        )

    return translated_text, detected_language


# ----------------------------------
# HOME PAGE
# ----------------------------------

@app.route("/")
def home():
    return render_template("index.html")


# ----------------------------------
# HEALTH CHECK
# ----------------------------------

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "success": True,
        "status": "online",
        "translator_configured": client is not None,
        "message": (
            "Gemini is configured."
            if client is not None
            else "Gemini API key is missing."
        )
    })


# ----------------------------------
# LANGUAGE LIST
# ----------------------------------

@app.route("/api/languages", methods=["GET"])
def get_languages():

    return jsonify({
        "success": True,
        "languages": LANGUAGES
    })


# ----------------------------------
# TRANSLATION API
# ----------------------------------

@app.route("/api/translate", methods=["POST"])
def translate():

    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "error": "Invalid request. Please send JSON data."
            }), 400

        text = data.get("text", "")
        source_language = data.get("source_language", "auto")
        target_language = data.get("target_language", "en")

        if not isinstance(text, str) or not text.strip():
            return jsonify({
                "success": False,
                "error": "Please enter text to translate."
            }), 400

        if not isinstance(source_language, str) or not isinstance(target_language, str):
            return jsonify({
                "success": False,
                "error": "Invalid language selection."
            }), 400

        text = text.strip()

        if len(text) > MAX_TEXT_LENGTH:
            return jsonify({
                "success": False,
                "error": "Text cannot exceed 5000 characters."
            }), 400

        valid_codes = set(LANGUAGE_NAMES.keys())

        if source_language not in valid_codes:
            return jsonify({
                "success": False,
                "error": "Invalid source language."
            }), 400

        if target_language not in valid_codes:
            return jsonify({
                "success": False,
                "error": "Invalid target language."
            }), 400

        if target_language == "auto":
            return jsonify({
                "success": False,
                "error": "Please select a target language."
            }), 400

        if source_language == target_language:
            return jsonify({
                "success": False,
                "error": "Source and target languages cannot be the same."
            }), 400

        translated_text, detected_language = translate_with_gemini(
            text,
            source_language,
            target_language
        )

        final_source_language = (
            detected_language
            if source_language == "auto"
            else source_language
        )

        return jsonify({
            "success": True,
            "original_text": text,
            "translated_text": translated_text,
            "source_language": final_source_language,
            "source_language_name": get_language_name(final_source_language),
            "target_language": target_language,
            "target_language_name": get_language_name(target_language)
        })

    except Exception as error:

        print("Translation error:", repr(error))

        return jsonify({
            "success": False,
            "error": (
                "Translation failed. Check your API key, "
                "model access and internet connection."
            )
        }), 500


# ----------------------------------
# ERROR HANDLERS
# ----------------------------------

@app.errorhandler(413)
def request_too_large(error):

    return jsonify({
        "success": False,
        "error": "Request is too large."
    }), 413


@app.errorhandler(404)
def page_not_found(error):

    return jsonify({
        "success": False,
        "error": "Requested page or API endpoint was not found."
    }), 404


# ----------------------------------
# RUN APPLICATION
# ----------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )