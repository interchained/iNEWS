"""
Re-index hashtags from all existing comments
Run this once to backfill hashtag indexes for old comments
"""
import asyncio
import redis.asyncio as redis
import json
from datetime import datetime
import re
from typing import List

def get_redis_url() -> str:
    """Get Redis URL"""
    import sys
    import os
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

def extract_hashtags(text: str) -> List[str]:
    """Extract hashtags from text"""
    pattern = r'#([a-zA-Z][a-zA-Z0-9_]*)'
    matches = re.findall(pattern, text)
    return list(set([match.lower() for match in matches]))

async def reindex_all_comment_hashtags():
    """Re-index hashtags from all existing comments"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        print("🔍 Scanning for all comments...")
        
        # Get all comment keys
        cursor = 0
        comment_keys = []
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:comment:*",
                count=1000
            )
            
            # Filter out non-hash keys (skip :hashtags, :replies, etc)
            for key in keys:
                if key.count(':') == 2 and not any(x in key for x in [':hashtags', ':replies', ':flagged']):
                    comment_keys.append(key)
            
            if cursor == 0:
                break
        
        print(f"✅ Found {len(comment_keys)} comments")
        
        indexed_count = 0
        skipped_count = 0
        
        for i, comment_key in enumerate(comment_keys, 1):
            try:
                # Get comment data
                comment_data = await redis_client.hgetall(comment_key)
                
                if not comment_data:
                    skipped_count += 1
                    continue
                
                content = comment_data.get('content', '')
                post_id = comment_data.get('post_id', '')
                comment_id = comment_data.get('id', '')
                
                if not content or not post_id or not comment_id:
                    skipped_count += 1
                    continue
                
                # Extract hashtags
                hashtags = extract_hashtags(content)
                
                if hashtags:
                    comment_timestamp = datetime.utcnow().timestamp()
                    
                    # Index each hashtag
                    for hashtag in hashtags:
                        # Add post_id to hashtag's post list
                        await redis_client.zadd(
                            f"inews:hashtag:{hashtag}:posts",
                            {post_id: comment_timestamp}
                        )
                        
                        # Increment hashtag count
                        await redis_client.incr(f"inews:hashtag:{hashtag}:count")
                    
                    # Store hashtags on comment
                    await redis_client.set(
                        f"inews:comment:{comment_id}:hashtags",
                        json.dumps(hashtags)
                    )
                    
                    indexed_count += 1
                    
                    if indexed_count % 100 == 0:
                        print(f"⚡ Processed {i}/{len(comment_keys)} comments, indexed {indexed_count} with hashtags...")
                else:
                    skipped_count += 1
            
            except Exception as e:
                print(f"❌ Error processing comment {comment_key}: {str(e)}")
                skipped_count += 1
        
        print(f"\n✅ Re-indexing complete!")
        print(f"   📊 Total comments: {len(comment_keys)}")
        print(f"   ✨ Indexed: {indexed_count}")
        print(f"   ⏭️  Skipped: {skipped_count}")
        
        # Show top hashtags
        print(f"\n🔥 Top hashtags:")
        cursor = 0
        hashtag_counts = {}
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:hashtag:*:count",
                count=100
            )
            
            for key in keys:
                hashtag = key.replace('inews:hashtag:', '').replace(':count', '')
                count = int(await redis_client.get(key) or 0)
                hashtag_counts[hashtag] = count
            
            if cursor == 0:
                break
        
        # Sort and show top 20
        sorted_hashtags = sorted(hashtag_counts.items(), key=lambda x: x[1], reverse=True)[:20]
        for hashtag, count in sorted_hashtags:
            print(f"   #{hashtag}: {count} posts/comments")
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == "__main__":
    print("🚀 Starting comment hashtag re-indexing...\n")
    asyncio.run(reindex_all_comment_hashtags())
    print("\n✅ Done!")
