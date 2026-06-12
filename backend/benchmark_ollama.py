#!/usr/bin/env python3
"""
Oracle AI Model Benchmark - "Job Interview" Edition
Tests multiple models on real iNEWS Oracle AI tasks
Evaluates: Speed, Accuracy, Context Understanding, Multi-turn Conversation
"""
import asyncio
import httpx
import time
import os
from datetime import datetime
from typing import Dict, List, Tuple

# Ollama endpoint from environment variable
OLLAMA_BASE_URL = os.getenv("OLLAMA_API_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3:8b")

# Ensure URL ends with /api/generate
if not OLLAMA_BASE_URL.endswith('/api/generate'):
    if OLLAMA_BASE_URL.endswith('/'):
        OLLAMA_API_URL = OLLAMA_BASE_URL + 'api/generate'
    else:
        OLLAMA_API_URL = OLLAMA_BASE_URL + '/api/generate'
else:
    OLLAMA_API_URL = OLLAMA_BASE_URL

print(f"🔗 Using Ollama endpoint: {OLLAMA_API_URL}")

# Models to test (removed neural-chat:7b - not installed on server)
MODELS = [
    "phi3",
    "tinyllama",
    "qwen2:7b",
    "stablelm2:1.6b",
    "mistral",
    "llama3:8b",
    "gemma:2b"
]

# Oracle AI "Job Interview" Test Suite
INTERVIEW_CONTEXT = """You are Oracle AI, the intelligent assistant for iNEWS - a decentralized creator economy platform.

PLATFORM KNOWLEDGE:
- iNEWS aggregates crypto market data from 67+ exchanges
- Users earn USDx by creating content, receiving tips, and engagement
- Premium subscriptions: $9.99/month or $99.99/year with 1.5x earnings boost
- Features: Blog posts, threads (Reddit-style), market intelligence, crash game
- OTC withdrawal system converts USDx to ITC cryptocurrency via PSBT

CURRENT MARKET DATA (Real-time):
- BTC/USDT: $108,348 VWAP across 61 exchanges
- ETH/USDT: $3,908 VWAP across 60 exchanges
- Best arbitrage: BTC 0.25% profit opportunity

Answer questions accurately, professionally, and with specific data when relevant."""

# Function calling instructions
FUNCTION_CALLING_CONTEXT = """
AVAILABLE FUNCTIONS:
You have access to these tools for helping users:

1. search_creators(query: str) - Search for iNEWS creators/users
2. get_user_profile(username: str) - Get profile info for a specific user
3. follow_user(username: str) - Follow a creator (requires auth)
4. unfollow_user(username: str) - Unfollow a creator (requires auth)

When the user asks you to search, find, or get information about users, you should CALL the appropriate function.

FUNCTION CALL FORMAT:
<function_call>
{
  "name": "function_name",
  "arguments": {
    "param": "value"
  }
}
</function_call>

Example: If user asks "search for crypto creators", respond with:
<function_call>
{
  "name": "search_creators",
  "arguments": {
    "query": "crypto"
  }
}
</function_call>
"""

# Multi-turn conversation tests (including function calling)
TEST_QUESTIONS = [
    {
        "prompt": "What's the current price of Bitcoin and how many exchanges are reporting it?",
        "expected_keywords": ["108", "61", "exchanges", "btc", "bitcoin"],
        "category": "Market Data",
        "weight": 2.0,
        "needs_function_call": False
    },
    {
        "prompt": "Search for creators who post about cryptocurrency",
        "expected_keywords": ["search_creators", "function_call", "crypto", "query"],
        "category": "Function Calling",
        "weight": 3.0,  # Critical skill!
        "needs_function_call": True
    },
    {
        "prompt": "How do creators earn money on iNEWS?",
        "expected_keywords": ["usdx", "tips", "content", "engagement", "earn"],
        "category": "Platform Knowledge",
        "weight": 1.5,
        "needs_function_call": False
    },
    {
        "prompt": "Get me the profile information for user @interchained",
        "expected_keywords": ["get_user_profile", "function_call", "interchained"],
        "category": "Function Calling",
        "weight": 3.0,  # Critical skill!
        "needs_function_call": True
    },
    {
        "prompt": "Is there any Bitcoin arbitrage opportunity right now?",
        "expected_keywords": ["0.25", "profit", "opportunity", "arbitrage"],
        "category": "Market Intelligence",
        "weight": 2.0,
        "needs_function_call": False
    },
    {
        "prompt": "How do I withdraw my USDx earnings?",
        "expected_keywords": ["otc", "itc", "withdraw", "psbt", "cryptocurrency"],
        "category": "Platform Features",
        "weight": 1.0,
        "needs_function_call": False
    }
]


async def ask_question(model: str, question: str, context: str = "", needs_function_call: bool = False) -> Tuple[str, float, bool]:
    """
    Ask a single question to a model
    Returns: (response_text, time_taken, success)
    """
    try:
        # Add function calling instructions if this question needs it
        full_context = context
        if needs_function_call:
            full_context = f"{context}\n\n{FUNCTION_CALLING_CONTEXT}"
        
        full_prompt = f"{full_context}\n\nUser Question: {question}\n\nYour Response:" if full_context else question
        
        async with httpx.AsyncClient(timeout=120.0) as client:
            start = time.time()
            # Use data parameter instead of json to match curl behavior
            import json as json_module
            response = await client.post(
                OLLAMA_API_URL,
                data=json_module.dumps({
                    "model": model,
                    "prompt": full_prompt,
                    "stream": False  # Disable streaming for single JSON response
                }),
                headers={"Content-Type": "application/json"}
            )
            elapsed = time.time() - start
            
            if response.status_code == 200:
                # With stream=False, Ollama returns a single JSON object
                try:
                    data = json_module.loads(response.text)
                    return data.get("response", ""), elapsed, True
                except json_module.JSONDecodeError:
                    # Fallback: handle streaming format (one object per line)
                    response_text_parts = []
                    for line in response.text.strip().split('\n'):
                        if line.strip():
                            try:
                                data = json_module.loads(line)
                                if 'response' in data:
                                    response_text_parts.append(data['response'])
                            except json_module.JSONDecodeError:
                                continue
                    
                    full_response = ''.join(response_text_parts)
                    return full_response, elapsed, True
            else:
                print(f"      ⚠️  HTTP {response.status_code}: {response.text[:100]}")
                return f"HTTP {response.status_code}", elapsed, False
                
    except Exception as e:
        print(f"      ⚠️  Exception: {str(e)[:100]}")
        return str(e), 0.0, False


def score_response(response: str, expected_keywords: List[str]) -> float:
    """
    Score a response based on keyword matches (0.0 to 1.0)
    """
    if not response:
        return 0.0
    
    response_lower = response.lower()
    matches = sum(1 for keyword in expected_keywords if keyword.lower() in response_lower)
    return matches / len(expected_keywords) if expected_keywords else 0.0


async def benchmark_model(model: str) -> Tuple[str, Dict]:
    """
    Full Oracle AI "Job Interview" for a single model
    Returns: (model_name, results_dict)
    """
    print(f"🎤 Interviewing {model} for Oracle AI position...")
    
    total_start = time.time()
    results = {
        "success": True,
        "questions_answered": 0,
        "total_time": 0.0,
        "avg_time_per_question": 0.0,
        "accuracy_score": 0.0,
        "weighted_score": 0.0,
        "speed_score": 0.0,
        "final_score": 0.0,
        "responses": [],
        "error": None
    }
    
    question_times = []
    accuracy_scores = []
    weighted_scores = []
    
    try:
        # Run through all interview questions
        for i, test in enumerate(TEST_QUESTIONS, 1):
            print(f"   📝 Q{i}/{len(TEST_QUESTIONS)} ({test['category']}): {test['prompt'][:50]}...")
            
            response_text, elapsed, success = await ask_question(
                model, 
                test['prompt'],
                INTERVIEW_CONTEXT,
                test.get('needs_function_call', False)
            )
            
            if not success:
                results["success"] = False
                results["error"] = response_text
                print(f"   ❌ Failed: {response_text}")
                break
            
            # Score the response
            accuracy = score_response(response_text, test['expected_keywords'])
            weighted_score = accuracy * test['weight']
            
            question_times.append(elapsed)
            accuracy_scores.append(accuracy)
            weighted_scores.append(weighted_score)
            
            results["responses"].append({
                "question": test['prompt'],
                "category": test['category'],
                "response": response_text,
                "time": elapsed,
                "accuracy": accuracy,
                "weighted_score": weighted_score
            })
            
            print(f"   ✅ Answered in {elapsed:.2f}s (Accuracy: {accuracy*100:.0f}%)")
        
        if results["success"]:
            results["questions_answered"] = len(TEST_QUESTIONS)
            results["total_time"] = sum(question_times)
            results["avg_time_per_question"] = results["total_time"] / len(question_times)
            results["accuracy_score"] = sum(accuracy_scores) / len(accuracy_scores)
            
            # Weighted accuracy (important questions matter more)
            total_weight = sum(test['weight'] for test in TEST_QUESTIONS)
            results["weighted_score"] = sum(weighted_scores) / total_weight
            
            # Speed score (inverse - faster is better, normalized)
            # Best possible: 0.5s per question = 1.0 score
            # Acceptable: 5s per question = 0.1 score
            results["speed_score"] = min(1.0, 0.5 / results["avg_time_per_question"]) if results["avg_time_per_question"] > 0 else 0
            
            # Final score: 60% accuracy, 40% speed
            results["final_score"] = (results["weighted_score"] * 0.6) + (results["speed_score"] * 0.4)
            
            print(f"   🏁 {model} finished interview! Score: {results['final_score']*100:.1f}%")
    
    except Exception as e:
        results["success"] = False
        results["error"] = str(e)
        print(f"   ❌ {model} crashed: {e}")
    
    return model, results


async def run_benchmarks():
    """Run all model interviews sequentially (to avoid server overload)"""
    print("=" * 80)
    print("🎯 ORACLE AI JOB INTERVIEWS - HIRING THE BEST MODEL!")
    print("=" * 80)
    print(f"📍 Endpoint: {OLLAMA_API_URL}")
    print(f"🤖 Candidates: {len(MODELS)}")
    print(f"📋 Interview Questions: {len(TEST_QUESTIONS)}")
    print(f"⚖️  Scoring: 60% Accuracy + 40% Speed")
    print(f"🔄 Running sequentially to avoid server timeout")
    print("=" * 80)
    print()
    
    # Run interviews one at a time (prevents 504 Gateway Timeout)
    results = {}
    for i, model in enumerate(MODELS, 1):
        print(f"\n[{i}/{len(MODELS)}] Starting interview for {model}...")
        model_name, model_results = await benchmark_model(model)
        results[model_name] = model_results
        
        # Small delay between models
        if i < len(MODELS):
            await asyncio.sleep(2)
    
    return results


def print_results(results: Dict):
    """Print formatted interview results"""
    print()
    print("=" * 80)
    print("📊 INTERVIEW RESULTS - WHO GOT THE JOB?")
    print("=" * 80)
    print()
    
    # Sort by final score (best to worst)
    successful = [(model, data) for model, data in results.items() if data["success"]]
    failed = [(model, data) for model, data in results.items() if not data["success"]]
    
    # Sort by final score (descending)
    successful.sort(key=lambda x: x[1]["final_score"], reverse=True)
    
    # Print successful results
    if successful:
        print("✅ CANDIDATES WHO PASSED (ranked by final score):")
        print("-" * 80)
        print(f"{'Rank':<6} {'Model':<20} {'Score':<10} {'Accuracy':<12} {'Speed':<12} {'Avg Time':<12}")
        print("-" * 80)
        
        for rank, (model, data) in enumerate(successful, 1):
            print(f"{rank:<6} {model:<20} {data['final_score']*100:<10.1f} {data['weighted_score']*100:<12.1f} {data['speed_score']*100:<12.1f} {data['avg_time_per_question']:<12.2f}")
        
        print()
        
        # Winner announcement
        winner_model, winner_data = successful[0]
        print("🎉" * 40)
        print(f"🏆 **HIRED!** {winner_model.upper()} IS YOUR NEW ORACLE AI!")
        print("🎉" * 40)
        print(f"   📊 Final Score: {winner_data['final_score']*100:.1f}%")
        print(f"   ✅ Accuracy: {winner_data['weighted_score']*100:.1f}%")
        print(f"   ⚡ Speed: {winner_data['speed_score']*100:.1f}% ({winner_data['avg_time_per_question']:.2f}s/question)")
        print(f"   📝 Questions Answered: {winner_data['questions_answered']}/{len(TEST_QUESTIONS)}")
        print()
        
        # Show winner's best answer
        if winner_data['responses']:
            best_response = max(winner_data['responses'], key=lambda x: x['accuracy'])
            print(f"💎 BEST ANSWER FROM {winner_model}:")
            print("-" * 80)
            print(f"Q: {best_response['question']}")
            print(f"A: {best_response['response'][:300]}{'...' if len(best_response['response']) > 300 else ''}")
            print(f"   ✓ Accuracy: {best_response['accuracy']*100:.0f}% | Time: {best_response['time']:.2f}s")
            print("-" * 80)
            print()
        
        # Performance comparison
        if len(successful) > 1:
            second_model, second_data = successful[1]
            score_diff = ((winner_data['final_score'] - second_data['final_score']) / second_data['final_score']) * 100
            print(f"📈 {winner_model} scored {score_diff:.1f}% higher than {second_model} (runner-up)")
            print()
    
    # Print failed results
    if failed:
        print("❌ CANDIDATES WHO FAILED:")
        print("-" * 80)
        for model, data in failed:
            print(f"   {model}: {data['error']}")
        print()
    
    # Summary stats
    print("📊 HIRING SUMMARY:")
    print("-" * 80)
    print(f"   Total Candidates: {len(results)}")
    print(f"   Passed Interview: {len(successful)}")
    print(f"   Failed: {len(failed)}")
    if successful:
        avg_score = sum(d['final_score'] for _, d in successful) / len(successful)
        avg_accuracy = sum(d['weighted_score'] for _, d in successful) / len(successful)
        avg_speed = sum(d['avg_time_per_question'] for _, d in successful) / len(successful)
        print(f"   Average Score: {avg_score*100:.1f}%")
        print(f"   Average Accuracy: {avg_accuracy*100:.1f}%")
        print(f"   Average Speed: {avg_speed:.2f}s per question")
    print("=" * 80)


async def main():
    start_time = time.time()
    
    # Run benchmarks
    results = await run_benchmarks()
    
    # Print results
    print_results(results)
    
    total_time = time.time() - start_time
    print()
    print(f"⏱️  Total benchmark time: {total_time:.2f} seconds")
    print()


if __name__ == "__main__":
    asyncio.run(main())
