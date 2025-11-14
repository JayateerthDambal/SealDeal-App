# Python Cloud Function for Heavy Document Processing
# Deploy this as a separate Cloud Function with Python 3.11 runtime
# Memory: 2GB, Timeout: 540s

import functions_framework
import requests  # Import the requests library for HTTP calls
import fitz  # PyMuPDF
from pptx import Presentation
import io
import json
import logging
from PIL import Image
import pytesseract

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@functions_framework.http
def process_document(request):
    """
    HTTP Cloud Function for processing documents with OCR
    
    Request body should now contain:
    {
        "signedUrl": "https://storage.googleapis.com/...",
        "dealId": "abc123",
        "fileName": "filename.pdf"
    }
    """
    
    # CORS headers for preflight requests
    if request.method == 'OPTIONS':
        headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '3600'
        }
        return ('', 204, headers)

    # Main CORS header for the actual response
    headers = {
        'Access-Control-Allow-Origin': '*'
    }

    try:
        request_json = request.get_json(silent=True)
        
        if not request_json:
            return (json.dumps({'error': 'Invalid JSON'}), 400, headers)

        # 1. Look for 'signedUrl' instead of 'storagePath'
        signed_url = request_json.get('signedUrl')
        deal_id = request_json.get('dealId')
        file_name = request_json.get('fileName')

        # 2. Update the check for the new required field
        if not all([signed_url, deal_id, file_name]):
            error_msg = "Missing required fields. The request must contain 'signedUrl', 'dealId', and 'fileName'."
            logger.error(f"[PYTHON-OCR] ❌ Bad Request: {error_msg}")
            return (json.dumps({'error': error_msg}), 400, headers)

        logger.info(f"[PYTHON-OCR] Processing {file_name} for deal {deal_id}")

        # 3. Download the file directly from the signed URL using requests
        logger.info(f"[PYTHON-OCR] Downloading file from signed URL...")
        http_response = requests.get(signed_url)
        http_response.raise_for_status()  # This will raise an exception for HTTP errors (like 404, 503)
        file_data = http_response.content

        logger.info(f"[PYTHON-OCR] Downloaded {len(file_data)} bytes")

        # Process based on file type (this logic remains unchanged)
        if file_name.lower().endswith('.pdf'):
            result = process_pdf(file_data, file_name)
        elif file_name.lower().endswith('.pptx'):
            result = process_pptx(file_data, file_name)
        else:
            return (json.dumps({'error': 'Unsupported file type'}), 400, headers)

        logger.info(f"[PYTHON-OCR] ✓ Extracted {len(result['text'])} characters")

        return (json.dumps(result), 200, headers)

    except requests.exceptions.HTTPError as http_err:
        logger.error(f"[PYTHON-OCR] ❌ HTTP Error downloading from signed URL: {str(http_err)}", exc_info=True)
        return (json.dumps({'error': f'Failed to download file from URL: {str(http_err)}'}), 500, headers)
    except Exception as e:
        logger.error(f"[PYTHON-OCR] ❌ An unexpected error occurred: {str(e)}", exc_info=True)
        return (json.dumps({'error': str(e)}), 500, headers)


def process_pdf(file_data: bytes, file_name: str) -> dict:
    """
    Process PDF files with PyMuPDF (supports >1GB files)
    Extracts both text and images with OCR fallback
    """
    logger.info(f"[PDF] Processing {file_name}")
    
    extracted_text = []
    images_info = []
    metadata = {
        'type': 'pdf',
        'fileName': file_name,
        'fileSize': len(file_data)
    }

    try:
        # --- MODIFICATION START ---
        # Use a 'with' statement for robust resource management.
        # This ensures the document is properly handled and closed.
        with fitz.open(stream=file_data, filetype="pdf") as doc:
            metadata['pageCount'] = doc.page_count
            
            logger.info(f"[PDF] Found {doc.page_count} pages")

            for page_num in range(doc.page_count):
                logger.info(f"[PDF] Processing page {page_num + 1}/{doc.page_count}")
                
                page = doc[page_num]
                
                # Extract text
                page_text = page.get_text()
                
                # If no text found, try OCR on page images
                if len(page_text.strip()) < 50:
                    logger.info(f"[PDF] Page {page_num + 1} has little text, trying OCR...")
                    page_text = ocr_page(page)
                
                extracted_text.append(f"--- PAGE {page_num + 1} ---\n{page_text}")
                
                # Extract images info (not the images themselves to save space)
                image_list = page.get_images()
                if image_list:
                    images_info.append({
                        'page': page_num + 1,
                        'imageCount': len(image_list)
                    })

        # No need for doc.close() - the 'with' block handles it automatically.
        # --- MODIFICATION END ---

        full_text = "\n\n".join(extracted_text)
        metadata['totalImages'] = sum(img['imageCount'] for img in images_info)
        
        logger.info(f"[PDF] ✓ Extracted {len(full_text)} characters from {metadata.get('pageCount', 0)} pages")

        return {
            'text': full_text,
            'images': images_info,
            'metadata': metadata
        }

    except Exception as e:
        logger.error(f"[PDF] ❌ Error processing PDF: {str(e)}")
        raise


def ocr_page(page) -> str:
    """
    Perform OCR on a PDF page using Tesseract
    """
    try:
        # Render page to image at high DPI for better OCR
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))  # 2x zoom = 144 DPI
        img_data = pix.tobytes("png")
        
        # Convert to PIL Image
        image = Image.open(io.BytesIO(img_data))
        
        # Perform OCR
        text = pytesseract.image_to_string(image)
        
        return text
    except Exception as e:
        logger.error(f"[OCR] Error during OCR: {str(e)}")
        return "[OCR FAILED]"


def process_pptx(file_data: bytes, file_name: str) -> dict:
    """
    Process PPTX files with python-pptx
    Extracts text and notes from all slides
    """
    logger.info(f"[PPTX] Processing {file_name}")
    
    extracted_text = []
    metadata = {
        'type': 'pptx',
        'fileName': file_name,
        'fileSize': len(file_data)
    }

    try:
        # Open PPTX from bytes
        prs = Presentation(io.BytesIO(file_data))
        metadata['slideCount'] = len(prs.slides)
        
        logger.info(f"[PPTX] Found {len(prs.slides)} slides")

        for slide_num, slide in enumerate(prs.slides, start=1):
            logger.info(f"[PPTX] Processing slide {slide_num}/{len(prs.slides)}")
            
            slide_text = []
            slide_text.append(f"--- SLIDE {slide_num} ---")
            
            # Extract text from shapes
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text:
                    slide_text.append(shape.text)
            
            # Extract notes
            if slide.has_notes_slide:
                notes_slide = slide.notes_slide
                if notes_slide.notes_text_frame:
                    notes_text = notes_slide.notes_text_frame.text
                    if notes_text.strip():
                        slide_text.append(f"\n[NOTES]: {notes_text}")
            
            extracted_text.append("\n".join(slide_text))

        full_text = "\n\n".join(extracted_text)
        
        logger.info(f"[PPTX] ✓ Extracted {len(full_text)} characters from {len(prs.slides)} slides")

        return {
            'text': full_text,
            'images': [],
            'metadata': metadata
        }

    except Exception as e:
        logger.error(f"[PPTX] ❌ Error processing PPTX: {str(e)}")
        raise


def process_image(file_data: bytes, file_name: str) -> dict:
    """
    Process image files with OCR
    Supports: PNG, JPG, JPEG, TIFF, BMP
    """
    logger.info(f"[IMAGE] Processing {file_name}")
    
    metadata = {
        'type': 'image',
        'fileName': file_name,
        'fileSize': len(file_data)
    }

    try:
        # Open image
        image = Image.open(io.BytesIO(file_data))
        metadata['dimensions'] = f"{image.width}x{image.height}"
        metadata['format'] = image.format
        
        logger.info(f"[IMAGE] Image: {image.width}x{image.height}, {image.format}")
        
        # Perform OCR
        text = pytesseract.image_to_string(image)
        
        logger.info(f"[IMAGE] ✓ Extracted {len(text)} characters")

        return {
            'text': text,
            'images': [],
            'metadata': metadata
        }

    except Exception as e:
        logger.error(f"[IMAGE] ❌ Error processing image: {str(e)}")
        raise


# Health check endpoint
@functions_framework.http
def health_check(request):
    """Simple health check endpoint"""
    return json.dumps({'status': 'healthy', 'service': 'document-ocr'}), 200

