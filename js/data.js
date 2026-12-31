// Curated game data: word pools, quotes, code snippets, bosses, ranks, themes, achievements
window.KEYRUSH_DATA = {
  themes: [
    { id: 'cloud', label: 'Smoky White', isLight: true },
    { id: 'obsidian', label: 'Obsidian', isLight: false }
  ],

  ranks: [
    { minLevel: 1, title: 'Key Cadet' },
    { minLevel: 3, title: 'Quick Finger' },
    { minLevel: 6, title: 'Pulse Runner' },
    { minLevel: 10, title: 'Velocity Ace' },
    { minLevel: 15, title: 'Turbo Typist' },
    { minLevel: 22, title: 'Apex Striker' },
    { minLevel: 30, title: 'Shadow Keys' },
    { minLevel: 40, title: 'Grandmaster' }
  ],

  commonWords: [
    'time','year','people','way','day','man','thing','woman','life','child','world','school','state','family',
    'student','group','country','problem','hand','part','place','case','week','company','system','program',
    'question','work','number','night','point','home','water','room','mother','area','money','story','fact',
    'month','right','study','book','word','business','issue','side','kind','head','house','service','friend',
    'power','hour','game','line','member','almost','city','play','team','minute','idea','body','back','parent',
    'face','others','level','office','door','health','person','art','history','party','result','change','morning',
    'reason','research','moment','force','light','voice','music','river','cloud','spark','rocket','speed','focus',
    'rhythm','energy','motion','signal','stream','pixel','craft','build','create','learn','train','sharp','swift',
    'clean','smart','clear','bright','brave','calm','fast','flow','glow','grid','jump','keep','know','land',
    'last','late','lead','left','less','life','link','list','live','load','lock','long','look','loop','made',
    'main','make','mark','mind','mode','more','most','move','much','must','name','near','need','next','note',
    'open','over','pace','page','path','peak','plan','plus','pure','push','race','rate','read','real','rest',
    'ride','ring','rise','road','rock','rule','safe','same','save','scan','send','ship','shot','show','sign',
    'size','skip','snap','soft','solo','song','sort','spin','star','stay','step','stop','sure','sync','take',
    'talk','task','tech','tell','test','text','that','them','then','they','this','thus','tone','took','turn',
    'type','unit','user','very','view','wait','walk','want','warm','wave','well','were','what','when','wide',
    'will','wind','wire','wise','wish','with','wood','zone','zoom','across','action','active','better','beyond',
    'canvas','carbon','center','charge','chrome','circle','coding','combo','comet','cosmic','cursor','custom',
    'damage','debate','define','design','device','direct','double','dragon','driven','effect','effort','energy',
    'engine','escape','expand','expert','fabric','factor','faster','filter','flight','format','future','galaxy',
    'garden','gather','gentle','global','growth','guitar','handle','harbor','hazard','health','helium','hidden',
    'impact','income','inside','island','jacket','jigsaw','jungle','junior','kernel','keypad','knight','launch',
    'layout','leader','league','legacy','letter','linear','liquid','listen','little','locked','logic','magnet',
    'manage','manner','margin','market','master','matrix','matter','medium','memory','mentor','method','mirror',
    'mobile','modern','module','moment','motion','moving','narrow','nature','nearby','neural','nimble','normal',
    'notice','number','object','obtain','office','online','option','orange','origin','output','oxygen','packet',
    'paddle','palace','parade','parent','parser','planet','player','pocket','portal','postal','potion','powder',
    'prefer','prefix','preset','pretty','prince','profit','prompt','proper','pulse','puzzle','python','quartz',
    'quiver','radial','radius','random','ranger','rapid','rather','reader','recent','record','reduce','refine',
    'region','remote','render','repeat','rescue','result','return','review','reward','rhythm','ribbon','rising',
    'rocket','roster','rotate','router','runner','safari','safety','sample','schema','screen','script','scroll',
    'search','season','second','secret','sector','secure','select','sensor','series','server','shadow','shield',
    'signal','silver','simple','single','sketch','smooth','socket','sodium','source','sphere','spirit','sprint',
    'square','stable','static','status','steady','stream','street','strike','string','strong','studio','submit',
    'summer','summit','supply','switch','symbol','syntax','system','tablet','target','temple','tender','thread',
    'thrive','ticket','timber','toggle','toward','tracks','travel','trophy','tunnel','turbo','typing','unique',
    'unlock','update','upload','useful','valley','vector','velvet','vendor','verify','vertex','vessel','victor',
    'violet','vision','visual','volume','voyage','walker','wander','weapon','weekly','window','winter','winner',
    'wonder','worker','wrench','yellow','zealot','zenith','zigzag','zipper'
  ],

  meteorShortWords: [
    'zap','orb','ace','jet','hex','ray','sky','ion','arc','bit','run','hit','key','fly','aim','win','pro',
    'dash','bolt','flux','nova','glow','spin','echo','byte','code','fire','fast','rush','star','wave','beam',
    'core','grid','hack','jump','kite','link','mode','neon','omni','pace','quad','sync','turbo','warp','zero',
    'alpha','blaze','comet','delta','ember','flash','glide','hyper','index','jolt','karma','laser','magic',
    'nexus','orbit','pulse','quest','radar','solar','titan','ultra','viper','xenon','yield','zesty','drift',
    'forge','spark','storm','swift','tempo','vortex','zenith','cipher','matrix','photon','plasma','quasar',
    'shield','strike','vector','beacon','crypto','engine','fusion','ignite','kernel','launch','meteor','nebula'
  ],

  quotes: [
    'Speed comes from rhythm and accuracy, never from panic. Keep your shoulders relaxed and let each finger return home.',
    'The fastest typists rarely look at their hands; they trust muscle memory and read two words ahead of the cursor.',
    'Small daily sessions beat rare marathons. Ten focused minutes every day will steadily lift both your speed and accuracy.',
    'Every mistake breaks your flow twice: once to make it, and once to erase it. Aim for ninety-eight percent accuracy first.',
    'When you chase rhythm instead of rushing, your fingers stop hesitating and your words per minute climb naturally.',
    'A calm mind types faster than a frantic one. Breathe steadily, lock into the beat, and let the words flow across the line.',
    'Practice the letters that slow you down the most. Turning weak keys into automatic habits unlocks your biggest speed jumps.',
    'Momentum is built one clean word at a time. Protect your streak and watch the scoreboard take care of itself.'
  ],

  codeSnippets: [
    'const speed = Math.round((chars / 5) / minutes);',
    'function comboBonus(streak) { return Math.min(8, 1 + Math.floor(streak / 10)); }',
    'const filtered = scores.filter((s) => s.wpm >= 60).sort((a, b) => b.wpm - a.wpm);',
    'def calculate_accuracy(hits: int, total: int) -> float: return round((hits / max(1, total)) * 100, 1)',
    'for (let i = 0; i < words.length; i++) { renderWord(words[i], i === index); }',
    'const { wpm, accuracy, xp } = await finishSession({ mode: "sprint", duration: 30 });',
    'if (boss.hp <= 0) { triggerVictory(player.level + 1); spawnConfetti(48); }',
    'export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));',
    'localStorage.setItem("keyrush_profile", JSON.stringify(profile));',
    'return items.reduce((acc, item) => acc + item.score * item.multiplier, 0);'
  ],

  numberTokens: [
    '100%','24/7','3.14','$49','2026','98.5%','#42','800ms','1,024','@dev','500px','60fps','+150','v2.4','0xFF',
    '12:30','99.9%','72wpm','3-2-1','(42)','[10]','{x:9}','80/20','1.5x','1984','2048','404','200 OK','7+8=15',
    '14:05','320km','$12.99','#00ff','4,200','88mph','55%','3x3','16:9','64-bit','127.0','8080'
  ],

  bosses: [
    {
      id: 'slime',
      name: 'Syntax Slime',
      tier: 'Tier 1',
      maxHp: 220,
      chargeSeconds: 8.5,
      damage: 14,
      xpReward: 160,
      phrases: [
        'clean','code','debug','pixel','focus','swift','shift','space','pulse','arrow','stack','array','slice',
        'query','logic','build','parse','print','track','spark','glide','frame','timer','combo','boost'
      ]
    },
    {
      id: 'golem',
      name: 'Lag Golem',
      tier: 'Tier 2',
      maxHp: 380,
      chargeSeconds: 7.5,
      damage: 18,
      xpReward: 260,
      phrases: [
        'quick reflex','zero latency','steady hands','clean strike','rapid cursor','combo burst','turbo mode',
        'focus stream','sharp rhythm','double tempo','power surge','cache flush','frame perfect','fast switch'
      ]
    },
    {
      id: 'dragon',
      name: 'Glitch Dragon',
      tier: 'Tier 3',
      maxHp: 560,
      chargeSeconds: 6.8,
      damage: 22,
      xpReward: 420,
      phrases: [
        'critical velocity strike','overclock the keyboard','shatter the speed barrier','unbroken accuracy flow',
        'lightning through the grid','master of the home row','zero error precision','ignite the neural engine',
        'ascend beyond one hundred','phantom keystroke combo'
      ]
    }
  ],

  achievements: [
    { id: 'first_run', title: 'First Launch', desc: 'Complete your first run.' },
    { id: 'wpm_40', title: 'Warming Up', desc: 'Reach 40 WPM in any run.' },
    { id: 'wpm_60', title: 'Speed Demon', desc: 'Reach 60 WPM in any run.' },
    { id: 'wpm_85', title: 'Supersonic', desc: 'Reach 85 WPM in any run.' },
    { id: 'wpm_100', title: 'Century Club', desc: 'Break 100 WPM.' },
    { id: 'acc_98', title: 'Sharpshooter', desc: 'Finish with 98%+ accuracy.' },
    { id: 'acc_100', title: 'Flawless Flow', desc: 'Finish with 100% accuracy.' },
    { id: 'streak_40', title: 'On Fire', desc: 'Hit a 40+ character streak.' },
    { id: 'meteor_wave5', title: 'Sky Guardian', desc: 'Reach Wave 5 in Meteors.' },
    { id: 'boss_slayer', title: 'Boss Slayer', desc: 'Defeat any Boss Raid boss.' },
    { id: 'code_ninja', title: 'Code Ninja', desc: 'Finish a Code Sprint run.' },
    { id: 'runs_10', title: 'Dedicated', desc: 'Complete 10 total runs.' }
  ],

  keyboardRows: [
    [
      { label: '`', code: '`' }, { label: '1', code: '1' }, { label: '2', code: '2' }, { label: '3', code: '3' },
      { label: '4', code: '4' }, { label: '5', code: '5' }, { label: '6', code: '6' }, { label: '7', code: '7' },
      { label: '8', code: '8' }, { label: '9', code: '9' }, { label: '0', code: '0' }, { label: '-', code: '-' },
      { label: '=', code: '=' }, { label: '⌫', code: 'backspace', cls: 'wide' }
    ],
    [
      { label: 'Q', code: 'q' }, { label: 'W', code: 'w' }, { label: 'E', code: 'e' }, { label: 'R', code: 'r' },
      { label: 'T', code: 't' }, { label: 'Y', code: 'y' }, { label: 'U', code: 'u' }, { label: 'I', code: 'i' },
      { label: 'O', code: 'o' }, { label: 'P', code: 'p' }, { label: '[', code: '[' }, { label: ']', code: ']' }
    ],
    [
      { label: 'A', code: 'a' }, { label: 'S', code: 's' }, { label: 'D', code: 'd' }, { label: 'F', code: 'f' },
      { label: 'G', code: 'g' }, { label: 'H', code: 'h' }, { label: 'J', code: 'j' }, { label: 'K', code: 'k' },
      { label: 'L', code: 'l' }, { label: ';', code: ';' }, { label: "'", code: "'" }
    ],
    [
      { label: 'Z', code: 'z' }, { label: 'X', code: 'x' }, { label: 'C', code: 'c' }, { label: 'V', code: 'v' },
      { label: 'B', code: 'b' }, { label: 'N', code: 'n' }, { label: 'M', code: 'm' }, { label: ',', code: ',' },
      { label: '.', code: '.' }, { label: '/', code: '/' }
    ],
    [
      { label: 'SPACE', code: ' ', cls: 'space' }
    ]
  ],

  devLanguages: [
    {
      id: 'js',
      name: 'JavaScript',
      symbols: ['=>', '{ }', '[ ]', '( )', ';', '===', '?.', '??', '` `'],
      tokens: [
        'const','let','async','await','return','function','=>','===','!==','?.','??','...args',
        'Promise.all()','array.map()','items.filter()','list.reduce()','JSON.parse()','try','catch(err)',
        'export','import','default','typeof','instanceof','new','Map()','Set()','fetch(url)','res.json()',
        '{id,name}','[0]','obj?.key','count++','i<len;','a&&b','x||y','`${val}`','null','undefined',
        'true','false','window.addEventListener','document.querySelector','console.log()','Math.round()'
      ],
      snippets: [
        'const sum = nums.reduce((acc, n) => acc + n, 0);',
        'async function loadUser(id) { return (await fetch(`/api/${id}`)).json(); }',
        'const active = users.filter((u) => u?.online === true).map((u) => u.name);',
        'export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));',
        'const [count, setCount] = useState(0);',
        'try { data = JSON.parse(raw ?? "{}"); } catch (err) { data = null; }',
        'const merged = { ...defaults, ...options, ready: true };',
        'if (items?.length !== 0) { items.forEach((item) => render(item)); }'
      ]
    },
    {
      id: 'python',
      name: 'Python',
      symbols: [':', '_', '->', ':=', '[ ]', '{ }', '( )', 'f""', '#'],
      tokens: [
        'def','return','elif','else:','for','in','while','with','as','import','from','class','__init__(self):',
        'lambda','yield','isinstance()','enumerate()','zip()','dict.get()','f"{name}"','None','True','False',
        'self.value','range(len(arr))','try:','except','ValueError:','raise','async','await','list[int]',
        'dict[str,any]','->','bool:','items.append()','sorted(key=lambda)','[x*2','for x in nums]',
        'not','and','or','pass','break','continue','print(f"{x}")','open(path,"r")','json.loads()'
      ],
      snippets: [
        'def avg(nums: list[float]) -> float: return sum(nums) / max(1, len(nums))',
        'squares = [n * n for n in range(10) if n % 2 == 0]',
        'with open("data.json", "r") as f: payload = json.load(f)',
        'class Player: def __init__(self, name: str): self.name = name',
        'if (count := len(items)) > 0: print(f"Found {count} items")',
        'users = {u["id"]: u["name"] for u in rows if u.get("active")}',
        'return sorted(scores, key=lambda s: s.wpm, reverse=True)'
      ]
    },
    {
      id: 'java',
      name: 'Java',
      symbols: [';', '< >', '{ }', '( )', '.', '@', '==', '&&', '||'],
      tokens: [
        'public','private','protected','static','final','void','class','interface','extends','implements',
        'new','return','String[]','args','System.out.println()','ArrayList<>','HashMap<String,Integer>',
        '@Override','try','catch(Exception','e)','throws','IOException','for(int','i=0;','i<n;','i++)',
        'this.name','super()','null','boolean','int','double','long','switch','case:','break;',
        'stream()','.filter()','.map()','.collect()','Optional.ofNullable()','Integer.parseInt()'
      ],
      snippets: [
        'public static void main(String[] args) { System.out.println("Ready"); }',
        'List<String> names = new ArrayList<>(); names.add("KeyRush");',
        'Map<String, Integer> scores = new HashMap<>(); scores.put("ada", 98);',
        '@Override public String toString() { return this.name + ":" + this.wpm; }',
        'if (input != null && !input.isEmpty()) { return input.trim(); }',
        'for (int i = 0; i < arr.length; i++) { total += arr[i]; }'
      ]
    },
    {
      id: 'cpp',
      name: 'C++',
      symbols: ['::', '<<', '>>', '->', '*', '&', '< >', '#', ';'],
      tokens: [
        '#include','<iostream>','<vector>','std::cout','<<','std::cin','>>','std::endl;','std::string',
        'std::vector<int>','nullptr','constexpr','const','auto&','template<typename','T>','int','double',
        'bool','void','return','struct','class','public:','private:','->','::','sizeof()','static_cast<>',
        'push_back()','begin()','end()','std::sort()','*ptr','&ref','++i;','i!=n;','namespace','std;'
      ],
      snippets: [
        '#include <iostream> int main() { std::cout << "Hello\\n"; return 0; }',
        'std::vector<int> v = {1, 2, 3, 4}; v.push_back(5);',
        'for (const auto& item : items) { total += item.score; }',
        'if (ptr != nullptr) { return ptr->value; }',
        'template<typename T> T maxVal(T a, T b) { return a > b ? a : b; }',
        'std::sort(nums.begin(), nums.end());'
      ]
    },
    {
      id: 'html',
      name: 'HTML',
      symbols: ['< >', '</>', '=', '""', '/', '-', '!', ':'],
      tokens: [
        '<div>','</div>','<section>','</section>','<header>','<main>','<footer>','<nav>','<button',
        'type="button"','class="card"','id="app"','<input','type="text"','placeholder="..."','/>',
        '<a','href="https://"','aria-label=""','role="dialog"','<img','src=""','alt=""','<form>',
        '<label','for="name">','<span>','<ul>','<li>','<table>','<thead>','<tbody>','<!--note-->',
        'data-theme="dark"','autocomplete="off"','spellcheck="false"','<!DOCTYPE','html>'
      ],
      snippets: [
        '<button type="button" class="btn" aria-label="Start">Launch</button>',
        '<input type="text" id="email" placeholder="you@site.com" required />',
        '<section class="hero" aria-label="Typing stage"><h1>KeyRush</h1></section>',
        '<a href="/docs" class="nav-link" target="_blank" rel="noopener">Docs</a>',
        '<label for="speed">Speed</label><select id="speed"><option>1x</option></select>',
        '<div class="card" data-state="active"><span>98% accuracy</span></div>'
      ]
    },
    {
      id: 'css',
      name: 'CSS',
      symbols: ['{ }', ':', ';', '--', '.', '#', '()', '@', '%'],
      tokens: [
        'display:','flex;','grid;','none;','align-items:','center;','justify-content:','space-between;',
        'grid-template-columns:','repeat(3,1fr);','gap:12px;','padding:16px;','margin:0','auto;',
        'border-radius:999px;','var(--accent);','rgba(0,0,0,0.2);','transition:all','220ms','ease;',
        '@media','(max-width:640px)','@keyframes','transform:','translateY(-2px);','opacity:0;',
        'position:fixed;','z-index:40;','overflow:hidden;','box-shadow:','font-weight:600;','::before'
      ],
      snippets: [
        '.card { display: flex; align-items: center; gap: 12px; padding: 16px; }',
        '.btn:hover { transform: translateY(-1px); filter: brightness(1.08); }',
        '.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }',
        '@media (max-width: 640px) { .nav { flex-direction: column; gap: 8px; } }',
        ':root { --bg: #0d0f13; --accent: #00d4ff; --radius: 12px; }',
        '.pill { border-radius: 999px; border: 1px solid var(--border); }'
      ]
    },
    {
      id: 'sql',
      name: 'SQL',
      symbols: ['*', ';', '=', '()', ',', "' '", '< >', '_', '.'],
      tokens: [
        'SELECT','FROM','WHERE','AND','OR','ORDER','BY','GROUP','HAVING','LIMIT','OFFSET','JOIN',
        'INNER','LEFT','ON','AS','COUNT(*)','SUM(score)','AVG(wpm)','MAX(wpm)','COALESCE()','DISTINCT',
        'INSERT','INTO','VALUES','UPDATE','SET','DELETE','CREATE','TABLE','PRIMARY','KEY','NOT','NULL',
        'users.id','scores.wpm','DESC;','ASC;','>=','!=','LIKE','%dev%','IN','BETWEEN','IS'
      ],
      snippets: [
        'SELECT name, MAX(wpm) FROM runs GROUP BY name ORDER BY MAX(wpm) DESC;',
        'SELECT u.name, r.acc FROM users u INNER JOIN runs r ON u.id = r.user_id;',
        'SELECT COUNT(*) AS total FROM runs WHERE wpm >= 60 AND acc >= 95;',
        "INSERT INTO players (name, level) VALUES ('Alex', 1);",
        'UPDATE scores SET best_wpm = 94 WHERE user_id = 42;',
        'DELETE FROM sessions WHERE created_at < NOW() - INTERVAL 7 DAY;'
      ]
    }
  ]
};
