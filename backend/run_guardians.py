#!/usr/bin/env python3
"""
Run Gemini Guardians - Intelligent AI engagement on REAL iNEWS blog feed.
Guardians create professional blog posts, intelligent comments, reactions, and fair distribution.
CRITICAL: Guardians never reward other guardians.
"""

import asyncio
import random
import time
import os
from typing import List, Dict
from guardian_ai import GuardianAI
import redis.asyncio as redis

# Import actual blog system functions
from news.blog import create_blog_post, get_blog_post, react_to_post
from news.comments import create_comment
from news.atomic_balance import USDxCreatorBalanceManager

# Configuration
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
ACTIONS_PER_GUARDIAN = random.randint(30, 60)  # Fewer but higher quality actions
SIMULATION_DURATION = 60  # seconds

# Action probabilities (focused on REAL blog engagement)
ACTION_PROBABILITIES = {
    'create_blog_post': 0.08,  # 8% chance to create professional blog post
    'comment': 0.35,           # 35% chance to comment (increased for engagement)
    'like': 0.30,              # 30% chance to like
    'dislike': 0.02,           # 2% chance to dislike (rare)
    'tip_post': 0.10,          # 10% chance to tip post author
    'tip_profile': 0.05,       # 5% chance to tip user profile
    'follow_user': 0.10,       # 10% chance to follow user
}


class GuardianSimulation:
    def __init__(self):
        self.guardians: List[str] = []
        self.all_users: List[str] = []
        self.blog_posts: Dict[str, List[str]] = {}  # username -> [post_ids]
        self.all_blog_post_ids: List[tuple] = []  # [(post_id, author)]
        self.redis_client = None
        self.stats = {
            'blog_posts': 0,
            'comments': 0,
            'likes': 0,
            'dislikes': 0,
            'post_tips': 0,
            'profile_tips': 0,
            'follows': 0,
        }
    
    async def initialize(self):
        """Load guardians and existing REAL blog posts"""
        print("="*80)
        print("GEMINI GUARDIANS - REAL BLOG ENGAGEMENT ♊️")
        print("="*80)
        
        # Connect to Redis
        self.redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
        
        # Step 1: Load all guardians
        print("\n[1/4] 🔐 Loading Guardians...")
        guardian_set = await self.redis_client.smembers("inews:guardians")
        
        if not guardian_set:
            print("❌ No Guardians found! Run: python3 create_guardians.py")
            return False
        
        self.guardians = sorted(list(guardian_set))
        print(f"✅ {len(self.guardians)} Guardians ready: {', '.join(self.guardians[:5])}{'...' if len(self.guardians) > 5 else ''}")
        
        # Step 2: Load existing users (exclude guardians)
        print("\n[2/4] 👥 Loading active users...")
        all_usernames = await self.redis_client.smembers("inews:users")
        
        for username in all_usernames:
            # Exclude guardians from target users
            if username not in guardian_set and username:
                self.all_users.append(username)
        
        print(f"✅ Found {len(self.all_users)} active users (excluding Guardians)")
        
        # Step 3: Load REAL published blog posts
        print("\n[3/4] 📰 Loading REAL blog posts (published)...")
        
        # Get all published blog posts from the sorted set
        published_post_ids = await self.redis_client.zrange("inews:blog:posts:published", 0, -1)
        
        for post_id in published_post_ids:
            try:
                # Get post data
                post_key = f"inews:blog:post:{post_id}"
                post_data = await self.redis_client.hgetall(post_key)
                
                if not post_data:
                    continue
                
                author = post_data.get('author', '')
                if author:
                    if author not in self.blog_posts:
                        self.blog_posts[author] = []
                    self.blog_posts[author].append(post_id)
                    self.all_blog_post_ids.append((post_id, author))
            except Exception as e:
                # Skip invalid posts
                print(f"  ⚠️ Skipped invalid post {post_id}: {e}")
                continue
        
        total_posts = sum(len(p) for p in self.blog_posts.values())
        print(f"✅ Loaded {total_posts} published blog posts for intelligent engagement")
        
        if total_posts == 0:
            print("⚠️  No published blog posts found - Guardians will create initial content")
        
        return True
    
    async def run_guardian_session(self, guardian_username: str, actions: int):
        """Run one Guardian's activity session on REAL blog feed"""
        ai = GuardianAI(guardian_username)
        await ai.connect()
        
        print(f"\n🤖 {guardian_username} starting {actions} intelligent actions...")
        
        guardian_stats = {
            'blog_posts': 0,
            'comments': 0,
            'likes': 0,
            'dislikes': 0,
            'tips': 0,
            'follows': 0
        }
        
        for i in range(actions):
            # Random realistic delay between actions (humans don't spam)
            await asyncio.sleep(random.uniform(1.0, 3.0))
            
            # Choose random action based on probabilities
            action = random.choices(
                list(ACTION_PROBABILITIES.keys()),
                weights=list(ACTION_PROBABILITIES.values()),
                k=1
            )[0]
            
            try:
                if action == 'create_blog_post':
                    await self._guardian_create_blog_post(guardian_username, ai, guardian_stats)
                
                elif action == 'comment' and self.all_blog_post_ids:
                    await self._guardian_comment_on_blog(guardian_username, ai, guardian_stats)
                
                elif action == 'like' and self.all_blog_post_ids:
                    await self._guardian_like_blog_post(guardian_username, ai, guardian_stats)
                
                elif action == 'dislike' and self.all_blog_post_ids:
                    await self._guardian_dislike_blog_post(guardian_username, ai, guardian_stats)
                
                elif action == 'tip_post' and self.all_blog_post_ids:
                    await self._guardian_tip_blog_author(guardian_username, ai, guardian_stats)
                
                elif action == 'tip_profile' and self.all_users:
                    await self._guardian_tip_profile(guardian_username, ai, guardian_stats)
                
                elif action == 'follow_user' and self.all_users:
                    await self._guardian_follow_user(guardian_username, ai, guardian_stats)
            
            except Exception as e:
                print(f"  ⚠️  {guardian_username} action failed: {e}")
        
        await ai.disconnect()
        
        # Print summary for this guardian
        print(f"  ✅ {guardian_username} complete: {guardian_stats}")
    
    async def _guardian_create_blog_post(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian creates REAL professional blog post"""
        title, content = await ai.generate_post()
        
        # Create REAL blog post using the actual blog system
        post_data = await create_blog_post(
            title=title,
            content=content,
            author=guardian,
            category=random.choice(["News", "Analysis", "Technology", "Markets", "DeFi", "Bitcoin"]),
            tags=["AI-Generated", "Guardian"],
            is_admin=True  # Guardians are trusted - auto-publish
        )
        
        if post_data:
            post_id = post_data['id']
            
            # Add to tracking
            if guardian not in self.blog_posts:
                self.blog_posts[guardian] = []
            self.blog_posts[guardian].append(post_id)
            self.all_blog_post_ids.append((post_id, guardian))
            
            stats['blog_posts'] += 1
            self.stats['blog_posts'] += 1
            await ai.update_stats('post')
            
            word_count = len(content.split())
            print(f"  📝 {guardian}: '{title[:60]}...' ({word_count} words)")
    
    async def _guardian_comment_on_blog(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian comments on REAL blog post (not from other guardians)"""
        # Filter out posts from other guardians
        non_guardian_posts = [
            (pid, author) for pid, author in self.all_blog_post_ids
            if author not in self.guardians
        ]
        
        if not non_guardian_posts:
            return
        
        post_id, author = random.choice(non_guardian_posts)
        
        # Get REAL blog post data
        post = await get_blog_post(post_id)
        if not post:
            return
        
        title = post.get('title', 'Untitled')
        content = post.get('content', '')
        
        # AI decides if worth engaging
        should_engage, _ = await ai.should_engage_with_post(title, content)
        
        if should_engage:
            # Generate intelligent, contextual comment
            comment_text = await ai.generate_comment(title, content)
            
            # Create REAL comment using the actual comment system
            try:
                comment_data = await create_comment(
                    post_id=post_id,
                    author=guardian,
                    content=comment_text,
                    parent_id=None
                )
                
                if comment_data:
                    stats['comments'] += 1
                    self.stats['comments'] += 1
                    await ai.update_stats('comment')
                    
                    if stats['comments'] % 3 == 0:
                        print(f"  💬 {guardian}: {stats['comments']} intelligent comments")
            except Exception as e:
                # Comment creation failed (maybe insufficient balance)
                pass
    
    async def _guardian_like_blog_post(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian likes REAL blog post using actual reaction system"""
        # Filter out guardian posts
        non_guardian_posts = [
            (pid, author) for pid, author in self.all_blog_post_ids
            if author not in self.guardians
        ]
        
        if not non_guardian_posts:
            return
        
        post_id, author = random.choice(non_guardian_posts)
        
        # Use REAL reaction system
        try:
            result = await react_to_post(post_id, guardian, "like")
            
            if result.get("success"):
                stats['likes'] += 1
                self.stats['likes'] += 1
                await ai.update_stats('like')
        except Exception as e:
            # Reaction failed (maybe insufficient balance)
            pass
    
    async def _guardian_dislike_blog_post(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian dislikes REAL blog post (rare, quality control)"""
        # Filter out guardian posts
        non_guardian_posts = [
            (pid, author) for pid, author in self.all_blog_post_ids
            if author not in self.guardians
        ]
        
        if not non_guardian_posts:
            return
        
        post_id, author = random.choice(non_guardian_posts)
        
        # Use REAL reaction system
        try:
            result = await react_to_post(post_id, guardian, "dislike")
            
            if result.get("success"):
                stats['dislikes'] += 1
                self.stats['dislikes'] += 1
                await ai.update_stats('dislike')
        except Exception as e:
            # Reaction failed (maybe insufficient balance)
            pass
    
    async def _guardian_tip_blog_author(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian tips REAL blog post author (FAIR DISTRIBUTION - excludes guardians)"""
        # Filter out guardian posts
        non_guardian_posts = [
            (pid, author) for pid, author in self.all_blog_post_ids
            if author not in self.guardians
        ]
        
        if not non_guardian_posts:
            return
        
        # Get fair tip candidate (weighted by tip history)
        post_id, author = random.choice(non_guardian_posts)
        
        # Double check author is not a guardian
        if author in self.guardians:
            return
        
        # Use fair selection
        fair_candidate = await ai.get_fair_tip_candidate(self.all_users, author)
        
        if fair_candidate and fair_candidate == author:
            amount = round(random.uniform(0.25, 3.00), 2)  # Higher tips for quality blog posts
            
            # Use REAL USDx balance manager
            try:
                balance_manager = USDxCreatorBalanceManager(self.redis_client)
                
                # Deduct from guardian, credit to author
                success, _, tx_id = await balance_manager.deduct_tip(
                    user_id=guardian,
                    amount=amount
                )
                
                if success:
                    await balance_manager.add_tip(
                        user_id=author,
                        amount=amount,
                        description=f"Tip from Guardian {guardian}",
                        reference_id=post_id
                    )
                    
                    # Record tip for fair distribution
                    await ai.record_tip(author)
                    
                    stats['tips'] += 1
                    self.stats['post_tips'] += 1
                    await ai.update_stats('tip')
                    
                    print(f"  💰 {guardian} → {author} ${amount:.2f}")
            except Exception as e:
                # Tip failed (probably insufficient balance)
                pass
    
    async def _guardian_tip_profile(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian tips random user profile (FAIR DISTRIBUTION - excludes guardians)"""
        if not self.all_users:
            return
        
        # Get fair tip candidate
        recipient = await ai.get_fair_tip_candidate(self.all_users, guardian)
        
        if recipient and recipient not in self.guardians:
            amount = round(random.uniform(0.50, 2.50), 2)
            
            # Use REAL USDx balance manager
            try:
                balance_manager = USDxCreatorBalanceManager(self.redis_client)
                
                # Deduct from guardian, credit to recipient
                success, _, tx_id = await balance_manager.deduct_tip(
                    user_id=guardian,
                    amount=amount
                )
                
                if success:
                    await balance_manager.add_tip(
                        user_id=recipient,
                        amount=amount,
                        description=f"Profile tip from Guardian {guardian}",
                        reference_id=None
                    )
                    
                    # Record tip for fair distribution
                    await ai.record_tip(recipient)
                    
                    stats['tips'] += 1
                    self.stats['profile_tips'] += 1
                    await ai.update_stats('tip')
                    
                    print(f"  🎁 {guardian} → {recipient} ${amount:.2f}")
            except Exception as e:
                # Tip failed (probably insufficient balance)
                pass
    
    async def _guardian_follow_user(self, guardian: str, ai: GuardianAI, stats: dict):
        """Guardian follows random user (FAIR DISTRIBUTION - excludes guardians)"""
        if not self.all_users:
            return
        
        # Get fair follow candidate (weighted by follow history)
        candidate = await ai.get_fair_follow_candidate(self.all_users)
        
        if candidate and candidate not in self.guardians:
            # Store follow relationship in Redis
            follow_key = f"inews:follows:{guardian}"
            await self.redis_client.sadd(follow_key, candidate)
            
            # Add to followed user's followers
            follower_key = f"inews:followers:{candidate}"
            await self.redis_client.sadd(follower_key, guardian)
            
            # Record follow for fair distribution
            await ai.record_follow(candidate)
            
            stats['follows'] += 1
            self.stats['follows'] = self.stats.get('follows', 0) + 1
            await ai.update_stats('follow')
            
            if stats['follows'] % 10 == 0:
                print(f"  👥 {guardian}: {stats['follows']} follows")
    
    async def run_simulation(self):
        """Run all guardians concurrently on REAL blog feed"""
        print("\n[4/4] 🔥 STARTING GUARDIAN ENGAGEMENT...")
        print(f"   Each Guardian: {ACTIONS_PER_GUARDIAN} intelligent actions")
        print(f"   Total Guardians: {len(self.guardians)}")
        print(f"   Published Blog Posts: {len(self.all_blog_post_ids)}")
        print(f"   Target Users: {len(self.all_users)} (Guardians excluded)")
        print()
        
        start_time = time.time()
        
        # Run all guardians concurrently
        tasks = []
        for guardian in self.guardians:
            task = self.run_guardian_session(guardian, ACTIONS_PER_GUARDIAN)
            tasks.append(task)
        
        await asyncio.gather(*tasks)
        
        elapsed = time.time() - start_time
        print(f"\n⏱️  Engagement session complete in {elapsed:.1f} seconds")
    
    async def generate_report(self):
        """Generate final statistics report"""
        print("\n📊 GUARDIAN ENGAGEMENT RESULTS")
        print("="*80)
        print(f"\n✅ BLOG ENGAGEMENT STATISTICS:")
        print(f"   📝 Professional blog posts: {self.stats['blog_posts']}")
        print(f"   💬 Intelligent comments: {self.stats['comments']}")
        print(f"   👍 Likes: {self.stats['likes']}")
        print(f"   👎 Dislikes: {self.stats['dislikes']}")
        print(f"   💰 Blog author tips: {self.stats['post_tips']}")
        print(f"   🎁 Profile tips: {self.stats['profile_tips']}")
        print(f"   👥 Follows: {self.stats['follows']}")
        
        total_actions = sum(self.stats.values())
        print(f"\n   🔥 TOTAL ACTIONS: {total_actions}")
        
        # Show guardian balances from REAL USDx system
        print(f"\n💵 GUARDIAN USDx BALANCES:")
        balance_manager = USDxCreatorBalanceManager(self.redis_client)
        for guardian in sorted(self.guardians)[:5]:  # Show first 5
            try:
                balance = await balance_manager.get_balance(guardian)
                print(f"   {guardian}: ${balance:.2f} USDx")
            except:
                print(f"   {guardian}: Balance unavailable")
        
        # Show fair tip distribution
        print(f"\n📊 TIP DISTRIBUTION ANALYSIS:")
        for guardian in sorted(self.guardians)[:3]:  # Show first 3
            tip_key = f"inews:guardian:{guardian}:tip_history"
            recent_tips = await self.redis_client.zrange(tip_key, 0, -1)
            unique_recipients = len(set(recent_tips))
            print(f"   {guardian}: tipped {len(recent_tips)} times to {unique_recipients} unique users")
        
        print("\n" + "="*80)
        print("✅ GUARDIANS SUCCESSFULLY ENGAGED WITH REAL BLOG FEED!")
        print("="*80)
    
    async def cleanup(self):
        """Close connections"""
        if self.redis_client:
            await self.redis_client.aclose()


async def main():
    """Main simulation runner"""
    sim = GuardianSimulation()
    
    # Initialize
    success = await sim.initialize()
    if not success:
        return
    
    # Run simulation
    await sim.run_simulation()
    
    # Generate report
    await sim.generate_report()
    
    # Cleanup
    await sim.cleanup()


if __name__ == "__main__":
    asyncio.run(main())
