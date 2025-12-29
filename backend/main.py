"""
Gemini Image Text Extractor API
Batch processes images with rate limiting (4 parallel, 60s delay between batches)
"""

from fastapi import FastAPI, HTTPException, UploadFile, File, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
import google.generativeai as genai
from PIL import Image, ImageDraw
from docx import Document
from docx.shared import Inches
import asyncio
import os
import time
import json
from pathlib import Path
from typing import List, Optional
import io
import shutil

app = FastAPI(title="Gemini Image Text Extractor")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini API
API_KEY = "AIzaSyBT36tQlW4_dFeH2N2Dzxp7AR6nobI3Y4o"
genai.configure(api_key=API_KEY)
model = genai.GenerativeModel('gemini-2.5-flash')

# Paths
BASE_DIR = Path("/app")
IMAGES_DIR = BASE_DIR / "images"
OUTPUT_DIR = BASE_DIR / "output"

# Ensure directories exist
IMAGES_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

def extract_text_from_image(image_path: Path) -> str:
    """Extract text from a single image using Gemini API"""
    try:
        img = Image.open(image_path)
        prompt = """Extract ALL text from this image. 
        Preserve formatting, line breaks, and structure as much as possible.
        If there are tables, maintain table structure.
        Include all visible text, numbers, and characters."""
        
        response = model.generate_content([prompt, img])
        return response.text
    except Exception as e:
        return f"Error extracting text: {str(e)}"

def extract_images_and_text(image_path: Path) -> dict:
    """Extract both text and sub-images from an image using Gemini API with precise segmentation"""
    try:
        img = Image.open(image_path)
        img_width, img_height = img.size
        
        # First, extract text
        text_prompt = """Extract ALL text from this image.
        Preserve formatting and structure.
        Return only the text content."""
        text_response = model.generate_content([text_prompt, img])
        extracted_text = text_response.text
        
        # Multi-pass precise segmentation
        # Pass 1: Identify distinct visual elements
        identification_prompt = """Carefully analyze this image and identify EVERY distinct visual element that should be extracted separately.
        Look for:
        - Company logos and brand marks
        - Social media icons (Facebook, Instagram, Twitter, etc.)
        - Profile pictures or avatars
        - Product images or photographs
        - Graphics, illustrations, or infographics
        - Buttons with icons
        - Decorative elements or badges
        - Any other discrete visual components
        
        For each element, provide a detailed description.
        Format as JSON array:
        [{"id": 1, "description": "Facebook icon - circular blue icon with white 'f' letter", "type": "social-icon"},
         {"id": 2, "description": "Company logo in top-right corner", "type": "logo"}]
        
        Return empty array [] if no extractable elements found."""
        
        id_response = model.generate_content([identification_prompt, img])
        
        # Parse identification response
        identified_elements = []
        try:
            response_text = id_response.text.strip()
            if '```json' in response_text:
                response_text = response_text.split('```json')[1].split('```')[0].strip()
            elif '```' in response_text:
                response_text = response_text.split('```')[1].split('```')[0].strip()
            
            identified_elements = json.loads(response_text)
            if not isinstance(identified_elements, list):
                identified_elements = []
        except Exception as e:
            print(f"Error parsing identified elements: {str(e)}")
            return {
                "text": extracted_text,
                "extracted_images": [],
                "original_image": image_path
            }
        
        # Pass 2: Get precise bounding boxes for each element
        extracted_images = []
        temp_dir = OUTPUT_DIR / f"temp_{image_path.stem}"
        temp_dir.mkdir(exist_ok=True)
        
        for element in identified_elements:
            element_id = element.get('id', 0)
            description = element.get('description', '')
            element_type = element.get('type', 'image')
            
            # Get precise bounding box for this specific element
            bbox_prompt = f"""Focus ONLY on this element: "{description}"
            
            Provide the MOST PRECISE bounding box coordinates for this element.
            Use a 0-1000 normalized coordinate system where:
            - (0, 0) is the TOP-LEFT corner of the entire image
            - (1000, 1000) is the BOTTOM-RIGHT corner of the entire image
            
            Measure carefully and provide tight bounds around ONLY this element.
            Include a small margin (about 2-3%) for clean edges.
            
            Return ONLY a JSON object (no other text):
            {{"x1": <left>, "y1": <top>, "x2": <right>, "y2": <bottom>}}
            
            Example: {{"x1": 45, "y1": 120, "x2": 180, "y2": 250}}"""
            
            try:
                bbox_response = model.generate_content([bbox_prompt, img])
                bbox_text = bbox_response.text.strip()
                
                # Clean response
                if '```json' in bbox_text:
                    bbox_text = bbox_text.split('```json')[1].split('```')[0].strip()
                elif '```' in bbox_text:
                    bbox_text = bbox_text.split('```')[1].split('```')[0].strip()
                
                # Remove any non-JSON text
                bbox_text = bbox_text[bbox_text.find('{'):bbox_text.rfind('}')+1]
                
                bbox = json.loads(bbox_text)
                
                # Convert normalized coordinates to pixels with margin adjustment
                x1 = int((bbox['x1'] / 1000) * img_width)
                y1 = int((bbox['y1'] / 1000) * img_height)
                x2 = int((bbox['x2'] / 1000) * img_width)
                y2 = int((bbox['y2'] / 1000) * img_height)
                
                # Ensure coordinates are within bounds and valid
                x1 = max(0, min(x1, img_width - 1))
                y1 = max(0, min(y1, img_height - 1))
                x2 = max(x1 + 1, min(x2, img_width))
                y2 = max(y1 + 1, min(y2, img_height))
                
                # Crop with precise bounds
                if x2 > x1 and y2 > y1:
                    cropped = img.crop((x1, y1, x2, y2))
                    
                    # Apply smart cropping to remove excess whitespace
                    cropped = smart_crop(cropped)
                    
                    crop_path = temp_dir / f"extracted_{element_id}_{element_type}.png"
                    cropped.save(crop_path, 'PNG')
                    
                    extracted_images.append({
                        "description": description,
                        "type": element_type,
                        "path": crop_path
                    })
                    
                    print(f"Extracted: {description} -> {crop_path.name}")
            
            except Exception as e:
                print(f"Error extracting element {element_id}: {str(e)}")
                continue
        
        return {
            "text": extracted_text,
            "extracted_images": extracted_images,
            "original_image": image_path
        }
    except Exception as e:
        return {
            "text": f"Error extracting content: {str(e)}",
            "extracted_images": [],
            "original_image": image_path
        }

def smart_crop(img: Image.Image, threshold: int = 250) -> Image.Image:
    """Remove excess whitespace/background from cropped image"""
    try:
        # Convert to RGB if necessary
        if img.mode != 'RGB':
            bg = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'RGBA':
                bg.paste(img, mask=img.split()[3])
            else:
                bg.paste(img)
            img = bg
        
        # Get image data
        pixels = img.load()
        width, height = img.size
        
        # Find content bounds
        left = width
        right = 0
        top = height
        bottom = 0
        
        for y in range(height):
            for x in range(width):
                r, g, b = pixels[x, y]
                # Check if pixel is not white/light background
                if r < threshold or g < threshold or b < threshold:
                    left = min(left, x)
                    right = max(right, x)
                    top = min(top, y)
                    bottom = max(bottom, y)
        
        # Add small margin (5%)
        margin_x = max(2, int((right - left) * 0.05))
        margin_y = max(2, int((bottom - top) * 0.05))
        
        left = max(0, left - margin_x)
        right = min(width, right + margin_x)
        top = max(0, top - margin_y)
        bottom = min(height, bottom + margin_y)
        
        # Crop if valid bounds found
        if right > left and bottom > top:
            return img.crop((left, top, right, bottom))
        
        return img
    except:
        return img

def save_text_to_docx(text: str, output_path: Path, image_data: Optional[dict] = None):
    """Save extracted text and optional images to a DOCX file"""
    doc = Document()
    
    # Add text content
    doc.add_paragraph(text)
    
    # Add extracted sub-images if available
    if image_data and image_data.get('extracted_images'):
        doc.add_paragraph()  # Spacing
        doc.add_heading('Extracted Images:', level=2)
        
        for idx, img_info in enumerate(image_data['extracted_images'], 1):
            # Add description
            doc.add_paragraph(
                f"{idx}. {img_info.get('type', 'Image').title()}: {img_info.get('description', 'N/A')}",
                style='List Number'
            )
            
            # Embed the actual extracted image
            if img_info.get('path') and Path(img_info['path']).exists():
                try:
                    doc.add_picture(str(img_info['path']), width=Inches(3))
                    doc.add_paragraph()  # Spacing after image
                except Exception as e:
                    doc.add_paragraph(f"   Could not embed image: {str(e)}")
        
        # Clean up temp files
        try:
            temp_dir = Path(image_data['extracted_images'][0]['path']).parent
            if temp_dir.exists() and temp_dir.name.startswith('temp_'):
                shutil.rmtree(temp_dir)
        except:
            pass
    
    doc.save(output_path)

async def process_batch(image_paths: List[Path], extract_images: bool = False, progress_callback=None):
    """Process a batch of images with optional image extraction"""
    
    for image_path in image_paths:
        if extract_images:
            # Extract both text and sub-images
            result = extract_images_and_text(image_path)
            text = result["text"]
            image_data = result
        else:
            # Extract only text
            text = extract_text_from_image(image_path)
            image_data = None
        
        # Save to DOCX with same name as image
        output_name = image_path.stem + ".docx"
        output_path = OUTPUT_DIR / output_name
        save_text_to_docx(text, output_path, image_data)
        
        if progress_callback:
            progress_callback(image_path.name)
    
    return len(image_paths)

@app.get("/")
async def root():
    return {"status": "Gemini Image Extractor API Running"}

@app.get("/images")
async def list_images():
    """List all images in the images folder"""
    image_extensions = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.bmp', '.gif'}
    images = [
        {
            "name": f.name,
            "path": str(f.relative_to(BASE_DIR)),
            "size": f.stat().st_size,
            "modified": f.stat().st_mtime
        }
        for f in IMAGES_DIR.iterdir()
        if f.is_file() and f.suffix.lower() in image_extensions
    ]
    return {"images": images, "count": len(images)}

@app.get("/outputs")
async def list_outputs():
    """List all DOCX files in the output folder"""
    outputs = [
        {
            "name": f.name,
            "path": str(f.relative_to(BASE_DIR)),
            "size": f.stat().st_size,
            "modified": f.stat().st_mtime
        }
        for f in OUTPUT_DIR.iterdir()
        if f.is_file() and f.suffix.lower() == '.docx'
    ]
    return {"outputs": outputs, "count": len(outputs)}

@app.post("/upload/image")
async def upload_image(file: UploadFile = File(...)):
    """Upload an image to the images folder"""
    try:
        file_path = IMAGES_DIR / file.filename
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        return {"message": "File uploaded successfully", "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/image/{filename}")
async def delete_image(filename: str):
    """Delete an image"""
    try:
        file_path = IMAGES_DIR / filename
        if file_path.exists():
            file_path.unlink()
            return {"message": "File deleted successfully"}
        raise HTTPException(status_code=404, detail="File not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/output/{filename}")
async def delete_output(filename: str):
    """Delete an output DOCX"""
    try:
        file_path = OUTPUT_DIR / filename
        if file_path.exists():
            file_path.unlink()
            return {"message": "File deleted successfully"}
        raise HTTPException(status_code=404, detail="File not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/download/image/{filename}")
async def download_image(filename: str):
    """Download an image"""
    file_path = IMAGES_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)

@app.get("/download/output/{filename}")
async def download_output(filename: str):
    """Download a DOCX output"""
    file_path = OUTPUT_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)

@app.get("/read/output/{filename}")
async def read_output(filename: str):
    """Read DOCX content as text"""
    try:
        file_path = OUTPUT_DIR / filename
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        doc = Document(file_path)
        full_text = []
        for para in doc.paragraphs:
            full_text.append(para.text)
        
        return {"filename": filename, "content": "\n".join(full_text)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/edit/output/{filename}")
async def edit_output(filename: str, content: str = Body(..., embed=True)):
    """Edit DOCX content"""
    try:
        file_path = OUTPUT_DIR / filename
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        # Create new document with updated content
        doc = Document()
        
        # Split content by newlines and add as paragraphs
        for line in content.split('\n'):
            doc.add_paragraph(line)
        
        doc.save(file_path)
        return {"message": "File updated successfully", "filename": filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/process")
async def process_all_images(extract_images: bool = Body(False, embed=True)):
    """Process all images with optional image extraction"""
    try:
        # Get all images
        image_extensions = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.bmp', '.gif'}
        images = [f for f in IMAGES_DIR.iterdir() 
                 if f.is_file() and f.suffix.lower() in image_extensions]
        
        if not images:
            return {"message": "No images found to process", "processed": 0}
        
        total_images = len(images)
        processed = 0
        
        # Adjust batch size and delay based on mode
        if extract_images:
            batch_size = 1  # Process 1 image at a time when extracting sub-images
            delay = 60  # Wait 60 seconds between each image
        else:
            batch_size = 4  # Process 4 images at a time for text only
            delay = 60  # Wait 60 seconds between batches
        
        # Process in batches
        for i in range(0, len(images), batch_size):
            batch = images[i:i + batch_size]
            batch_num = (i // batch_size) + 1
            total_batches = (len(images) + batch_size - 1) // batch_size
            
            mode = "with image extraction" if extract_images else "text only"
            print(f"Processing batch {batch_num}/{total_batches} ({mode}): {len(batch)} images")
            
            # Process batch
            processed_count = await process_batch(batch, extract_images)
            processed += processed_count
            
            # Wait before next batch (except for last batch)
            if i + batch_size < len(images):
                print(f"Waiting {delay} seconds before next batch...")
                await asyncio.sleep(delay)
        
        return {
            "message": "Processing complete",
            "total_images": total_images,
            "processed": processed,
            "batches": (total_images + batch_size - 1) // batch_size,
            "mode": "text+images" if extract_images else "text-only"
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/status")
async def get_status():
    """Get current processing status"""
    image_count = len(list(IMAGES_DIR.glob("*.[jpJP][npNP][gG]*"))) + \
                  len(list(IMAGES_DIR.glob("*.[pP][nN][gG]")))
    output_count = len(list(OUTPUT_DIR.glob("*.docx")))
    
    return {
        "images_folder": str(IMAGES_DIR),
        "output_folder": str(OUTPUT_DIR),
        "image_count": image_count,
        "output_count": output_count,
        "api_status": "connected"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
