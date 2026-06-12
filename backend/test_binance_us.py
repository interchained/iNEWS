"""Test Binance US API endpoint"""
import requests

BASE_US = "https://api.binance.us/api/v3"
BASE_COM = "https://api.binance.com/api/v3"

print("=" * 70)
print("BINANCE US vs BINANCE.COM COMPARISON")
print("=" * 70)

# Test Binance.com
print("\n1️⃣ Testing Binance.com...")
try:
    r = requests.get(f"{BASE_COM}/ticker/price", params={"symbol": "BTCUSDT"})
    print(f"   Status: {r.status_code}")
    if r.status_code == 200:
        print(f"   ✅ Price: ${float(r.json()['price']):,.2f}")
    else:
        print(f"   ❌ Failed: {r.json().get('msg', 'Unknown error')[:60]}")
except Exception as e:
    print(f"   ❌ Error: {str(e)[:60]}")

# Test Binance US
print("\n2️⃣ Testing Binance US...")
try:
    r = requests.get(f"{BASE_US}/ticker/price", params={"symbol": "BTCUSDT"})
    print(f"   Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        print(f"   ✅ Price: ${float(data['price']):,.2f}")
        print(f"   Response: {data}")
    else:
        print(f"   ❌ Failed: {r.json()}")
except Exception as e:
    print(f"   ❌ Error: {e}")

# Test multiple coins on Binance US
print("\n3️⃣ Testing Multiple Coins on Binance US...")
symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT"]
for symbol in symbols:
    try:
        r = requests.get(f"{BASE_US}/ticker/price", params={"symbol": symbol})
        if r.status_code == 200:
            price = float(r.json()['price'])
            coin = symbol.replace("USDT", "")
            print(f"   {coin:5}: ${price:>10,.2f} ✅")
        else:
            print(f"   {symbol}: Failed ❌")
    except Exception as e:
        print(f"   {symbol}: Error - {e}")

print("\n" + "=" * 70)
