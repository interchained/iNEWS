"""
iNEWS Ledger Export API
CSV export of transaction history for accounting and auditing
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from typing import List, Dict
import redis.asyncio as redis
import csv
import io
from datetime import datetime

from news.auth import get_current_inews_user


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


router = APIRouter(prefix="/api/inews/ledger", tags=["iNEWS Ledger"])


@router.get("/export")
async def export_ledger(current_user: dict = Depends(get_current_inews_user)):
    """
    Export user's transaction ledger as CSV
    Includes all transactions: earnings, tips, penalties, withdrawals
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all transactions for this user (FIXED: correct Redis key)
        transactions_key = f"inews:user:{username}:transactions"
        transaction_ids = await redis_client.zrevrange(transactions_key, 0, -1)
        
        transactions = []
        for tx_id in transaction_ids:
            tx_data = await redis_client.hgetall(f"inews:transaction:{tx_id}")
            if tx_data:
                transactions.append(tx_data)
        
        # Create CSV in memory
        output = io.StringIO()
        fieldnames = [
            'ID', 'Timestamp', 'Type', 'Amount', 'Balance After',
            'Description', 'Reference', 'Post ID', 'Engagement Type'
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        
        for tx in transactions:
            writer.writerow({
                'ID': tx.get('id', ''),
                'Timestamp': tx.get('created_at', ''),  # FIXED: was 'timestamp', should be 'created_at'
                'Type': tx.get('type', ''),
                'Amount': tx.get('amount', '0'),
                'Balance After': tx.get('balance_after', '0'),
                'Description': tx.get('description', ''),
                'Reference': tx.get('reference_id', ''),  # FIXED: was 'reference', should be 'reference_id'
                'Post ID': tx.get('post_id', ''),
                'Engagement Type': tx.get('engagement_type', '')
            })
        
        # Return as downloadable CSV
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=inews-ledger-{username}-{datetime.now().strftime('%Y%m%d')}.csv"
            }
        )
    
    except Exception as e:
        raise HTTPException(500, f"Failed to export ledger: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/transactions")
async def get_transactions(
    limit: int = 100,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get paginated transaction history
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get transactions (newest first) - FIXED: correct Redis key
        transactions_key = f"inews:user:{username}:transactions"
        transaction_ids = await redis_client.zrevrange(
            transactions_key,
            offset,
            offset + limit - 1
        )
        
        transactions = []
        for tx_id in transaction_ids:
            tx_data = await redis_client.hgetall(f"inews:transaction:{tx_id}")
            if tx_data:
                transactions.append({
                    'id': tx_data.get('id'),
                    'timestamp': tx_data.get('created_at'),  # FIXED: use 'created_at' from Redis
                    'type': tx_data.get('type'),
                    'amount': float(tx_data.get('amount', 0)),
                    'balance_after': float(tx_data.get('balance_after', 0)),
                    'description': tx_data.get('description'),
                    'reference': tx_data.get('reference_id'),  # FIXED: was 'reference', should be 'reference_id'
                    'post_id': tx_data.get('post_id'),
                    'engagement_type': tx_data.get('engagement_type')
                })
        
        # Get total count
        total = await redis_client.zcard(transactions_key)
        
        return {
            "success": True,
            "transactions": transactions,
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "has_more": (offset + limit) < total
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch transactions: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
