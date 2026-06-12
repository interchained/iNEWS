#!/usr/bin/env python3
"""
iFUND Interactive Sale Editor
A user-friendly CLI for managing LaunchPad sales
"""
import asyncio
import os
import json
import redis.asyncio as redis

REDIS_DB = int(os.getenv("REDIS_DB", "8"))


async def get_redis():
    return await redis.from_url(f'redis://localhost:6379/{REDIS_DB}', decode_responses=True)


def clear_screen():
    os.system('clear' if os.name != 'nt' else 'cls')


def print_header(title: str):
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}\n")


def print_menu(options: list, prompt: str = "Select an option"):
    for i, opt in enumerate(options, 1):
        print(f"  [{i}] {opt}")
    print(f"  [0] Back / Cancel\n")
    return input(f"{prompt}: ").strip()


async def list_and_select_project(r):
    """List all projects and let user select one"""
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
        print("\n  No projects found.\n")
        input("Press Enter to continue...")
        return None
    
    projects = []
    for key in sorted(project_keys):
        # Extract project ID from key
        pid = key.split(":")[-1]
        data = await r.hgetall(key)
        if data:
            projects.append({
                'id': pid,
                'title': data.get('title', 'Untitled'),
                'status': data.get('status', 'unknown'),
                'raised': float(data.get('raised', 0) or 0),
                'hard_cap': float(data.get('hard_cap', 0) or 0),
                'creator': data.get('creator', 'N/A'),
                'batched': data.get('batched_pricing_enabled', 'false') == 'true',
                'token_price': data.get('token_price', '0'),
            })
    
    if not projects:
        print("\n  No valid projects found.\n")
        input("Press Enter to continue...")
        return None
    
    print_header("SELECT A PROJECT")
    
    for i, p in enumerate(projects, 1):
        pricing = "BATCHED" if p['batched'] else f"FIXED ${p['token_price']}"
        status_emoji = {"active": "🟢", "upcoming": "🟡", "distributing": "🔵", "distributed": "✅", "cancelled": "❌"}.get(p['status'], "⚪")
        print(f"  [{i}] {p['title'][:35]:<35}")
        print(f"      Status: {status_emoji} {p['status']:<12} | Raised: ${p['raised']:,.2f} / ${p['hard_cap']:,.2f}")
        print(f"      Creator: {p['creator']:<20} | Pricing: {pricing}")
        print()
    
    print(f"  [0] Exit\n")
    
    try:
        choice = int(input("Select project number: ").strip())
        if choice == 0:
            return None
        if 1 <= choice <= len(projects):
            return projects[choice - 1]['id']
    except ValueError:
        pass
    
    print("\n  Invalid selection.\n")
    input("Press Enter to continue...")
    return None


async def show_project_details(r, project_id: str):
    """Show all editable fields for a project"""
    data = await r.hgetall(f"inews:launchpad:project:{project_id}")
    
    if not data:
        return None
    
    # Parse batches
    batches = []
    batches_raw = data.get('token_batches', '[]')
    try:
        batches = json.loads(batches_raw) if batches_raw else []
    except:
        batches = []
    
    return {
        'raw': data,
        'batches': batches,
        'batched_enabled': data.get('batched_pricing_enabled', 'false') == 'true',
    }


async def edit_project_menu(r, project_id: str):
    """Main edit menu for a project"""
    while True:
        project = await show_project_details(r, project_id)
        if not project:
            print("\n  Project not found.\n")
            return
        
        data = project['raw']
        
        clear_screen()
        print_header(f"EDITING: {data.get('title', 'Untitled')}")
        
        print(f"  Project ID: {project_id}")
        print(f"  Status: {data.get('status', 'N/A')}")
        print(f"  Creator: {data.get('creator_username', 'N/A')}")
        print(f"  Raised: ${float(data.get('raised', 0)):,.2f} / ${float(data.get('hard_cap', 0)):,.2f}")
        print()
        
        # Pricing info
        print("  --- PRICING ---")
        if project['batched_enabled']:
            print("  Mode: BATCHED PRICING")
            for i, batch in enumerate(project['batches']):
                max_t = batch.get('max_tokens', 'Unlimited')
                if max_t is None:
                    max_t = 'Unlimited'
                print(f"    Batch {i+1}: ${batch.get('price', 0):.4f} | Max: {max_t} | Sold: {batch.get('tokens_sold', 0)}")
        else:
            print(f"  Mode: FIXED PRICE")
            print(f"  Token Price: ${data.get('token_price', '0')}")
        print()
        
        # Menu
        options = [
            "Edit Fixed Token Price",
            "Edit Batch Pricing",
            "Toggle Batched Pricing Mode",
            "Edit Soft Cap",
            "Edit Hard Cap",
            "Edit Status",
            "View All Fields",
        ]
        
        choice = print_menu(options, "What would you like to edit?")
        
        try:
            choice = int(choice)
        except:
            continue
        
        if choice == 0:
            return
        elif choice == 1:
            await edit_fixed_price(r, project_id, data)
        elif choice == 2:
            await edit_batches(r, project_id, project['batches'])
        elif choice == 3:
            await toggle_batched_mode(r, project_id, project['batched_enabled'])
        elif choice == 4:
            await edit_field(r, project_id, 'soft_cap', data.get('soft_cap', '0'), 'Soft Cap ($)')
        elif choice == 5:
            await edit_field(r, project_id, 'hard_cap', data.get('hard_cap', '0'), 'Hard Cap ($)')
        elif choice == 6:
            await edit_status(r, project_id, data.get('status', 'upcoming'))
        elif choice == 7:
            await view_all_fields(data)


async def edit_fixed_price(r, project_id: str, data: dict):
    """Edit the fixed token price"""
    print_header("EDIT FIXED TOKEN PRICE")
    
    current = data.get('token_price', '0')
    print(f"  Current price: ${current}")
    print()
    
    new_price = input("  Enter new price (or press Enter to cancel): $").strip()
    
    if not new_price:
        return
    
    try:
        price = float(new_price)
        if price <= 0:
            print("\n  Price must be greater than 0.\n")
            input("Press Enter to continue...")
            return
        
        await r.hset(f"inews:launchpad:project:{project_id}", "token_price", str(price))
        print(f"\n  ✅ Token price updated to ${price:.4f}\n")
        input("Press Enter to continue...")
    except ValueError:
        print("\n  Invalid price.\n")
        input("Press Enter to continue...")


async def edit_batches(r, project_id: str, current_batches: list):
    """Interactive batch editor"""
    batches = current_batches.copy() if current_batches else []
    
    while True:
        clear_screen()
        print_header("BATCH PRICING EDITOR")
        
        if not batches:
            print("  No batches configured.\n")
        else:
            print(f"  {'#':<3} {'Batch ID':<12} {'Price':<12} {'Max Tokens':<15} {'Sold'}")
            print(f"  {'-'*55}")
            for i, batch in enumerate(batches, 1):
                max_t = batch.get('max_tokens', 'Unlimited')
                if max_t is None:
                    max_t = 'Unlimited'
                print(f"  {i:<3} {batch.get('id', 'N/A'):<12} ${batch.get('price', 0):<11.4f} {str(max_t):<15} {batch.get('tokens_sold', 0)}")
            print()
        
        options = [
            "Add new batch",
            "Edit a batch",
            "Remove a batch",
            "Save changes",
        ]
        
        choice = print_menu(options)
        
        try:
            choice = int(choice)
        except:
            continue
        
        if choice == 0:
            return
        elif choice == 1:
            # Add batch
            batch_id = input("  Batch ID (e.g., early_bird): ").strip() or f"batch_{len(batches)+1}"
            try:
                price = float(input("  Price per token: $").strip())
                max_tokens_input = input("  Max tokens (leave empty for unlimited): ").strip()
                max_tokens = int(max_tokens_input) if max_tokens_input else None
                
                batches.append({
                    'id': batch_id,
                    'price': price,
                    'max_tokens': max_tokens,
                    'tokens_sold': 0
                })
                print(f"\n  ✅ Batch '{batch_id}' added.\n")
            except ValueError:
                print("\n  Invalid input.\n")
            input("Press Enter to continue...")
            
        elif choice == 2:
            # Edit batch
            if not batches:
                print("\n  No batches to edit.\n")
                input("Press Enter to continue...")
                continue
            
            try:
                idx = int(input("  Enter batch number to edit: ").strip()) - 1
                if 0 <= idx < len(batches):
                    batch = batches[idx]
                    print(f"\n  Editing: {batch.get('id')}")
                    print(f"  Current price: ${batch.get('price', 0):.4f}")
                    
                    new_price = input("  New price (Enter to keep current): $").strip()
                    if new_price:
                        batch['price'] = float(new_price)
                    
                    new_max = input("  New max tokens (Enter to keep, 'none' for unlimited): ").strip()
                    if new_max.lower() == 'none':
                        batch['max_tokens'] = None
                    elif new_max:
                        batch['max_tokens'] = int(new_max)
                    
                    print(f"\n  ✅ Batch updated.\n")
                else:
                    print("\n  Invalid batch number.\n")
            except ValueError:
                print("\n  Invalid input.\n")
            input("Press Enter to continue...")
            
        elif choice == 3:
            # Remove batch
            if not batches:
                print("\n  No batches to remove.\n")
                input("Press Enter to continue...")
                continue
            
            try:
                idx = int(input("  Enter batch number to remove: ").strip()) - 1
                if 0 <= idx < len(batches):
                    removed = batches.pop(idx)
                    print(f"\n  ✅ Batch '{removed.get('id')}' removed.\n")
                else:
                    print("\n  Invalid batch number.\n")
            except ValueError:
                print("\n  Invalid input.\n")
            input("Press Enter to continue...")
            
        elif choice == 4:
            # Save
            confirm = input("  Save these batches? (yes/no): ").strip().lower()
            if confirm == 'yes':
                await r.hset(f"inews:launchpad:project:{project_id}", "token_batches", json.dumps(batches))
                print(f"\n  ✅ Batches saved!\n")
                input("Press Enter to continue...")
                return
            else:
                print("\n  Cancelled.\n")
                input("Press Enter to continue...")


async def toggle_batched_mode(r, project_id: str, current: bool):
    """Toggle between fixed and batched pricing"""
    print_header("TOGGLE PRICING MODE")
    
    new_mode = not current
    mode_str = "BATCHED" if new_mode else "FIXED"
    
    print(f"  Current mode: {'BATCHED' if current else 'FIXED'}")
    print(f"  Switch to: {mode_str}")
    print()
    
    confirm = input(f"  Enable {mode_str} pricing? (yes/no): ").strip().lower()
    
    if confirm == 'yes':
        await r.hset(f"inews:launchpad:project:{project_id}", "batched_pricing_enabled", str(new_mode).lower())
        print(f"\n  ✅ Pricing mode changed to {mode_str}\n")
    else:
        print("\n  Cancelled.\n")
    
    input("Press Enter to continue...")


async def edit_field(r, project_id: str, field: str, current: str, label: str):
    """Generic field editor"""
    print_header(f"EDIT {label.upper()}")
    
    print(f"  Current value: {current}")
    print()
    
    new_value = input(f"  Enter new {label} (or press Enter to cancel): ").strip()
    
    if not new_value:
        return
    
    await r.hset(f"inews:launchpad:project:{project_id}", field, new_value)
    print(f"\n  ✅ {label} updated to {new_value}\n")
    input("Press Enter to continue...")


async def edit_status(r, project_id: str, current: str):
    """Edit project status"""
    print_header("EDIT STATUS")
    
    statuses = ["upcoming", "active", "distributing", "distributed", "cancelled"]
    
    print(f"  Current status: {current}\n")
    
    for i, s in enumerate(statuses, 1):
        marker = " <-- current" if s == current else ""
        print(f"  [{i}] {s}{marker}")
    print(f"  [0] Cancel\n")
    
    try:
        choice = int(input("Select new status: ").strip())
        if choice == 0:
            return
        if 1 <= choice <= len(statuses):
            new_status = statuses[choice - 1]
            await r.hset(f"inews:launchpad:project:{project_id}", "status", new_status)
            print(f"\n  ✅ Status changed to {new_status}\n")
        else:
            print("\n  Invalid selection.\n")
    except ValueError:
        print("\n  Invalid input.\n")
    
    input("Press Enter to continue...")


async def view_all_fields(data: dict):
    """View all raw fields"""
    clear_screen()
    print_header("ALL PROJECT FIELDS")
    
    for key in sorted(data.keys()):
        value = data[key]
        if len(str(value)) > 60:
            value = str(value)[:60] + "..."
        print(f"  {key}: {value}")
    
    print()
    input("Press Enter to continue...")


async def main():
    """Main entry point"""
    r = await get_redis()
    
    try:
        while True:
            clear_screen()
            print_header("iFUND SALE EDITOR")
            print("  Interactive tool for managing LaunchPad sales\n")
            
            project_id = await list_and_select_project(r)
            
            if project_id is None:
                print("\n  Goodbye!\n")
                break
            
            await edit_project_menu(r, project_id)
    
    finally:
        await r.aclose()


if __name__ == "__main__":
    asyncio.run(main())
