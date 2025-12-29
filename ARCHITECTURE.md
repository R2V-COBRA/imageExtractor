# 🏗️ SYSTEM ARCHITECTURE

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         YOUR BROWSER                            │
│                    http://localhost:3000                        │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  REACT FRONTEND (Vite + TailwindCSS)                      │ │
│  │                                                           │ │
│  │  ┌──────────────────┐    ┌──────────────────┐          │ │
│  │  │  Images Panel    │    │  Outputs Panel   │          │ │
│  │  │  - Search        │    │  - Search        │          │ │
│  │  │  - Upload        │    │  - Download      │          │ │
│  │  │  - View          │    │  - Delete        │          │ │
│  │  │  - Delete        │    │  - View DOCX     │          │ │
│  │  └──────────────────┘    └──────────────────┘          │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────┐            │ │
│  │  │     RUN EXTRACTION BUTTON                │            │ │
│  │  └─────────────────────────────────────────┘            │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP REST API
                            │ (Axios)
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                    FASTAPI BACKEND                              │
│                   http://localhost:8000                         │
│                   (Docker Container)                            │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    API ENDPOINTS                          │ │
│  │                                                           │ │
│  │  • GET  /images       - List all images                  │ │
│  │  • GET  /outputs      - List all outputs                 │ │
│  │  • POST /upload/image - Upload new image                 │ │
│  │  • POST /process      - Start batch processing           │ │
│  │  • GET  /download/*   - Download files                   │ │
│  │  • DELETE /image/*    - Delete image                     │ │
│  │  • DELETE /output/*   - Delete output                    │ │
│  └───────────────────────────────────────────────────────────┘ │
│                            │                                    │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │            BATCH PROCESSOR                                │ │
│  │  ┌─────────────────────────────────────────────────┐    │ │
│  │  │  FOR each batch of 4 images:                    │    │ │
│  │  │    1. Load 4 images in parallel                 │    │ │
│  │  │    2. Send to Gemini API (4 concurrent)         │    │ │
│  │  │    3. Receive extracted text                    │    │ │
│  │  │    4. Create 4 DOCX files                       │    │ │
│  │  │    5. Wait 60 seconds                           │    │ │
│  │  │    6. Next batch...                             │    │ │
│  │  └─────────────────────────────────────────────────┘    │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                            │
                            │ API Calls
                            │ (4 parallel per batch)
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                   GOOGLE GEMINI AI API                          │
│                   (gemini-2.5-flash)                            │
│                                                                 │
│  • Analyzes image                                               │
│  • Extracts all text (OCR)                                      │
│  • Returns structured text                                      │
│                                                                 │
│  Rate Limits:                                                   │
│  • 15 requests per minute                                       │
│  • 1,500 requests per day                                       │
└─────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│                      FILE SYSTEM                                │
│         (Volume Mounted to Docker Container)                    │
│                                                                 │
│  C:\Users\Public\GeminiImageExtractor\                         │
│  ├── images/  ←─────────────┐                                  │
│  │   ├── photo1.jpg         │ Input folder                     │
│  │   ├── scan2.png          │ (Your images)                    │
│  │   └── doc3.webp          │                                  │
│  │                           │                                  │
│  └── output/  ←─────────────┘                                  │
│      ├── photo1.docx          Output folder                    │
│      ├── scan2.docx           (Generated DOCX)                 │
│      └── doc3.docx                                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Single Batch Processing

```
┌──────────────────────────────────────────────────────────────────┐
│ STEP 1: User Clicks "Run Extraction"                            │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 2: Frontend sends POST /process                            │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 3: Backend scans images/ folder                            │
│         Finds: [img1.jpg, img2.png, img3.jpg, img4.webp, ...]   │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 4: Create batch [img1, img2, img3, img4]                   │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
       ┌────────────────────┼────────────────────┐
       │                    │                    │
       ↓                    ↓                    ↓
┌─────────────┐      ┌─────────────┐     ┌─────────────┐
│ img1.jpg    │      │ img2.png    │     │ img3.jpg    │  ...
│ ↓           │      │ ↓           │     │ ↓           │
│ Gemini API  │      │ Gemini API  │     │ Gemini API  │
│ ↓           │      │ ↓           │     │ ↓           │
│ Text Result │      │ Text Result │     │ Text Result │
│ ↓           │      │ ↓           │     │ ↓           │
│ img1.docx   │      │ img2.docx   │     │ img3.docx   │
└─────────────┘      └─────────────┘     └─────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 5: Save 4 DOCX files to output/ folder                     │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 6: Wait 60 seconds (rate limit compliance)                 │
│         [████████████████████░░░░░░░░░░░░] 60s                 │
└──────────────────────────────────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│ STEP 7: Process next batch of 4 images...                       │
└──────────────────────────────────────────────────────────────────┘
```

---

## Component Interactions

```
┌─────────────────────────────────────────────────────────────────┐
│                       USER ACTIONS                              │
└─────────────────────────────────────────────────────────────────┘
  │
  ├─ Upload Image ─────────→ POST /upload/image
  │                          ↓
  │                          Save to images/ folder
  │                          ↓
  │                          Return success
  │
  ├─ View Image ──────────→ GET /download/image/{name}
  │                          ↓
  │                          Stream image file
  │                          ↓
  │                          Display in modal
  │
  ├─ Run Extraction ──────→ POST /process
  │                          ↓
  │                          Batch processor starts
  │                          ↓
  │                          4 images → Gemini API
  │                          ↓
  │                          Create 4 DOCX files
  │                          ↓
  │                          Wait 60 seconds
  │                          ↓
  │                          Repeat until all done
  │                          ↓
  │                          Return completion status
  │
  ├─ Search Files ────────→ Client-side filtering
  │                          ↓
  │                          Filter by filename
  │                          ↓
  │                          Update UI
  │
  ├─ Download DOCX ───────→ GET /download/output/{name}
  │                          ↓
  │                          Stream DOCX file
  │                          ↓
  │                          Browser download
  │
  └─ Delete File ─────────→ DELETE /image/{name} or /output/{name}
                             ↓
                             Remove from filesystem
                             ↓
                             Return success
```

---

## Docker Container Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    DOCKER HOST (Windows)                        │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  DOCKER CONTAINER: gemini-extractor-backend              │ │
│  │  Image: python:3.11-slim                                 │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │  /app/                                              │ │ │
│  │  │  ├── main.py         ← FastAPI application         │ │ │
│  │  │  ├── images/  ────────┐                            │ │ │
│  │  │  │   (volume mount)   │                            │ │ │
│  │  │  └── output/  ────────┘                            │ │ │
│  │  │      (volume mount)                                │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │                                                           │ │
│  │  Exposed Port: 8000 → Host Port: 8000                    │ │
│  │  Restart Policy: unless-stopped                          │ │
│  │  Network: gemini-network (bridge)                        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                            │                                    │
│                            │ Volume Mounts                      │
│                            ↓                                    │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  C:\Users\Public\GeminiImageExtractor\                   │ │
│  │  ├── images/  ←───── Mounted to /app/images             │ │
│  │  └── output/  ←───── Mounted to /app/output             │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Request/Response Flow

### Example: Processing 10 Images

```
T=0s    Frontend → POST /process
        Backend  → Scan images/ folder
        Backend  → Found 10 images

T=1s    Backend  → Start Batch 1 (images 1-4)
                   ├─→ Gemini API: image1.jpg
                   ├─→ Gemini API: image2.png
                   ├─→ Gemini API: image3.jpg
                   └─→ Gemini API: image4.webp

T=12s   Backend  → Receive all 4 responses
        Backend  → Create 4 DOCX files
        Backend  → Batch 1 complete

T=13s   Backend  → Wait 60 seconds...

T=73s   Backend  → Start Batch 2 (images 5-8)
                   ├─→ Gemini API: image5.jpg
                   ├─→ Gemini API: image6.png
                   ├─→ Gemini API: image7.jpg
                   └─→ Gemini API: image8.webp

T=84s   Backend  → Receive all 4 responses
        Backend  → Create 4 DOCX files
        Backend  → Batch 2 complete

T=85s   Backend  → Wait 60 seconds...

T=145s  Backend  → Start Batch 3 (images 9-10)
                   ├─→ Gemini API: image9.jpg
                   └─→ Gemini API: image10.png

T=155s  Backend  → Receive 2 responses
        Backend  → Create 2 DOCX files
        Backend  → Batch 3 complete

T=156s  Backend  → All done! Return success
        Frontend → Show toast: "Processed 10 images!"
        Frontend → Refresh file lists
```

---

## Technology Stack Layers

```
┌─────────────────────────────────────────────────────────────────┐
│ PRESENTATION LAYER                                              │
│ • React 18 (UI Components)                                      │
│ • TailwindCSS (Styling)                                         │
│ • Lucide Icons (Icons)                                          │
│ • React Hot Toast (Notifications)                               │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ API LAYER                                                       │
│ • Axios (HTTP Client)                                           │
│ • REST API                                                      │
│ • CORS Middleware                                               │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ APPLICATION LAYER                                               │
│ • FastAPI (Web Framework)                                       │
│ • Uvicorn (ASGI Server)                                         │
│ • Python 3.11                                                   │
│ • Async/Await                                                   │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ BUSINESS LOGIC LAYER                                            │
│ • Batch Processor                                               │
│ • Rate Limiter (60s delays)                                     │
│ • File Manager                                                  │
│ • DOCX Generator                                                │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ INTEGRATION LAYER                                               │
│ • Google Generative AI SDK                                      │
│ • Pillow (PIL) - Image processing                               │
│ • python-docx - Document creation                               │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ EXTERNAL SERVICES                                               │
│ • Google Gemini API (gemini-2.5-flash)                         │
│ • Rate Limits: 15 req/min, 1500 req/day                        │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ INFRASTRUCTURE LAYER                                            │
│ • Docker Container (Backend)                                    │
│ • Volume Mounts (images/, output/)                              │
│ • Bridge Network                                                │
│ • Port Mapping (8000:8000)                                      │
└─────────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│ FILE SYSTEM                                                     │
│ • Windows Host                                                  │
│ • C:\Users\Public\GeminiImageExtractor\                        │
└─────────────────────────────────────────────────────────────────┘
```

---

**This architecture ensures:**
✅ Scalability (process any number of images)  
✅ Rate limit compliance (60s delays)  
✅ Fault tolerance (Docker auto-restart)  
✅ Easy deployment (one command)  
✅ Clean separation of concerns  
✅ Maintainable codebase
