"""
事件生成脚本 - 使用AI批量生成现代都市事件
运行方式：cd server && python generate_events.py
"""

import asyncio
import json
import httpx
import random
from datetime import datetime
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from config import settings
from models.event import Event

# 年龄阶段定义
AGE_STAGES = [
    {"name": "幼儿期", "min": 0, "max": 5, "categories": ["家庭", "启蒙", "成长"]},
    {"name": "童年期", "min": 6, "max": 11, "categories": ["学业", "友谊", "兴趣", "家庭"]},
    {"name": "青春期", "min": 12, "max": 17, "categories": ["学业", "青春", "友情", "家庭"]},
    {"name": "青年期", "min": 18, "max": 25, "categories": ["学业", "工作", "恋爱", "社交", "成长"]},
    {"name": "成年期", "min": 26, "max": 35, "categories": ["工作", "恋爱", "家庭", "创业", "社交"]},
    {"name": "中年期", "min": 36, "max": 50, "categories": ["工作", "家庭", "健康", "投资", "社交"]},
    {"name": "中老年期", "min": 51, "max": 65, "categories": ["健康", "家庭", "工作", "兴趣", "社交"]},
    {"name": "老年期", "min": 66, "max": 80, "categories": ["健康", "家庭", "兴趣", "回忆", "社交"]},
]

# 主线定义
MAINLINES = ["学业", "工作", "恋爱", "家庭", "创业", "艺术", "冒险"]

# 稀有度
RARITIES = ["common", "common", "common", "rare", "rare", "epic"]

SYSTEM_PROMPT = """你是一个专业的人生模拟器事件生成器。请为玩家生成完全原创的人生事件。

【要求】
1. 事件必须真实、有深度，符合对应年龄段的现实生活
2. 每个事件需要3个选择，代表不同的人生态度
3. 属性变化必须与事件有明确因果关系
4. 金钱变化要合理（工作赚钱、投资收益、消费支出等）
5. 输出严格的JSON格式，不要添加任何其他文字

【输出格式】
```json
{
  "title": "事件标题（8-15字）",
  "description": "事件描述（100-200字，生动具体）",
  "choices": [
    {
      "id": "a",
      "text": "选择1标题",
      "result": "选择1的结果描述（50-80字）",
      "attr_change": {"health": 0, "wealth": 0, "intelligence": 0, "family": 0, "appearance": 0},
      "money_change": 0
    },
    {
      "id": "b",
      "text": "选择2标题",
      "result": "选择2的结果描述",
      "attr_change": {"health": 0, "wealth": 0, "intelligence": 0, "family": 0, "appearance": 0},
      "money_change": 0
    },
    {
      "id": "c",
      "text": "选择3标题",
      "result": "选择3的结果描述",
      "attr_change": {"health": 0, "wealth": 0, "intelligence": 0, "family": 0, "appearance": 0},
      "money_change": 0
    }
  ],
  "tags": ["标签1", "标签2", "标签3"]
}
```

【属性说明】
- health: 健康（-3到+3）
- wealth: 财富/家境（-3到+3）
- intelligence: 智慧（-3到+3）
- family: 家庭/人际关系（-3到+3）
- appearance: 颜值/外在形象（-3到+3）
- money: 金钱（独立变化，-1000到+1000）"""


async def call_ai(system_prompt: str, user_prompt: str) -> dict:
    """调用AI生成内容"""
    api_url = "http://localhost:3000/api/ai/external/chat"
    api_key = "nyai_2f03183b8c98ec5a0ee613f1beaf3d2153405310712679f1fb92a79e94161a4a"
    
    body = {
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": api_key
    }

    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(api_url, json=body, headers=headers)
        if resp.status_code != 200:
            raise ValueError(f"AI接口返回错误 {resp.status_code}: {resp.text}")
        
        data = resp.json()
        
        # 尝试不同的响应格式
        content = ""
        if "choices" in data:
            content = data["choices"][0].get("message", {}).get("content", "")
        elif "response" in data:
            content = data["response"]
        elif "content" in data:
            content = data["content"]
        elif "message" in data:
            content = data["message"]
        else:
            content = str(data)
        
        # 解析JSON
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            # 尝试提取JSON
            import re
            match = re.search(r"\{[\s\S]*\}", content)
            if match:
                return json.loads(match.group(0))
            raise ValueError(f"AI返回格式解析失败: {content[:200]}")


def build_prompt(age: int, category: str, mainline: str = None) -> str:
    """构建生成提示"""
    # 确定年龄阶段
    stage = None
    for s in AGE_STAGES:
        if s["min"] <= age <= s["max"]:
            stage = s
            break
    
    if not stage:
        stage = AGE_STAGES[-1]
    
    prompt = f"""请为{age}岁的玩家生成一个"{category}"类事件。

【年龄阶段】{stage['name']}（{stage['min']}-{stage['max']}岁）
【事件类别】{category}"""

    if mainline:
        prompt += f"\n【主线方向】{mainline}"
    
    prompt += f"""

【创作要求】
1. 事件必须是{age}岁的人在现实生活中可能遇到的真实情况
2. 选择要多样化，代表不同的人生态度
3. 属性变化要合理，有明确因果关系
4. 金钱变化要符合现实（工作赚钱、消费支出等）
5. 事件要有深度和意义，能引发玩家思考

请严格按照JSON格式输出，不要添加任何其他文字。"""

    return prompt


def parse_event_data(ai_result: dict, age: int, category: str, mainline: str = None) -> dict:
    """解析AI返回的事件数据"""
    title = ai_result.get("title", f"{age}岁的{category}事件")
    description = ai_result.get("description", f"你{age}岁了，遇到了一个{category}相关的事件。")
    choices = ai_result.get("choices", [])
    tags = ai_result.get("tags", [category])
    
    # 确保有3个选择
    while len(choices) < 3:
        choices.append({
            "id": chr(97 + len(choices)),
            "text": f"选择{len(choices) + 1}",
            "result": "你做出了选择。",
            "attr_change": {},
            "money_change": 0
        })
    
    # 格式化选择
    formatted_choices = []
    attr_changes = []
    money_changes = []
    
    for i, choice in enumerate(choices[:3]):
        formatted_choices.append({
            "id": choice.get("id", chr(97 + i)),
            "text": choice.get("text", f"选择{i + 1}"),
        })
        attr_changes.append(choice.get("attr_change", {}))
        money_changes.append(choice.get("money_change", 0))
    
    return {
        "world": "modern",
        "age_min": max(0, age - 2),
        "age_max": min(80, age + 2),
        "category": category,
        "mainline": mainline,
        "title": title[:100],
        "description": description,
        "choices": formatted_choices,
        "attr_changes": attr_changes,
        "money_changes": money_changes,
        "tags": tags,
        "rarity": random.choice(RARITIES),
        "is_active": 1,
    }


async def generate_events_for_age_category(age: int, category: str, mainline: str = None, count: int = 1):
    """为指定年龄和类别生成事件"""
    events = []
    for _ in range(count):
        try:
            prompt = build_prompt(age, category, mainline)
            ai_result = await call_ai(SYSTEM_PROMPT, prompt)
            event_data = parse_event_data(ai_result, age, category, mainline)
            events.append(event_data)
            print(f"  ✓ 生成事件: {event_data['title']}")
        except Exception as e:
            print(f"  ✗ 生成失败: {e}")
    return events


async def generate_all_events():
    """生成所有事件"""
    print("=" * 60)
    print("开始生成现代都市事件")
    print("=" * 60)
    
    all_events = []
    
    for stage in AGE_STAGES:
        print(f"\n【{stage['name']}】{stage['min']}-{stage['max']}岁")
        
        for category in stage["categories"]:
            print(f"  生成{category}类事件...")
            
            # 每个类别生成多个事件
            events = await generate_events_for_age_category(
                age=random.randint(stage["min"], stage["max"]),
                category=category,
                count=5
            )
            all_events.extend(events)
            
            # 为主线生成专属事件
            for mainline in MAINLINES:
                if mainline in stage["categories"]:
                    events = await generate_events_for_age_category(
                        age=random.randint(stage["min"], stage["max"]),
                        category=category,
                        mainline=mainline,
                        count=3
                    )
                    all_events.extend(events)
    
    print(f"\n总计生成 {len(all_events)} 个事件")
    return all_events


def save_to_database(events: list):
    """保存事件到数据库"""
    print("\n保存事件到数据库...")
    
    # 创建数据库连接
    db_url = f"mysql+pymysql://{settings.DB_USER}:{settings.DB_PASS}@{settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}"
    engine = create_engine(db_url)
    Session = sessionmaker(bind=engine)
    session = Session()
    
    try:
        # 批量插入
        for event_data in events:
            event = Event(**event_data)
            session.add(event)
        
        session.commit()
        print(f"✓ 成功保存 {len(events)} 个事件到数据库")
    except Exception as e:
        session.rollback()
        print(f"✗ 保存失败: {e}")
        raise
    finally:
        session.close()


async def main():
    """主函数"""
    try:
        # 生成事件
        events = await generate_all_events()
        
        # 保存到数据库
        if events:
            save_to_database(events)
        
        print("\n" + "=" * 60)
        print("事件生成完成！")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n错误: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
