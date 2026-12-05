/* Static demo fallback for GitHub Pages (no Python backend).
   Stores demo state in localStorage. Payload shapes match the Python backend. */
(function () {
  const KEY = "eduai_demo_v2";
  const now = () => new Date().toISOString();
  const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 10);
  const today = () => new Date().toISOString().slice(0, 10);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const LIMIT = 10;

  const DEMO_USER = {
    id: "u_demo",
    name: "Saja Ullah",
    email: "demo@eduai.pk",
    university: "NUST",
    degree: "BS Computer Science",
    semester: "5th Semester",
    preparing_for: "BSCS",
    plan: "Free",
    streak: 7,
    questions_asked: 14,
    sessions_used: 6,
    study_sessions: 12,
    exams_taken: 2,
    total_score: 150,
    created_at: "2026-01-10T10:00:00Z",
    last_active: now(),
  };

  const MODULES = [
    { id:"programming-fundamentals", title:"Programming Fundamentals", description:"Build a strong base in variables, control flow, functions and problem solving.", level:"Beginner", hours:6, icon:"⌘", color:"blue", lessons:["Variables, data types and input/output","Conditions, loops and flowcharts","Functions, parameters and scope","Mini project: console calculator"], skills:["Python","Logic building","Debugging"] },
    { id:"data-structures", title:"Data Structures & Algorithms", description:"Master arrays, linked lists, stacks, queues, trees and complexity analysis.", level:"Intermediate", hours:10, icon:"⌁", color:"purple", lessons:["Arrays and linked lists","Stacks, queues and applications","Trees, BST and traversals","Sorting, searching and Big-O"], skills:["BST","Sorting","Big-O"] },
    { id:"operating-systems", title:"Operating Systems", description:"Understand processes, threads, scheduling, memory and deadlocks.", level:"Intermediate", hours:8, icon:"▤", color:"green", lessons:["Processes, threads and context switching","CPU scheduling algorithms","Deadlock and synchronisation","Paging and virtual memory"], skills:["Scheduling","Deadlock","Memory"] },
    { id:"web-development", title:"Web Development", description:"Create responsive interfaces with HTML, CSS and JavaScript, then connect an API.", level:"Beginner", hours:9, icon:"◇", color:"cyan", lessons:["Semantic HTML and accessible forms","CSS layout, flexbox and grid","JavaScript DOM and events","Fetch, REST APIs and async/await"], skills:["HTML","CSS","JavaScript"] },
    { id:"database-systems", title:"Database Systems", description:"Design relational schemas, write SQL and normalise data up to 3NF.", level:"Intermediate", hours:7, icon:"▥", color:"orange", lessons:["Entities, relationships and ER diagrams","SQL SELECT, JOIN and GROUP BY","Normalisation: 1NF, 2NF, 3NF","Transactions and ACID properties"], skills:["SQL","ERD","Normalisation"] },
    { id:"ai-foundations", title:"AI Foundations", description:"Learn how machines learn: data, models, training and evaluation.", level:"Advanced", hours:12, icon:"✦", color:"pink", lessons:["What is AI and machine learning?","Supervised vs unsupervised learning","Neural networks and layers","Evaluation, overfitting and ethics"], skills:["ML","Neural nets","Evaluation"] },
    { id:"exam-strategy", title:"Exam Strategy", description:"Turn knowledge into marks with active recall, past papers and timed practice.", level:"All levels", hours:4, icon:"◎", color:"red", lessons:["Build a realistic weekly plan","Active recall and spaced repetition","Solve past papers under time pressure","Review mistakes with an error notebook"], skills:["Planning","Recall","Time management"] },
  ];

  const EXAM_BANK = {
    Physics: [
      { id:"p1", question:"Unit of force is:", options:["Joule","Newton","Watt","Pascal"], answer:1, explanation:"Force is measured in Newtons (N)." },
      { id:"p2", question:"F = ma is Newton's:", options:["First law","Second law","Third law","Law of gravitation"], answer:1, explanation:"Second law relates force, mass, acceleration." },
      { id:"p3", question:"Speed is a:", options:["Vector","Scalar","Tensor","None"], answer:1, explanation:"Speed has magnitude only." },
      { id:"p4", question:"Acceleration due to gravity on Earth is about:", options:["9.8 m/s²","8.9 m/s²","10.8 m/s²","9.8 m/s"], answer:0, explanation:"Standard value is 9.8 m/s²." },
      { id:"p5", question:"A body at rest stays at rest unless acted on by a force. This is:", options:["Inertia","Momentum","Energy","Power"], answer:0, explanation:"Newton's first law describes inertia." }
    ],
    Mathematics: [
      { id:"m1", question:"Derivative of x^2 is:", options:["x","2x","x^3","2"], answer:1, explanation:"d/dx x^2 = 2x." },
      { id:"m2", question:"Value of pi (approx) is:", options:["2.14","3.14","4.13","3.41"], answer:1, explanation:"Pi is approximately 3.14159." },
      { id:"m3", question:"If x^2 - 5x + 6 = 0, roots are:", options:["1 and 6","2 and 3","-2 and -3","5 and 6"], answer:1, explanation:"(x-2)(x-3)=0 gives 2 and 3." },
      { id:"m4", question:"The slope of a horizontal line is:", options:["1","-1","0","Undefined"], answer:2, explanation:"Horizontal line has zero rise." },
      { id:"m5", question:"2^5 equals:", options:["10","16","32","64"], answer:2, explanation:"2*2*2*2*2 = 32." }
    ],
    "Computer Science": [
      { id:"c1", question:"Which data structure uses FIFO?", options:["Stack","Queue","Tree","Graph"], answer:1, explanation:"Queue is First In First Out." },
      { id:"c2", question:"Which sorting is O(n log n) on average?", options:["Bubble sort","Merge sort","Selection sort","Insertion sort"], answer:1, explanation:"Merge sort is O(n log n)." },
      { id:"c3", question:"SQL stands for:", options:["Structured Query Language","Simple Query Language","Sequential Query Language","Stylish Query Language"], answer:0, explanation:"SQL = Structured Query Language." },
      { id:"c4", question:"A stack uses:", options:["FIFO","LIFO","Random","Sorted"], answer:1, explanation:"Stack is Last In First Out." },
      { id:"c5", question:"Binary search needs:", options:["Sorted data","Random data","Linked list only","None"], answer:0, explanation:"Binary search works on sorted data." }
    ]
  };

  function activity(title, type, detail, date) {
    return { id: uid("a"), type, title, detail: detail || "", created_at: date || now(), date: (date || now()).slice(0, 10) };
  }

  function seed() {
    const d = today();
    const s = {
      user: null,
      users: [Object.assign({}, DEMO_USER, { password: "demo12345" })],
      chats: [
        { id:"c1", title:"Data Structures basics", subject:"Computer Science", topic:"Data Structures", language:"English", created_at:"2026-04-01T09:00:00Z", updated_at:"2026-04-01T09:10:00Z", preview:"A data structure is a way to organize data so a computer can use it efficiently.", message_count:2, messages:[
          {id:"m1",role:"user",content:"Explain data structures in simple words.",created_at:"2026-04-01T09:00:00Z"},
          {id:"m2",role:"assistant",subject:"Computer Science",topic:"Data Structures",content:"A data structure is a way to organize data so a computer can use it efficiently.\n\n- Array: stores items in a fixed order.\n- Stack: last in, first out (like plates).\n- Queue: first in, first out (like a line).\n- Tree: hierarchical data (like folders).\n- Graph: connected nodes (like roads).\n\nTip: choose the structure based on what operations you need most (search, insert, delete).",created_at:"2026-04-01T09:00:10Z"}
        ]},
        { id:"c2", title:"Newton's Laws", subject:"Physics", topic:"Newton's Laws", language:"English", created_at:"2026-04-02T08:00:00Z", updated_at:"2026-04-02T08:05:00Z", preview:"Newton's three laws of motion: inertia, F = ma and action-reaction.", message_count:2, messages:[
          {id:"m3",role:"user",content:"What are Newton's laws?",created_at:"2026-04-02T08:00:00Z"},
          {id:"m4",role:"assistant",subject:"Physics",topic:"Newton's Laws",content:"Newton's three laws of motion:\n\n1. First law (Inertia): An object stays at rest or moves at constant speed unless a net force acts on it.\n2. Second law: F = ma.\n3. Third law: Every action has an equal and opposite reaction.",created_at:"2026-04-02T08:00:10Z"}
        ]}
      ],
      homework: [
        { id:"h1", subject:"Mathematics", question:"Solve: x^2 - 5x + 6 = 0", image:null, created_at:"2026-04-03T10:00:00Z", solution:{ steps:[{title:"Factorise",text:"Find two numbers that multiply to 6 and add to -5: -2 and -3."},{title:"Split",text:"(x - 2)(x - 3) = 0"},{title:"Solve",text:"x - 2 = 0 gives x = 2; x - 3 = 0 gives x = 3."}], answer:"x = 2 or x = 3", explanation:"Always check both roots by substituting back." } },
        { id:"h2", subject:"Physics", question:"A car goes 100m in 5s. Find speed.", image:null, created_at:"2026-04-03T11:00:00Z", solution:{ steps:[{title:"Given",text:"distance = 100 m, time = 5 s"},{title:"Formula",text:"speed = distance / time"},{title:"Calculate",text:"speed = 100 / 5 = 20 m/s"}], answer:"20 m/s", explanation:"Speed is distance over time; velocity also needs direction." } }
      ],
      tasks: [
        { id:"t1", title:"Review DSA notes", subject:"Computer Science", due_date:d, priority:"high", completed:false, created_at:now() },
        { id:"t2", title:"Physics numericals ch.3", subject:"Physics", due_date:d, priority:"medium", completed:true, created_at:now() },
        { id:"t3", title:"Calculus practice set", subject:"Mathematics", due_date:d, priority:"medium", completed:false, created_at:now() },
        { id:"t4", title:"Read SQL joins", subject:"Computer Science", due_date:d, priority:"low", completed:false, created_at:now() }
      ],
      modulesDone: ["programming-fundamentals"],
      examResults: [
        { id:"e1", subject:"Physics", score:8, total:10, percent:80, time_taken:420, created_at:"2026-04-01T10:00:00Z" },
        { id:"e2", subject:"Mathematics", score:7, total:10, percent:70, time_taken:480, created_at:"2026-04-02T10:00:00Z" }
      ],
      activity: [
        activity("Asked about Data Structures", "chat", "Explained arrays, stacks and queues.", now()),
        activity("Solved a quadratic equation", "homework", "x^2 - 5x + 6 = 0", now()),
        activity("Completed Programming Fundamentals", "learning", "Marked a module complete.", now()),
        activity("Physics mock test: 80%", "exam", "Scored 8 of 10.", now()),
        activity("Created an account", "account", "Welcome to EduAI Pakistan.", "2026-01-10T10:00:00Z")
      ]
    };
    save(s); return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.user && s.user.email === "demo@eduai.pk") s.user.name = "Saja Ullah";
        if (Array.isArray(s.users)) s.users.forEach(u => { if (u.email === "demo@eduai.pk") u.name = "Saja Ullah"; });
        return s;
      }
    } catch (_) {}
    return seed();
  }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function db() { return load(); }
  function commit(s) { save(s); return s; }
  function requireUser(s) {
    if (!s.user) { const e = new Error("Please sign in to continue."); e.status = 401; e.code = "unauthorized"; throw e; }
    return s.users.find(u => u.id === s.user.id) || s.user;
  }

  function publicUser(u) {
    const questions = Number(u.questions_asked || 0);
    const used = Number(u.sessions_used || 0);
    const exams = Number(u.exams_taken || 0);
    const total = Number(u.total_score || 0);
    const parts = (u.name || "Student").trim().split(/\s+/).filter(Boolean);
    const initials = parts.length ? (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase() : "S";
    return {
      id:u.id, name:u.name || "Student", email:u.email || "", initials,
      preparing_for:u.preparing_for || "BSCS", preparing_for_label:"BS Computer Science",
      plan:u.plan || "Free", streak:Number(u.streak || 0), questions_asked:questions,
      sessions_used:used, study_sessions:Number(u.study_sessions || 0), exams_taken:exams,
      total_score:total, avg_score:exams ? Math.round(total / exams * 10) / 10 : 0,
      sessions_limit:LIMIT, sessions_left:Math.max(0, LIMIT - used),
      created_at:u.created_at, last_active:u.last_active,
    };
  }

  function weekly(s) {
    const labels = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(); dt.setDate(dt.getDate() - i);
      const key = dt.toISOString().slice(0, 10);
      const count = s.activity.filter(a => (a.date || (a.created_at || "").slice(0,10)) === key).length;
      days.push({ date:key, label:labels[dt.getDay()], short:labels[dt.getDay()][0], count, today:i === 0 });
    }
    return days;
  }

  function learningSummary(s) {
    const modules = MODULES.map(m => ({ ...clone(m), completed:s.modulesDone.includes(m.id), progress:s.modulesDone.includes(m.id) ? 100 : 0 }));
    const completed = modules.filter(m => m.completed).length;
    return { modules, completed, total:modules.length, percent:modules.length ? Math.round(completed / modules.length * 100) : 0 };
  }

  function chatSummaries(s, limit = 20) {
    return s.chats.slice(0, limit).map(c => ({
      id:c.id, title:c.title, subject:c.subject, topic:c.topic, language:c.language || "English",
      created_at:c.created_at, updated_at:c.updated_at,
      message_count:c.messages.length,
      preview:(c.messages[c.messages.length - 1]?.content || "").replace(/[#*`>_]/g, "").replace(/\s+/g, " ").slice(0, 110),
    }));
  }

  function dashboardPayload(s) {
    const u = requireUser(s);
    const info = publicUser(u);
    return {
      user:info,
      stats:{ streak:info.streak, avg_score:info.avg_score, questions_asked:info.questions_asked, sessions_left:info.sessions_left, sessions_limit:info.sessions_limit, study_sessions:info.study_sessions },
      tasks:s.tasks.filter(t => t.due_date === today()),
      weekly:weekly(s),
      learning:learningSummary(s),
      recent_chats:chatSummaries(s, 4),
    };
  }

  function analyticsPayload(s) {
    const u = requireUser(s);
    const info = publicUser(u);
    const bySubject = {};
    s.examResults.forEach(r => {
      const b = bySubject[r.subject] || (bySubject[r.subject] = { subject:r.subject, total:0, count:0, best:0 });
      b.total += Number(r.percent || 0); b.count++; b.best = Math.max(b.best, Number(r.percent || 0));
    });
    const subjects = Object.values(bySubject).map(b => ({ subject:b.subject, average:Math.round(b.total / b.count * 10) / 10, best:b.best, attempts:b.count })).sort((a,b) => b.average - a.average);
    const learning = learningSummary(s);
    const minutes = Math.round(s.examResults.reduce((sum,r) => sum + Number(r.time_taken || 0), 0) / 60) + info.questions_asked * 2;
    return {
      user:info,
      stats:{ streak:info.streak, avg_score:info.avg_score, questions_asked:info.questions_asked, study_sessions:info.study_sessions, exams_taken:info.exams_taken, study_minutes:minutes },
      weekly:weekly(s), subjects,
      activity:s.activity.slice(0, 10).map(a => ({ ...a, created_at:a.created_at })),
      learning:{ completed:learning.completed, total:learning.total, percent:learning.percent },
    };
  }

  function makeReply(text) {
    const t = (text || "").toLowerCase();
    if (/speed|velocity/.test(t)) return "Speed is how fast something moves (scalar). Velocity is speed with direction (vector).\n\nExample: 60 km/h is speed. 60 km/h north is velocity.\n\nFormula: speed = distance/time. Average velocity = displacement/time.";
    if (/sorting|bubble|merge|quick/.test(t)) return "Sorting algorithms arrange data in order.\n\n- Bubble sort: repeatedly swaps adjacent items. Simple, O(n^2).\n- Selection sort: selects minimum each pass. O(n^2).\n- Insertion sort: builds sorted list one item at a time.\n- Merge sort: divide and conquer, stable. O(n log n).\n- Quick sort: partition around pivot. Average O(n log n).\n\nFor large data, prefer merge/quick sort.";
    if (/data structure|stack|queue|array|tree|graph/.test(t)) return "A data structure organizes data for efficient use.\n\n- Array: indexed items, fast access by index.\n- Stack: LIFO.\n- Queue: FIFO.\n- Linked list: nodes connected by pointers.\n- Tree: hierarchical.\n- Graph: networks of nodes.\n\nChoose based on needed operations.";
    if (/newton/.test(t)) return "Newton's Laws:\n1. Inertia: object keeps its state unless net force acts.\n2. F = ma.\n3. Action-reaction: equal and opposite forces.\n\nExample: a rocket pushes gas down, gas pushes rocket up.";
    if (/quadratic|x\^2|x2/.test(t)) return "To solve a quadratic ax^2 + bx + c = 0:\n1. Try factoring.\n2. Or use quadratic formula: x = (-b ± √(b^2-4ac)) / (2a).\n\nExample: x^2 - 5x + 6 = 0 => (x-2)(x-3)=0 => x = 2 or x = 3.";
    if (/photosynthesis/.test(t)) return "Photosynthesis is how plants make food using sunlight.\n\nEquation: 6CO2 + 6H2O + light -> C6H12O6 + 6O2\n\nIt happens in chloroplasts. Light reactions make energy; Calvin cycle makes glucose.";
    return "Good question. Here's a clear way to think about it:\n\n1. Identify the key concept and definition.\n2. Break it into small parts.\n3. Use an example to test your understanding.\n\nIf you share your subject or the exact problem, I can give a more specific step-by-step explanation.";
  }

  function solveHomework(question, subject) {
    const q = (question || "").trim();
    const lower = q.toLowerCase();
    if (lower.replace(/\s+/g, "").includes("x^2-5x+6=0")) return { steps:[{title:"Factorise",text:"Find two numbers that multiply to 6 and add to -5: -2 and -3."},{title:"Split",text:"(x - 2)(x - 3) = 0"},{title:"Solve",text:"x - 2 = 0 => x = 2; x - 3 = 0 => x = 3."}], answer:"x = 2 or x = 3", explanation:"Check both roots by substituting back." };
    if (/speed|velocity/.test(lower) && /100/.test(lower)) return { steps:[{title:"Given",text:"distance = 100 m, time = 5 s"},{title:"Formula",text:"speed = distance / time"},{title:"Calculate",text:"speed = 100 / 5 = 20 m/s"}], answer:"20 m/s", explanation:"Speed is distance over time; velocity also needs direction." };
    if (/speed|velocity/.test(lower)) return { steps:[{title:"Definition",text:"Speed = distance/time (scalar). Velocity = displacement/time (vector)."},{title:"Next",text:"Share the numbers and I will solve it step by step."}], answer:"Speed has magnitude only; velocity has direction.", explanation:"Use m/s or km/h with a direction for velocity." };
    return { steps:[{title:"Understand",text:"Identify what is given and what is asked."},{title:"Formula",text:"Write the relevant rule or formula."},{title:"Substitute",text:"Put the values in and simplify."},{title:"Check",text:"Verify the result makes sense."}], answer:"Worked step by step above.", explanation:`Static demo mode — connect the Python backend for full AI answers. Subject: ${subject || "General"}` };
  }

  async function handle(method, path, body) {
    const s = db();
    const m = method.toUpperCase();
    if (m === "GET" && path === "/api/health") return { status:"ok", app:"EduAI Pakistan", version:"1.0.0-demo", storage:"demo-local", ai:{provider:"local",model:"Demo tutor",live:false} };
    if (m === "GET" && path === "/api/auth/session") return { authenticated:!!s.user, user:s.user ? publicUser(s.user) : null };
    if (m === "GET" && path === "/api/auth/me") return { user:publicUser(requireUser(s)) };
    if (m === "POST" && path === "/api/auth/login") {
      const email = (body.email || "").toLowerCase().trim();
      const u = s.users.find(x => x.email.toLowerCase() === email && x.password === (body.password || ""));
      if (!u) { const e = new Error("Incorrect email or password."); e.status = 401; throw e; }
      s.user = { id:u.id, name:u.name, email:u.email }; commit(s); return { user:publicUser(u) };
    }
    if (m === "POST" && path === "/api/auth/register") {
      if (s.users.some(x => x.email.toLowerCase() === (body.email || "").toLowerCase())) { const e = new Error("An account with this email already exists."); e.status = 409; throw e; }
      const u = Object.assign({}, DEMO_USER, {
        id:uid("u"), name:body.name || "Student", email:(body.email || "").toLowerCase(), password:body.password || "demo12345",
        university:body.university || "", degree:body.degree || "", semester:body.semester || "",
        streak:0, questions_asked:0, sessions_used:0, study_sessions:0, exams_taken:0, total_score:0,
      });
      s.users.push(u); s.user = { id:u.id, name:u.name, email:u.email }; commit(s); return { user:publicUser(u) };
    }
    if (m === "POST" && path === "/api/auth/logout") { s.user = null; commit(s); return { ok:true }; }
    if (m === "PATCH" && path === "/api/auth/me") {
      const u = requireUser(s);
      Object.assign(u, { name:body.name || u.name, university:body.university || u.university, degree:body.degree || u.degree, semester:body.semester || u.semester });
      s.user = { id:u.id, name:u.name, email:u.email }; commit(s); return { user:publicUser(u) };
    }
    if (m === "POST" && path === "/api/auth/password") return { ok:true };

    if (path.startsWith("/api/")) requireUser(s);

    if (m === "GET" && path === "/api/dashboard") return dashboardPayload(s);
    if (m === "GET" && path === "/api/analytics") return analyticsPayload(s);
    if (m === "GET" && path === "/api/learning") return learningSummary(s);

    if (m === "GET" && path === "/api/chats") return { chats:chatSummaries(s) };
    if (m === "POST" && path === "/api/chats") {
      const c = { id:uid("c"), title:body.title || "New chat", subject:body.subject || "General", topic:body.topic || "", language:"English", created_at:now(), updated_at:now(), messages:[] };
      s.chats.unshift(c); commit(s); return { chat:{ ...chatSummaries(s,1)[0], messages:[] } };
    }
    const chatMatch = path.match(/^\/api\/chats\/([^\/]+)(\/messages)?$/);
    if (chatMatch) {
      const id = decodeURIComponent(chatMatch[1]); const isMsg = !!chatMatch[2];
      const c = s.chats.find(x => x.id === id);
      if (!c) { const e = new Error("Chat not found"); e.status = 404; throw e; }
      if (!isMsg && m === "GET") return { chat:c };
      if (!isMsg && m === "PATCH") { if (body.title) c.title = body.title; commit(s); return { chat:c }; }
      if (!isMsg && m === "DELETE") { s.chats = s.chats.filter(x => x.id !== id); commit(s); return { ok:true }; }
      if (isMsg && m === "POST") {
        const um = { id:uid("m"), role:"user", content:body.content || "", created_at:now() }; c.messages.push(um);
        const am = { id:uid("m"), role:"assistant", subject:c.subject, topic:c.topic, content:makeReply(body.content || ""), created_at:now() }; c.messages.push(am);
        c.updated_at = now(); c.preview = am.content.slice(0,110); c.message_count = c.messages.length;
        if (c.messages.length <= 2) c.title = (body.content || "New chat").slice(0, 40);
        const u = requireUser(s); u.questions_asked = Number(u.questions_asked || 0) + 1; u.study_sessions = Number(u.study_sessions || 0) + 1;
        s.activity.unshift(activity("Asked the AI tutor", "chat", (body.content || "").slice(0,120)));
        commit(s);
        return { user_message:um, assistant_message:am, chat:{ ...c, sessions_left:Math.max(0, LIMIT - Number(u.sessions_used || 0)) } };
      }
    }

    if (m === "GET" && path === "/api/homework") return { homework:s.homework };
    if (m === "POST" && path === "/api/homework/solve") {
      const item = { id:uid("hw"), subject:body.subject || "General", question:body.question || "Uploaded a photo of a homework question.", image:body.image || null, solution:solveHomework(body.question, body.subject), created_at:now() };
      s.homework.unshift(item);
      const u = requireUser(s); u.study_sessions = Number(u.study_sessions || 0) + 1;
      s.activity.unshift(activity(`Solved a ${item.subject} question`, "homework", (body.question || "").slice(0,120)));
      commit(s); return { homework:item };
    }
    const hwMatch = path.match(/^\/api\/homework\/([^\/]+)$/);
    if (hwMatch && m === "GET") { const item = s.homework.find(x => x.id === decodeURIComponent(hwMatch[1])); if (!item) { const e = new Error("Not found"); e.status = 404; throw e; } return { homework:item }; }

    if (m === "GET" && path.startsWith("/api/tasks")) { const d = (path.split("date=")[1] || today()).split("&")[0]; return { tasks:s.tasks.filter(t => t.due_date === decodeURIComponent(d)), date:decodeURIComponent(d) }; }
    if (m === "POST" && path === "/api/tasks") { const t = { id:uid("task"), title:body.title || "Task", subject:body.subject || "General", due_date:body.due_date || today(), priority:body.priority || "medium", completed:false, created_at:now() }; s.tasks.push(t); commit(s); return { task:t }; }
    const taskMatch = path.match(/^\/api\/tasks\/([^\/]+)$/);
    if (taskMatch) { const id = decodeURIComponent(taskMatch[1]); const t = s.tasks.find(x => x.id === id); if (!t) { const e = new Error("Not found"); e.status = 404; throw e; } if (m === "PATCH") { Object.assign(t, body); commit(s); return { task:t }; } if (m === "DELETE") { s.tasks = s.tasks.filter(x => x.id !== id); commit(s); return { ok:true }; } }

    if (m === "GET" && path === "/api/exam/subjects") return { subjects:Object.keys(EXAM_BANK).map(name => ({ name, count:EXAM_BANK[name].length, icon:"✦" })) };
    if (m === "GET" && path.startsWith("/api/exam/questions")) {
      const params = new URLSearchParams(path.split("?")[1] || ""); const subject = params.get("subject") || "Physics";
      const count = parseInt(params.get("count") || "5", 10); const bank = EXAM_BANK[subject] || EXAM_BANK.Physics;
      const questions = bank.slice(0, count).map(q => ({ id:q.id, question:q.question, options:q.options }));
      return { subject, questions, time_limit:600 };
    }
    if (m === "POST" && path === "/api/exam/submit") {
      const subject = body.subject || "Physics"; const bank = EXAM_BANK[subject] || [];
      const answers = body.answers || {}; const ids = body.question_ids || Object.keys(answers);
      let score = 0; const review = [];
      ids.forEach(id => {
        const q = bank.find(x => x.id === id); if (!q) return;
        let selected = answers[id]; selected = selected === null || selected === "" || selected === undefined ? null : Number(selected);
        const ok = selected === q.answer; if (ok) score++;
        review.push({ id:q.id, question:q.question, options:q.options, correct:q.answer, selected, is_correct:ok, explanation:q.explanation });
      });
      const total = review.length; if (!total) { const e = new Error("No questions were submitted."); e.status = 422; throw e; }
      const percent = Math.round(score * 100 / total); const timeTaken = Number(body.time_taken || 0);
      s.examResults.unshift({ id:uid("exam"), subject, score, total, percent, time_taken:timeTaken, created_at:now() });
      const u = requireUser(s); u.exams_taken = Number(u.exams_taken || 0) + 1; u.total_score = Number(u.total_score || 0) + percent; u.study_sessions = Number(u.study_sessions || 0) + 1;
      s.activity.unshift(activity(`Completed a ${subject} mock test`, "exam", `Scored ${percent}% in ${total} questions.`));
      commit(s);
      return { result:{ score, total, percent, time_taken:timeTaken, review }, user:publicUser(u) };
    }

    const modMatch = path.match(/^\/api\/learning\/([^\/]+)\/complete$/);
    if (modMatch && m === "POST") {
      const id = decodeURIComponent(modMatch[1]);
      if (body.completed) { if (!s.modulesDone.includes(id)) s.modulesDone.push(id); }
      else s.modulesDone = s.modulesDone.filter(x => x !== id);
      commit(s); return { ok:true };
    }

    const e = new Error("Not found in demo mode"); e.status = 404; throw e;
  }

  window.MockAPI = { handle };
})();
