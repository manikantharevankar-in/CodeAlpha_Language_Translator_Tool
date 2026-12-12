🌍 LingoX – AI Language Translation Tool

An AI-powered multilingual language translation web application built using Python, Flask, and Google Gemini API.

LingoX helps users translate text between multiple languages through a simple, user-friendly interface. It also supports automatic language detection to make translation easier and faster.

✨ Features

* 🌐 Multilingual text translation
* 🔍 Automatic source language detection
* 🎯 Selectable target languages
* ⚡ AI-powered translation using Google Gemini
* 🖥️ Simple and responsive web interface
* 🛡️ Input validation and error handling
* 🔐 Secure API key management using environment variables

🛠️ Technologies Used

* Python
* Flask
* Google Gemini API
* Google GenAI SDK
* HTML
* CSS
* JavaScript
* python-dotenv

📂 Project Structure

CodeAlpha_Language_Translation_Tool/
│
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
│
├── static/
│   ├── style.css
│   └── script.js
│
└── templates/
    └── index.html

⚙️ Installation and Setup

1. Clone the repository

git clone YOUR_GITHUB_REPOSITORY_URL

2. Open the project folder

cd CodeAlpha_Language_Translation_Tool

3. Create a virtual environment

python -m venv .venv

4. Activate the virtual environment

Windows CMD:

.venv\Scripts\activate

5. Install dependencies

pip install -r requirements.txt

6. Configure the API key

Create a .env file in the project root directory.

Add:

GEMINI_API_KEY=your_api_key_here

Replace the placeholder with your own Google Gemini API key.

Important: Never upload your .env file or API key to GitHub.

7. Run the application

python app.py

Open the local URL displayed in your terminal in your web browser.

🔑 API Configuration

This project uses the Google Gemini API for AI-powered translation.

You need a valid Gemini API key to use the translation functionality.

🎯 Project Objective

The objective of LingoX is to make multilingual communication easier by providing an accessible and AI-powered translation platform.

👨‍💻 Developed By

Manikantha Revankar

Project: LingoX – AI Language Translation Tool

Developed as part of the CodeAlpha Internship.

📜 License

This project is created for educational and internship purposes.