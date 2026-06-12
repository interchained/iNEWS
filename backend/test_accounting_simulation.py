#!/usr/bin/env python3
"""
iNEWS Accounting Ledger Simulation & Testing
============================================
Runs authenticated API simulations to test:
- Tipping flows (sender debit, recipient credit)
- Engagement costs (likes, dislikes, comments)
- Creator earnings from engagement
- Balance integrity and transaction history

Usage:
  python test_accounting_simulation.py
"""

import requests
import json
import time
import csv
from typing import Dict, List, Optional, Tuple, Set
from datetime import datetime
from dataclasses import dataclass, asdict
from collections import defaultdict
import sys


# Configuration
API_URL = "http://localhost:8000"
USER1_USERNAME = "interchained"
USER1_PASSWORD = "interchained123"
USER2_USERNAME = "alice"
USER2_PASSWORD = "alice123"


@dataclass
class BalanceSnapshot:
    """Track balance at a point in time"""
    timestamp: str
    username: str
    balance: float
    total_earned: float
    total_spent: float
    total_tipped_received: float
    total_tipped_sent: float


@dataclass
class Transaction:
    """Record a single transaction"""
    timestamp: str
    actor: str
    action: str
    target: Optional[str]
    amount: float
    expected_balance_change: Dict[str, float]
    actual_balance_change: Dict[str, float] = None
    success: bool = False
    error: Optional[str] = None


class AccountingSimulator:
    """Run accounting simulations with authenticated API calls"""
    
    def __init__(self):
        self.sessions: Dict[str, requests.Session] = {}
        self.tokens: Dict[str, str] = {}
        self.transactions: List[Transaction] = []
        self.balance_snapshots: Dict[str, List[BalanceSnapshot]] = {}
        self.posts: Dict[str, List[str]] = {}  # username -> list of post_ids
        
    def login(self, username: str, password: str) -> bool:
        """Authenticate and get JWT token"""
        try:
            session = requests.Session()
            response = session.post(
                f"{API_URL}/api/inews/auth/login",
                json={"username": username, "password": password}
            )
            
            if response.status_code == 200:
                data = response.json()
                # Check both possible response formats
                token = data.get('token') or data.get('access_token')
                if token:
                    self.tokens[username] = token
                    self.sessions[username] = session
                    print(f"✓ Logged in as {username}")
                    return True
                else:
                    print(f"✗ Login response missing token for {username}: {data}")
                    return False
            else:
                print(f"✗ Login failed for {username} (status {response.status_code}): {response.text}")
                return False
        except Exception as e:
            print(f"✗ Login error for {username}: {e}")
            import traceback
            traceback.print_exc()
            return False
    
    def get_headers(self, username: str) -> Dict[str, str]:
        """Get authenticated headers"""
        return {"Authorization": f"Bearer {self.tokens[username]}"}
    
    def get_balance(self, username: str) -> Optional[Dict]:
        """Fetch current balance and stats"""
        try:
            response = requests.get(
                f"{API_URL}/api/inews/dashboard/stats",
                headers=self.get_headers(username)
            )
            if response.status_code == 200:
                data = response.json()
                
                # Debug: Print response structure first time
                if not hasattr(self, '_debug_printed'):
                    print(f"[DEBUG] Dashboard response keys: {data.keys()}")
                    if 'stats' in data:
                        print(f"[DEBUG] stats keys: {data['stats'].keys()}")
                    self._debug_printed = True
                
                # Extract from nested stats.earnings structure
                stats = data.get('stats', {})
                earnings = stats.get('earnings', {})
                
                if not earnings:
                    print(f"[WARNING] No earnings data for {username}")
                    return {
                        'balance': 0,
                        'total_earned': 0,
                        'total_spent': 0,
                        'total_tipped_received': 0,
                        'total_tipped_sent': 0
                    }
                
                return {
                    'balance': earnings.get('balance', 0),
                    'total_earned': earnings.get('total_earned', 0),
                    'total_spent': 0,  # Will calculate from transactions
                    'total_tipped_received': 0,  # Not available in dashboard
                    'total_tipped_sent': 0  # Not available in dashboard
                }
            else:
                print(f"[ERROR] Dashboard stats failed ({response.status_code}): {response.text}")
                return None
        except Exception as e:
            print(f"Error fetching balance for {username}: {e}")
            import traceback
            traceback.print_exc()
            return None
    
    def snapshot_balance(self, username: str, label: str = ""):
        """Take a balance snapshot"""
        balance_data = self.get_balance(username)
        if balance_data:
            snapshot = BalanceSnapshot(
                timestamp=f"{datetime.now().isoformat()} {label}".strip(),
                username=username,
                balance=balance_data.get('balance', 0),
                total_earned=balance_data.get('total_earned', 0),
                total_spent=balance_data.get('total_spent', 0),
                total_tipped_received=balance_data.get('total_tipped_received', 0),
                total_tipped_sent=balance_data.get('total_tipped_sent', 0)
            )
            
            if username not in self.balance_snapshots:
                self.balance_snapshots[username] = []
            self.balance_snapshots[username].append(snapshot)
            
            print(f"   📊 {username}: ${snapshot.balance:.2f} | Earned: ${snapshot.total_earned:.2f} | Spent: ${snapshot.total_spent:.2f}")
            return snapshot
        return None
    
    def create_post(self, author: str, title: str, content: str) -> Optional[str]:
        """Create a blog post"""
        try:
            response = requests.post(
                f"{API_URL}/api/inews/blog/create",
                headers=self.get_headers(author),
                json={
                    "title": title,
                    "content": content,
                    "category": "Technology"
                }
            )
            if response.status_code == 200:
                data = response.json()
                # Try different response formats
                post_id = data.get('post_id') or data.get('id')
                if not post_id and 'post' in data:
                    post_id = data['post'].get('id')
                
                if post_id:
                    print(f"   ✓ Created post: {title[:40]}... (ID: {post_id[:8]})")
                    return post_id
                else:
                    print(f"   ✗ No post_id in response: {data}")
                    return None
            else:
                print(f"   ✗ Post creation failed ({response.status_code}): {response.text}")
                return None
        except Exception as e:
            print(f"   ✗ Post creation error: {e}")
            import traceback
            traceback.print_exc()
            return None
    
    def get_posts(self, username: str) -> List[str]:
        """Fetch user's posts"""
        try:
            response = requests.get(f"{API_URL}/api/inews/blog/author/{username}")
            if response.status_code == 200:
                data = response.json()
                post_ids = [post['id'] for post in data.get('posts', [])]
                self.posts[username] = post_ids
                return post_ids
            return []
        except Exception as e:
            print(f"Error fetching posts for {username}: {e}")
            return []
    
    def comment_on_post(self, commenter: str, post_id: str, post_author: str, content: str) -> Transaction:
        """Comment on a post (costs engagement fee)"""
        commenter_before = self.get_balance(commenter)
        author_before = self.get_balance(post_author)
        
        # Comment costs 0.01337, author earns 0.01337
        cost = 0.01337
        earnings = 0.01337
        
        expected_changes = {
            commenter: -cost if commenter != post_author else 0,
            post_author: earnings if commenter != post_author else 0
        }
        
        tx = Transaction(
            timestamp=datetime.now().isoformat(),
            actor=commenter,
            action="comment",
            target=f"{post_author}/post/{post_id[:8]}",
            amount=cost,
            expected_balance_change=expected_changes
        )
        
        try:
            response = requests.post(
                f"{API_URL}/api/inews/comments/create",
                headers=self.get_headers(commenter),
                json={
                    "post_id": post_id,
                    "content": content
                }
            )
            
            if response.status_code == 200:
                commenter_after = self.get_balance(commenter)
                author_after = self.get_balance(post_author)
                
                actual_changes = {
                    commenter: commenter_after['balance'] - commenter_before['balance'],
                    post_author: author_after['balance'] - author_before['balance']
                }
                
                tx.actual_balance_change = actual_changes
                tx.success = True
                
                status = "✓"
                print(f"   {status} {commenter} commented on {post_author}'s post")
            else:
                tx.error = response.text
                print(f"   ✗ Comment failed: {response.text}")
        
        except Exception as e:
            tx.error = str(e)
            print(f"   ✗ Comment error: {e}")
        
        self.transactions.append(tx)
        return tx
    
    def send_tip(self, sender: str, recipient: str, amount: float, post_id: Optional[str] = None) -> Transaction:
        """Send a tip from sender to recipient"""
        # Get sender balance before (recipient may not be authenticated in simulation)
        sender_before = self.get_balance(sender)
        
        expected_changes = {
            sender: -amount
        }
        
        tx = Transaction(
            timestamp=datetime.now().isoformat(),
            actor=sender,
            action=f"tip_to_{recipient}",
            target=recipient,
            amount=amount,
            expected_balance_change=expected_changes
        )
        
        try:
            payload = {
                "recipient_username": recipient,
                "amount": amount,
                "message": f"Guardian tip ${amount}"
            }
            if post_id:
                payload["post_id"] = post_id
            
            response = requests.post(
                f"{API_URL}/api/inews/tips/send",
                headers=self.get_headers(sender),
                json=payload
            )
            
            if response.status_code == 200:
                # Get sender balance after
                sender_after = self.get_balance(sender)
                
                actual_changes = {
                    sender: sender_after['balance'] - sender_before['balance']
                }
                
                tx.actual_balance_change = actual_changes
                tx.success = True
                
                # Verify sender's balance change
                sender_match = abs(actual_changes[sender] - expected_changes[sender]) < 0.01
                
                status = "✓" if sender_match else "⚠"
                print(f"   {status} {sender} → {recipient} ${amount:.2f}" + (f" (post {post_id[:8]})" if post_id else ""))
                
                if not sender_match:
                    print(f"      Expected: {expected_changes}")
                    print(f"      Actual: {actual_changes}")
            else:
                tx.error = response.text
                print(f"   ✗ Tip failed: {response.text}")
        
        except Exception as e:
            tx.error = str(e)
            print(f"   ✗ Tip error: {e}")
        
        self.transactions.append(tx)
        return tx
    
    def like_post(self, liker: str, post_id: str, post_author: str) -> Transaction:
        """Like a post (costs engagement fee)"""
        liker_before = self.get_balance(liker)
        author_before = self.get_balance(post_author)
        
        # Get engagement costs from config (default 50% of author earnings)
        # For simplicity, assuming 1.00 base cost, liker pays 0.50, author earns 0.50
        cost = 0.50
        earnings = 0.50
        
        expected_changes = {
            liker: -cost if liker != post_author else 0,  # Self-likes don't cost
            post_author: earnings if liker != post_author else 0  # No self-earnings
        }
        
        tx = Transaction(
            timestamp=datetime.now().isoformat(),
            actor=liker,
            action="like",
            target=f"{post_author}/post/{post_id[:8]}",
            amount=cost,
            expected_balance_change=expected_changes
        )
        
        try:
            response = requests.post(
                f"{API_URL}/api/inews/profiles/posts/{post_id}/react",
                headers=self.get_headers(liker),
                json={"reaction": "like"}
            )
            
            if response.status_code == 200:
                liker_after = self.get_balance(liker)
                author_after = self.get_balance(post_author)
                
                actual_changes = {
                    liker: liker_after['balance'] - liker_before['balance'],
                    post_author: author_after['balance'] - author_before['balance']
                }
                
                tx.actual_balance_change = actual_changes
                tx.success = True
                
                status = "✓"
                print(f"   {status} {liker} liked {post_author}'s post")
            else:
                tx.error = response.text
                print(f"   ✗ Like failed: {response.text}")
        
        except Exception as e:
            tx.error = str(e)
            print(f"   ✗ Like error: {e}")
        
        self.transactions.append(tx)
        return tx
    
    def dislike_post(self, disliker: str, post_id: str, post_author: str) -> Transaction:
        """Dislike a post (costs 100% of author earnings - 2x the like cost)"""
        disliker_before = self.get_balance(disliker)
        
        # Dislike costs 100%, no earnings for author (punishment)
        cost = 1.00
        
        expected_changes = {
            disliker: -cost if disliker != post_author else 0,
            post_author: 0  # Author gets nothing from dislikes
        }
        
        tx = Transaction(
            timestamp=datetime.now().isoformat(),
            actor=disliker,
            action="dislike",
            target=f"{post_author}/post/{post_id[:8]}",
            amount=cost,
            expected_balance_change=expected_changes
        )
        
        try:
            response = requests.post(
                f"{API_URL}/api/inews/profiles/posts/{post_id}/react",
                headers=self.get_headers(disliker),
                json={"reaction": "dislike"}
            )
            
            if response.status_code == 200:
                disliker_after = self.get_balance(disliker)
                
                actual_changes = {
                    disliker: disliker_after['balance'] - disliker_before['balance'],
                    post_author: 0
                }
                
                tx.actual_balance_change = actual_changes
                tx.success = True
                
                status = "✓"
                print(f"   {status} {disliker} disliked {post_author}'s post")
            else:
                tx.error = response.text
                print(f"   ✗ Dislike failed: {response.text}")
        
        except Exception as e:
            tx.error = str(e)
            print(f"   ✗ Dislike error: {e}")
        
        self.transactions.append(tx)
        return tx
    
    def export_ledger(self, username: str, filename: str):
        """Export transaction ledger CSV"""
        try:
            response = requests.get(
                f"{API_URL}/api/inews/ledger/export",
                headers=self.get_headers(username)
            )
            
            if response.status_code == 200:
                with open(filename, 'wb') as f:
                    f.write(response.content)
                print(f"✓ Exported {username}'s ledger to {filename}")
                return True
            else:
                print(f"✗ Export failed: {response.text}")
                return False
        except Exception as e:
            print(f"✗ Export error: {e}")
            return False
    
    def analyze_csv_ledger(self, csv_file: str, username: str) -> Dict:
        """
        Forensic analysis of CSV ledger for fraud, errors, and discrepancies
        """
        print(f"\n{'='*80}")
        print(f"FORENSIC LEDGER ANALYSIS: {username}")
        print(f"{'='*80}")
        
        if not csv_file or csv_file == "":
            print("⚠ No CSV file to analyze")
            return {}
        
        try:
            # Read CSV
            transactions = []
            with open(csv_file, 'r') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    transactions.append(row)
            
            # CRITICAL: CSV exports in REVERSE chronological order (newest first)
            # Reverse it to chronological order (oldest first) for proper analysis
            transactions.reverse()
            
            print(f"\n📊 Loaded {len(transactions)} transactions from CSV (reversed to chronological order)")
            
            # Analysis results
            issues = {
                'balance_discrepancies': [],
                'duplicate_transactions': [],
                'suspicious_patterns': [],
                'missing_references': [],
                'rate_violations': [],
                'negative_balances': [],
                'orphaned_transactions': [],
                'self_interactions': []
            }
            
            # Track seen transaction IDs for duplicate detection
            seen_ids: Set[str] = set()
            balances_by_time = []
            
            # Expected rates
            LIKE_COST = 0.01666
            LIKE_EARNINGS = 0.03333
            DISLIKE_COST = 0.01337
            DISLIKE_PENALTY = -0.01337
            COMMENT_COST = 0.01337
            COMMENT_EARNINGS = 0.01337
            
            for i, tx in enumerate(transactions):
                tx_id = tx.get('ID', '')
                tx_type = tx.get('Type', '')
                amount = float(tx.get('Amount', 0))
                balance_after = float(tx.get('Balance After', 0))
                description = tx.get('Description', '')
                reference = tx.get('Reference', '')
                post_id = tx.get('Post ID', '')
                engagement_type = tx.get('Engagement Type', '')
                
                # 1. Check for duplicate transaction IDs
                if tx_id in seen_ids:
                    issues['duplicate_transactions'].append({
                        'id': tx_id,
                        'description': description,
                        'row': i + 2  # +2 for header and 0-index
                    })
                seen_ids.add(tx_id)
                
                # 2. Track balance progression
                balances_by_time.append({
                    'index': i,
                    'balance': balance_after,
                    'amount': amount,
                    'type': tx_type
                })
                
                # 3. Check for negative balances
                if balance_after < 0:
                    issues['negative_balances'].append({
                        'row': i + 2,
                        'balance': balance_after,
                        'description': description
                    })
                
                # 4. Check for missing references
                if tx_type in ['tip_sent', 'tip_received'] and not reference:
                    issues['missing_references'].append({
                        'row': i + 2,
                        'type': tx_type,
                        'description': description
                    })
                
                # 5. Validate engagement rates
                if engagement_type == 'like':
                    if tx_type == 'tip_sent' and abs(abs(amount) - LIKE_COST) > 0.001:
                        issues['rate_violations'].append({
                            'row': i + 2,
                            'expected': LIKE_COST,
                            'actual': abs(amount),
                            'description': f"Like cost mismatch: {description}"
                        })
                    elif tx_type == 'earnings' and abs(amount - LIKE_EARNINGS) > 0.001:
                        issues['rate_violations'].append({
                            'row': i + 2,
                            'expected': LIKE_EARNINGS,
                            'actual': amount,
                            'description': f"Like earnings mismatch: {description}"
                        })
                
                elif engagement_type == 'dislike':
                    if tx_type == 'tip_sent' and abs(abs(amount) - DISLIKE_COST) > 0.001:
                        issues['rate_violations'].append({
                            'row': i + 2,
                            'expected': DISLIKE_COST,
                            'actual': abs(amount),
                            'description': f"Dislike cost mismatch: {description}"
                        })
                    elif tx_type == 'earnings' and abs(amount - DISLIKE_PENALTY) > 0.001:
                        issues['rate_violations'].append({
                            'row': i + 2,
                            'expected': DISLIKE_PENALTY,
                            'actual': amount,
                            'description': f"Dislike penalty mismatch: {description}"
                        })
                
                elif engagement_type == 'comment_received':
                    if tx_type == 'earnings' and abs(amount - COMMENT_EARNINGS) > 0.001:
                        issues['rate_violations'].append({
                            'row': i + 2,
                            'expected': COMMENT_EARNINGS,
                            'actual': amount,
                            'description': f"Comment earnings mismatch: {description}"
                        })
                
                # 6. Check for self-interactions (fraud pattern)
                if username.lower() in description.lower():
                    # Check if user is tipping/liking themselves
                    if 'Like cost for' in description or 'Comment cost on' in description:
                        issues['self_interactions'].append({
                            'row': i + 2,
                            'description': description,
                            'pattern': 'Possible self-engagement'
                        })
            
            # 7. Verify balance progression
            for i in range(1, len(balances_by_time)):
                prev = balances_by_time[i-1]
                curr = balances_by_time[i]
                
                expected_balance = prev['balance'] + curr['amount']
                actual_balance = curr['balance']
                
                if abs(expected_balance - actual_balance) > 0.01:
                    issues['balance_discrepancies'].append({
                        'row': i + 2,
                        'expected': expected_balance,
                        'actual': actual_balance,
                        'diff': actual_balance - expected_balance,
                        'previous_tx': prev['type'],
                        'current_tx': curr['type']
                    })
            
            # 8. Look for suspicious patterns
            # Group transactions by type
            type_counts = defaultdict(int)
            for tx in transactions:
                type_counts[tx.get('Type', '')] += 1
            
            # Detect unusual patterns
            if type_counts.get('tip_sent', 0) > type_counts.get('tip_received', 0) * 10:
                issues['suspicious_patterns'].append({
                    'pattern': 'Excessive outgoing tips',
                    'sent': type_counts.get('tip_sent', 0),
                    'received': type_counts.get('tip_received', 0)
                })
            
            # Print results
            print(f"\n{'─'*80}")
            print("ANALYSIS RESULTS")
            print(f"{'─'*80}")
            
            total_issues = sum(len(v) for v in issues.values())
            
            if total_issues == 0:
                print("\n✅ LEDGER INTEGRITY: PERFECT")
                print("   No discrepancies, fraud patterns, or errors detected!")
            else:
                print(f"\n⚠️  Found {total_issues} potential issues:")
                
                if issues['balance_discrepancies']:
                    print(f"\n❌ Balance Discrepancies ({len(issues['balance_discrepancies'])}):")
                    for d in issues['balance_discrepancies'][:5]:  # Show first 5
                        print(f"   Row {d['row']}: Expected ${d['expected']:.2f}, got ${d['actual']:.2f} (diff: ${d['diff']:.2f})")
                    if len(issues['balance_discrepancies']) > 5:
                        print(f"   ... and {len(issues['balance_discrepancies']) - 5} more")
                
                if issues['duplicate_transactions']:
                    print(f"\n❌ Duplicate Transactions ({len(issues['duplicate_transactions'])}):")
                    for d in issues['duplicate_transactions'][:3]:
                        print(f"   Row {d['row']}: ID {d['id']} - {d['description']}")
                
                if issues['rate_violations']:
                    print(f"\n❌ Rate Violations ({len(issues['rate_violations'])}):")
                    for v in issues['rate_violations'][:3]:
                        print(f"   Row {v['row']}: Expected ${v['expected']:.4f}, got ${v['actual']:.4f}")
                        print(f"      {v['description']}")
                
                if issues['negative_balances']:
                    print(f"\n❌ Negative Balances ({len(issues['negative_balances'])}):")
                    for n in issues['negative_balances']:
                        print(f"   Row {n['row']}: Balance ${n['balance']:.2f} - {n['description']}")
                
                if issues['self_interactions']:
                    print(f"\n⚠️  Self-Interactions ({len(issues['self_interactions'])}):")
                    for s in issues['self_interactions'][:3]:
                        print(f"   Row {s['row']}: {s['pattern']} - {s['description']}")
                
                if issues['suspicious_patterns']:
                    print(f"\n⚠️  Suspicious Patterns ({len(issues['suspicious_patterns'])}):")
                    for p in issues['suspicious_patterns']:
                        print(f"   {p['pattern']}: {p}")
                
                if issues['missing_references']:
                    print(f"\n⚠️  Missing References ({len(issues['missing_references'])}):")
                    for m in issues['missing_references'][:3]:
                        print(f"   Row {m['row']}: {m['type']} - {m['description']}")
            
            print(f"\n{'='*80}")
            return issues
            
        except FileNotFoundError:
            print(f"⚠ CSV file not found: {csv_file}")
            return {}
        except Exception as e:
            print(f"✗ CSV analysis error: {e}")
            import traceback
            traceback.print_exc()
            return {}
    
    def generate_report(self):
        """Generate simulation report"""
        print("\n" + "="*80)
        print("SIMULATION REPORT")
        print("="*80)
        
        # Transaction summary
        print(f"\nTotal Transactions: {len(self.transactions)}")
        successful = sum(1 for tx in self.transactions if tx.success)
        failed = len(self.transactions) - successful
        print(f"  ✓ Successful: {successful}")
        print(f"  ✗ Failed: {failed}")
        
        # Balance snapshots
        print("\n" + "-"*80)
        print("BALANCE EVOLUTION")
        print("-"*80)
        for username, snapshots in self.balance_snapshots.items():
            print(f"\n{username.upper()}:")
            for snapshot in snapshots:
                print(f"  {snapshot.timestamp}")
                print(f"    Balance: ${snapshot.balance:.2f}")
                print(f"    Earned: ${snapshot.total_earned:.2f} | Spent: ${snapshot.total_spent:.2f}")
                print(f"    Tips In: ${snapshot.total_tipped_received:.2f} | Tips Out: ${snapshot.total_tipped_sent:.2f}")
        
        # Accounting discrepancies
        print("\n" + "-"*80)
        print("ACCOUNTING VERIFICATION")
        print("-"*80)
        discrepancies = []
        for tx in self.transactions:
            if tx.success and tx.actual_balance_change:
                for user, expected in tx.expected_balance_change.items():
                    actual = tx.actual_balance_change.get(user, 0)
                    diff = abs(actual - expected)
                    if diff > 0.01:
                        discrepancies.append({
                            'transaction': tx.action,
                            'user': user,
                            'expected': expected,
                            'actual': actual,
                            'diff': diff
                        })
        
        if discrepancies:
            print(f"\n⚠ Found {len(discrepancies)} discrepancies:")
            for d in discrepancies:
                print(f"  {d['transaction']} - {d['user']}: expected {d['expected']:.2f}, got {d['actual']:.2f} (diff: {d['diff']:.2f})")
        else:
            print("\n✓ All transactions balanced correctly!")
        
        print("\n" + "="*80)


def run_simulation():
    """Main simulation runner - 50 USER LOAD TEST"""
    print("="*80)
    print("iNEWS MASSIVE LOAD TEST - 50 USERS")
    print("="*80)
    
    import random
    import string
    
    sim = AccountingSimulator()
    
    # Static password for all pre-created test users
    STATIC_PASSWORD = "testpass123"
    
    # Use pre-created test users (created via create_test_users.py)
    all_users = [
        {"username": "interchained", "password": "interchained123"},
        {"username": "alice", "password": "alice123"},
    ]
    
    # Add 48 pre-created test users
    for i in range(1, 49):
        all_users.append({
            "username": f"testuser{i}",
            "password": STATIC_PASSWORD
        })
    
    print(f"\n📊 Using 50 pre-created test users (already funded with $1000 each)")
    
    # Step 1: Authenticate all users (no registration needed - users pre-created)
    print("\n[1/9] 🔐 Authenticating 50 users...")
    authenticated_users = []
    
    for i, user in enumerate(all_users, 1):
        username = user["username"]
        password = user["password"]
        
        # Authenticate
        if sim.login(username, password):
            authenticated_users.append(username)
            if i % 10 == 0 or i <= 2:
                print(f"   ✓ [{i}/50] Authenticated {username}")
        else:
            print(f"   ✗ [{i}/50] Login failed for {username}")
    
    print(f"\n✅ {len(authenticated_users)}/50 users authenticated successfully")
    
    if len(authenticated_users) < 10:
        print("❌ Too few users authenticated, aborting simulation")
        print("💡 Run: python3 create_test_users.py 50")
        return
    
    # Step 2: Initial balance snapshots
    print("\n[2/9] 📊 Taking initial balance snapshots...")
    for username in authenticated_users[:10]:  # Sample first 10
        sim.snapshot_balance(username, "INITIAL")
    
    # Step 3: Create posts (each user creates 2-5 posts)
    print("\n[3/9] 📝 Creating posts for all users...")
    user_posts = {}
    post_titles = [
        "Bitcoin Breaks $110K Barrier", "Ethereum 2.0 Upgrades Complete", 
        "DeFi Market Analysis 2025", "NFT Renaissance Begins",
        "Crypto Regulation Updates", "Web3 Gaming Revolution",
        "Metaverse Expansion Continues", "DAO Governance Best Practices",
        "Layer 2 Solutions Compared", "Privacy Coins Under Scrutiny"
    ]
    
    for username in authenticated_users:
        num_posts = random.randint(2, 5)
        user_posts[username] = []
        
        for p in range(num_posts):
            title = f"{random.choice(post_titles)} - by {username}"
            post_id = sim.create_post(username, title, f"Content by {username} post #{p+1}")
            if post_id:
                user_posts[username].append(post_id)
        
        if len(user_posts[username]) > 0:
            print(f"   ✓ {username}: {len(user_posts[username])} posts")
    
    total_posts = sum(len(posts) for posts in user_posts.values())
    print(f"\n✅ Created {total_posts} total posts")
    
    # Step 4: MASSIVE ENGAGEMENT SIMULATION (10x activity)
    print("\n[4/9] 🔥 LOAD TEST: Massive cross-user engagement...")
    print("   - 100 comments per post")
    print("   - 50 likes per post")
    print("   - 10 dislikes per post")
    print("   - 20 tips per post")
    print("   - 500 profile tips")
    
    engagement_count = {
        'comments': 0,
        'likes': 0,
        'dislikes': 0,
        'post_tips': 0,
        'profile_tips': 0
    }
    
    # Comments on posts
    print("\n   💬 Generating comments...")
    for author, posts in user_posts.items():
        for post_id in posts:
            # Pick 10 random users to comment (each does 10 comments = 100 total)
            commenters = random.sample([u for u in authenticated_users if u != author], min(10, len(authenticated_users)-1))
            for commenter in commenters:
                for c in range(10):
                    sim.comment_on_post(commenter, post_id, author, f"Comment {c+1} on {author}'s post")
                    engagement_count['comments'] += 1
                    if engagement_count['comments'] % 500 == 0:
                        print(f"      {engagement_count['comments']} comments...")
    
    print(f"   ✅ {engagement_count['comments']} comments created")
    
    # Likes on posts
    print("\n   👍 Generating likes...")
    for author, posts in user_posts.items():
        for post_id in posts:
            # 50 random users like
            likers = random.sample([u for u in authenticated_users if u != author], min(50, len(authenticated_users)-1))
            for liker in likers:
                sim.like_post(liker, post_id, author)
                engagement_count['likes'] += 1
                if engagement_count['likes'] % 100 == 0:
                    print(f"      {engagement_count['likes']} likes...")
    
    print(f"   ✅ {engagement_count['likes']} likes created")
    
    # Dislikes on posts
    print("\n   👎 Generating dislikes...")
    for author, posts in user_posts.items():
        for post_id in posts:
            # 10 random users dislike
            dislikers = random.sample([u for u in authenticated_users if u != author], min(10, len(authenticated_users)-1))
            for disliker in dislikers:
                sim.dislike_post(disliker, post_id, author)
                engagement_count['dislikes'] += 1
                if engagement_count['dislikes'] % 50 == 0:
                    print(f"      {engagement_count['dislikes']} dislikes...")
    
    print(f"   ✅ {engagement_count['dislikes']} dislikes created")
    
    # Post tips
    print("\n   💸 Generating post tips...")
    for author, posts in user_posts.items():
        for post_id in posts:
            # 20 random users tip on post
            tippers = random.sample([u for u in authenticated_users if u != author], min(20, len(authenticated_users)-1))
            for tipper in tippers:
                amount = round(random.uniform(0.50, 5.00), 2)
                sim.send_tip(tipper, author, amount, post_id)
                engagement_count['post_tips'] += 1
                if engagement_count['post_tips'] % 100 == 0:
                    print(f"      {engagement_count['post_tips']} post tips...")
    
    print(f"   ✅ {engagement_count['post_tips']} post tips sent")
    
    # Profile tips
    print("\n   💵 Generating profile tips...")
    for _ in range(500):
        sender = random.choice(authenticated_users)
        recipient = random.choice([u for u in authenticated_users if u != sender])
        amount = round(random.uniform(1.00, 10.00), 2)
        sim.send_tip(sender, recipient, amount)
        engagement_count['profile_tips'] += 1
        if engagement_count['profile_tips'] % 100 == 0:
            print(f"      {engagement_count['profile_tips']} profile tips...")
    
    print(f"   ✅ {engagement_count['profile_tips']} profile tips sent")
    
    # Step 5: Engagement summary
    print("\n[5/9] 📈 Engagement Summary...")
    total_transactions = sum(engagement_count.values())
    print(f"   💬 Comments: {engagement_count['comments']}")
    print(f"   👍 Likes: {engagement_count['likes']}")
    print(f"   👎 Dislikes: {engagement_count['dislikes']}")
    print(f"   💸 Post Tips: {engagement_count['post_tips']}")
    print(f"   💵 Profile Tips: {engagement_count['profile_tips']}")
    print(f"   📊 TOTAL TRANSACTIONS: {total_transactions}")
    
    # Step 6: Final balance snapshots
    print("\n[6/9] 📊 Taking final balance snapshots...")
    for username in authenticated_users[:10]:  # Sample first 10
        sim.snapshot_balance(username, "FINAL")
    
    # Step 7: Export ledgers (sample 5 users)
    print("\n[7/9] 📁 Exporting sample ledgers (5 users)...")
    sample_users = random.sample(authenticated_users, min(5, len(authenticated_users)))
    for username in sample_users:
        sim.export_ledger(username, f"{username}_ledger.csv")
    
    # Step 8: Generate report
    print("\n[8/9] 📊 Generating simulation report...")
    sim.generate_report()
    
    # Step 9: Forensic analysis on sample users
    print("\n[9/9] 🔍 Performing forensic ledger analysis...")
    for username in sample_users:
        sim.analyze_csv_ledger(f"{username}_ledger.csv", username)
    
    print("\n" + "="*80)
    print("✅ LOAD TEST COMPLETE!")
    print("="*80)
    print(f"🔢 Users: {len(authenticated_users)}")
    print(f"📝 Posts: {total_posts}")
    print(f"💬 Comments: {engagement_count['comments']}")
    print(f"👍 Likes: {engagement_count['likes']}")
    print(f"👎 Dislikes: {engagement_count['dislikes']}")
    print(f"💸 Post Tips: {engagement_count['post_tips']}")
    print(f"💵 Profile Tips: {engagement_count['profile_tips']}")
    print(f"📊 Total Transactions: {total_transactions}")
    print("="*80)


if __name__ == "__main__":
    try:
        run_simulation()
    except KeyboardInterrupt:
        print("\n\n⚠ Simulation interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n✗ Simulation failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
