import asyncio
import redis.asyncio as redis
import os

async def migrate_invoices():
    """Migrate all USDT invoices to USDC"""
    REDIS_DB = int(os.getenv("REDIS_DB", "8"))
    redis_client = await redis.from_url(os.getenv("REDIS_URL", f"redis://localhost:6379/{REDIS_DB}"))
    
    try:
        # Get all invoice IDs
        invoice_ids = await redis_client.smembers("invoices")
        
        updated_count = 0
        
        for invoice_id in invoice_ids:
            invoice_key = f"invoice:{invoice_id}"
            currency = await redis_client.hget(invoice_key, "currency")
            
            if currency:
                currency_str = currency.decode() if isinstance(currency, bytes) else currency
                # Check if it's any variant of USDT
                if currency_str.lower() in ['usdt', 'usdttrc20', 'usdterc20', 'usdtbep20']:
                    # Update to USDC
                    await redis_client.hset(invoice_key, "currency", "usdc")
                    updated_count += 1
                    print(f"✓ Updated invoice {invoice_id}: {currency_str} → usdc")
        
        print(f"\n✅ Migration complete! Updated {updated_count} invoices from USDT to USDC")
        
    finally:
        await redis_client.close()

if __name__ == "__main__":
    asyncio.run(migrate_invoices())
