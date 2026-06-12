"""
Atomic USDx Balance Manager for iNEWS Creator Economy
Uses Redis Lua scripts to prevent race conditions
Cloned from iHOST atomic balance system
"""
import redis.asyncio as redis
import uuid
from datetime import datetime
from typing import Optional
from .database import NewsTransaction, NewsCreatorDatabase


class USDxCreatorBalanceManager:
    """
    Atomic balance operations for iNEWS creators (USDx earnings)
    All operations are atomic to prevent race conditions
    """
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    async def add_earnings(
        self, 
        user_id: str, 
        amount: float, 
        description: str,
        engagement_type: str,
        post_id: Optional[str] = None,
        comment_id: Optional[str] = None,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str, float]:
        """
        Atomically add earnings to creator balance
        Supports negative amounts for penalties (dislikes)
        Premium users get 1.5x earnings multiplier on positive earnings
        Returns: (success, new_balance, transaction_id, actual_amount_applied)
        """
        if amount == 0:
            return False, 0.0, "", 0.0
        
        # Apply premium multiplier only to positive earnings (not penalties)
        original_amount = amount
        if amount > 0:
            premium_multiplier = await self._check_premium_multiplier(user_id)
            amount = amount * premium_multiplier
        else:
            premium_multiplier = 1.0
        
        # Lua script for atomic earnings credit/debit
        # Supports negative amounts (dislike penalties)
        # ACCOUNTING TRANSPARENCY: Separates gross earnings from penalties for full reconciliation
        # Returns both new_balance and actual_amount applied
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        local total_earned = tonumber(redis.call('HGET', balance_key, 'total_earned') or 0)
        local total_penalized = tonumber(redis.call('HGET', balance_key, 'total_penalized') or 0)
        local pending = tonumber(redis.call('HGET', balance_key, 'pending_earnings') or 0)
        
        local actual_amount = amount
        
        -- For penalties (negative amounts), clamp to available balance
        if amount < 0 then
            local max_deduction = math.min(current, pending)
            if math.abs(amount) > max_deduction then
                actual_amount = -max_deduction
            end
        end
        
        local new_balance = current + actual_amount
        local new_pending = pending + actual_amount
        
        -- CRITICAL: Track gross vs penalties separately for reconciliation
        -- Positive amounts = gross earnings (ONLY increment total_earned)
        -- Negative amounts = penalties (ONLY increment total_penalized)
        local new_total_earned = total_earned
        local new_total_penalized = total_penalized
        
        if actual_amount > 0 then
            -- Positive earnings: increment gross total
            new_total_earned = total_earned + actual_amount
        elseif actual_amount < 0 then
            -- Penalties: increment penalty total (abs value)
            new_total_penalized = total_penalized + math.abs(actual_amount)
        end
        
        -- Safety: ensure non-negative (should already be guaranteed above)
        if new_balance < 0 then
            new_balance = 0
        end
        if new_pending < 0 then
            new_pending = 0
        end
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'total_earned', tostring(new_total_earned))
        redis.call('HSET', balance_key, 'total_penalized', tostring(new_total_penalized))
        redis.call('HSET', balance_key, 'pending_earnings', tostring(new_pending))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        -- Return both new_balance and actual_amount as JSON array
        return cjson.encode({new_balance, actual_amount})
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            result = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            # Parse JSON result: [new_balance, actual_amount]
            import json
            new_balance, actual_amount = json.loads(result)
            
            # If actual_amount is zero (clamped to nothing), treat as no-op failure
            if actual_amount == 0:
                print(f"[iNEWS] Earnings adjustment failed: Insufficient balance to apply {amount} for user {user_id}")
                return False, float(new_balance), "", 0.0
            
            # Create transaction record with ACTUAL amount applied
            tx_id = str(uuid.uuid4())
            earnings_description = description
            if premium_multiplier > 1.0 and original_amount > 0:
                earnings_description += f" (Premium 1.5x: ${original_amount:.2f} → ${actual_amount:.2f})"
            
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="earnings",
                amount=actual_amount,  # Use actual applied amount, not requested
                balance_after=float(new_balance),
                description=earnings_description,
                reference_id=reference_id,
                created_at=datetime.utcnow(),
                post_id=post_id,
                comment_id=comment_id,
                engagement_type=engagement_type
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, float(new_balance), tx_id, actual_amount
            
        except Exception as e:
            print(f"[iNEWS] Error adding earnings: {e}")
            return False, 0.0, "", 0.0
    
    async def add_tip(
        self,
        user_id: str,
        amount: float,
        description: str,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically add tip received to creator balance
        Premium users get 1.5x earnings multiplier on tips
        Returns: (success, new_balance, transaction_id)
        """
        if amount <= 0:
            return False, 0.0, ""
        
        # Check if user has premium subscription for 1.5x multiplier
        premium_multiplier = await self._check_premium_multiplier(user_id)
        actual_amount = amount * premium_multiplier
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        local total_received = tonumber(redis.call('HGET', balance_key, 'total_received') or 0)
        
        local new_balance = current + amount
        local new_received = total_received + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'total_received', tostring(new_received))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            new_balance = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(actual_amount),
                timestamp
            )
            
            # Create transaction record with premium bonus info
            tx_id = str(uuid.uuid4())
            bonus_description = description
            if premium_multiplier > 1.0:
                bonus_description += f" (Premium 1.5x: ${amount:.2f} → ${actual_amount:.2f})"
            
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="tip_received",
                amount=actual_amount,
                balance_after=float(new_balance),
                description=bonus_description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, float(new_balance), tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error adding tip: {e}")
            return False, 0.0, ""
    
    async def deduct_tip(
        self,
        user_id: str,
        amount: float,
        description: str,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically deduct tip sent from user balance
        Returns: (success, new_balance, transaction_id)
        """
        if amount <= 0:
            return False, 0.0, ""
        
        # Lua script for atomic debit with balance check AND freeze check
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        -- SECURITY: Check if account is frozen
        local is_frozen = redis.call('HGET', balance_key, 'is_frozen')
        if is_frozen == "true" then
            return "-3"
        end
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        
        if current < amount then
            return "-1"
        end
        
        local total_sent = tonumber(redis.call('HGET', balance_key, 'total_sent') or 0)
        local new_balance = current - amount
        local new_sent = total_sent + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'total_sent', tostring(new_sent))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            result = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            if result == "-1":
                # Insufficient balance
                return False, 0.0, ""
            if result == "-3":
                # Account frozen - security block
                print(f"[iNEWS SECURITY] Blocked tip from frozen account: {user_id}")
                return False, 0.0, ""
            
            new_balance = float(result)
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="tip_sent",
                amount=amount,
                balance_after=new_balance,
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, new_balance, tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error deducting tip: {e}")
            return False, 0.0, ""
    
    async def process_payout(
        self,
        user_id: str,
        amount: float,
        description: str,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically process payout from pending_earnings
        CRITICAL: Also deducts from balance to prevent double-spend
        Returns: (success, new_balance, transaction_id)
        """
        if amount <= 0:
            return False, 0.0, ""
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        -- SECURITY: Check if account is frozen
        local is_frozen = redis.call('HGET', balance_key, 'is_frozen')
        if is_frozen == "true" then
            return "-3"
        end
        
        local current_balance = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        local pending = tonumber(redis.call('HGET', balance_key, 'pending_earnings') or 0)
        
        -- Check both balance and pending_earnings
        if current_balance < amount then
            return "-1"
        end
        if pending < amount then
            return "-2"
        end
        
        local total_paid_out = tonumber(redis.call('HGET', balance_key, 'total_paid_out') or 0)
        
        -- Deduct from BOTH balance and pending_earnings atomically
        local new_balance = current_balance - amount
        local new_pending = pending - amount
        local new_paid_out = total_paid_out + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'pending_earnings', tostring(new_pending))
        redis.call('HSET', balance_key, 'total_paid_out', tostring(new_paid_out))
        redis.call('HSET', balance_key, 'last_payout_at', ARGV[2])
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            result = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            # Check for all error conditions
            if result == "-1":
                # Insufficient balance
                print(f"[iNEWS] Payout failed: Insufficient balance for user {user_id}")
                return False, 0.0, ""
            if result == "-2":
                # Insufficient pending earnings
                print(f"[iNEWS] Payout failed: Insufficient pending earnings for user {user_id}")
                return False, 0.0, ""
            if result == "-3":
                # Account frozen - security block
                print(f"[iNEWS SECURITY] Blocked payout from frozen account: {user_id}")
                return False, 0.0, ""
            
            new_balance = float(result)
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="payout",
                amount=amount,
                balance_after=new_balance,
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, new_balance, tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error processing payout: {e}")
            return False, 0.0, ""
    
    async def get_balance(self, user_id: str) -> float:
        """Get current USDx balance"""
        balance_key = f"inews:balance:{user_id}"
        balance = await self.redis.hget(balance_key, "balance")
        return float(balance) if balance else 0.0
    
    async def get_pending_earnings(self, user_id: str) -> float:
        """Get pending earnings (not yet paid out)"""
        balance_key = f"inews:balance:{user_id}"
        pending = await self.redis.hget(balance_key, "pending_earnings")
        return float(pending) if pending else 0.0
    
    async def get_transaction_history(self, user_id: str, limit: int = 50) -> list[dict]:
        """Get user's transaction history as dict list (for dashboard compatibility)"""
        db = NewsCreatorDatabase(self.redis)
        transactions = await db.get_user_transactions(user_id, limit=limit)
        
        return [
            {
                "id": tx.id,
                "type": tx.type,
                "amount": tx.amount,
                "balance_after": tx.balance_after,
                "description": tx.description,
                "reference_id": tx.reference_id,
                "created_at": tx.created_at.isoformat(),
                "post_id": tx.post_id,
                "comment_id": tx.comment_id,
                "engagement_type": tx.engagement_type
            }
            for tx in transactions
        ]
    
    async def deduct_bet(
        self,
        user_id: str,
        amount: float,
        description: str,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically deduct bet amount from user balance (for crash game)
        Returns: (success, new_balance, transaction_id)
        """
        if amount <= 0:
            return False, 0.0, ""
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        -- SECURITY: Check if account is frozen
        local is_frozen = redis.call('HGET', balance_key, 'is_frozen')
        if is_frozen == "true" then
            return "-3"
        end
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        
        if current < amount then
            return "-1"
        end
        
        local total_bet = tonumber(redis.call('HGET', balance_key, 'total_bet') or 0)
        local new_balance = current - amount
        local new_bet = total_bet + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'total_bet', tostring(new_bet))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            result = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            if result == "-1":
                # Insufficient balance
                return False, 0.0, ""
            if result == "-3":
                # Account frozen - security block
                print(f"[iNEWS SECURITY] Blocked bet from frozen account: {user_id}")
                return False, 0.0, ""
            
            new_balance = float(result)
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="crash_bet",
                amount=amount,
                balance_after=new_balance,
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, new_balance, tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error deducting bet: {e}")
            return False, 0.0, ""
    
    async def add_winnings(
        self,
        user_id: str,
        amount: float,
        description: str,
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically add crash game winnings to user balance
        Returns: (success, new_balance, transaction_id)
        """
        if amount <= 0:
            return False, 0.0, ""
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        local total_won = tonumber(redis.call('HGET', balance_key, 'total_won') or 0)
        
        local new_balance = current + amount
        local new_won = total_won + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'total_won', tostring(new_won))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            new_balance = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="crash_win",
                amount=amount,
                balance_after=float(new_balance),
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, float(new_balance), tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error adding winnings: {e}")
            return False, 0.0, ""
    
    async def add_balance(
        self,
        user_id: str,
        amount: float,
        description: str,
        transaction_type: str = "deposit",
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str]:
        """
        Atomically add balance (generic method for deposits, refunds, etc.)
        Returns: (success, new_balance, transaction_id)
        """
        # Allow 0 for initialization, but reject negative amounts
        if amount < 0:
            return False, 0.0, ""
        
        # For 0 amount (initialization), just create the balance record
        if amount == 0:
            balance_key = f"inews:balance:{user_id}"
            timestamp = datetime.utcnow().isoformat()
            
            # Initialize balance structure
            await self.redis.hset(balance_key, mapping={
                "balance": "0.00",
                "total_earned": "0.00",
                "total_spent": "0.00",
                "total_withdrawn": "0.00",
                "total_deposited": "0.00",
                "total_received": "0.00",
                "total_sent": "0.00",
                "total_penalized": "0.00",
                "pending_earnings": "0.00",
                "last_updated": timestamp
            })
            
            # Create initialization transaction
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type=transaction_type,
                amount=0.00,
                balance_after=0.00,
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            await self._save_transaction(transaction)
            return True, 0.00, tx_id
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        local new_balance = current + amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            new_balance = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type=transaction_type,
                amount=amount,
                balance_after=float(new_balance),
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, float(new_balance), tx_id
            
        except Exception as e:
            print(f"[iNEWS] Error adding balance: {e}")
            return False, 0.0, ""
    
    async def deduct_balance(
        self,
        user_id: str,
        amount: float,
        description: str,
        transaction_type: str = "debit",
        reference_id: Optional[str] = None
    ) -> tuple[bool, float, str, float]:
        """
        Atomically deduct balance (generic method for subscriptions, withdrawals, etc.)
        Returns: (success, new_balance, transaction_id, actual_deducted)
        """
        if amount <= 0:
            return False, 0.0, "", 0.0
        
        lua_script = """
        local balance_key = KEYS[1]
        local amount = tonumber(ARGV[1])
        
        -- SECURITY: Check if account is frozen
        local is_frozen = redis.call('HGET', balance_key, 'is_frozen')
        if is_frozen == "true" then
            return "-3"
        end
        
        local current = tonumber(redis.call('HGET', balance_key, 'balance') or 0)
        
        if current < amount then
            return "-1"
        end
        
        local new_balance = current - amount
        
        redis.call('HSET', balance_key, 'balance', tostring(new_balance))
        redis.call('HSET', balance_key, 'last_updated', ARGV[2])
        
        return tostring(new_balance)
        """
        
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            result = await self.redis.eval(
                lua_script,
                1,
                balance_key,
                str(amount),
                timestamp
            )
            
            if result == "-1":
                # Insufficient balance
                return False, 0.0, "", 0.0
            if result == "-3":
                # Account frozen - security block
                print(f"[iNEWS SECURITY] Blocked deduction from frozen account: {user_id}")
                return False, 0.0, "", 0.0
            
            new_balance = float(result)
            
            # Create transaction record
            tx_id = str(uuid.uuid4())
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type=transaction_type,
                amount=amount,
                balance_after=new_balance,
                description=description,
                reference_id=reference_id,
                created_at=datetime.utcnow()
            )
            
            # Save transaction
            await self._save_transaction(transaction)
            
            return True, new_balance, tx_id, amount
            
        except Exception as e:
            print(f"[iNEWS] Error deducting balance: {e}")
            return False, 0.0, "", 0.0
    
    async def _check_premium_multiplier(self, user_id: str) -> float:
        """
        Check if user has active premium subscription
        Returns: 1.5 for premium users, 1.0 for free users
        """
        try:
            sub_key = f"inews:subscription:{user_id}"
            sub_data = await self.redis.hgetall(sub_key)
            
            if sub_data:
                is_active = sub_data.get("is_active", "false") == "true"
                if is_active:
                    end_date_str = sub_data.get("end_date", "")
                    if end_date_str:
                        try:
                            end_date = datetime.fromisoformat(end_date_str)
                            if end_date > datetime.utcnow():
                                return 1.5  # Premium multiplier
                        except Exception:
                            pass
            
            return 1.0  # Free tier (no bonus)
        except Exception as e:
            print(f"[iNEWS] Error checking premium multiplier: {e}")
            return 1.0
    
    async def _save_transaction(self, transaction: NewsTransaction):
        """Save transaction to ledger"""
        db = NewsCreatorDatabase(self.redis)
        await db.create_transaction(transaction)
    
    async def freeze_account(self, user_id: str, reason: str, admin_user: str) -> bool:
        """
        ADMIN ONLY: Freeze account to prevent USDx transfers
        Frozen accounts can still receive earnings/deposits but cannot send/withdraw
        Returns: True if successful
        """
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            # Set is_frozen flag atomically
            await self.redis.hset(balance_key, "is_frozen", "true")
            await self.redis.hset(balance_key, "frozen_at", timestamp)
            await self.redis.hset(balance_key, "frozen_by", admin_user)
            await self.redis.hset(balance_key, "frozen_reason", reason)
            
            # Create audit transaction
            tx_id = str(uuid.uuid4())
            current_balance = await self.get_balance(user_id)
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="account_frozen",
                amount=0.0,
                balance_after=current_balance,
                description=f"Account frozen by {admin_user}: {reason}",
                reference_id=None,
                created_at=datetime.utcnow()
            )
            await self._save_transaction(transaction)
            
            print(f"[iNEWS SECURITY] Account FROZEN: {user_id} by {admin_user} - {reason}")
            return True
            
        except Exception as e:
            print(f"[iNEWS] Error freezing account: {e}")
            return False
    
    async def unfreeze_account(self, user_id: str, admin_user: str) -> bool:
        """
        ADMIN ONLY: Unfreeze account to restore USDx transfers
        Returns: True if successful
        """
        balance_key = f"inews:balance:{user_id}"
        timestamp = datetime.utcnow().isoformat()
        
        try:
            # Remove freeze flag atomically
            await self.redis.hset(balance_key, "is_frozen", "false")
            await self.redis.hset(balance_key, "unfrozen_at", timestamp)
            await self.redis.hset(balance_key, "unfrozen_by", admin_user)
            
            # Create audit transaction
            tx_id = str(uuid.uuid4())
            current_balance = await self.get_balance(user_id)
            transaction = NewsTransaction(
                id=tx_id,
                user_id=user_id,
                type="account_unfrozen",
                amount=0.0,
                balance_after=current_balance,
                description=f"Account unfrozen by {admin_user}",
                reference_id=None,
                created_at=datetime.utcnow()
            )
            await self._save_transaction(transaction)
            
            print(f"[iNEWS SECURITY] Account UNFROZEN: {user_id} by {admin_user}")
            return True
            
        except Exception as e:
            print(f"[iNEWS] Error unfreezing account: {e}")
            return False
    
    async def is_account_frozen(self, user_id: str) -> dict:
        """
        Check if account is frozen and return freeze details
        Returns: {is_frozen: bool, reason: str, frozen_at: str, frozen_by: str}
        """
        balance_key = f"inews:balance:{user_id}"
        
        try:
            freeze_data = await self.redis.hmget(
                balance_key, 
                "is_frozen", "frozen_reason", "frozen_at", "frozen_by"
            )
            
            is_frozen = freeze_data[0] == "true" if freeze_data[0] else False
            
            return {
                "is_frozen": is_frozen,
                "reason": freeze_data[1] if freeze_data[1] else "",
                "frozen_at": freeze_data[2] if freeze_data[2] else "",
                "frozen_by": freeze_data[3] if freeze_data[3] else ""
            }
            
        except Exception as e:
            print(f"[iNEWS] Error checking frozen status: {e}")
            return {"is_frozen": False, "reason": "", "frozen_at": "", "frozen_by": ""}
