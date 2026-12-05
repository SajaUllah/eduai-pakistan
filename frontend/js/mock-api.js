/* Static demo fallback for GitHub Pages (no Python backend).
   Stores demo state in localStorage so the site is clickable/shareable. */
(function () {
  const KEY = "eduai_demo_v1";
  const now = () => new Date().toISOString();
  const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 10);
  const today = () => new Date().toISOString().slice(0, 10);
  const clone = (x) => JSON.parse(JSON.stringify(x));

  const DEMO_USER = {
    id: "u_demo", name: "Saja Ullah", email: "demo@eduai.pk",
    university: "NUST", degree: "BS Computer Science", semester: "5th Semester",
    plan: "free", created_at: "2026-01-10T10:00:00Z"
  };

  function seed() {
    return {
      user: null,
      users: [Object.assign({}, DEMO_USER, { password: "demo12345" })],
      chats: [
        { id:"c1", title:"Data Structures basics", subject:"Computer Science", topic:"Data Structures", created_at:"2026-04-01T09:00:00Z", updated_at:"2026-04-01T09:10:00Z", messages:[
          {id:"m1",role:"user",content:"Explain data structures in simple words.",created_at:"2026-04-01T09:00:00Z"},
          {id:"m2",role:"assistant",subject:"Computer Science",topic:"Data Structures",content:"A data structure is a way to organize data so a computer can use it efficiently.\n\n- Array: stores items in a fixed order.\n- Stack: last in, first out (like plates).\n- Queue: first in, first out (like a line).\n- Tree: hierarchical data (like folders).\n- Graph: connected nodes (like roads).\n\nTip: choose the structure based on what operations you need most (search, insert, delete).",created_at:"2026-04-01T09:00:10Z"}
        ]},
        { id:"c2", title:"Newton's Laws", subject:"Physics", topic:"Newton's Laws", created_at:"2026-04-02T08:00:00Z", updated_at:"2026-04-02T08:05:00Z", messages:[
          {id:"m3",role:"user",content:"What are Newton's laws?",created_at:"2026-04-02T08:00:00Z"},
          {id:"m4",role:"assistant",subject:"Physics",topic:"Newton's Laws",content:"Newton's three laws of motion:\n\n1. First law (Inertia): An object stays at rest or moves at constant speed unless a net force acts on it.\n2. Second law: F = ma. More force means more acceleration; more mass means less acceleration.\n3. Third law: Every action has an equal and opposite reaction.\n\nExample: When you push a wall, the wall pushes back with equal force.",created_at:"2026-04-02T08:00:10Z"}
        ]}
      ],
      homework: [
        { id:"h1", subject:"Mathematics", question_text:"Solve: x^2 - 5x + 6 = 0", answer_text:"Solve x^2 - 5x + 6 = 0\n\nStep 1: Find two numbers that multiply to 6 and add to -5: -2 and -3.\nStep 2: Factor: (x - 2)(x - 3) = 0\nStep 3: Set each factor to zero.\n\nAnswer: x = 2 or x = 3", status:"solved", created_at:"2026-04-03T10:00:00Z" },
        { id:"h2", subject:"Physics", question_text:"A car goes 100m in 5s. Find speed.", answer_text:"Given: distance = 100 m, time = 5 s\nFormula: speed = distance / time\nCalculation: speed = 100 / 5 = 20 m/s\n\nAnswer: 20 m/s", status:"solved", created_at:"2026-04-03T11:00:00Z" }
      ],
      tasks: [
        { id:"t1", title:"Review DSA notes", subject:"Computer Science", task_date:today(), priority:"high", completed:false },
        { id:"t2", title:"Physics numericals ch.3", subject:"Physics", task_date:today(), priority:"medium", completed:true },
        { id:"t3", title:"Calculus practice set", subject:"Mathematics", task_date:today(), priority:"medium", completed:false },
        { id:"t4", title:"Read SQL joins", subject:"Computer Science", task_date:today(), priority:"low", completed:false }
      ],
      progress: { "Calculus": 65, "Physics": 78, "Data Structures": 42, "English": 90 },
      modulesDone: ["cs-intro"],
      examResults: [
        { id:"e1", subject:"Physics", score:8, total:10, percent:80, date:"2026-04-01" },
        { id:"e2", subject:"Mathematics", score:7, total:10, percent:70, date:"2026-04-02" }
      ]
    };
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
    const s = seed(); save(s); return s;
  }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function db() { return load(); }
  function commit(s) { save(s); return s; }

  function requireUser(s) {
    if (!s.user) { const e = new Error("Please log in to continue."); e.status = 401; e.code = "unauthorized"; throw e; }
    return s.users.find(u => u.id === s.user.id) || s.user;
  }

  function publicUser(u) { const x = clone(u); delete x.password; return x; }

  function makeReply(text) {
    const t = (text || "").toLowerCase();
    if (/speed|velocity/.test(t)) return "Speed is how fast something moves (scalar). Velocity is speed with direction (vector).\n\nExample: 60 km/h is speed. 60 km/h north is velocity.\n\nFormula: speed = distance/time. Average velocity = displacement/time.";
    if (/sorting|bubble|merge|quick/.test(t)) return "Sorting algorithms arrange data in order.\n\n- Bubble sort: repeatedly swaps adjacent items. Simple, O(n^2).\n- Selection sort: selects minimum each pass. O(n^2).\n- Insertion sort: builds sorted list one item at a time. Good for small/nearly sorted data.\n- Merge sort: divide and conquer, stable. O(n log n).\n- Quick sort: partition around pivot, very fast in practice. Average O(n log n).\n\nFor large data, prefer merge/quick sort.";
    if (/data structure|stack|queue|array|tree|graph/.test(t)) return "A data structure organizes data for efficient use.\n\n- Array: indexed items, fast access by index.\n- Stack: LIFO.\n- Queue: FIFO.\n- Linked list: nodes connected by pointers.\n- Tree: hierarchical.\n- Graph: networks of nodes.\n\nChoose based on needed operations.";
    if (/newton/.test(t)) return "Newton's Laws:\n1. Inertia: object keeps its state unless net force acts.\n2. F = ma.\n3. Action-reaction: equal and opposite forces.\n\nExample: a rocket pushes gas down, gas pushes rocket up.";
    if (/quadratic|x\^2|x2/.test(t)) return "To solve a quadratic ax^2 + bx + c = 0:\n1. Try factoring.\n2. Or use quadratic formula: x = (-b ± √(b^2-4ac)) / (2a).\n\nExample: x^2 - 5x + 6 = 0 => (x-2)(x-3)=0 => x = 2 or x = 3.";
    if (/photosynthesis/.test(t)) return "Photosynthesis is how plants make food using sunlight.\n\nEquation: 6CO2 + 6H2O + light -> C6H12O6 + 6O2\n\nIt happens in chloroplasts. Light reactions make energy; Calvin cycle makes glucose.";
    return "Good question. Here's a clear way to think about it:\n\n1. Identify the key concept and definition.\n2. Break it into small parts.\n3. Use an example to test your understanding.\n\nIf you share your subject or the exact problem, I can give a more specific step-by-step explanation.";
  }

  function solveHomework(question, subject) {
    const q = (question || "").trim();
    const lower = q.toLowerCase();
    const m = lower.match(/(-?\d+)\s*x\^?2\s*([+\-])\s*(\d+)\s*x\s*([+\-])\s*(\d+)\s*=\s*0/);
    if (m) {
      // simple common case x^2 -5x +6 = 0
      if (q.replace(/\s+/g,'') === 'x^2-5x+6=0' || lower.replace(/\s+/g,'').includes('x^2-5x+6=0')) {
        return "Solve: x^2 - 5x + 6 = 0\n\nStep 1: Find two numbers that multiply to 6 and add to -5: -2 and -3.\nStep 2: Factor: (x - 2)(x - 3) = 0\nStep 3: x - 2 = 0 => x = 2\n        x - 3 = 0 => x = 3\n\nAnswer: x = 2 or x = 3";
      }
    }
    if (/speed|velocity/.test(lower) && /100/.test(lower)) return "Given: distance = 100 m, time = 5 s\nFormula: speed = distance / time\nCalculation: speed = 100/5 = 20 m/s\n\nAnswer: 20 m/s";
    if (/speed|velocity/.test(lower)) return "Speed vs Velocity:\n- Speed = distance/time (scalar, no direction).\n- Velocity = displacement/time (vector, has direction).\n\nIf you give the numbers, I can solve it step by step.";
    return `Subject: ${subject || 'General'}\nQuestion: ${q}\n\nStep 1: Identify what is given and what is asked.\nStep 2: Write the relevant formula/rule.\nStep 3: Substitute values and simplify.\nStep 4: State the final answer clearly.\n\n(Static demo mode: connect the Python backend for full AI-powered solutions.)`;
  }

  function dashboardPayload(s) {
    const u = requireUser(s);
    const completed = s.tasks.filter(t=>t.completed).length;
    const total = s.tasks.length || 1;
    const chats = s.chats.slice().sort((a,b)=> (b.updated_at||'').localeCompare(a.updated_at||''));
    return {
      user: publicUser(u),
      stats: { tutor_chats: s.chats.length, problems_solved: s.homework.length, day_streak: 7, tasks_done: completed, tasks_total: s.tasks.length },
      progress: Object.keys(s.progress).map(name => ({ name, percent: s.progress[name] })),
      tasks: s.tasks.filter(t=>t.task_date===today()),
      recent_chats: chats.slice(0,4).map(c => ({ id:c.id, title:c.title, subject:c.subject, topic:c.topic, updated_at:c.updated_at, preview:(c.messages[c.messages.length-1]?.content||'').slice(0,90) })),
      recent_homework: s.homework.slice(0,3).map(h => ({ id:h.id, subject:h.subject, question_text:h.question_text, status:h.status, created_at:h.created_at })),
      streak_days: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>({day:d,active:i<5})),
      weekly_activity: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>({day:d,value:[2,4,3,5,6,2,1][i]}))
    };
  }

  function analyticsPayload(s) {
    requireUser(s);
    return {
      stats: { problems_solved: s.homework.length, study_hours: 12.5, day_streak: 7, avg_score: 75 },
      progress: Object.keys(s.progress).map(name => ({ name, percent: s.progress[name] })),
      weekly: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>({day:d, hours:[1,2,1.5,2.5,3,1.5,1][i]})),
      subjects: Object.keys(s.progress).map(name => ({ name, solved: Math.round(s.progress[name]/10) })),
      activity: [
        { icon:"chat", text:"Asked about Data Structures", when:"Today" },
        { icon:"check", text:"Solved a quadratic equation", when:"Today" },
        { icon:"book", text:"Completed SQL basics module", when:"Yesterday" },
        { icon:"exam", text:"Physics mock test: 80%", when:"2 days ago" }
      ]
    };
  }

  function learningPayload(s) {
    requireUser(s);
    const modules = [
      { id:"calc-fund", title:"Calculus Fundamentals", subject:"Mathematics", description:"Limits, derivatives and basics.", lessons:12, minutes:180, difficulty:"Beginner", progress:65, status:"in_progress" },
      { id:"phys-mech", title:"Physics Mechanics", subject:"Physics", description:"Motion, forces and energy.", lessons:10, minutes:150, difficulty:"Intermediate", progress:78, status:"in_progress" },
      { id:"cs-dsa", title:"Data Structures & Algorithms", subject:"Computer Science", description:"Arrays, trees, graphs and sorting.", lessons:16, minutes:240, difficulty:"Intermediate", progress:42, status:"in_progress" },
      { id:"eng-grammar", title:"English Grammar", subject:"English", description:"Grammar for clear writing.", lessons:8, minutes:90, difficulty:"Beginner", progress:90, status:"in_progress" },
      { id:"cs-sql", title:"SQL Basics", subject:"Computer Science", description:"Queries, joins and tables.", lessons:8, minutes:120, difficulty:"Beginner", progress:100, status:"completed" }
    ].map(m => { if (s.modulesDone.includes(m.id)) { m.progress = 100; m.status='completed'; } return m; });
    const done = modules.filter(m=>m.status==='completed').length;
    return { stats:{ total: modules.length, completed: done, in_progress: modules.length-done, hours: 12.5 }, continue: modules.filter(m=>m.status!=='completed').slice(0,2), recommended: modules.slice(0,2), modules };
  }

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

  async function handle(method, path, body) {
    const s = db();
    const m = method.toUpperCase();
    // auth
    if (m === 'GET' && path === '/api/health') return { status:'ok', app:'EduAI Pakistan', version:'1.0.0-demo', storage:'demo-local', ai:{provider:'local', model:'Demo tutor', live:false} };
    if (m === 'GET' && path === '/api/auth/session') return { authenticated: !!s.user, user: s.user ? publicUser(s.user) : null };
    if (m === 'GET' && path === '/api/auth/me') return { user: publicUser(requireUser(s)) };
    if (m === 'POST' && path === '/api/auth/login') {
      const email = (body.email||'').toLowerCase().trim();
      const pass = body.password||'';
      const u = s.users.find(x=>x.email.toLowerCase()===email && x.password===pass);
      if (!u) { const e=new Error('Incorrect email or password.'); e.status=401; throw e; }
      s.user = { id:u.id, name:u.name, email:u.email }; commit(s); return { user: publicUser(u) };
    }
    if (m === 'POST' && path === '/api/auth/register') {
      const exists = s.users.find(x=>x.email.toLowerCase()===(body.email||'').toLowerCase());
      if (exists) { const e=new Error('An account with this email already exists.'); e.status=409; throw e; }
      const u = { id:uid('u'), name:body.name||'Student', email:(body.email||'').toLowerCase(), password:body.password||'demo12345', university:body.university||'', degree:body.degree||'', semester:body.semester||'', plan:'free', created_at:now() };
      s.users.push(u); s.user={id:u.id,name:u.name,email:u.email}; commit(s); return { user: publicUser(u) };
    }
    if (m === 'POST' && path === '/api/auth/logout') { s.user=null; commit(s); return {ok:true}; }
    if (m === 'PATCH' && path === '/api/auth/me') { const u=requireUser(s); Object.assign(u,{name:body.name||u.name,university:body.university||u.university,degree:body.degree||u.degree,semester:body.semester||u.semester}); s.user={id:u.id,name:u.name,email:u.email}; commit(s); return {user:publicUser(u)}; }
    if (m === 'POST' && path === '/api/auth/password') return {ok:true};

    if (path.startsWith('/api/')) requireUser(s);

    if (m === 'GET' && path === '/api/dashboard') return dashboardPayload(s);
    if (m === 'GET' && path === '/api/analytics') return analyticsPayload(s);
    if (m === 'GET' && path === '/api/learning') return learningPayload(s);

    if (m === 'GET' && path === '/api/chats') return { chats: s.chats.map(c=>({id:c.id,title:c.title,subject:c.subject,topic:c.topic,updated_at:c.updated_at,preview:(c.messages[c.messages.length-1]?.content||'').slice(0,90)})) };
    if (m === 'POST' && path === '/api/chats') { const c={id:uid('c'),title:body.title||'New chat',subject:body.subject||'General',topic:body.topic||'',created_at:now(),updated_at:now(),messages:[]}; s.chats.unshift(c); commit(s); return {chat:c}; }
    const chatMatch = path.match(/^\/api\/chats\/([^\/]+)(\/messages)?$/);
    if (chatMatch) {
      const id = decodeURIComponent(chatMatch[1]); const isMsg = !!chatMatch[2];
      const c = s.chats.find(x=>x.id===id); if (!c) { const e=new Error('Chat not found'); e.status=404; throw e; }
      if (!isMsg && m==='GET') return { chat:c };
      if (!isMsg && m==='PATCH') { if(body.title) c.title=body.title; commit(s); return {chat:c}; }
      if (!isMsg && m==='DELETE') { s.chats=s.chats.filter(x=>x.id!==id); commit(s); return {ok:true}; }
      if (isMsg && m==='POST') {
        const um={id:uid('m'),role:'user',content:body.content||'',created_at:now()}; c.messages.push(um);
        const reply=makeReply(body.content||''); const am={id:uid('m'),role:'assistant',subject:c.subject,topic:c.topic,content:reply,created_at:now()}; c.messages.push(am);
        c.updated_at=now(); if(c.messages.length<=2) c.title=(body.content||'New chat').slice(0,40); commit(s); return {user_message:um, assistant_message:am, chat:{id:c.id,title:c.title,subject:c.subject,topic:c.topic,updated_at:c.updated_at}};
      }
    }

    if (m === 'GET' && path === '/api/homework') return { items: s.homework.map(h=>({id:h.id,subject:h.subject,question_text:h.question_text,status:h.status,created_at:h.created_at})) };
    if (m === 'POST' && path === '/api/homework/solve') { const ans=solveHomework(body.question_text, body.subject); const item={id:uid('h'),subject:body.subject||'General',question_text:body.question_text||'(image)',answer_text:ans,status:'solved',created_at:now()}; s.homework.unshift(item); commit(s); return {item}; }
    const hwMatch = path.match(/^\/api\/homework\/([^\/]+)$/);
    if (hwMatch && m==='GET') { const item=s.homework.find(x=>x.id===decodeURIComponent(hwMatch[1])); if(!item){const e=new Error('Not found'); e.status=404; throw e;} return {item}; }

    if (m === 'GET' && path.startsWith('/api/tasks')) { const d=(path.split('date=')[1]||today()).split('&')[0]; return { tasks: s.tasks.filter(t=>t.task_date===decodeURIComponent(d)) }; }
    if (m === 'POST' && path === '/api/tasks') { const t={id:uid('t'),title:body.title||'Task',subject:body.subject||'General',task_date:body.task_date||today(),priority:body.priority||'medium',completed:false}; s.tasks.push(t); commit(s); return {task:t}; }
    const taskMatch = path.match(/^\/api\/tasks\/([^\/]+)$/);
    if (taskMatch) { const id=decodeURIComponent(taskMatch[1]); const t=s.tasks.find(x=>x.id===id); if(!t){const e=new Error('Not found');e.status=404;throw e;} if(m==='PATCH'){Object.assign(t,body); commit(s); return {task:t};} if(m==='DELETE'){s.tasks=s.tasks.filter(x=>x.id!==id); commit(s); return {ok:true};} }

    if (m === 'GET' && path === '/api/exam/subjects') return { subjects: Object.keys(EXAM_BANK).map(name=>({name, count: EXAM_BANK[name].length})) };
    if (m === 'GET' && path.startsWith('/api/exam/questions')) { const params=new URLSearchParams(path.split('?')[1]||''); const subject=params.get('subject')||'Physics'; const count=parseInt(params.get('count')||'5',10); const bank=(EXAM_BANK[subject]||EXAM_BANK['Physics']).slice(0,count); return { subject, questions: bank.map(q=>({id:q.id,question:q.question,options:q.options})) , _bank: bank }; }
    if (m === 'POST' && path === '/api/exam/submit') { const subject=body.subject||'Physics'; const bank=EXAM_BANK[subject]||[]; const answers=body.answers||{}; let score=0; const results=bank.map(q=>{const chosen=answers[q.id]; const ok=chosen===q.answer; if(ok) score++; return {id:q.id,question:q.question,options:q.options,chosen,correct:q.answer,ok,explanation:q.explanation};}); const total=bank.length||1; const item={id:uid('e'),subject,score,total,percent:Math.round(score*100/total),date:today()}; s.examResults.unshift(item); commit(s); return {result:{subject,score,total,percent:item.percent,results}}; }

    const modMatch = path.match(/^\/api\/learning\/([^\/]+)\/complete$/);
    if (modMatch && m==='POST') { const id=decodeURIComponent(modMatch[1]); if(body.completed){ if(!s.modulesDone.includes(id)) s.modulesDone.push(id);} else {s.modulesDone=s.modulesDone.filter(x=>x!==id);} commit(s); return {ok:true}; }

    const e=new Error('Not found in demo mode'); e.status=404; throw e;
  }

  window.MockAPI = { handle };
})();