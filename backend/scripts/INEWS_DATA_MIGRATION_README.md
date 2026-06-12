# iNEWS Market Data Migration Scripts

These scripts allow you to export market data from your development Redis database and import it into production, enabling you to launch with active charts, orderbooks, and arbitrage data.

## Overview

- **`export_inews_market_data.py`** - Exports market data to JSON
- **`import_inews_market_data.py`** - Imports market data to production Redis

## What Gets Exported

### ✅ Included (Market Data)
- `iNEWS:ticker:*` - Real-time ticker data
- `iNEWS:orderbook:*` - Order book data
- `iNEWS:vwap:*` - VWAP calculations
- `iNEWS:arbitrage:*` - Arbitrage opportunities
- `iNEWS:exchange:status:*` - Exchange online status

### ❌ Excluded (User Data)
- `inews:balance:*` - User USDx balances (test data)
- `inews:transaction:*` - Transaction records (test data)
- `inews:user:*` - User profiles (test data)

This ensures your production launch has real market data but clean user accounts.

---

## Usage

### Step 1: Export from Development

```bash
cd backend/scripts

# Basic export (creates timestamped file)
python export_inews_market_data.py

# Custom output filename
python export_inews_market_data.py --output my_market_data.json
```

**Output:**
```
🔍 Scanning Redis for iNEWS market data...
📊 Scanning pattern: iNEWS:ticker:*
   ✅ Found 52 keys
📊 Scanning pattern: iNEWS:orderbook:*
   ✅ Found 50 keys
...
✅ Export complete: inews_market_data_20251108_123456.json
```

### Step 2: Transfer to Production

```bash
# Copy export file to production server
scp inews_market_data_*.json user@production-server:/tmp/
```

### Step 3: Import to Production (Dry Run First!)

```bash
# On production server, navigate to backend/scripts
cd /path/to/backend/scripts

# DRY RUN - Preview changes without writing
python import_inews_market_data.py /tmp/inews_market_data_20251108_123456.json --dry-run

# If dry run looks good, import for real
python import_inews_market_data.py /tmp/inews_market_data_20251108_123456.json
```

**Custom Redis Connection:**
```bash
# Import to specific Redis instance
python import_inews_market_data.py export.json \
  --host production-redis.example.com \
  --port 6379 \
  --db 0
```

---

## Important Notes

### TTL Refresh
Market data has short TTLs (60-120 seconds). The import script automatically refreshes these:

- **Tickers:** 60s
- **Orderbooks:** 90s
- **VWAPs:** 60s
- **Arbitrage:** 120s
- **Exchange Status:** 300s

This prevents imported data from immediately expiring.

### Production Best Practices

1. **Run export right before launch** - Market data is real-time, so export close to when you'll import

2. **Use dry-run first** - Always preview with `--dry-run` before importing to production

3. **Start iNEWS Worker** - After import, make sure the iNEWS Worker is running to refresh data:
   ```bash
   cd backend
   ./start_news_worker.sh
   ```

4. **Don't import user data** - The scripts automatically skip user balances/transactions to keep test data out of production

### Recovery

If something goes wrong, you can:

1. **Re-import** - Just run the import script again (it overwrites existing keys)
2. **Clear market data** - Delete all `iNEWS:*` keys and let the worker repopulate:
   ```bash
   redis-cli --scan --pattern 'iNEWS:*' | xargs redis-cli DEL
   ```

---

## Examples

### Export Development Data
```bash
# Export current market data
python export_inews_market_data.py --output market_snapshot.json
```

### Preview Import (Safe)
```bash
# See what would be imported
python import_inews_market_data.py market_snapshot.json --dry-run
```

### Import to Production
```bash
# Actually import the data
python import_inews_market_data.py market_snapshot.json
```

### Import to Remote Redis
```bash
# Import to production Redis server
python import_inews_market_data.py market_snapshot.json \
  --host 10.0.1.100 \
  --port 6379
```

---

## Troubleshooting

### "Could not connect to Redis"
- Verify Redis is running: `redis-cli ping`
- Check host/port settings
- Ensure firewall allows connection

### "No keys found"
- Make sure iNEWS Worker has been running
- Check Redis DB number (default: 0)
- Verify key patterns exist: `redis-cli --scan --pattern 'iNEWS:*'`

### Data immediately expires
- This is normal - TTLs are short for real-time data
- Make sure iNEWS Worker is running to refresh data
- Worker refreshes every ~2 minutes

---

## Technical Details

### Export Format
```json
{
  "metadata": {
    "export_date": "2025-11-08T12:34:56",
    "source_host": "localhost",
    "source_port": 6379,
    "source_db": 0,
    "total_keys": 152,
    "total_size_bytes": 45678
  },
  "keys": {
    "iNEWS:ticker:btc_usdt": {
      "type": "string",
      "value": "{\"price\": 102263.16, ...}",
      "ttl": 45
    }
  }
}
```

### Safety Features
- Read-only export (never modifies source)
- Dry-run mode for imports
- Automatic TTL refresh
- Progress reporting
- Error handling and recovery

---

## Quick Reference

```bash
# Export
python export_inews_market_data.py [--output FILE]

# Import (dry run)
python import_inews_market_data.py FILE --dry-run

# Import (production)
python import_inews_market_data.py FILE [--host HOST] [--port PORT] [--db DB]
```

---

**Ready to launch with live market data!** 🚀
