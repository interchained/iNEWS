"""
Fetch DigitalOcean Droplet Sizes and save to JSON for hosting app consumption
"""
import os
import json
import httpx
from typing import List, Dict

DO_API_TOKEN = os.getenv("DIGITALOCEAN_API_TOKEN")
DO_API_BASE = "https://api.digitalocean.com/v2"

async def fetch_droplet_sizes() -> List[Dict]:
    """Fetch ALL available droplet sizes from DigitalOcean API (with pagination)"""
    headers = {
        "Authorization": f"Bearer {DO_API_TOKEN}",
        "Content-Type": "application/json"
    }
    
    all_sizes = []
    page = 1
    per_page = 200  # Max per page
    
    async with httpx.AsyncClient() as client:
        while True:
            response = await client.get(
                f"{DO_API_BASE}/sizes",
                headers=headers,
                params={"page": page, "per_page": per_page},
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()
            
            sizes = data.get("sizes", [])
            if not sizes:
                break
                
            all_sizes.extend(sizes)
            
            # Check if there are more pages
            links = data.get("links", {})
            if not links.get("pages", {}).get("next"):
                break
                
            page += 1
            
        return all_sizes

def filter_and_format_products(sizes: List[Dict], margin_percent: float = 20.0) -> List[Dict]:
    """
    Filter and format ALL available droplet sizes for hosting app
    Includes: Basic, CPU-optimized, Memory-optimized, Storage-optimized, GPU, etc.
    """
    products = []
    
    for size in sizes:
        # Skip unavailable sizes
        if not size.get("available", False):
            continue
        
        slug = size.get("slug", "")
        
        # Calculate price with margin
        base_price = float(size.get("price_monthly", 0))
        if base_price == 0:
            continue
            
        effective_price = base_price * (1 + margin_percent / 100)
        
        # Determine category based on slug prefix
        if slug.startswith("s-"):
            category = "General Purpose"
        elif slug.startswith("c-") or slug.startswith("c2-"):
            category = "CPU-Optimized"
        elif slug.startswith("m-") or slug.startswith("m3-") or slug.startswith("m6-"):
            category = "Memory-Optimized"
        elif slug.startswith("so-") or slug.startswith("so1_5-"):
            category = "Storage-Optimized"
        elif slug.startswith("g-") or slug.startswith("gd-"):
            category = "GPU"
        else:
            category = "Specialized"
        
        product = {
            "id": slug,
            "slug": slug,
            "name": size.get("description", slug).replace("Basic", "").strip(),
            "category": category,
            "cpu": size.get("vcpus", 1),
            "ram": size.get("memory", 0) / 1024,  # Convert MB to GB
            "storage": size.get("disk", 0),  # GB
            "bandwidth": size.get("transfer", 0) * 1000,  # TB to GB
            "price_usd": round(base_price, 2),
            "price_hourly": round(float(size.get("price_hourly", 0)), 4),
            "effective_price": round(effective_price, 2),
            "margin_percent": margin_percent,
            "regions": size.get("regions", []),
            "available": size.get("available", False),
            "description": size.get("description", "")
        }
        
        products.append(product)
    
    # Sort by price
    products.sort(key=lambda x: x["price_usd"])
    
    return products

async def main():
    """Main function to fetch and save DO products"""
    print("🔍 Fetching DigitalOcean Droplet sizes...")
    
    try:
        sizes = await fetch_droplet_sizes()
        print(f"✅ Fetched {len(sizes)} total sizes from DO API")
        
        # Filter and format with 20% margin
        products = filter_and_format_products(sizes, margin_percent=20.0)
        print(f"✅ Filtered to {len(products)} general-purpose products")
        
        # Save to JSON file
        output_path = "backend/data/do_products.json"
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        with open(output_path, "w") as f:
            json.dump({
                "products": products,
                "metadata": {
                    "total_products": len(products),
                    "margin_percent": 20.0,
                    "last_updated": "2025-10-28",
                    "source": "DigitalOcean API v2"
                }
            }, f, indent=2)
        
        print(f"✅ Saved {len(products)} products to {output_path}")
        
        # Print sample
        if products:
            print("\n📦 Sample products:")
            for product in products[:5]:
                print(f"  • {product['name']}: {product['cpu']}vCPU, {product['ram']}GB RAM, ${product['effective_price']}/mo")
        
        return products
        
    except Exception as e:
        print(f"❌ Error fetching DO products: {e}")
        raise

if __name__ == "__main__":
    import asyncio
    asyncio.run(main())
