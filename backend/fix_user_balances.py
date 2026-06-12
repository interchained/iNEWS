#!/usr/bin/env python3
"""
Fix existing users who don't have atomic balance initialized
This fixes "Creator Not Found" errors for users registered before the fix
"""
import asyncio
import redis.asyncio as redis

async def fix_user_balances():
    """Initialize atomic balance for all users missing it"""
    redis_client = None
    try:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"📊 Connected to Redis DB: {settings.REDIS_DB}")
        print("")
        print("🔍 Scanning for users without atomic balance...")
        print("")
        
        from news.atomic_balance import USDxCreatorBalanceManager
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        fixed_count = 0
        skipped_count = 0
        error_count = 0
        
        # Scan all user keys
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user keys (transactions, balance, etc.)
                    if ":" in key:
                        parts = key.split(":")
                        # Must be exactly "inews:user:username" (3 parts)
                        if len(parts) != 3:
                            continue
                    
                    username = key.split(":")[-1]
                    
                    # Check if atomic balance exists
                    balance_key = f"inews:balance:{username}"
                    balance_exists = await redis_client.exists(balance_key)
                    
                    if not balance_exists:
                        # Normalize username (strip whitespace)
                        username_clean = username.strip()
                        
                        if username != username_clean:
                            print(f"   ⚠️  User '{username}' has trailing/leading spaces!")
                            print(f"      Cleaning: '{username}' -> '{username_clean}'")
                        else:
                            print(f"   ⚠️  User '{username}' missing balance - initializing...")
                        
                        # Initialize balance
                        try:
                            success, new_balance, tx_id = await balance_manager.add_balance(
                                user_id=username_clean,
                                amount=0.00,
                                description="Account initialization (retroactive fix)",
                                transaction_type="initialization"
                            )
                            
                            if success:
                                print(f"      ✅ Initialized balance for {username_clean}")
                                fixed_count += 1
                            else:
                                print(f"      ❌ Failed to initialize balance for {username_clean}")
                                error_count += 1
                        except Exception as init_error:
                            print(f"      ❌ Error initializing balance: {init_error}")
                            error_count += 1
                    else:
                        skipped_count += 1
                
                except Exception as e:
                    print(f"   ❌ Error processing {key}: {e}")
                    error_count += 1
                    continue
            
            if cursor == 0:
                break
        
        print("")
        print("="*60)
        print("📊 SUMMARY")
        print("="*60)
        print(f"✅ Fixed: {fixed_count} users")
        print(f"⏭️  Skipped (already have balance): {skipped_count} users")
        print(f"❌ Errors: {error_count} users")
        print("")
        
        if fixed_count > 0:
            print("🎉 Balance initialization complete!")
            print("   Users should now be able to see their profiles correctly.")
        else:
            print("✨ All users already have balances initialized!")
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == '__main__':
    asyncio.run(fix_user_balances())
