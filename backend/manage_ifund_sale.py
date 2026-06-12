#!/usr/bin/env python3
"""
iFUND Sale Manager - Lookup and modify LaunchPad sales
Usage:
  python manage_ifund_sale.py list                    # List all projects
  python manage_ifund_sale.py view <project_id>       # View project details
  python manage_ifund_sale.py batches <project_id>    # View batch pricing
  python manage_ifund_sale.py update-batches <project_id> '<json_batches>'  # Update batches
  
Example:
  python manage_ifund_sale.py update-batches abc123 '[{"id":"batch_1","price":0.10,"max_tokens":50000,"tokens_sold":0},{"id":"batch_2","price":0.15,"max_tokens":null,"tokens_sold":0}]'
"""
import asyncio
import sys
import os
import json
import redis.asyncio as redis

REDIS_DB = int(os.getenv("REDIS_DB", "8"))


async def get_redis():
    return await redis.from_url(f'redis://localhost:6379/{REDIS_DB}', decode_responses=True)


async def list_projects():
    """List all LaunchPad projects"""
    r = await get_redis()
    
    # Scan for project keys (pattern: inews:launchpad:project:UUID without extra colons)
    project_keys = []
    cursor = 0
    while True:
        cursor, keys = await r.scan(cursor, match="inews:launchpad:project:*", count=100)
        for key in keys:
            # Skip sub-keys like project:uuid:contributions, project:uuid:whitelist
            if key.count(":") == 3:  # Only main project keys
                project_keys.append(key)
        if cursor == 0:
            break
    
    if not project_keys:
        print("No projects found.")
        await r.aclose()
        return
    
    print(f"\n{'='*80}")
    print(f"{'ID':<40} {'Title':<25} {'Status':<12} {'Raised'}")
    print(f"{'='*80}")
    
    for key in sorted(project_keys):
        pid = key.split(":")[-1]
        data = await r.hgetall(key)
        if data:
            title = data.get('title', 'N/A')[:24]
            status = data.get('status', 'N/A')
            raised = data.get('raised', '0') or '0'
            print(f"{pid:<40} {title:<25} {status:<12} ${float(raised):,.2f}")
    
    print(f"{'='*80}\n")
    await r.aclose()


async def view_project(project_id: str):
    """View full project details"""
    r = await get_redis()
    
    data = await r.hgetall(f"inews:launchpad:project:{project_id}")
    
    if not data:
        print(f"Project '{project_id}' not found.")
        await r.aclose()
        return
    
    print(f"\n{'='*80}")
    print(f"PROJECT: {data.get('title', 'N/A')}")
    print(f"{'='*80}")
    
    for key, value in sorted(data.items()):
        if key == 'token_batches':
            print(f"\n{key}:")
            try:
                batches = json.loads(value) if isinstance(value, str) else value
                for i, batch in enumerate(batches):
                    print(f"  Batch {i+1}: {json.dumps(batch, indent=4)}")
            except:
                print(f"  {value}")
        else:
            print(f"{key}: {value}")
    
    print(f"{'='*80}\n")
    await r.aclose()


async def view_batches(project_id: str):
    """View only batch pricing for a project"""
    r = await get_redis()
    
    data = await r.hgetall(f"inews:launchpad:project:{project_id}")
    
    if not data:
        print(f"Project '{project_id}' not found.")
        await r.aclose()
        return
    
    print(f"\n{'='*80}")
    print(f"BATCH PRICING: {data.get('title', 'N/A')}")
    print(f"Batched Pricing Enabled: {data.get('batched_pricing_enabled', 'false')}")
    print(f"Fixed Token Price: ${data.get('token_price', '0')}")
    print(f"{'='*80}")
    
    batches_raw = data.get('token_batches', '[]')
    try:
        batches = json.loads(batches_raw) if isinstance(batches_raw, str) else batches_raw
        if not batches:
            print("No batches configured.")
        else:
            print(f"\n{'Batch ID':<15} {'Price':<12} {'Max Tokens':<15} {'Sold'}")
            print(f"{'-'*60}")
            for batch in batches:
                batch_id = batch.get('id', 'N/A')
                price = batch.get('price', 0)
                max_tokens = batch.get('max_tokens', 'Unlimited')
                if max_tokens is None:
                    max_tokens = 'Unlimited'
                sold = batch.get('tokens_sold', 0)
                print(f"{batch_id:<15} ${price:<11.4f} {str(max_tokens):<15} {sold}")
    except Exception as e:
        print(f"Error parsing batches: {e}")
        print(f"Raw: {batches_raw}")
    
    print(f"{'='*80}\n")
    await r.aclose()


async def update_batches(project_id: str, new_batches_json: str):
    """Update batch pricing for a project"""
    r = await get_redis()
    
    # Verify project exists
    data = await r.hgetall(f"inews:launchpad:project:{project_id}")
    
    if not data:
        print(f"Project '{project_id}' not found.")
        await r.aclose()
        return
    
    # Parse new batches
    try:
        new_batches = json.loads(new_batches_json)
    except json.JSONDecodeError as e:
        print(f"Invalid JSON: {e}")
        await r.aclose()
        return
    
    # Validate structure
    if not isinstance(new_batches, list):
        print("Batches must be a list/array.")
        await r.aclose()
        return
    
    # Show current batches
    print(f"\n{'='*80}")
    print(f"PROJECT: {data.get('title', 'N/A')}")
    print(f"{'='*80}")
    
    old_batches_raw = data.get('token_batches', '[]')
    try:
        old_batches = json.loads(old_batches_raw)
    except:
        old_batches = []
    
    print("\nCURRENT BATCHES:")
    for batch in old_batches:
        print(f"  {batch}")
    
    print("\nNEW BATCHES:")
    for batch in new_batches:
        print(f"  {batch}")
    
    # Confirm
    confirm = input("\nApply these changes? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("Cancelled.")
        await r.aclose()
        return
    
    # Update in Redis
    await r.hset(f"inews:launchpad:project:{project_id}", "token_batches", json.dumps(new_batches))
    
    print(f"\n✅ Batch pricing updated for project '{project_id}'!")
    print(f"{'='*80}\n")
    
    await r.aclose()


async def update_field(project_id: str, field: str, value: str):
    """Update any field for a project"""
    r = await get_redis()
    
    data = await r.hgetall(f"inews:launchpad:project:{project_id}")
    
    if not data:
        print(f"Project '{project_id}' not found.")
        await r.aclose()
        return
    
    old_value = data.get(field, 'N/A')
    
    print(f"\nProject: {data.get('title', 'N/A')}")
    print(f"Field: {field}")
    print(f"Old value: {old_value}")
    print(f"New value: {value}")
    
    confirm = input("\nApply this change? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("Cancelled.")
        await r.aclose()
        return
    
    await r.hset(f"inews:launchpad:project:{project_id}", field, value)
    print(f"\n✅ Field '{field}' updated!")
    
    await r.aclose()


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    
    command = sys.argv[1].lower()
    
    if command == 'list':
        asyncio.run(list_projects())
    elif command == 'view' and len(sys.argv) >= 3:
        asyncio.run(view_project(sys.argv[2]))
    elif command == 'batches' and len(sys.argv) >= 3:
        asyncio.run(view_batches(sys.argv[2]))
    elif command == 'update-batches' and len(sys.argv) >= 4:
        asyncio.run(update_batches(sys.argv[2], sys.argv[3]))
    elif command == 'update-field' and len(sys.argv) >= 5:
        asyncio.run(update_field(sys.argv[2], sys.argv[3], sys.argv[4]))
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
