"""Simple Binance API test with requests"""
import requests

BASE = "https://api.binance.com/api/v3"

print("Testing Binance API with simple requests...")
print("=" * 60)

try:
    r = requests.get(f"{BASE}/ticker/price", params={"symbol": "BTCUSDT"})
    print(f"Status Code: {r.status_code}")
    print(f"Response: {r.json()}")
    
    if r.status_code == 200:
        print("\n✅ SUCCESS! Binance API is accessible")
        data = r.json()
        print(f"BTC/USDT Price: ${float(data['price']):,.2f}")
    else:
        print(f"\n❌ FAILED: HTTP {r.status_code}")
        
except Exception as e:
    print(f"\n❌ ERROR: {e}")
