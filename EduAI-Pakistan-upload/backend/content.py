"""Static learning content: tutor knowledge, exam bank and learning paths."""

from __future__ import annotations

# ---------------------------------------------------------------------------
# AI tutor knowledge base (used when no external AI key is configured)
# ---------------------------------------------------------------------------

TUTOR_TOPICS = [
    {
        "id": "bst",
        "title": "Binary Search Tree",
        "keywords": [
            "binary search tree", "bst", "binary tree", "inorder", "preorder",
            "postorder", "tree traversal",
        ],
        "english": """### Binary Search Tree (BST)

A **Binary Search Tree** is a binary tree with one important ordering rule:

- Every value in the **left subtree** is smaller than the node.
- Every value in the **right subtree** is larger than the node.
- The same rule applies to every subtree.

**Example:** insert `40, 20, 60, 10, 30`

```text
        40
       /  \\
      20   60
     /  \\
    10   30
```

**Why it matters:** search, insert and delete take `O(log n)` time when the tree is balanced, but can degrade to `O(n)` if it becomes a chain.

**Exam tip:** For a BST, an **in-order traversal** always produces sorted output. That is the fastest way to verify a tree in an exam.

**Practice:** Insert `50, 30, 70, 20, 40, 60, 80` into an empty BST, then write the in-order traversal.""",
        "urdu": """### بائنری سرچ ٹری (BST)

**BST** ایک بائنری ٹری ہے جس میں ایک اہم اصول ہوتا ہے:

- ہر نوڈ کی **بائیں طرف** موجود ویلیوز اس سے چھوٹی ہوتی ہیں۔
- ہر نوڈ کی **دائیں طرف** موجود ویلیوز اس سے بڑی ہوتی ہیں۔
- یہی اصول ہر ذیلی درخت پر بھی لاگو ہوتا ہے۔

**مثال:** `40, 20, 60, 10, 30` ڈالیں تو درخت اس طرح بنے گا:

```text
        40
       /  \\
      20   60
     /  \\
    10   30
```

**اہم بات:** متوازن درخت میں سرچ، اِنزرٹ اور ڈیلیٹ `O(log n)` وقت لیتے ہیں۔ اگر درخت ایک لائن بن جائے تو `O(n)` ہو جاتا ہے۔

**امتحانی ٹپ:** BST کا **in-order traversal** ہمیشہ sorted ترتیب دیتا ہے۔

**مشق:** `50, 30, 70, 20, 40, 60, 80` ڈال کر in-order traversal لکھیں۔""",
    },
    {
        "id": "complexity",
        "title": "Time Complexity & Big-O",
        "keywords": [
            "time complexity", "big o", "big-o", "space complexity", "asymptotic",
            "o(n)", "o(log n)", "complexity analysis",
        ],
        "english": """### Time Complexity & Big-O

Big-O describes how an algorithm's work grows as the input size `n` grows. It ignores constants and focuses on the dominant term.

| Complexity | Meaning | Example |
|---|---|---|
| `O(1)` | constant | array index |
| `O(log n)` | halving | binary search |
| `O(n)` | one pass | linear search |
| `O(n log n)` | divide + merge | merge sort |
| `O(n²)` | nested loops | bubble sort |

**How to analyse a loop:**

1. Count how many times the inner statement runs.
2. Drop constants: `3n` becomes `O(n)`.
3. Keep the largest term: `n² + n` becomes `O(n²)`.

**Example:** `for i in range(n): for j in range(n): print(i, j)` runs `n × n` times, so it is `O(n²)`.

**Exam tip:** Binary search is `O(log n)` only because the array is sorted and the search space halves each time.""",
        "urdu": """### ٹائم کمپلیکسیٹی اور Big-O

Big-O بتاتا ہے کہ ان پٹ `n` بڑھنے پر الگورتھم کا کام کتنی تیزی سے بڑھتا ہے۔

| کمپلیکسیٹی | مطلب | مثال |
|---|---|---|
| `O(1)` | مستقل | array index |
| `O(log n)` | آدھا آدھا | binary search |
| `O(n)` | ایک پاس | linear search |
| `O(n log n)` | تقسیم + merge | merge sort |
| `O(n²)` | nested loops | bubble sort |

**طریقہ:** اندرونی اسٹیٹمنٹ کتنی بار چلتی ہے گنیں، constants ہٹا دیں، اور سب سے بڑا term رکھیں۔

**امتحانی ٹپ:** Binary search صرف sorted array پر `O(log n)` ہوتا ہے کیونکہ ہر بار search space آدھی رہ جاتی ہے۔""",
    },
    {
        "id": "os",
        "title": "Operating System & Scheduling",
        "keywords": [
            "operating system", "process", "thread", "deadlock", "scheduling",
            "round robin", "fcfs", "sjf", "mutual exclusion", "semaphore",
            "context switch", "virtual memory", "paging",
        ],
        "english": """### Operating System Essentials

An **operating system (OS)** manages hardware and gives programs a safe, convenient way to use the CPU, memory, files and devices.

**Process vs thread**

- A **process** has its own memory space.
- A **thread** shares memory with other threads in the same process.
- Threads are lighter, but need synchronisation.

**CPU scheduling**

- **FCFS:** first come, first served. Simple, but long jobs can block short ones.
- **SJF:** shortest job first. Gives the minimum average waiting time, but needs burst-time knowledge.
- **Round Robin:** each process gets a fixed **time quantum**, then goes to the back of the queue. Good for interactive systems.

**Deadlock** needs four conditions together: mutual exclusion, hold-and-wait, no preemption, and circular wait. Break any one condition to prevent it.

**Exam tip:** In Round Robin, a very large quantum behaves like FCFS; a very small quantum increases context-switch overhead.""",
        "urdu": """### آپریٹنگ سسٹم کی بنیادی باتیں

**OS** ہارڈ ویئر کو منظم کرتا ہے اور پروگراموں کو CPU، میموری، فائلوں اور ڈیوائسز استعمال کرنے کا محفوظ طریقہ دیتا ہے۔

**Process اور Thread**

- **Process** کی اپنی memory space ہوتی ہے۔
- **Thread** اسی process کے دوسرے threads کے ساتھ memory share کرتا ہے۔
- Threads ہلکے ہوتے ہیں، لیکن synchronization ضروری ہے۔

**CPU Scheduling**

- **FCFS:** پہلے آنے والا پہلے چلے گا۔
- **SJF:** سب سے چھوٹا job پہلے۔ اوسط waiting time کم ہوتا ہے۔
- **Round Robin:** ہر process کو ایک مقررہ **time quantum** ملتا ہے، پھر وہ قطار کے آخر میں چلا جاتا ہے۔

**Deadlock** کی چار شرطیں: mutual exclusion، hold-and-wait، no preemption، circular wait۔

**امتحانی ٹپ:** Round Robin میں بہت بڑا quantum FCFS جیسا اور بہت چھوٹا quantum زیادہ context switches دیتا ہے۔""",
    },
    {
        "id": "automata",
        "title": "Theory of Automata",
        "keywords": [
            "automata", "dfa", "nfa", "finite automaton", "regular expression",
            "regular language", "pda", "turing machine", "transition table",
        ],
        "english": """### Theory of Automata

Automata theory studies abstract machines and the languages they accept.

**DFA (Deterministic Finite Automaton)**

A DFA has 5 parts: states `Q`, input alphabet `Σ`, transition function `δ`, start state `q0`, and accepting states `F`. For every state and symbol there is **exactly one** move.

**NFA (Nondeterministic Finite Automaton)**

An NFA can have multiple moves, or no move, for the same symbol. Every NFA can be converted to an equivalent DFA using **subset construction**.

**Regular languages** are exactly the languages accepted by DFAs/NFAs and described by regular expressions.

**Example:** a DFA that accepts binary strings ending in `01` needs states for "start", "saw 0", and "saw 01".

**Exam tip:** When drawing a DFA, first list all states, then fill a transition table, then draw. This prevents missing transitions.

**Practice:** Build a DFA over `{0,1}` that accepts strings containing an even number of `1`s.""",
        "urdu": """### تھیوری آف آٹومیٹا

آٹومیٹا تھیوری abstract machines اور ان کی قبول کردہ languages کا مطالعہ کرتی ہے۔

**DFA** میں پانچ حصے ہوتے ہیں: states `Q`، alphabet `Σ`، transition function `δ`، start state `q0` اور final states `F`۔ ہر state اور symbol کے لیے صرف ایک move ہوتا ہے۔

**NFA** میں ایک ہی symbol پر کئی moves ہو سکتے ہیں۔ ہر NFA کو subset construction سے DFA میں بدلا جا سکتا ہے۔

**Regular languages** وہ ہیں جو DFA/NFA قبول کرتے ہیں اور regular expressions سے لکھی جا سکتی ہیں۔

**امتحانی ٹپ:** DFA بنانے سے پہلے states کی فہرست بنائیں، transition table بھریں، پھر diagram بنائیں۔

**مشق:** `{0,1}` پر ایسا DFA بنائیں جو `1` کی even تعداد والی strings قبول کرے۔""",
    },
    {
        "id": "db",
        "title": "Database & SQL",
        "keywords": [
            "database", "dbms", "sql", "normalization", "primary key", "foreign key",
            "join", "select query", "acid", "transaction", "er diagram",
        ],
        "english": """### Databases, SQL & Normalisation

A **DBMS** stores data so it can be queried safely and efficiently. A relational database organises data into tables with **primary keys** and **foreign keys**.

**Core SQL**

```sql
SELECT name, marks
FROM students
WHERE marks >= 80
ORDER BY marks DESC;
```

```sql
SELECT s.name, c.title
FROM students s
JOIN courses c ON c.id = s.course_id;
```

**Normalisation**

- **1NF:** atomic values only.
- **2NF:** 1NF + no partial dependency on part of a composite key.
- **3NF:** 2NF + no transitive dependency (non-key → non-key).

**ACID:** Atomicity, Consistency, Isolation, Durability — the guarantees of a reliable transaction.

**Exam tip:** Draw the ER diagram first, then convert entities to tables and relationships to foreign keys. It makes normalisation questions much easier.""",
        "urdu": """### ڈیٹا بیس، SQL اور نارملائزیشن

**DBMS** ڈیٹا کو محفوظ اور مؤثر طریقے سے رکھتا ہے۔ Relational database میں tables، **primary keys** اور **foreign keys** ہوتے ہیں۔

**SQL مثال**

```sql
SELECT name, marks
FROM students
WHERE marks >= 80
ORDER BY marks DESC;
```

**Normalisation**

- **1NF:** صرف atomic values۔
- **2NF:** 1NF + composite key کے کسی حصے پر partial dependency نہ ہو۔
- **3NF:** 2NF + non-key سے non-key dependency نہ ہو۔

**ACID:** Atomicity، Consistency، Isolation، Durability۔

**امتحانی ٹپ:** پہلے ER diagram بنائیں، پھر entities کو tables میں بدلیں اور relationships کو foreign keys بنائیں۔""",
    },
    {
        "id": "oop",
        "title": "Object-Oriented Programming",
        "keywords": [
            "oop", "object oriented", "class", "object", "inheritance",
            "polymorphism", "encapsulation", "abstraction", "constructor",
            "interface", "abstract class",
        ],
        "english": """### Object-Oriented Programming (OOP)

OOP models a program as interacting objects that combine **data** and **behaviour**.

**The four pillars**

1. **Encapsulation:** keep data private and expose controlled methods.
2. **Abstraction:** show only the essential interface, hide the details.
3. **Inheritance:** a child class reuses and extends a parent class.
4. **Polymorphism:** the same method call can behave differently for different classes.

**Example (Python)**

```python
class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof!"

for animal in [Animal(), Dog()]:
    print(animal.speak())   # polymorphism
```

**Overloading vs overriding:** overloading = same name, different parameters; overriding = child replaces a parent method.

**Exam tip:** If a question asks for "reusability", the answer is usually inheritance; if it asks for "hiding implementation", the answer is abstraction/encapsulation.""",
        "urdu": """### آبجیکٹ اورینٹڈ پروگرامنگ (OOP)

OOP میں پروگرام objects سے بنتا ہے جو **data** اور **behaviour** کو ایک ساتھ رکھتے ہیں۔

**چار ستون**

1. **Encapsulation:** data کو private رکھ کر صرف ضروری methods دینا۔
2. **Abstraction:** صرف ضروری interface دکھانا، تفصیل چھپانا۔
3. **Inheritance:** child class parent class کی خصوصیات کو reuse اور extend کرتی ہے۔
4. **Polymorphism:** ایک ہی method مختلف classes میں مختلف کام کر سکتا ہے۔

**مثال (Python)**

```python
class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof!"
```

**Overloading** میں ایک ہی نام کے مختلف parameters ہوتے ہیں، **overriding** میں child parent کا method بدلتی ہے۔

**امتحانی ٹپ:** "reusability" پوچھیں تو inheritance، اور "implementation hiding" پوچھیں تو abstraction/encapsulation۔""",
    },
    {
        "id": "web",
        "title": "Web Development",
        "keywords": [
            "html", "css", "javascript", "web development", "http", "rest api",
            "fetch", "dom", "responsive", "frontend", "backend", "status code",
        ],
        "english": """### Web Development Fundamentals

A web page has three layers:

- **HTML** — structure and meaning.
- **CSS** — layout, colour and responsive design.
- **JavaScript** — behaviour and interactivity.

**HTTP request/response**

A browser sends a request such as `GET /api/chats` and the server replies with a status code:

- `200` OK
- `201` Created
- `400` Bad request
- `401` Unauthorised
- `404` Not found
- `500` Server error

**Fetch example**

```javascript
const response = await fetch("/api/chats", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "New chat" })
});
const data = await response.json();
```

**REST** uses resources and HTTP verbs: `GET` read, `POST` create, `PATCH` update, `DELETE` remove.

**Exam tip:** Know the difference between `==` and `===` in JavaScript: `===` compares value **and** type.""",
        "urdu": """### ویب ڈویلپمنٹ کی بنیادی باتیں

ویب صفحے کی تین تہیں:

- **HTML** — structure اور meaning۔
- **CSS** — layout، colour اور responsive design۔
- **JavaScript** — behaviour اور interactivity۔

**HTTP status codes:** `200` OK، `201` Created، `400` Bad request، `401` Unauthorised، `404` Not found، `500` Server error۔

**Fetch مثال**

```javascript
const response = await fetch("/api/chats", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "New chat" })
});
const data = await response.json();
```

**REST verbs:** `GET` پڑھنا، `POST` بنانا، `PATCH` اپڈیٹ، `DELETE` حذف کرنا۔

**امتحانی ٹپ:** JavaScript میں `===` value اور type دونوں چیک کرتا ہے۔""",
    },
    {
        "id": "ai",
        "title": "AI & Machine Learning",
        "keywords": [
            "artificial intelligence", "machine learning", "neural network",
            "deep learning", "supervised", "unsupervised", "classification",
            "regression", "model training", "overfitting",
        ],
        "english": """### AI & Machine Learning

**Artificial Intelligence** is the broad goal of building systems that perform tasks requiring intelligence. **Machine Learning** is one approach: learn patterns from data instead of writing every rule by hand.

**Main types**

- **Supervised learning:** labelled data (e.g. spam / not spam).
- **Unsupervised learning:** find structure in unlabelled data (e.g. clustering).
- **Reinforcement learning:** learn by reward and penalty.

**Typical workflow**

1. Collect and clean data.
2. Split into training and test sets.
3. Choose a model and train it.
4. Evaluate with accuracy, precision, recall or F1.
5. Tune and deploy.

**Overfitting** means the model memorises training data and performs poorly on new data. Fix it with more data, regularisation, or a simpler model.

**Exam tip:** A neural network is a stack of layers of weighted sums plus activation functions; deep learning simply means many layers.""",
        "urdu": """### مصنوعی ذہانت اور مشین لرننگ

**AI** وہ نظام بنانا ہے جو ذہانت والے کام کر سکے۔ **Machine Learning** ایک طریقہ ہے جس میں قواعد لکھنے کے بجائے ڈیٹا سے patterns سیکھے جاتے ہیں۔

**اقسام**

- **Supervised learning:** labelled data، مثلاً spam یا not spam۔
- **Unsupervised learning:** بغیر labels ڈھانچہ تلاش کرنا، مثلاً clustering۔
- **Reinforcement learning:** reward اور penalty سے سیکھنا۔

**عام مراحل:** data جمع اور صاف کریں، train/test میں تقسیم کریں، model train کریں، evaluate کریں، پھر deploy کریں۔

**Overfitting** تب ہوتا ہے جب model training data یاد کر لے اور نئے data پر خراب کارکردگی دے۔

**امتحانی ٹپ:** Neural network کئی layers کا مجموعہ ہے؛ deep learning کا مطلب بہت سی layers۔""",
    },
    {
        "id": "math-quadratic",
        "title": "Quadratic Equations",
        "keywords": [
            "quadratic", "x squared", "x^2", "discriminant", "roots", "factorise",
            "factorize", "parabola", "equation",
        ],
        "english": """### Quadratic Equations

A quadratic equation has the form:

**ax² + bx + c = 0**, where a ≠ 0.

**Three solving methods**

1. **Factorisation:** find two numbers that multiply to `ac` and add to `b`.
2. **Quadratic formula:**

```text
x = (-b ± √(b² - 4ac)) / 2a
```

3. **Completing the square.**

**Discriminant** `D = b² - 4ac`

- `D > 0` → two real roots
- `D = 0` → one repeated real root
- `D < 0` → no real roots (complex roots)

**Example:** `x² - 5x + 6 = 0`

Numbers that multiply to 6 and add to -5 are -2 and -3:

`(x - 2)(x - 3) = 0` → **x = 2 or x = 3**.

**Exam tip:** Always substitute your roots back into the original equation to verify them.""",
        "urdu": """### دو درجی مساوات

دو درجی مساوات کی شکل **ax² + bx + c = 0** ہوتی ہے، جہاں a ≠ 0۔

**حل کے تین طریقے**

1. **Factorisation:** ایسے دو نمبر تلاش کریں جن کا ضرب `ac` اور جمع `b` ہو۔
2. **Quadratic formula:**

```text
x = (-b ± √(b² - 4ac)) / 2a
```

3. **Completing the square۔**

**Discriminant** `D = b² - 4ac`

- `D > 0` → دو حقیقی roots
- `D = 0` → ایک repeated root
- `D < 0` → کوئی حقیقی root نہیں

**مثال:** `x² - 5x + 6 = 0` میں `-2` اور `-3` منتخب کریں:

`(x - 2)(x - 3) = 0` → **x = 2 یا x = 3**۔

**امتحانی ٹپ:** roots کو اصل مساوات میں ڈال کر ضرور چیک کریں۔""",
    },
    {
        "id": "biology",
        "title": "Cell Biology",
        "keywords": [
            "mitochondria", "mitochondrion", "cell", "atp", "photosynthesis",
            "chloroplast", "respiration", "nucleus", "ribosome", "biology",
        ],
        "english": """### Mitochondria & Cell Energy

**Mitochondria** are membrane-bound organelles often called the "powerhouse of the cell". They produce most of the cell's **ATP** through **aerobic respiration**.

**Key points**

- The inner membrane folds into **cristae**, increasing surface area.
- The matrix contains enzymes for the Krebs cycle.
- ATP is produced mainly by **oxidative phosphorylation**.
- Mitochondria have their own DNA and ribosomes (endosymbiotic theory).

**Equation for aerobic respiration**

```text
C6H12O6 + 6O2 → 6CO2 + 6H2O + ATP
```

**Photosynthesis** is almost the reverse: chloroplasts use light energy to make glucose and release oxygen.

**Exam tip:** If a question asks "why are mitochondria abundant in muscle cells?", answer: muscle cells need a lot of ATP for contraction.""",
        "urdu": """### مائٹوکونڈریا اور خلیے کی توانائی

**مائٹوکونڈریا** کو خلیے کا "پاور ہاؤس" کہا جاتا ہے۔ یہ **aerobic respiration** کے ذریعے خلیے کی زیادہ تر **ATP** بناتے ہیں۔

**اہم نکات**

- Inner membrane **cristae** میں تہہ دار ہوتی ہے، جس سے surface area بڑھتا ہے۔
- Matrix میں Krebs cycle کے enzymes ہوتے ہیں۔
- ATP زیادہ تر **oxidative phosphorylation** سے بنتی ہے۔
- مائٹوکونڈریا کا اپنا DNA اور ribosomes ہوتے ہیں۔

**Aerobic respiration**

```text
C6H12O6 + 6O2 → 6CO2 + 6H2O + ATP
```

**امتحانی ٹپ:** پٹھوں کے خلیوں میں مائٹوکونڈریا زیادہ ہوتے ہیں کیونکہ انہیں contraction کے لیے زیادہ ATP چاہیے۔""",
    },
    {
        "id": "physics",
        "title": "Physics Essentials",
        "keywords": [
            "newton", "force", "motion", "velocity", "acceleration", "ohm",
            "voltage", "current", "resistance", "physics", "friction", "energy",
        ],
        "english": """### Physics Essentials

**Newton's laws**

1. An object stays at rest or in uniform motion unless a net force acts on it.
2. `F = ma` — net force equals mass times acceleration.
3. Every action has an equal and opposite reaction.

**Equations of motion**

```text
v = u + at
s = ut + ½at²
v² = u² + 2as
```

**Ohm's law**

```text
V = IR
```

where `V` is voltage, `I` is current and `R` is resistance.

**Example:** a 12 V battery across a 4 Ω resistor gives `I = V/R = 3 A`.

**Exam tip:** Always write the formula, substitute values with units, then solve. Marks are often given for the formula and units, not just the final number.""",
        "urdu": """### فزکس کی بنیادی باتیں

**نیوٹن کے قوانین**

1. کوئی جسم سکون یا یکساں حرکت میں رہتا ہے جب تک net force نہ لگے۔
2. `F = ma` — net force، mass اور acceleration کا حاصل ضرب ہے۔
3. ہر action کا برابر اور مخالف reaction ہوتا ہے۔

**Equations of motion**

```text
v = u + at
s = ut + ½at²
v² = u² + 2as
```

**Ohm's law:** `V = IR`

**مثال:** 12 V battery اور 4 Ω resistor میں `I = V/R = 3 A`۔

**امتحانی ٹپ:** پہلے formula لکھیں، پھر units کے ساتھ values رکھیں، پھر حل کریں۔""",
    },
    {
        "id": "english",
        "title": "English Writing",
        "keywords": [
            "english", "essay", "paragraph", "thesis", "grammar", "tense",
            "writing", "summary", "precis", "letter",
        ],
        "english": """### English Writing

A strong answer usually follows this structure:

1. **Introduction** — background + a clear thesis statement.
2. **Body paragraphs** — one main idea each, supported by evidence or examples.
3. **Conclusion** — restate the thesis and give a final insight.

**Useful paragraph formula: PEEL**

- **P**oint
- **E**vidence
- **E**xplanation
- **L**ink to the next idea

**Grammar checklist**

- Subject–verb agreement: *The student writes*, not *The student write*.
- Consistent tense.
- Clear pronouns: avoid a vague "it" or "this".
- Use linking words: *however, therefore, moreover, in contrast*.

**Exam tip:** In precis writing, keep the original meaning, remove examples, and use your own words. Do not add your opinion.""",
        "urdu": """### انگریزی تحریر

اچھے جواب کا عام ڈھانچہ:

1. **Introduction** — background اور واضح thesis statement۔
2. **Body paragraphs** — ہر پیراگراف میں ایک main idea اور اس کی مثال۔
3. **Conclusion** — thesis دوبارہ بیان کریں اور حتمی نکتہ دیں۔

**PEEL فارمولا:** Point، Evidence، Explanation، Link۔

**Grammar چیک لسٹ**

- Subject–verb agreement درست ہو۔
- Tense ایک ہی رکھیں۔
- Pronouns واضح ہوں۔
- Linking words استعمال کریں: however، therefore، moreover۔

**امتحانی ٹپ:** Precis میں اصل مطلب رکھیں، مثالیں ہٹا دیں، اور اپنے الفاظ استعمال کریں۔""",
    },
    {
        "id": "study",
        "title": "Exam Preparation & Study Skills",
        "keywords": [
            "study plan", "exam preparation", "exam prep", "memorize", "memorise",
            "revision", "time management", "focus", "procrastination", "mids",
            "finals", "quiz", "past paper",
        ],
        "english": """### A Study System That Works

**1. Active recall beats re-reading.** Close the book and write what you remember, then check.

**2. Spaced repetition.** Revise after 1 day, 3 days, 7 days and 21 days instead of cramming once.

**3. Use past papers.** Solve under timed conditions, then mark yourself honestly.

**4. Build a weekly plan**

| Day | Focus |
|---|---|
| Mon–Tue | New topics |
| Wed–Thu | Practice questions |
| Fri | Weak areas |
| Sat | Full mock test |
| Sun | Light revision + rest |

**5. The 50/10 rule.** Study for 50 minutes, then take a 10-minute break away from the screen.

**Exam tip:** Start with the highest-weight topics first, but never skip sleep before an exam — memory consolidates during sleep.""",
        "urdu": """### مؤثر پڑھائی کا نظام

**1. Active recall:** کتاب بند کر کے یاد کی ہوئی بات لکھیں، پھر چیک کریں۔ یہ صرف پڑھنے سے بہتر ہے۔

**2. Spaced repetition:** 1 دن، 3 دن، 7 دن اور 21 دن بعد دہرائیں۔

**3. Past papers:** وقت مقرر کر کے حل کریں اور ایمانداری سے خود کو نمبر دیں۔

**4. ہفتہ وار منصوبہ**

| دن | کام |
|---|---|
| پیر–منگل | نئے موضوعات |
| بدھ–جمعرات | سوالات کی مشق |
| جمعہ | کمزور حصے |
| ہفتہ | مکمل mock test |
| اتوار | ہلکی دہرائی + آرام |

**5. 50/10 اصول:** 50 منٹ پڑھیں، 10 منٹ اسکرین سے دور وقفہ لیں۔

**امتحانی ٹپ:** امتحان سے پہلے نیند ضرور پوری کریں کیونکہ یادداشت نیند میں مضبوط ہوتی ہے۔""",
    },
    {
        "id": "pak-exams",
        "title": "Pakistani Entry Tests",
        "keywords": [
            "mdcat", "ecat", "nust", "fast", "net", "entry test", "ecat",
            "mdcat", "university admission", "merit",
        ],
        "english": """### Pakistani Entry Tests

**MDCAT** focuses on Biology, Chemistry, Physics and English. Biology usually carries the largest share, so build concepts before memorising details.

**ECAT / NUST NET / FAST** focus on Mathematics, Physics, Chemistry/Computer Science and English. Practice speed: most papers reward both accuracy and time management.

**A practical 6-week plan**

- Week 1–2: concept revision from textbooks.
- Week 3–4: chapter-wise MCQs.
- Week 5: full-length timed papers.
- Week 6: revise mistakes only.

**Exam-day strategy**

1. Read the whole paper once.
2. Answer confident questions first.
3. Never leave an MCQ blank if there is no negative marking.
4. Keep 10 minutes for review.

**Tip:** Maintain an "error notebook" — the same mistakes repeat, and fixing them is the fastest way to improve your score.""",
        "urdu": """### پاکستانی انٹری ٹیسٹ

**MDCAT** میں Biology، Chemistry، Physics اور English آتے ہیں۔ Biology کا حصہ بڑا ہوتا ہے، اس لیے concepts پہلے مضبوط کریں۔

**ECAT / NUST NET / FAST** میں Mathematics، Physics، Chemistry/Computer Science اور English آتے ہیں۔ رفتار اور درستگی دونوں ضروری ہیں۔

**6 ہفتے کا منصوبہ**

- ہفتہ 1–2: کتابوں سے concepts۔
- ہفتہ 3–4: chapter-wise MCQs۔
- ہفتہ 5: مکمل timed papers۔
- ہفتہ 6: صرف غلطیوں کی دہرائی۔

**امتحان کے دن:** پورا پرچہ ایک بار دیکھیں، آسان سوالات پہلے کریں، اور review کے لیے 10 منٹ رکھیں۔

**ٹپ:** "error notebook" بنائیں؛ وہی غلطیاں بار بار آتی ہیں۔""",
    },
    {
        "id": "coal",
        "title": "Computer Organization & Assembly",
        "keywords": [
            "coal", "assembly", "register", "cpu", "instruction", "pipeline",
            "cache", "memory hierarchy", "alu", "machine cycle",
        ],
        "english": """### Computer Organization & Assembly (COAL)

**Computer organization** studies how hardware components work together: CPU, registers, cache, RAM and I/O.

**The machine cycle**

1. **Fetch** an instruction from memory.
2. **Decode** it.
3. **Execute** it.
4. **Store** the result.

**Registers** are tiny, fast storage inside the CPU. Common examples: `AX`, `BX`, `CX`, `DX`, `IP`, `SP`.

**Memory hierarchy (fastest → slowest):** registers → cache → RAM → SSD/HDD.

**Assembly example**

```asm
MOV AX, 5
ADD AX, 3
```

This loads 5 into `AX` and adds 3, leaving 8 in `AX`.

**Exam tip:** Pipeline speed-up is limited by hazards (data, control and structural). More stages do not always mean proportionally more speed.""",
        "urdu": """### کمپیوٹر آرگنائزیشن اور اسمبلی (COAL)

**Computer organization** بتاتی ہے کہ CPU، registers، cache، RAM اور I/O کیسے مل کر کام کرتے ہیں۔

**Machine cycle:** Fetch → Decode → Execute → Store۔

**Registers** CPU کے اندر بہت تیز storage ہیں، جیسے `AX`، `BX`، `CX`، `DX`، `IP`، `SP`۔

**Memory hierarchy:** registers → cache → RAM → SSD/HDD۔

**Assembly مثال**

```asm
MOV AX, 5
ADD AX, 3
```

یہ `AX` میں 5 ڈال کر 3 جمع کرتا ہے، نتیجہ 8۔

**امتحانی ٹپ:** Pipeline کی رفتار hazards (data، control، structural) کی وجہ سے محدود ہوتی ہے۔""",
    },
    {
        "id": "calculus",
        "title": "Calculus",
        "keywords": [
            "derivative", "differentiate", "integral", "integrate", "calculus",
            "limit", "chain rule", "product rule", "dy/dx",
        ],
        "english": """### Calculus Quick Guide

**Derivative** measures the rate of change.

Common rules:

```text
d/dx (x^n) = n·x^(n-1)
d/dx (sin x) = cos x
d/dx (e^x) = e^x
```

**Chain rule:** `d/dx f(g(x)) = f'(g(x)) · g'(x)`

**Product rule:** `(uv)' = u'v + uv'`

**Integral** reverses differentiation:

```text
∫ x^n dx = x^(n+1)/(n+1) + C
```

**Example:** `d/dx (3x² + 2x) = 6x + 2`.

**Exam tip:** For definite integrals, always substitute the upper and lower limits and subtract: `F(b) - F(a)`.""",
        "urdu": """### کیلکولس کا مختصر گائیڈ

**Derivative** تبدیلی کی رفتار بتاتا ہے۔

عام قواعد:

```text
d/dx (x^n) = n·x^(n-1)
d/dx (sin x) = cos x
d/dx (e^x) = e^x
```

**Chain rule:** `d/dx f(g(x)) = f'(g(x)) · g'(x)`

**Product rule:** `(uv)' = u'v + uv'`

**Integral** differentiation کا الٹ ہے:

```text
∫ x^n dx = x^(n+1)/(n+1) + C
```

**مثال:** `d/dx (3x² + 2x) = 6x + 2`۔

**امتحانی ٹپ:** Definite integral میں upper اور lower limits رکھ کر `F(b) - F(a)` کریں۔""",
    },
    {
        "id": "sorting",
        "title": "Sorting Algorithms",
        "keywords": [
            "sorting", "sort", "bubble sort", "insertion sort", "selection sort",
            "merge sort", "quick sort", "quicksort", "merge sort complexity",
        ],
        "english": """### Sorting Algorithms

Sorting arranges data in a defined order, usually ascending or descending. The right algorithm depends on the size of the data, whether it is nearly sorted, and whether stability or extra memory matters.

**The O(n²) algorithms**

- **Bubble sort:** repeatedly compares adjacent items and swaps them. Average and worst case `O(n²)`; best case `O(n)` with a swapped flag. Simple, but slow for large arrays.
- **Insertion sort:** grows a sorted prefix and inserts each new item in the correct place. Worst case `O(n²)`, but very fast on small or nearly sorted data.
- **Selection sort:** finds the minimum of the unsorted part and swaps it into place. Always `O(n²)` and it is not stable.

**The efficient algorithms**

- **Merge sort:** divides the array, sorts each half, then merges them. Always `O(n log n)` and stable, but needs `O(n)` extra space.
- **Quick sort:** partitions around a pivot and recurses. Average `O(n log n)`, worst case `O(n²)` when the pivot is poor. Usually in-place and very fast in practice.

**Example:** insertion sort on `[5, 2, 9, 1]` gives `[5] → [2, 5] → [2, 5, 9] → [1, 2, 5, 9]`.

**Exam tip:** If a question asks which sort to use, name the algorithm, give its time complexity, and state one trade-off (stability or extra memory).""",
        "urdu": """### ترتیب دینے کے الگورتھم (Sorting)

Sorting کا مطلب ڈیٹا کو مقررہ ترتیب میں لگانا ہے، عام طور پر ascending یا descending۔ صحیح الگورتھم کا انتخاب ڈیٹا کے سائز، اس کے پہلے سے تقریباً sorted ہونے، stability اور extra memory پر منحصر ہے۔

**O(n²) والے الگورتھم**

- **Bubble sort:** ملحقہ عناصر کا موازنہ کر کے انہیں swap کرتا ہے۔ اوسط اور worst case `O(n²)`؛ swapped flag کے ساتھ best case `O(n)`۔ سمجھنا آسان، بڑے ڈیٹا کے لیے سست۔
- **Insertion sort:** sorted حصہ بڑھاتا ہے اور ہر نیا عنصر صحیح جگہ پر ڈالتا ہے۔ Worst case `O(n²)` لیکن چھوٹے یا تقریباً sorted ڈیٹا پر بہت تیز۔
- **Selection sort:** unsorted حصے کا minimum ڈھونڈ کر اسے صحیح جگہ swap کرتا ہے۔ ہمیشہ `O(n²)` اور stable نہیں۔

**تیز الگورتھم**

- **Merge sort:** array کو تقسیم کر کے دونوں حصے sort کرتا ہے اور پھر merge کرتا ہے۔ ہمیشہ `O(n log n)` اور stable، لیکن `O(n)` اضافی میموری چاہیے۔
- **Quick sort:** pivot کے گرد partition کر کے recursion کرتا ہے۔ اوسط `O(n log n)`، خراب pivot پر worst case `O(n²)`۔ عموماً in-place اور عملی طور پر بہت تیز۔

**مثال:** `[5, 2, 9, 1]` پر insertion sort: `[5] → [2, 5] → [2, 5, 9] → [1, 2, 5, 9]`۔

**امتحانی ٹپ:** اگر پوچھا جائے کون سا sort استعمال کریں تو الگورتھم کا نام، اس کی time complexity اور ایک trade-off (stability یا extra memory) ضرور لکھیں۔""",
        "homework": {
            "steps": [
                {"title": "Compare the simple O(n²) algorithms", "text": "Bubble sort swaps adjacent items, insertion sort builds a sorted prefix, and selection sort repeatedly picks the minimum. All three are in-place with average time O(n²)."},
                {"title": "Compare the efficient algorithms", "text": "Merge sort divides and merges in O(n log n) but needs O(n) extra space. Quick sort partitions around a pivot with average O(n log n) and worst-case O(n²)."},
                {"title": "Match the algorithm to the situation", "text": "Nearly sorted data: insertion sort. Stable guaranteed O(n log n): merge sort. Fast in-place average case: quick sort."},
                {"title": "Trace a small example", "text": "Insertion sort on [5, 2, 9, 1]: [5] → [2, 5] → [2, 5, 9] → [1, 2, 5, 9]."},
            ],
            "answer": "Bubble, insertion and selection sort average O(n²); merge sort is stable O(n log n) with O(n) extra space; quick sort averages O(n log n) but can degrade to O(n²).",
            "explanation": "State the time complexity and one trade-off for full marks.",
        },
    },
    {
        "id": "speed_velocity",
        "title": "Speed vs Velocity",
        "keywords": [
            "speed", "velocity", "displacement", "distance", "scalar", "vector",
            "average speed", "average velocity",
        ],
        "english": """### Speed vs Velocity

**Speed** is a scalar: it tells you how much distance is covered per unit time. **Velocity** is a vector: it tells you how much displacement changes per unit time, including direction.

- Speed = distance ÷ time; velocity = displacement ÷ time. Both use `m/s` in SI units.
- Speed is always positive or zero; velocity can be negative or zero depending on direction.
- Average speed uses total distance, while average velocity uses net displacement.

**Example:** a car travels 100 m east in 10 s. Its speed is `10 m/s`, and its velocity is `10 m/s east`.

**Exam tip:** If the question gives or asks for a direction, the answer is velocity. If it only asks "how fast", the answer is speed.""",
        "urdu": """### رفتار اور سمت والی رفتار (Speed vs Velocity)

**Speed** ایک scalar مقدار ہے: یہ بتاتی ہے کہ فی وقت کتنا فاصلہ طے ہوا۔ **Velocity** ایک vector مقدار ہے: یہ بتاتی ہے کہ فی وقت displacement میں کتنی تبدیلی ہوئی، سمت کے ساتھ۔

- Speed = distance ÷ time؛ velocity = displacement ÷ time۔ دونوں کا SI unit `m/s` ہے۔
- Speed ہمیشہ مثبت یا صفر ہوتی ہے؛ velocity سمت کے لحاظ سے منفی یا صفر بھی ہو سکتی ہے۔
- Average speed کل distance سے نکالی جاتی ہے، جبکہ average velocity net displacement سے۔

**مثال:** ایک کار 10 سیکنڈ میں 100 m مشرق کی طرف جاتی ہے۔ اس کی speed `10 m/s` اور velocity `10 m/s east` ہے۔

**امتحانی ٹپ:** اگر سوال میں سمت دی گئی یا پوچھی گئی ہو تو جواب velocity ہے۔ اگر صرف "کتنی تیز" پوچھا جائے تو جواب speed ہے۔""",
        "homework": {
            "steps": [
                {"title": "Separate the two definitions", "text": "Speed measures how fast distance is covered. Velocity measures how fast displacement changes, including the direction of motion."},
                {"title": "Compare the quantities", "text": "Speed is a scalar and is always positive or zero. Velocity is a vector, so it can be negative or zero depending on direction."},
                {"title": "Use the formulas", "text": "Speed = distance ÷ time. Velocity = displacement ÷ time. Both are measured in m/s."},
                {"title": "Apply a quick check", "text": "A runner who completes one 400 m lap in 50 s has an average speed of 8 m/s but an average velocity of 0 m/s, because the net displacement is zero."},
            ],
            "answer": "Speed is a scalar (distance ÷ time); velocity is a vector (displacement ÷ time, with direction). A body can have a high speed and zero velocity if it returns to its starting point.",
            "explanation": "If the question names a direction, answer with velocity; if it asks only how fast, answer with speed.",
        },
    },
]


# ---------------------------------------------------------------------------
# Learning paths
# ---------------------------------------------------------------------------

LEARNING_MODULES = [
    {
        "id": "programming-fundamentals",
        "title": "Programming Fundamentals",
        "description": "Build a strong base in variables, control flow, functions and problem solving.",
        "level": "Beginner",
        "hours": 6,
        "icon": "⌘",
        "color": "blue",
        "lessons": [
            "Variables, data types and input/output",
            "Conditions, loops and flowcharts",
            "Functions, parameters and scope",
            "Mini project: console calculator",
        ],
        "skills": ["Python", "Logic building", "Debugging"],
    },
    {
        "id": "data-structures",
        "title": "Data Structures & Algorithms",
        "description": "Master arrays, linked lists, stacks, queues, trees and complexity analysis.",
        "level": "Intermediate",
        "hours": 10,
        "icon": "⌁",
        "color": "purple",
        "lessons": [
            "Arrays and linked lists",
            "Stacks, queues and applications",
            "Trees, BST and traversals",
            "Sorting, searching and Big-O",
        ],
        "skills": ["BST", "Sorting", "Big-O"],
    },
    {
        "id": "operating-systems",
        "title": "Operating Systems",
        "description": "Understand processes, threads, scheduling, memory and deadlocks.",
        "level": "Intermediate",
        "hours": 8,
        "icon": "▤",
        "color": "green",
        "lessons": [
            "Processes, threads and context switching",
            "CPU scheduling algorithms",
            "Deadlock and synchronisation",
            "Paging and virtual memory",
        ],
        "skills": ["Scheduling", "Deadlock", "Memory"],
    },
    {
        "id": "web-development",
        "title": "Web Development",
        "description": "Create responsive interfaces with HTML, CSS and JavaScript, then connect an API.",
        "level": "Beginner",
        "hours": 9,
        "icon": "◇",
        "color": "cyan",
        "lessons": [
            "Semantic HTML and accessible forms",
            "CSS layout, flexbox and grid",
            "JavaScript DOM and events",
            "Fetch, REST APIs and async/await",
        ],
        "skills": ["HTML", "CSS", "JavaScript"],
    },
    {
        "id": "database-systems",
        "title": "Database Systems",
        "description": "Design relational schemas, write SQL and normalise data up to 3NF.",
        "level": "Intermediate",
        "hours": 7,
        "icon": "▥",
        "color": "orange",
        "lessons": [
            "Entities, relationships and ER diagrams",
            "SQL SELECT, JOIN and GROUP BY",
            "Normalisation: 1NF, 2NF, 3NF",
            "Transactions and ACID properties",
        ],
        "skills": ["SQL", "ERD", "Normalisation"],
    },
    {
        "id": "ai-foundations",
        "title": "AI Foundations",
        "description": "Learn how machines learn: data, models, training and evaluation.",
        "level": "Advanced",
        "hours": 12,
        "icon": "✦",
        "color": "pink",
        "lessons": [
            "What is AI and machine learning?",
            "Supervised vs unsupervised learning",
            "Neural networks and layers",
            "Evaluation, overfitting and ethics",
        ],
        "skills": ["ML", "Neural nets", "Evaluation"],
    },
    {
        "id": "exam-strategy",
        "title": "Exam Strategy",
        "description": "Turn knowledge into marks with active recall, past papers and timed practice.",
        "level": "All levels",
        "hours": 4,
        "icon": "◎",
        "color": "red",
        "lessons": [
            "Build a realistic weekly plan",
            "Active recall and spaced repetition",
            "Solve past papers under time pressure",
            "Review mistakes with an error notebook",
        ],
        "skills": ["Planning", "Recall", "Time management"],
    },
]


# ---------------------------------------------------------------------------
# Exam question bank
# ---------------------------------------------------------------------------

EXAM_BANK: dict[str, list[dict]] = {
    "Mathematics": [
        {
            "id": "math-1",
            "question": "What are the roots of x² - 5x + 6 = 0?",
            "options": ["x = 1 or x = 6", "x = 2 or x = 3", "x = -2 or x = -3", "x = 5 or x = 6"],
            "answer": 1,
            "explanation": "Factorise: (x - 2)(x - 3) = 0, so x = 2 or x = 3.",
        },
        {
            "id": "math-2",
            "question": "If f(x) = 3x² + 2x, what is f'(x)?",
            "options": ["6x + 2", "3x + 2", "6x² + 2", "6x"],
            "answer": 0,
            "explanation": "Apply the power rule: d/dx(3x²) = 6x and d/dx(2x) = 2.",
        },
        {
            "id": "math-3",
            "question": "What is the discriminant of x² + 4x + 4 = 0?",
            "options": ["0", "4", "8", "16"],
            "answer": 0,
            "explanation": "D = b² - 4ac = 16 - 4(1)(4) = 0, so there is one repeated root.",
        },
        {
            "id": "math-4",
            "question": "The value of sin 30° + cos 60° is:",
            "options": ["0", "1/2", "1", "√3/2"],
            "answer": 2,
            "explanation": "sin 30° = 1/2 and cos 60° = 1/2, so the sum is 1.",
        },
        {
            "id": "math-5",
            "question": "If a = 3 and d = 2 in an arithmetic sequence, what is the 5th term?",
            "options": ["9", "10", "11", "13"],
            "answer": 2,
            "explanation": "aₙ = a + (n - 1)d = 3 + 4(2) = 11.",
        },
        {
            "id": "math-6",
            "question": "What is the probability of getting heads exactly once in two fair coin tosses?",
            "options": ["1/4", "1/2", "3/4", "1"],
            "answer": 1,
            "explanation": "Favourable outcomes are HT and TH: 2 out of 4, so 1/2.",
        },
    ],
    "Operating System": [
        {
            "id": "os-1",
            "question": "Which scheduling algorithm gives each process a fixed time quantum?",
            "options": ["FCFS", "SJF", "Round Robin", "Priority"],
            "answer": 2,
            "explanation": "Round Robin rotates processes after a fixed time quantum.",
        },
        {
            "id": "os-2",
            "question": "Which of the following is NOT a necessary condition for deadlock?",
            "options": ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"],
            "answer": 2,
            "explanation": "Deadlock needs 'no preemption'; preemption actually helps prevent deadlock.",
        },
        {
            "id": "os-3",
            "question": "A thread differs from a process because a thread:",
            "options": ["Has its own memory space", "Shares memory with other threads", "Cannot be scheduled", "Always runs faster"],
            "answer": 1,
            "explanation": "Threads in the same process share code, data and resources.",
        },
        {
            "id": "os-4",
            "question": "Which memory is fastest?",
            "options": ["RAM", "Cache", "SSD", "Hard disk"],
            "answer": 1,
            "explanation": "Registers are fastest, followed by cache, then RAM and storage.",
        },
        {
            "id": "os-5",
            "question": "What is thrashing?",
            "options": ["Too many context switches", "Excessive paging that slows the system", "A CPU scheduling policy", "A type of deadlock"],
            "answer": 1,
            "explanation": "Thrashing happens when the system spends more time paging than executing.",
        },
    ],
    "Web Development": [
        {
            "id": "web-1",
            "question": "Which HTTP method is normally used to update part of a resource?",
            "options": ["GET", "POST", "PATCH", "DELETE"],
            "answer": 2,
            "explanation": "PATCH applies a partial update to an existing resource.",
        },
        {
            "id": "web-2",
            "question": "Which CSS property creates a flexible one-dimensional layout?",
            "options": ["display: grid", "display: flex", "position: fixed", "float: left"],
            "answer": 1,
            "explanation": "Flexbox is designed for one-dimensional layout; grid is two-dimensional.",
        },
        {
            "id": "web-3",
            "question": "What does HTTP status code 401 mean?",
            "options": ["Not found", "Unauthorised", "Server error", "Created"],
            "answer": 1,
            "explanation": "401 means the request lacks valid authentication credentials.",
        },
        {
            "id": "web-4",
            "question": "In JavaScript, which operator compares value and type?",
            "options": ["==", "===", "=", "!="],
            "answer": 1,
            "explanation": "=== is the strict equality operator and does not coerce types.",
        },
        {
            "id": "web-5",
            "question": "Which HTML element is best for the main navigation of a page?",
            "options": ["<div>", "<nav>", "<span>", "<section>"],
            "answer": 1,
            "explanation": "<nav> is the semantic element for navigation links.",
        },
    ],
    "Theory of Automata": [
        {
            "id": "auto-1",
            "question": "How many moves does a DFA have for each state-symbol pair?",
            "options": ["Exactly one", "Zero or more", "Exactly two", "Any number"],
            "answer": 0,
            "explanation": "A DFA is deterministic: exactly one transition per state and input symbol.",
        },
        {
            "id": "auto-2",
            "question": "Which technique converts an NFA to an equivalent DFA?",
            "options": ["Karnaugh map", "Subset construction", "Quicksort", "Normalisation"],
            "answer": 1,
            "explanation": "Subset construction tracks sets of NFA states as DFA states.",
        },
        {
            "id": "auto-3",
            "question": "Regular expressions describe which class of languages?",
            "options": ["Context-free languages", "Regular languages", "Recursive languages", "All languages"],
            "answer": 1,
            "explanation": "Regular expressions, DFAs and NFAs all describe regular languages.",
        },
        {
            "id": "auto-4",
            "question": "A Turing machine is more powerful than a pushdown automaton because it has:",
            "options": ["More states", "An unbounded tape", "A larger alphabet", "Faster transitions"],
            "answer": 1,
            "explanation": "The unbounded tape lets a Turing machine recognise recursively enumerable languages.",
        },
        {
            "id": "auto-5",
            "question": "A language is regular if and only if it is accepted by:",
            "options": ["A DFA", "A PDA", "A Turing machine", "A compiler"],
            "answer": 0,
            "explanation": "Kleene's theorem links regular languages, regular expressions and finite automata.",
        },
    ],
    "COAL": [
        {
            "id": "coal-1",
            "question": "Which register typically holds the address of the next instruction?",
            "options": ["Accumulator", "Instruction Pointer (IP)", "Stack Pointer (SP)", "Base Register"],
            "answer": 1,
            "explanation": "The instruction pointer (also called program counter) holds the next instruction address.",
        },
        {
            "id": "coal-2",
            "question": "What is the correct order of the machine cycle?",
            "options": ["Decode → Fetch → Execute → Store", "Fetch → Decode → Execute → Store", "Execute → Fetch → Decode → Store", "Fetch → Execute → Decode → Store"],
            "answer": 1,
            "explanation": "The CPU fetches, decodes, executes and then stores the result.",
        },
        {
            "id": "coal-3",
            "question": "Which memory is closest to the CPU?",
            "options": ["RAM", "Cache", "Hard disk", "Optical drive"],
            "answer": 1,
            "explanation": "Cache sits between the CPU and RAM to reduce memory latency.",
        },
        {
            "id": "coal-4",
            "question": "What does the assembly instruction MOV AX, 5 do?",
            "options": ["Adds 5 to AX", "Copies 5 into AX", "Moves AX to memory", "Compares AX with 5"],
            "answer": 1,
            "explanation": "MOV copies the source operand into the destination register.",
        },
        {
            "id": "coal-5",
            "question": "A data hazard in a pipeline occurs when:",
            "options": ["An instruction depends on the result of a previous instruction", "The branch target is unknown", "Two instructions need the same hardware", "The clock speed changes"],
            "answer": 0,
            "explanation": "Data hazards arise from dependencies between instructions.",
        },
    ],
    "Data Structures": [
        {
            "id": "ds-1",
            "question": "Which traversal of a BST gives sorted output?",
            "options": ["Pre-order", "In-order", "Post-order", "Level-order"],
            "answer": 1,
            "explanation": "In-order traversal visits left subtree, node, then right subtree, producing sorted values.",
        },
        {
            "id": "ds-2",
            "question": "Which data structure uses LIFO order?",
            "options": ["Queue", "Stack", "Linked list", "Graph"],
            "answer": 1,
            "explanation": "A stack is Last-In-First-Out.",
        },
        {
            "id": "ds-3",
            "question": "What is the average time complexity of binary search?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            "answer": 1,
            "explanation": "Binary search halves the search space each step.",
        },
        {
            "id": "ds-4",
            "question": "Which sorting algorithm has the best average-case time complexity?",
            "options": ["Bubble sort", "Selection sort", "Merge sort", "Insertion sort"],
            "answer": 2,
            "explanation": "Merge sort runs in O(n log n) on average and in the worst case.",
        },
        {
            "id": "ds-5",
            "question": "A queue follows which order?",
            "options": ["LIFO", "FIFO", "Random", "Priority only"],
            "answer": 1,
            "explanation": "A queue is First-In-First-Out.",
        },
    ],
}


def exam_subjects() -> list[dict]:
    return [
        {
            "name": name,
            "count": len(questions),
            "icon": {
                "Mathematics": "∑",
                "Operating System": "▤",
                "Web Development": "◇",
                "Theory of Automata": "⚙",
                "COAL": "▥",
                "Data Structures": "⌁",
            }.get(name, "✦"),
        }
        for name, questions in EXAM_BANK.items()
    ]


def find_exam_question(question_id: str) -> dict | None:
    for questions in EXAM_BANK.values():
        for question in questions:
            if question["id"] == question_id:
                return question
    return None
