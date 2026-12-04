"""The EduAI tutor.

It works out of the box with a curated local knowledge base. If an OpenAI or
Gemini API key is configured, the backend automatically upgrades to a live
language model and still falls back gracefully when the network/API fails.
"""

from __future__ import annotations

import ast
import json
import math
import re
from typing import Any

from config import (
    AI_PROVIDER,
    AI_TIMEOUT,
    GEMINI_API_KEY,
    GEMINI_MODEL,
    OPENAI_API_KEY,
    OPENAI_BASE_URL,
    OPENAI_MODEL,
)
from content import EXAM_BANK, TUTOR_TOPICS
from utils import clean_text

SYSTEM_PROMPT = """You are EduAI, a friendly tutor for Pakistani university students.
Explain ideas step by step in clear English (or Urdu when the student asks).
Use short headings, bullet points and a worked example. Keep answers focused and
exam-oriented. Never pretend an answer is certain when you are unsure."""

HOMEWORK_SYSTEM_PROMPT = """You are EduAI's homework assistant for Pakistani students.
Solve the question carefully and return ONLY valid JSON with this exact shape:
{"steps": [{"title": "short step title", "text": "explanation"}], "answer": "final answer", "explanation": "one-sentence check or tip"}
Use 3 to 5 steps. Do not wrap the JSON in markdown fences."""


class ProviderError(RuntimeError):
    pass


class TutorEngine:
    def __init__(self) -> None:
        self.provider = self._resolve_provider()

    # ------------------------------------------------------------------
    # Provider helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _resolve_provider() -> str:
        if AI_PROVIDER in {"openai", "gemini", "local"}:
            return AI_PROVIDER
        if OPENAI_API_KEY:
            return "openai"
        if GEMINI_API_KEY:
            return "gemini"
        return "local"

    def status(self) -> dict:
        return {
            "provider": self.provider,
            "model": OPENAI_MODEL if self.provider == "openai" else (GEMINI_MODEL if self.provider == "gemini" else "EduAI local tutor"),
            "live": self.provider in {"openai", "gemini"},
        }

    def _openai(self, messages: list[dict], max_tokens: int = 1000) -> str:
        import urllib.error
        import urllib.request

        payload = {
            "model": OPENAI_MODEL,
            "messages": messages,
            "temperature": 0.45,
            "max_tokens": max_tokens,
        }
        request = urllib.request.Request(
            f"{OPENAI_BASE_URL}/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=AI_TIMEOUT) as response:
                data = json.loads(response.read().decode("utf-8"))
            content = data["choices"][0]["message"]["content"]
            if not content:
                raise ProviderError("OpenAI returned an empty response")
            return content.strip()
        except (urllib.error.URLError, KeyError, IndexError, json.JSONDecodeError) as exc:
            raise ProviderError(f"OpenAI request failed: {exc}") from exc

    def _gemini(self, messages: list[dict], max_tokens: int = 1000) -> str:
        import urllib.error
        import urllib.request

        contents = []
        system = SYSTEM_PROMPT
        for message in messages:
            role = message.get("role")
            text = message.get("content", "")
            if role == "system":
                system = text
            elif text:
                contents.append({"role": "user" if role == "user" else "model", "parts": [{"text": text}]})
        payload = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.45, "maxOutputTokens": max_tokens},
        }
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        )
        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=AI_TIMEOUT) as response:
                data = json.loads(response.read().decode("utf-8"))
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (urllib.error.URLError, KeyError, IndexError, json.JSONDecodeError) as exc:
            raise ProviderError(f"Gemini request failed: {exc}") from exc

    def _provider_answer(self, messages: list[dict], max_tokens: int = 1000) -> str | None:
        if self.provider == "local":
            return None
        try:
            if self.provider == "openai":
                return self._openai(messages, max_tokens)
            return self._gemini(messages, max_tokens)
        except ProviderError as exc:
            print(f"[EduAI] {exc} - using the local tutor instead.")
            return None

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def answer(self, question: str, language: str = "English", history: list[dict] | None = None) -> dict:
        question = clean_text(question, 3000)
        if not question:
            return {
                "content": "Please type a question and I will explain it step by step.",
                "provider": self.provider,
            }
        use_urdu = language.lower().startswith("urdu") or self._contains_urdu(question)
        local = self._local_answer(question, use_urdu)

        messages = [{"role": "system", "content": SYSTEM_PROMPT + ("\nThe student prefers Urdu." if use_urdu else "")}]
        for item in (history or [])[-10:]:
            role = item.get("role")
            content = clean_text(item.get("content", ""), 2000)
            if role in {"user", "assistant"} and content:
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": question})
        live = self._provider_answer(messages)
        return {
            "content": live or local,
            "provider": self.provider if live else "local",
        }

    def solve_homework(self, subject: str, question: str) -> dict:
        subject = clean_text(subject, 80) or "General"
        question = clean_text(question, 3000)
        if not question:
            raise ValueError("Please type your question.")
        local = self._local_homework(subject, question)
        if self.provider == "local":
            return local

        messages = [
            {"role": "system", "content": HOMEWORK_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Subject: {subject}\nQuestion: {question}\n\nReturn only the JSON object.",
            },
        ]
        live = self._provider_answer(messages, max_tokens=1200)
        if not live:
            return local
        parsed = self._parse_homework_json(live)
        if not parsed:
            # A model sometimes ignores the JSON instruction. Keep the useful
            # text but present it in the same structure as local solutions.
            return {
                "steps": local["steps"],
                "answer": local["answer"],
                "explanation": live[:1200],
                "provider": self.provider,
            }
        parsed["provider"] = self.provider
        return parsed

    # ------------------------------------------------------------------
    # Local knowledge base
    # ------------------------------------------------------------------

    @staticmethod
    def _contains_urdu(text: str) -> bool:
        return bool(re.search(r"[\u0600-\u06FF]", text))

    @staticmethod
    def _best_topic(text: str) -> tuple[dict | None, float]:
        best_topic = None
        best_score = 0.0
        for topic in TUTOR_TOPICS:
            score = 0.0
            for keyword in topic["keywords"]:
                if keyword in text:
                    score += max(1, len(keyword.split())) * 2 + len(keyword) / 12
            if score > best_score:
                best_score = score
                best_topic = topic
        return best_topic, best_score

    def _local_answer(self, question: str, use_urdu: bool) -> str:
        q = self._normalise(question)

        if re.fullmatch(r"(hi|hello|hey|salam|assalam.*|aoa|good (morning|afternoon|evening))[!. ]*", q):
            return (
                "### Assalam-o-Alaikum! 👋\n\nI am **EduAI**, your study partner. Ask me about any topic in your syllabus, for example:\n\n- Explain Binary Search Tree\n- Solve x² - 5x + 6 = 0\n- What is Round Robin scheduling?\n- Give me a study plan for finals\n\nYou can switch to Urdu from the top of the chat."
            )

        # If the question itself contains a solvable equation, show the working.
        equation = self._extract_equation(question)
        if equation:
            solution = self._solve_equation(equation)
            if solution:
                return solution if not use_urdu else self._equation_urdu(solution)

        best_topic, best_score = self._best_topic(q)

        if best_topic and best_score >= 1.5:
            return best_topic["urdu" if use_urdu else "english"]

        if use_urdu:
            return (
                "### آپ کا سوال\n\n"
                f"> {question}\n\n"
                "میں اس کا مکمل جواب دینے کے لیے تیار ہوں، لیکن موضوع کو مزید واضح کرنا مفید ہوگا۔\n\n"
                "**اس طرح پوچھیں:**\n"
                "- موضوع کا نام لکھیں (مثلاً Binary Search Tree یا Round Robin)\n"
                "- یا اپنی مساوات لکھیں (مثلاً x² - 5x + 6 = 0)\n\n"
                "**عام طریقہ:** تعریف → اہم نکات → مثال → امتحانی ٹپ۔"
            )

        return (
            "### Let's break this down\n\n"
            f"> {question}\n\n"
            "I can help you build a strong answer. Start with this framework:\n\n"
            "1. **Define the key idea** in one sentence.\n"
            "2. **Break it into 2–4 parts** and explain each part.\n"
            "3. **Add a worked example** or a small diagram.\n"
            "4. **Finish with an exam tip** that connects it to your syllabus.\n\n"
            "**Try asking:** *Explain Binary Search Tree*, *What is Round Robin scheduling?*, "
            "*Solve x² - 5x + 6 = 0*, or *Give me a study plan for finals*.\n\n"
            "If you share the exact question from your book, I will turn it into a step-by-step answer."
        )

    # ------------------------------------------------------------------
    # Homework solver
    # ------------------------------------------------------------------

    def _local_homework(self, subject: str, question: str) -> dict:
        equation = self._extract_equation(question)
        if equation:
            solved = self._solve_equation(equation)
            if solved:
                return {
                    "steps": self._equation_steps(equation),
                    "answer": self._equation_answer(equation),
                    "explanation": "Substitute the answer back into the original equation to verify it.",
                    "provider": "local",
                }

        arithmetic = self._safe_arithmetic(question)
        if arithmetic is not None:
            return {
                "steps": [
                    {"title": "Identify the expression", "text": arithmetic[0]},
                    {"title": "Follow order of operations", "text": "Apply brackets, powers, multiplication/division, then addition/subtraction."},
                    {"title": "Calculate", "text": f"The expression evaluates to {arithmetic[1]}."},
                ],
                "answer": str(arithmetic[1]),
                "explanation": "Re-check the arithmetic by working backwards from the result.",
                "provider": "local",
            }

        topic, score = self._best_topic(self._normalise(question))
        if topic and score >= 1.5 and isinstance(topic.get("homework"), dict):
            homework = topic["homework"]
            return {
                "steps": homework.get("steps") or [],
                "answer": homework.get("answer") or "See the explanation above.",
                "explanation": homework.get("explanation", ""),
                "provider": "local",
            }

        templates = {
            "Mathematics": [
                ("Identify the given information", "Write down what is known, what is unknown, and the formula that connects them."),
                ("Choose a method", "Look for a standard method: factorise, substitute, differentiate, integrate, or use a probability rule."),
                ("Show each step", "Keep every line mathematically valid and include units where needed."),
                ("Check the answer", "Substitute your result back into the original problem or test it with an estimate."),
            ],
            "Operating System": [
                ("Identify the concept", "Name the OS mechanism involved: process, thread, scheduling, memory, or synchronisation."),
                ("Draw the timeline or table", "For scheduling questions, list arrival time, burst time, waiting time and completion time."),
                ("Apply the algorithm", "Follow the rule exactly (for Round Robin, rotate after the time quantum)."),
                ("State the result with units", "Give average waiting time, turnaround time, or the final state clearly."),
            ],
            "Web": [
                ("Separate structure, style and behaviour", "Use HTML for content, CSS for layout and JavaScript for interaction."),
                ("Write the smallest working example", "Start with a semantic HTML skeleton and add one feature at a time."),
                ("Handle the edge cases", "Validate input, show an error message, and test on a narrow screen."),
                ("Verify in the browser", "Open DevTools, check the console for errors and inspect the network request."),
            ],
            "Theory of Automata": [
                ("List states and alphabet", "Write Q, Σ, q0 and F before drawing anything."),
                ("Build the transition table", "Fill one move for every state-symbol pair for a DFA."),
                ("Draw and trace", "Test the machine on a short accepted string and a short rejected string."),
                ("Explain the language", "Describe the set of strings the machine accepts in one sentence."),
            ],
            "COAL": [
                ("Identify the instruction or component", "Note the registers, operands and addressing mode involved."),
                ("Trace the machine cycle", "Fetch → Decode → Execute → Store."),
                ("Show register values", "Track how each register changes after the instruction."),
                ("State the final result", "Give the resulting register/memory value in hex or decimal."),
            ],
            "Data Structures": [
                ("Identify the data structure", "Decide whether the problem needs an array, list, stack, queue, tree or graph."),
                ("Write the operations", "List the operations and their expected complexity."),
                ("Trace a small example", "Insert or remove 3–4 values and draw the structure after each step."),
                ("State the complexity", "Give the average and worst-case time and space complexity."),
            ],
        }
        steps = templates.get(subject, [
            ("Restate the question", "Write the question in your own words and underline the key command word (define, explain, solve, compare)."),
            ("Recall the core concept", "Write the definition or formula that applies."),
            ("Build the answer", "Use 3–4 points or steps, each with a short explanation."),
            ("Add an example and a check", "Finish with a worked example and one way to verify the answer."),
        ])
        return {
            "steps": [{"title": title, "text": text} for title, text in steps],
            "answer": "Use the steps above to structure a complete answer. If you share the exact numerical values, I can solve them for you.",
            "explanation": f"Subject: {subject}. This framework matches how marks are usually awarded in exams.",
            "provider": "local",
        }

    @staticmethod
    def _parse_homework_json(text: str) -> dict | None:
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", cleaned, re.S)
            if not match:
                return None
            try:
                data = json.loads(match.group(0))
            except json.JSONDecodeError:
                return None
        if not isinstance(data, dict):
            return None
        steps = data.get("steps") or []
        normalised = []
        for step in steps:
            if isinstance(step, dict):
                normalised.append({
                    "title": clean_text(step.get("title", "Step"), 80),
                    "text": clean_text(step.get("text", ""), 1200),
                })
            elif isinstance(step, str):
                normalised.append({"title": "Step", "text": clean_text(step, 1200)})
        if not normalised:
            return None
        return {
            "steps": normalised,
            "answer": clean_text(data.get("answer", ""), 1200) or "See the working above.",
            "explanation": clean_text(data.get("explanation", ""), 1200),
        }

    # ------------------------------------------------------------------
    # Math helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _normalise(text: str) -> str:
        return (
            text.lower()
            .replace("−", "-")
            .replace("–", "-")
            .replace("²", "^2")
            .replace("×", "*")
            .replace("÷", "/")
            .strip()
        )

    @staticmethod
    def _extract_equation(text: str) -> str | None:
        normalised = text.lower()
        replacements = [
            ("squared", "^2"),
            ("cube", "^3"),
            ("equals", "="),
            ("equal to", "="),
            ("minus", "-"),
            ("plus", "+"),
            ("times", "*"),
            ("multiplied by", "*"),
            ("divided by", "/"),
            ("raised to", "^"),
        ]
        for old, new in replacements:
            normalised = normalised.replace(old, new)
        match = re.search(r"([0-9x²^+\-*/=.\s]{5,})", normalised)
        if not match:
            return None
        candidate = match.group(1).strip()
        if "=" not in candidate:
            return None
        if not re.search(r"x", candidate):
            return None
        return candidate

    @staticmethod
    def _parse_side(side: str) -> tuple[float, float, float] | None:
        side = side.replace(" ", "").replace("*", "").replace("²", "^2").lower()
        if not side:
            return None
        if re.search(r"[a-wyz]", side):
            return None
        # Add a leading + so the tokeniser sees every term with a sign.
        if not side.startswith(("+", "-")):
            side = "+" + side
        terms = re.findall(r"[+-][^+-]+", side)
        if not terms:
            return None
        a = b = c = 0.0
        found = False
        for term in terms:
            sign = -1.0 if term.startswith("-") else 1.0
            body = term[1:]
            if not body:
                return None
            if "x^2" in body:
                coeff = body.replace("x^2", "")
                a += sign * (float(coeff) if coeff else 1.0)
                found = True
            elif "x" in body:
                coeff = body.replace("x", "")
                b += sign * (float(coeff) if coeff else 1.0)
                found = True
            else:
                c += sign * float(body)
                found = True
        return (a, b, c) if found else None

    def _coefficients(self, equation: str) -> tuple[float, float, float] | None:
        equation = equation.replace(" ", "").replace("²", "^2")
        if equation.count("=") != 1:
            return None
        left, right = equation.split("=")
        left_coeffs = self._parse_side(left)
        right_coeffs = self._parse_side(right) if right else (0.0, 0.0, 0.0)
        if left_coeffs is None or right_coeffs is None:
            return None
        return (
            left_coeffs[0] - right_coeffs[0],
            left_coeffs[1] - right_coeffs[1],
            left_coeffs[2] - right_coeffs[2],
        )

    @classmethod
    def _standard_form(cls, a: float, b: float, c: float) -> str:
        """Format ax² + bx + c = 0 without ugly `1x² + -5x` output."""
        parts: list[str] = []
        for coeff, suffix in ((a, "x²"), (b, "x"), (c, "")):
            if abs(coeff) < 1e-9:
                continue
            magnitude = abs(coeff)
            digits = "" if suffix and abs(magnitude - 1) < 1e-9 else cls._fmt(magnitude)
            term = f"{digits}{suffix}"
            if not parts:
                parts.append(f"-{term}" if coeff < 0 else term)
            else:
                parts.append(f" {'-' if coeff < 0 else '+'} {term}")
        return "".join(parts) + " = 0"

    @classmethod
    def _discriminant_text(cls, a: float, b: float, c: float, discriminant: float) -> str:
        product = 4 * a * c
        tail = f"+ {cls._fmt(abs(product))}" if product < 0 else f"- {cls._fmt(product)}"
        return (
            f"D = b² - 4ac = ({cls._fmt(b)})² - 4({cls._fmt(a)})({cls._fmt(c)}) "
            f"= {cls._fmt(b * b)} {tail} = {cls._fmt(discriminant)}"
        )

    def _solve_equation(self, equation: str) -> str | None:
        coeffs = self._coefficients(equation)
        if not coeffs:
            return None
        a, b, c = coeffs
        if a == 0 and b == 0:
            return None
        if a == 0:
            root = -c / b
            return (
                "### Linear equation\n\n"
                f"**Equation:** `{equation.strip()}`\n\n"
                f"This is linear because there is no x² term.\n\n"
                f"1. Move the constant: `{self._fmt(b)}x = {self._fmt(-c)}`\n"
                f"2. Divide by {self._fmt(b)}: **x = {self._fmt(root)}**"
            )
        discriminant = b * b - 4 * a * c
        lines = [
            "### Quadratic equation",
            "",
            f"**Equation:** `{equation.strip()}`",
            "",
            f"**Standard form:** `{self._standard_form(a, b, c)}`",
            "",
            f"**Discriminant:** `{self._discriminant_text(a, b, c, discriminant)}`",
            "",
        ]
        if discriminant > 0:
            root_d = math.sqrt(discriminant)
            x1 = (-b + root_d) / (2 * a)
            x2 = (-b - root_d) / (2 * a)
            lines.append(
                f"Because D > 0, there are two distinct real roots.\n\n"
                f"`x = (-b ± √D) / 2a`\n\n"
                f"**x = {self._fmt(x1)} or x = {self._fmt(x2)}**"
            )
        elif discriminant == 0:
            x = -b / (2 * a)
            lines.append(f"Because D = 0, there is one repeated real root:\n\n**x = {self._fmt(x)}**")
        else:
            real = -b / (2 * a)
            imag = math.sqrt(-discriminant) / (2 * a)
            lines.append(
                f"Because D < 0, there are no real roots. The complex roots are:\n\n"
                f"**x = {self._fmt(real)} ± {self._fmt(abs(imag))}i**"
            )
        return "\n".join(lines)

    def _equation_steps(self, equation: str) -> list[dict]:
        coeffs = self._coefficients(equation)
        if not coeffs:
            return []
        a, b, c = coeffs
        if a == 0:
            root = -c / b if b else 0
            return [
                {"title": "Identify the equation type", "text": "There is no x² term, so this is a linear equation."},
                {"title": "Isolate x", "text": f"Move the constant and divide by the coefficient of x: x = {self._fmt(root)}."},
                {"title": "Check", "text": "Substitute the value of x back into the original equation."},
            ]
        discriminant = b * b - 4 * a * c
        steps = [
            {"title": "Write in standard form", "text": f"{self._standard_form(a, b, c)}."},
            {"title": "Find the discriminant", "text": f"{self._discriminant_text(a, b, c, discriminant)}."},
        ]
        if discriminant > 0:
            root_d = math.sqrt(discriminant)
            x1 = (-b + root_d) / (2 * a)
            x2 = (-b - root_d) / (2 * a)
            steps.append({
                "title": "Apply the quadratic formula",
                "text": f"x = (-b ± √D) / 2a = ({self._fmt(-b)} ± {self._fmt(root_d)}) / {self._fmt(2 * a)}.",
            })
            steps.append({"title": "State both roots", "text": f"x = {self._fmt(x1)} or x = {self._fmt(x2)}."})
        elif discriminant == 0:
            root = -b / (2 * a)
            steps.append({
                "title": "Apply the quadratic formula",
                "text": f"Because D = 0, x = -b / 2a = {self._fmt(-b)} / {self._fmt(2 * a)}.",
            })
            steps.append({"title": "State the repeated root", "text": f"x = {self._fmt(root)} (repeated root)."})
        else:
            real = -b / (2 * a)
            imag = math.sqrt(-discriminant) / (2 * a)
            steps.append({
                "title": "Interpret D < 0",
                "text": "The equation has no real roots; the roots are complex conjugates.",
            })
            steps.append({
                "title": "State the complex roots",
                "text": f"x = {self._fmt(real)} ± {self._fmt(abs(imag))}i.",
            })
        return steps

    def _equation_answer(self, equation: str) -> str:
        coeffs = self._coefficients(equation)
        if not coeffs:
            return "See the working above."
        a, b, c = coeffs
        if a == 0:
            return f"x = {self._fmt(-c / b)}" if b else "No unique solution."
        discriminant = b * b - 4 * a * c
        if discriminant > 0:
            root_d = math.sqrt(discriminant)
            return f"x = {self._fmt((-b + root_d) / (2 * a))} or x = {self._fmt((-b - root_d) / (2 * a))}"
        if discriminant == 0:
            return f"x = {self._fmt(-b / (2 * a))} (repeated root)"
        real = -b / (2 * a)
        imag = math.sqrt(-discriminant) / (2 * a)
        return f"x = {self._fmt(real)} ± {self._fmt(abs(imag))}i"

    def _equation_urdu(self, english_solution: str) -> str:
        return (
            "### مساوات کا حل\n\n"
            "ذیل میں مرحلہ وار حل دیا گیا ہے۔\n\n"
            + english_solution.replace("Quadratic equation", "دو درجی مساوات").replace("Linear equation", "یک درجی مساوات")
        )

    @staticmethod
    def _fmt(value: float) -> str:
        if abs(value - round(value)) < 1e-9:
            return str(int(round(value)))
        return f"{value:.4g}"

    @staticmethod
    def _safe_arithmetic(text: str) -> tuple[str, float] | None:
        expression = text.strip().replace("×", "*").replace("÷", "/").replace("^", "**")
        if not re.fullmatch(r"[0-9+\-*/().\s]+", expression):
            return None
        if not re.search(r"[+\-*/]", expression):
            return None
        try:
            tree = ast.parse(expression, mode="eval")
        except SyntaxError:
            return None
        allowed = (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Constant, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.Pow, ast.USub, ast.UAdd, ast.Mod)
        for node in ast.walk(tree):
            if not isinstance(node, allowed):
                return None
        try:
            value = eval(compile(tree, "<calc>", "eval"), {"__builtins__": {}}, {})
        except (ZeroDivisionError, ValueError):
            return None
        if not isinstance(value, (int, float)):
            return None
        return expression, value


def topic_title(question: str) -> str:
    q = question.lower()
    for topic in TUTOR_TOPICS:
        if any(keyword in q for keyword in topic["keywords"]):
            return topic["title"]
    if EXAM_BANK:
        for subject in EXAM_BANK:
            if subject.lower() in q:
                return subject
    text = re.sub(r"\s+", " ", question).strip()
    return (text[:46] + "…") if len(text) > 47 else text
