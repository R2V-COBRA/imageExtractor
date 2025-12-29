# Gemini Image Text Extractor 🚀

A beautiful web application that extracts text from images using Google Gemini AI with Docker support.

## Features

✨ **Batch Processing** - Processes 4 images in parallel, respects API rate limits  
📁 **Dual File Explorer** - Browse images and outputs folders side-by-side  
🔍 **Search Functionality** - Quick search in both folders  
📤 **Upload Multiple Images** - Drag & drop or browse to upload  
👁️ **Image Viewer** - Preview images before processing  
💾 **Download Files** - Download images or DOCX outputs  
🗑️ **File Management** - Delete unwanted files  
🐳 **Docker Support** - One command setup with Docker  
🎨 **Modern UI** - Beautiful gradient design with smooth animations  

## Tech Stack

**Backend:**
- FastAPI (Python web framework)
- Google Gemini AI API
- Python-DOCX (Document generation)
- Pillow (Image processing)
- Docker (Containerization)

**Frontend:**
- React 18
- Vite (Build tool)
- TailwindCSS (Styling)
- Lucide Icons
- Axios (API calls)

## Quick Start with Docker 🐳

### Prerequisites
- Docker Desktop installed
- Node.js 16+ (for frontend only)

### 1. Start Backend with Docker:
```powershell
cd C:\Users\Public\GeminiImageExtractor
docker-compose up -d
```

Backend runs at: http://localhost:8000

### 2. Start Frontend:
```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

### 3. Open your browser:
Navigate to http://localhost:3000 and start extracting text from images!

## Manual Installation (Without Docker)

### Prerequisites
- Python 3.8+
- Node.js 16+

### Backend Setup:
```powershell
cd backend
python -m pip install -r requirements.txt
python main.py
```

### Frontend Setup:
```powershell
cd frontend
npm install
npm run dev
```

## Usage Guide

### Using the Application:

1. **Upload Images:**
   - Click "Upload Images" button
   - Select one or multiple images
   - Images appear in the "Images Folder" panel

2. **Run Extraction:**
   - Click "Run Extraction" button
   - The app processes 4 images at a time
   - Waits 60 seconds between batches (API rate limit)
   - DOCX files appear in "Output Folder" with matching names

3. **Manage Files:**
   - **Search:** Type in search box to filter files
   - **View:** Click eye icon to preview images
   - **Download:** Click download icon to save files
   - **Delete:** Click trash icon to remove files

## Docker Commands

### Start the backend:
```powershell
docker-compose up -d
```

### Stop the backend:
```powershell
docker-compose down
```

### View logs:
```powershell
docker-compose logs -f backend
```

### Rebuild after changes:
```powershell
docker-compose up -d --build
```

### Remove everything:
```powershell
docker-compose down -v
```

## Project Structure

```
GeminiImageExtractor/
├── images/              # Input images folder (mounted to Docker)
├── output/              # Generated DOCX files (mounted to Docker)
├── backend/
│   ├── main.py         # FastAPI server
│   ├── requirements.txt
│   └── Dockerfile      # Docker configuration
├── frontend/
│   ├── src/
│   │   ├── App.jsx     # Main React component
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml   # Docker Compose config
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/images` | List all images |
| GET | `/outputs` | List all outputs |
| POST | `/upload/image` | Upload an image |
| POST | `/process` | Process all images in batches |
| GET | `/download/image/{filename}` | Download image |
| GET | `/download/output/{filename}` | Download DOCX |
| DELETE | `/image/{filename}` | Delete image |
| DELETE | `/output/{filename}` | Delete output |
| GET | `/status` | Get processing status |

## Rate Limits (Gemini Free Tier)

⚠️ **Important Limits:**
- ⏱️ **15 requests per minute**
- 📅 **1,500 requests per day**
- 📷 **4 MB max per image**

**How the app handles it:**
- Processes **4 images in parallel**
- Waits **60 seconds** between batches
- Safe: ~12 requests per minute (13% under limit)

## Troubleshooting

### Docker Issues:

**Backend won't start:**
```powershell
# Check Docker is running
docker ps

# View logs
docker-compose logs backend

# Rebuild
docker-compose up -d --build
```

**Port 8000 already in use:**
```powershell
# Find and kill process
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Or change port in docker-compose.yml
ports:
  - "8001:8000"
```

### Frontend Issues:

**npm install fails:**
```powershell
# Clear cache
npm cache clean --force
npm install
```

**Port 3000 in use:**
- Vite will automatically use next available port (3001, 3002, etc.)

### API Issues:

**Rate limit errors:**
- The app automatically handles this with 60s delays
- If you see errors, wait 1 minute before retrying

**API key invalid:**
- Check `backend/main.py` line 23
- Ensure API key is correct

## Advantages of Docker Setup

✅ **No Python installation needed** - Everything in container  
✅ **Consistent environment** - Works same on all machines  
✅ **Easy deployment** - One command to start  
✅ **Isolated dependencies** - No conflicts with system Python  
✅ **Volume mounting** - Direct access to images/outputs folders  
✅ **Auto-restart** - Backend restarts if it crashes  
✅ **Easy cleanup** - Remove everything with one command

## Future Enhancements

- [ ] Real-time progress tracking
- [ ] Edit DOCX files in-app
- [ ] Custom extraction prompts
- [ ] Batch download
- [ ] Export to other formats (PDF, TXT)
- [ ] Dark mode

## License

MIT License - Feel free to use and modify!

---

Made with ❤️ using React, FastAPI, Docker, and Google Gemini AI

🚀 **Now with Docker - Deploy anywhere in seconds!**
