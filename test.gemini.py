import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("API KEY NOT FOUND")
    raise SystemExit

try:
    client = genai.Client(api_key=api_key)

    print("Testing Gemini 3.5 Flash...")

    response = client.models.generate_content(
        model="gemini-3.5-flash",
        contents="Reply only: LingoX is working!"
    )

    print("\nSUCCESS!")
    print(response.text)

except Exception as error:
    print("\nERROR:")
    print(type(error).__name__)
    print(str(error))