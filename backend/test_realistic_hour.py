#!/usr/bin/env python3
"""
iNEWS REALISTIC HOUR SIMULATION
Simulates 1 hour of organic user engagement compressed into 60 seconds (10x speed)
- 50 active users
- Random interactions: posts, comments, likes, dislikes, tips
- Realistic engagement patterns
"""

import asyncio
import random
import time
from typing import List, Dict
from test_accounting_simulation import AccountingSimulator

# Realistic hourly engagement rates (per hour for 50 users)
HOURLY_RATES = {
    'new_posts': 20,           # ~20 new posts per hour
    'comments': 400,           # ~400 comments per hour
    'likes': 800,              # ~800 likes per hour
    'dislikes': 80,            # ~80 dislikes per hour  
    'post_tips': 60,           # ~60 post tips per hour
    'profile_tips': 20,        # ~20 profile tips per hour
}

# Compress to 60 seconds (10x speed)
SIMULATION_DURATION = 60  # seconds
SPEED_MULTIPLIER = 10

def calculate_action_interval(hourly_count: int) -> float:
    """Calculate how often an action should occur in compressed time"""
    actions_per_second = (hourly_count / 3600) * SPEED_MULTIPLIER
    if actions_per_second == 0:
        return float('inf')
    return 1.0 / actions_per_second


class RealtimeSimulator:
    def __init__(self):
        self.sim = AccountingSimulator()
        self.users: List[str] = []
        self.posts: Dict[str, List[str]] = {}  # username -> [post_ids]
        self.all_post_ids: List[tuple] = []  # [(post_id, author)]
        self.start_time = None
        self.stats = {
            'posts': 0,
            'comments': 0,
            'likes': 0,
            'dislikes': 0,
            'post_tips': 0,
            'profile_tips': 0,
        }
    
    def authenticate_users(self):
        """Load and authenticate all 50 test users"""
        print("[1/4] 🔐 Authenticating 50 users...")
        
        all_users = [
            {"username": "interchained", "password": "interchained123"},
            {"username": "alice", "password": "alice123"},
        ]
        
        # Add test users 1-48
        for i in range(1, 49):
            all_users.append({
                "username": f"testuser{i}",
                "password": "testpass123"
            })
        
        for i, user in enumerate(all_users, 1):
            if self.sim.login(user["username"], user["password"]):
                self.users.append(user["username"])
                if i % 10 == 0 or i <= 2:
                    print(f"   ✓ [{i}/50] {user['username']}")
        
        print(f"✅ {len(self.users)} users ready")
    
    def create_initial_posts(self):
        """Create initial content for users to interact with"""
        print("\n[2/4] 📝 Creating initial posts...")
        
        post_titles = [
            "Bitcoin Breaks $110K Barrier",
            "Ethereum 2.0 Upgrades Complete",
            "DeFi Market Analysis 2025",
            "NFT Renaissance Begins",
            "Crypto Regulation Updates",
            "Web3 Gaming Revolution",
            "Metaverse Expansion Continues",
            "DAO Governance Best Practices",
            "Layer 2 Solutions Compared",
            "Privacy Coins Under Scrutiny",
            "Altcoin Season Confirmed",
            "Stablecoin Competition Heats Up"
        ]
        
        # Each user creates 2-4 posts
        for username in self.users:
            num_posts = random.randint(2, 4)
            self.posts[username] = []
            
            for _ in range(num_posts):
                title = f"{random.choice(post_titles)} - {username}"
                post_id = self.sim.create_post(username, title, f"Content by {username}")
                if post_id:
                    self.posts[username].append(post_id)
                    self.all_post_ids.append((post_id, username))
        
        total = sum(len(p) for p in self.posts.values())
        print(f"✅ Created {total} initial posts")
    
    def random_comment(self):
        """Random user comments on random post"""
        if not self.all_post_ids:
            return
        
        post_id, author = random.choice(self.all_post_ids)
        commenter = random.choice([u for u in self.users if u != author])
        
        comments = [
            "Great analysis!", "I completely agree", "Thanks for sharing",
            "Interesting perspective", "This is huge!", "Well said",
            "Love this content", "Very informative", "Keep it up!",
            "Excellent point", "Mind-blowing!", "This changed my view"
        ]
        
        self.sim.comment_on_post(commenter, post_id, author, random.choice(comments))
        self.stats['comments'] += 1
        print(f"💬 {commenter} → {author}'s post ({self.stats['comments']})")
    
    def random_like(self):
        """Random user likes random post"""
        if not self.all_post_ids:
            return
        
        post_id, author = random.choice(self.all_post_ids)
        liker = random.choice([u for u in self.users if u != author])
        
        self.sim.like_post(liker, post_id, author)
        self.stats['likes'] += 1
        if self.stats['likes'] % 50 == 0:
            print(f"👍 {self.stats['likes']} likes...")
    
    def random_dislike(self):
        """Random user dislikes random post"""
        if not self.all_post_ids:
            return
        
        post_id, author = random.choice(self.all_post_ids)
        disliker = random.choice([u for u in self.users if u != author])
        
        self.sim.dislike_post(disliker, post_id, author)
        self.stats['dislikes'] += 1
        if self.stats['dislikes'] % 10 == 0:
            print(f"👎 {self.stats['dislikes']} dislikes...")
    
    def random_post_tip(self):
        """Random user tips random post"""
        if not self.all_post_ids:
            return
        
        post_id, author = random.choice(self.all_post_ids)
        tipper = random.choice([u for u in self.users if u != author])
        amount = round(random.uniform(0.10, 5.00), 2)
        
        self.sim.send_tip(tipper, author, amount, post_id)
        self.stats['post_tips'] += 1
        print(f"💰 {tipper} tipped {author} ${amount:.2f} ({self.stats['post_tips']})")
    
    def random_profile_tip(self):
        """Random user tips random user's profile"""
        if len(self.users) < 2:
            return
        
        tipper = random.choice(self.users)
        recipient = random.choice([u for u in self.users if u != tipper])
        amount = round(random.uniform(1.00, 10.00), 2)
        
        self.sim.send_tip(tipper, recipient, amount, None)
        self.stats['profile_tips'] += 1
        print(f"🎁 {tipper} → {recipient} ${amount:.2f} ({self.stats['profile_tips']})")
    
    def create_new_post(self):
        """Random user creates a new post during simulation"""
        author = random.choice(self.users)
        
        titles = [
            "Breaking: Major development", "Just noticed this trend",
            "Hot take on current events", "Analysis: What's happening",
            "My thoughts on the market", "Update from the ecosystem"
        ]
        
        title = f"{random.choice(titles)} - {author}"
        post_id = self.sim.create_post(author, title, f"Live content at {int(time.time() - self.start_time)}s")
        
        if post_id:
            self.posts[author].append(post_id)
            self.all_post_ids.append((post_id, author))
            self.stats['posts'] += 1
            print(f"📝 {author} posted: '{title}' ({self.stats['posts']})")
    
    def run_simulation(self):
        """Run the 60-second realtime simulation"""
        print("\n[3/4] 🔥 SIMULATING 1 HOUR OF ENGAGEMENT (60 seconds)...")
        print(f"   Target rates (hourly → compressed):")
        for action, count in HOURLY_RATES.items():
            interval = calculate_action_interval(count)
            print(f"   - {action}: {count}/hr → every {interval:.2f}s")
        
        print(f"\n⏱️  Starting 60-second simulation...\n")
        
        self.start_time = time.time()
        
        # Schedule actions with their intervals
        last_action = {key: 0 for key in HOURLY_RATES.keys()}
        
        while time.time() - self.start_time < SIMULATION_DURATION:
            current_time = time.time() - self.start_time
            
            # Check each action type
            if current_time - last_action['new_posts'] >= calculate_action_interval(HOURLY_RATES['new_posts']):
                self.create_new_post()
                last_action['new_posts'] = current_time
            
            if current_time - last_action['comments'] >= calculate_action_interval(HOURLY_RATES['comments']):
                self.random_comment()
                last_action['comments'] = current_time
            
            if current_time - last_action['likes'] >= calculate_action_interval(HOURLY_RATES['likes']):
                self.random_like()
                last_action['likes'] = current_time
            
            if current_time - last_action['dislikes'] >= calculate_action_interval(HOURLY_RATES['dislikes']):
                self.random_dislike()
                last_action['dislikes'] = current_time
            
            if current_time - last_action['post_tips'] >= calculate_action_interval(HOURLY_RATES['post_tips']):
                self.random_post_tip()
                last_action['post_tips'] = current_time
            
            if current_time - last_action['profile_tips'] >= calculate_action_interval(HOURLY_RATES['profile_tips']):
                self.random_profile_tip()
                last_action['profile_tips'] = current_time
            
            # Small sleep to prevent CPU spinning
            time.sleep(0.01)
        
        elapsed = time.time() - self.start_time
        print(f"\n⏱️  Simulation complete in {elapsed:.1f} seconds")
    
    def generate_report(self):
        """Generate final statistics report"""
        print("\n[4/4] 📊 SIMULATION RESULTS")
        print("="*80)
        print(f"\n✅ ENGAGEMENT STATISTICS:")
        print(f"   📝 Posts created: {self.stats['posts']}")
        print(f"   💬 Comments: {self.stats['comments']}")
        print(f"   👍 Likes: {self.stats['likes']}")
        print(f"   👎 Dislikes: {self.stats['dislikes']}")
        print(f"   💰 Post tips: {self.stats['post_tips']}")
        print(f"   🎁 Profile tips: {self.stats['profile_tips']}")
        
        total_transactions = sum(self.stats.values())
        print(f"\n   🔥 TOTAL TRANSACTIONS: {total_transactions}")
        
        # Sample balances
        print(f"\n💵 SAMPLE USER BALANCES:")
        sample_users = random.sample(self.users, min(10, len(self.users)))
        for username in sample_users:
            balance_data = self.sim.get_balance(username)
            balance = float(balance_data) if isinstance(balance_data, (int, float)) else float(balance_data.get('balance', 0))
            print(f"   {username}: ${balance:.2f}")
        
        # Export sample ledgers
        print(f"\n📁 EXPORTING LEDGERS:")
        export_users = random.sample(self.users, min(5, len(self.users)))
        for username in export_users:
            filename = f"{username}_hour_ledger.csv"
            self.sim.export_ledger(username, filename)
            print(f"   ✓ {filename}")
        
        # Forensic analysis
        print(f"\n🔍 FORENSIC LEDGER ANALYSIS:")
        for username in export_users:
            filename = f"{username}_hour_ledger.csv"
            self.sim.analyze_csv_ledger(filename, username)
        
        print("\n" + "="*80)
        print("✅ REALISTIC HOUR SIMULATION COMPLETE!")
        print("="*80)


def main():
    print("="*80)
    print("iNEWS REALISTIC HOUR SIMULATION")
    print("1 hour of organic engagement compressed into 60 seconds (10x speed)")
    print("="*80)
    
    sim = RealtimeSimulator()
    
    sim.authenticate_users()
    sim.create_initial_posts()
    sim.run_simulation()
    sim.generate_report()


if __name__ == "__main__":
    main()
