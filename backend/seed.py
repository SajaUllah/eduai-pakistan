"""Seed demo data so the project looks and behaves like a real product.

A demo account is created on first run:
    demo@eduai.pk / demo12345
"""

from __future__ import annotations

from datetime import timedelta

from auth import find_user_by_email, hash_password
from content import TUTOR_TOPICS
from storage import BaseStore
from utils import dumps, new_id, now, now_iso

DEMO_EMAIL = "demo@eduai.pk"
DEMO_PASSWORD = "demo12345"


def _at(days_ago: int = 0, hour: int = 19, minute: int = 20) -> str:
    stamp = (now() - timedelta(days=days_ago)).replace(hour=hour, minute=minute, second=0)
    return stamp.isoformat().replace("+00:00", "Z")


def _topic(topic_id: str, language: str = "english") -> str:
    for topic in TUTOR_TOPICS:
        if topic["id"] == topic_id:
            return topic[language]
    return "Let's work through this topic step by step."


def _put_message(store: BaseStore, chat_id: str, role: str, content: str, created_at: str) -> None:
    store.put(
        "messages",
        new_id("msg"),
        {
            "chat_id": chat_id,
            "role": role,
            "content": content,
            "created_at": created_at,
        },
    )


def _activity(
    store: BaseStore,
    user_id: str,
    activity_type: str,
    title: str,
    detail: str,
    created_at: str,
) -> None:
    store.put(
        "activity",
        new_id("act"),
        {
            "user_id": user_id,
            "type": activity_type,
            "title": title,
            "detail": detail,
            "created_at": created_at,
            "date": created_at[:10],
        },
    )


def seed_new_user(store: BaseStore, user: dict) -> None:
    """Small amount of useful starter content for a brand-new account."""
    user_id = user["id"]
    timestamp = now_iso()

    welcome_id = new_id("chat")
    store.put(
        "chats",
        welcome_id,
        {
            "user_id": user_id,
            "title": "Welcome to EduAI",
            "language": "English",
            "created_at": timestamp,
            "updated_at": timestamp,
        },
    )
    _put_message(
        store,
        welcome_id,
        "assistant",
        """### Assalam-o-Alaikum! 👋

Welcome to **EduAI Pakistan**. I am your study partner for the whole semester.

**Try one of these:**

- Ask me to explain any topic from your syllabus.
- Submit a homework question and get step-by-step working.
- Take a timed mock test.
- Follow a learning path and build your streak.

Start by typing a question below, or open the **Homework** page from the sidebar.""",
        timestamp,
    )

    tasks = [
        ("DSA practice", 0),
        ("Operating System notes", 0),
        ("Theory of Automata", 0),
    ]
    for title, completed in tasks:
        store.put(
            "tasks",
            new_id("task"),
            {
                "user_id": user_id,
                "title": title,
                "completed": bool(completed),
                "due_date": timestamp[:10],
                "created_at": timestamp,
            },
        )

    _activity(store, user_id, "account", "Joined EduAI Pakistan", "Your learning journey started today.", timestamp)


def seed_demo(store: BaseStore) -> None:
    if find_user_by_email(store, DEMO_EMAIL):
        return

    timestamp = now_iso()
    user_id = new_id("usr")
    user = {
        "id": user_id,
        "name": "Saja Ullah",
        "email": DEMO_EMAIL,
        "password_hash": hash_password(DEMO_PASSWORD),
        "preparing_for": "BSCS",
        "plan": "Free",
        "streak": 7,
        "questions_asked": 146,
        "sessions_used": 6,
        "study_sessions": 12,
        "exams_taken": 4,
        "total_score": 328,
        "created_at": _at(21, 10, 15),
        "last_active": timestamp,
    }
    store.put("users", user_id, user)

    # Today's plan, matching the product prototype.
    tasks = [
        ("DSA practice", True),
        ("Operating System notes", True),
        ("Theory of Automata", False),
        ("Revise DBMS normalisation", False),
    ]
    for index, (title, completed) in enumerate(tasks):
        store.put(
            "tasks",
            new_id("task"),
            {
                "user_id": user_id,
                "title": title,
                "completed": bool(completed),
                "due_date": timestamp[:10],
                "created_at": _at(0, 8 + index, 10),
            },
        )

    # A week of activity for the streak and the weekly chart.
    activity_rows = [
        (0, "chat", "Asked about Binary Search Tree", "Studied tree traversal and in-order output."),
        (0, "exam", "Completed a Mathematics mock test", "Scored 82% in 10 minutes."),
        (1, "task", "Finished Operating System notes", "Revised CPU scheduling and deadlocks."),
        (1, "chat", "Practised Round Robin scheduling", "Solved a 4-process timeline question."),
        (2, "homework", "Solved a quadratic equation", "Factorised x² - 5x + 6 = 0."),
        (2, "learning", "Completed Exam Strategy module", "Built a weekly study plan."),
        (3, "exam", "Completed a DSA mock test", "Scored 81%."),
        (3, "chat", "Asked about DFA construction", "Reviewed subset construction."),
        (4, "task", "Completed DSA practice", "Solved 12 array and linked-list questions."),
        (4, "homework", "Submitted a DBMS question", "Practised 2NF and 3NF."),
        (5, "exam", "Completed a Web mock test", "Scored 90%."),
        (5, "chat", "Revised JavaScript fetch", "Practised async/await."),
        (6, "learning", "Started Programming Fundamentals", "Reviewed loops and functions."),
        (6, "exam", "Completed an OS mock test", "Scored 75%."),
    ]
    for index, (days_ago, kind, title, detail) in enumerate(activity_rows):
        _activity(store, user_id, kind, title, detail, _at(days_ago, 9 + (index % 9), 5 + index))

    # Recent chats.
    chats = [
        ("Binary Search Tree", "Explain Binary Search Tree.", "bst", 0, 18),
        ("Operating System – Round Robin", "Explain Round Robin scheduling with an example.", "os", 1, 17),
        ("Theory of Automata – DFA", "How do I build a DFA for strings ending in 01?", "automata", 2, 20),
        ("Study plan for finals", "Give me a study plan for my final exams.", "study", 3, 16),
    ]
    for title, question, topic_id, days_ago, hour in chats:
        chat_id = new_id("chat")
        created = _at(days_ago, hour, 10)
        updated = _at(days_ago, hour, 40)
        store.put(
            "chats",
            chat_id,
            {
                "user_id": user_id,
                "title": title,
                "language": "English",
                "created_at": created,
                "updated_at": updated,
            },
        )
        _put_message(store, chat_id, "user", question, created)
        _put_message(store, chat_id, "assistant", _topic(topic_id), updated)

    # Homework history.
    homework_rows = [
        (
            "Mathematics",
            "Solve x squared minus 5x plus 6 equals 0.",
            {
                "steps": [
                    {"title": "Write in standard form", "text": "x² - 5x + 6 = 0, so a = 1, b = -5 and c = 6."},
                    {"title": "Find two numbers", "text": "Find two numbers that multiply to 6 and add to -5: -2 and -3."},
                    {"title": "Factorise", "text": "(x - 2)(x - 3) = 0."},
                    {"title": "Solve each factor", "text": "x - 2 = 0 or x - 3 = 0."},
                ],
                "answer": "x = 2 or x = 3",
                "explanation": "Substitute each root back into the original equation to verify it.",
                "provider": "local",
            },
            2,
        ),
        (
            "Data Structures",
            "Insert 40, 20, 60, 10 and 30 into a Binary Search Tree and write the in-order traversal.",
            {
                "steps": [
                    {"title": "Insert the root", "text": "The first value, 40, becomes the root."},
                    {"title": "Insert smaller values", "text": "20 is smaller than 40, so it goes left. 10 goes left of 20."},
                    {"title": "Insert larger values", "text": "60 is larger than 40, so it goes right. 30 goes right of 20."},
                    {"title": "Traverse in-order", "text": "Left, node, right gives 10, 20, 30, 40, 60."},
                ],
                "answer": "In-order traversal: 10, 20, 30, 40, 60",
                "explanation": "An in-order traversal of a BST always returns sorted values.",
                "provider": "local",
            },
            4,
        ),
        (
            "Operating System",
            "Four processes each need 5 ms. What is the average waiting time with a 3 ms Round Robin quantum?",
            {
                "steps": [
                    {"title": "Draw the timeline", "text": "Each process runs for 3 ms, then moves to the back of the queue."},
                    {"title": "Track completion", "text": "P1 finishes at 15, P2 at 18, P3 at 19 and P4 at 20 ms."},
                    {"title": "Compute waiting time", "text": "Waiting = completion - burst: P1 = 10, P2 = 13, P3 = 14, P4 = 15."},
                    {"title": "Average", "text": "(10 + 13 + 14 + 15) / 4 = 13 ms."},
                ],
                "answer": "Average waiting time = 13 ms",
                "explanation": "Round Robin is fair, but the average waiting time depends heavily on the quantum size.",
                "provider": "local",
            },
            4,
        ),
    ]
    for subject, question, solution, days_ago in homework_rows:
        store.put(
            "homework",
            new_id("hw"),
            {
                "user_id": user_id,
                "subject": subject,
                "question": question,
                "solution": dumps(solution),
                "created_at": _at(days_ago, 21, 5),
            },
        )

    # Mock-test history (percent is used by Analytics).
    attempts = [
        ("Mathematics", 82, 5, 6, 1),
        ("Operating System", 75, 3, 4, 6),
        ("Web Development", 90, 5, 5, 5),
        ("Data Structures", 81, 4, 5, 3),
    ]
    for subject, percent, score, total, days_ago in attempts:
        store.put(
            "exam_attempts",
            new_id("exam"),
            {
                "user_id": user_id,
                "subject": subject,
                "score": score,
                "total": total,
                "percent": percent,
                "time_taken": 520 + days_ago * 20,
                "details": dumps({"percent": percent}),
                "created_at": _at(days_ago, 20, 30),
            },
        )

    # Learning progress.
    for module_id, days_ago in [("exam-strategy", 2), ("programming-fundamentals", 5)]:
        store.put(
            "learning_progress",
            f"{user_id}:{module_id}",
            {
                "user_id": user_id,
                "module_id": module_id,
                "completed": True,
                "completed_at": _at(days_ago, 18, 0),
            },
        )
