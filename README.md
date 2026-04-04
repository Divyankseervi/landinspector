# 🌍 TERRAVO — AI Land Intelligence Platform

## 📌 Overview

**TITANS** is an AI-powered land intelligence platform that analyzes satellite imagery to provide insights about land characteristics, vegetation health, and suitability for development.

The system uses **computer vision, geospatial analysis, and machine learning techniques** to process satellite data and generate meaningful land insights.

---

## 🚀 Key Features

🛰️ Satellite image analysis  
🌱 NDVI calculation for vegetation health  
🏞️ Land classification using AI  
🔄 Land change detection over time  
📊 Land suitability scoring system  
⚡ FastAPI-powered backend APIs  
🎨 Interactive frontend dashboard  

---

## 🛠️ Tech Stack

### 🤖 AI / Machine Learning
- 🐍 Python  
- 👁️ OpenCV  
- 🔢 NumPy  
- 📊 Image Processing Algorithms  

---

### 🌐 Backend
- ⚡ FastAPI  
- 🧠 REST API Architecture  
- 🔄 CORS Middleware Integration  

---

### 💻 Frontend
- ⚛️ React.js  
- 🧱 HTML5  
- 🎨 CSS3  
- 📜 JavaScript  

---

### 🛰️ Data Processing
- Satellite Imagery Analysis  
- NDVI Computation Techniques  
- Land Classification Models  

---

### 🔧 Tools & Version Control
- 🧰 Git  
- 🐙 GitHub  
- 💻 VS Code  

---

## 🏗️ Project Structure

```
TITANS/
│
├── classification/        # Land classification module
├── change_detection/      # Detect land changes over time
├── suitability/           # Land suitability scoring logic
├── satellite_data/        # Satellite image handling
├── frontend/              # React UI
├── main.py                # FastAPI entry point
└── README.md
```

---

## ⚡ How It Works

1️⃣ Satellite image is uploaded or selected  
2️⃣ System processes image using OpenCV  
3️⃣ NDVI is calculated for vegetation analysis  
4️⃣ AI classifies land type (forest, water, urban, etc.)  
5️⃣ Change detection compares historical images  
6️⃣ Suitability score is generated for development  

---

## 🌟 Core Functional Modules

### 🏞️ Land Classification
Uses color analysis and image processing to identify land types.

---

### 🌱 NDVI Calculation
Measures vegetation health using satellite spectral data.

---

### 🔄 Change Detection
Detects differences between past and present land images.

---

### 📊 Suitability Scoring
Calculates how suitable land is for construction or agriculture.

---

## 🖥️ Installation & Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-username/landinspector.git
cd landinspector
```

---

### 2. Set Up Environment Variables

Copy the example environment file and fill in your API keys:

```bash
cp .env.example .env
```

You'll need the following keys:

| Variable | Required For | Get It From |
|----------|-------------|-------------|
| `GEMINI_API_KEY` | AI Vision Analysis | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `GEE_PROJECT_ID` | Satellite Imagery | [Google Cloud Console](https://console.cloud.google.com/) |
| `OPENWEATHER_API_KEY` | Weather Data (optional) | [OpenWeatherMap](https://openweathermap.org/api) |

> ⚠️ **Never commit your `.env` file.** It is already listed in `.gitignore`.

---

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

---

### 4. Run Backend Server

```bash
uvicorn ml-backend.api:app --reload --port 8000
```

---

### 5. Run Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 🔮 Future Improvements

🧠 Deep learning-based land classification  
🌍 Real-time satellite data integration  
📊 Interactive GIS map visualization  
🤖 AI-based land prediction models  

---

## 👨‍💻 Author

**Divyank Seervi**  
AI/ML Developer | Full-Stack Engineer 🚀

---

## ⭐ Support

If you found this project useful, please give it a ⭐ on GitHub!

