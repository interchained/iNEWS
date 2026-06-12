"""
Image validation and local hosting for ad campaigns.
Downloads remote images, validates format/dimensions, converts to PNG, and saves locally.
"""
import httpx
import hashlib
import os
from PIL import Image
from io import BytesIO
from pathlib import Path

# Required dimensions for ad images (16:9 aspect ratio, social media standard)
REQUIRED_WIDTH = 1200
REQUIRED_HEIGHT = 630
MAX_FILE_SIZE_MB = 5

class ImageValidator:
    """Validates and processes ad campaign images"""
    
    def __init__(self, upload_dir: str = "../public/ads"):
        self.upload_dir = Path(upload_dir)
        self.upload_dir.mkdir(parents=True, exist_ok=True)
    
    async def validate_and_save_image(self, image_url: str) -> dict:
        """
        Download, validate, convert to PNG, and save image locally.
        
        Returns:
            dict with 'success', 'local_url', 'error' keys
        """
        try:
            # Download image with size limit
            print(f"[ImageValidator] Downloading image from: {image_url}")
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(image_url, follow_redirects=True)
                print(f"[ImageValidator] Response status: {response.status_code}")
                response.raise_for_status()
                
                # Check file size
                content_length = len(response.content)
                if content_length > MAX_FILE_SIZE_MB * 1024 * 1024:
                    return {
                        "success": False,
                        "error": f"Image too large. Maximum size is {MAX_FILE_SIZE_MB}MB"
                    }
                
                # Load image with PIL to validate it's actually an image
                try:
                    img = Image.open(BytesIO(response.content))
                except Exception:
                    return {
                        "success": False,
                        "error": "Invalid image file. Only valid images are allowed."
                    }
                
                # Validate dimensions
                width, height = img.size
                if width != REQUIRED_WIDTH or height != REQUIRED_HEIGHT:
                    return {
                        "success": False,
                        "error": f"Image must be exactly {REQUIRED_WIDTH}x{REQUIRED_HEIGHT} pixels. Got {width}x{height}."
                    }
                
                # Convert to RGB (removes alpha channel if present)
                if img.mode in ('RGBA', 'LA', 'P'):
                    # Create white background
                    background = Image.new('RGB', img.size, (255, 255, 255))
                    if img.mode == 'P':
                        img = img.convert('RGBA')
                    background.paste(img, mask=img.split()[-1] if img.mode in ('RGBA', 'LA') else None)
                    img = background
                elif img.mode != 'RGB':
                    img = img.convert('RGB')
                
                # Generate unique filename using hash of URL
                hash_obj = hashlib.sha256(image_url.encode())
                filename = f"{hash_obj.hexdigest()[:16]}.png"
                filepath = self.upload_dir / filename
                
                # Save as PNG
                img.save(filepath, 'PNG', optimize=True)
                
                # Return local URL (relative to Next.js public directory)
                local_url = f"/ads/{filename}"
                
                return {
                    "success": True,
                    "local_url": local_url,
                    "filename": filename,
                    "size": f"{width}x{height}"
                }
                
        except httpx.HTTPError as e:
            error_msg = f"Failed to download image: {type(e).__name__}: {str(e)}"
            print(f"[ImageValidator] HTTP Error: {error_msg}")
            return {
                "success": False,
                "error": error_msg
            }
        except Exception as e:
            error_msg = f"Image processing failed: {type(e).__name__}: {str(e)}"
            print(f"[ImageValidator] Error: {error_msg}")
            return {
                "success": False,
                "error": error_msg
            }
    
    def delete_image(self, filename: str) -> bool:
        """Delete a local image file"""
        try:
            filepath = self.upload_dir / filename
            if filepath.exists():
                filepath.unlink()
                return True
            return False
        except Exception:
            return False
