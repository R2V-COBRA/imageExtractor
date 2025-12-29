# 🚀 QUICK START GUIDE

## Super Easy Setup (3 steps!)

### Step 1: Start the Application
```powershell
cd C:\Users\Public\GeminiImageExtractor
.\start.ps1
```

This will:
- ✅ Check Docker is running
- ✅ Start backend in Docker container
- ✅ Install frontend dependencies (first time only)
- ✅ Open the app in your browser

### Step 2: Use the App
1. Open browser at http://localhost:3000
2. Click "Upload Images" and select your images
3. Click "Run Extraction" button
4. Wait for processing (4 images per minute)
5. Download DOCX files from the Output panel

### Step 3: Stop the Application
```powershell
.\stop.ps1
```

---

## What You Need Installed

✅ **Docker Desktop** - Download from https://www.docker.com/products/docker-desktop  
✅ **Node.js** - Download from https://nodejs.org (v16 or higher)

That's it! No Python needed, no pip, no virtual environments!

---

## Folder Structure

```
📁 C:\Users\Public\GeminiImageExtractor\
├── 📁 images/          ← Put your images here (or use Upload button)
├── 📁 output/          ← DOCX files appear here
├── 📁 backend/         ← FastAPI server (runs in Docker)
├── 📁 frontend/        ← React web app
├── 🐳 docker-compose.yml
├── ▶️ start.ps1        ← Run this to start
└── ⏹️ stop.ps1         ← Run this to stop
```

---

## Common Commands

### Start everything:
```powershell
.\start.ps1
```

### Stop everything:
```powershell
.\stop.ps1
```

### View backend logs:
```powershell
docker-compose logs -f backend
```

### Restart after code changes:
```powershell
docker-compose up -d --build
```

---

## How It Works

1. **You upload images** → Stored in `images/` folder
2. **Click "Run Extraction"** → Backend processes 4 at a time
3. **Gemini AI extracts text** → Each image analyzed individually
4. **DOCX files created** → Saved in `output/` with matching names
5. **Download or view** → Access files from web interface

**Rate Limiting:**
- Processes 4 images in parallel
- Waits 60 seconds between batches
- Stays under 15 requests/minute limit

---

## Example Session

```powershell
# Start the app
PS> cd C:\Users\Public\GeminiImageExtractor
PS> .\start.ps1

# Docker starts backend...
# Frontend starts...
# Browser opens at localhost:3000

# Upload 10 images via web UI
# Click "Run Extraction"

# Processing happens:
# Batch 1: Images 1-4 (15 seconds)
# Wait 60 seconds...
# Batch 2: Images 5-8 (15 seconds)
# Wait 60 seconds...
# Batch 3: Images 9-10 (15 seconds)

# Done! 10 DOCX files ready to download
```

---

## Troubleshooting

### "Docker is not running"
→ Start Docker Desktop and wait for it to fully load

### "Port 8000 already in use"
→ Stop other processes: `netstat -ano | findstr :8000`

### "npm install fails"
→ Clear cache: `npm cache clean --force`

### Backend not responding
→ Check logs: `docker-compose logs backend`
→ Restart: `docker-compose restart`

---

## Tips

💡 **Bulk Processing:** Upload all images first, then run once  
💡 **File Names:** DOCX files match image names exactly  
💡 **Large Batches:** 100 images = ~25 minutes processing time  
💡 **Reprocessing:** Delete DOCX and run again for same image  
💡 **Monitoring:** Watch logs to see real-time processing  

---

## Need Help?

1. Read full `README.md` for detailed info
2. Check `docker-compose logs backend` for errors
3. Ensure Docker Desktop is running
4. Verify internet connection (for Gemini API)
5. Confirm API key is valid in `backend/main.py`

---

**Ready to extract text from images? Run `.\start.ps1` now!** 🚀
