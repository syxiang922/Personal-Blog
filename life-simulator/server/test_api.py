import asyncio
import httpx

async def test_api():
    api_url = "http://localhost:3000/api/ai/external/chat"
    api_key = "nyai_2f03183b8c98ec5a0ee613f1beaf3d2153405310712679f1fb92a79e94161a4a"
    
    body = {
        "messages": [
            {"role": "user", "content": "Hello, reply with JSON: {\"status\": \"ok\"}"}
        ],
    }
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": api_key
    }
    
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(api_url, json=body, headers=headers)
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.text[:500]}")

asyncio.run(test_api())
