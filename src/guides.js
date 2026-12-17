import { normalize, unique } from "./library.js";

// The guide changes how a save is displayed. It never changes its folders.
const screens =
  /\b(movies?|films?|cinema|watchlist|shows?|series|netflix|ott)\b/i;
export function guideKind(folder, rows) {
  const f = normalize(folder);
  if (
    screens.test(f) ||
    (rows.some((r) => r.screen?.length) &&
      rows.filter((r) => r.screen?.length).length > rows.length / 2)
  )
    return "watch";
  if (
    /restaurant|cafe|eater|food (in|at|spot|place)|street food|dining|places to eat/.test(
      f,
    )
  )
    return "dining";
  if (/cook|food|recipe|paneer|veg\b|baking|meal/.test(f)) return "recipe";
  if (/music|song|sound|playlist/.test(f)) return "listen";
  if (/book|reading|novel/.test(f)) return "books";
  if (/game|gaming/.test(f)) return "play";
  if (/college|universit|admission|mba\b/.test(f)) return "study";
  if (/project|build|portfolio/.test(f)) return "build";
  if (/finance|market|trading|invest/.test(f)) return "finance";
  if (/exam|test|study|learn|^qt$|course|prep/.test(f)) return "exam";
  if (/career|jobs?|work|resume|interview/.test(f)) return "career";
  if (/web|tools?|app|tech|software|code|coding|\bai\b/.test(f)) return "tools";
  if (/cloth|outfit|fashion|style/.test(f)) return "style";
  if (/question|conversation/.test(f)) return "question";
  if (/creat|artwork|diy|craft/.test(f)) return "make";
  if (/relationship|love|rom|letter|sad|poem|quote|feel/.test(f))
    return "words";
  return "mix";
}
export const headings = {
  watch: "Your watchlist",
  dining: "Where to eat",
  recipe: "What to cook",
  listen: "Listening guide",
  books: "Reading list",
  play: "What to play",
  study: "Programmes & admissions",
  build: "Project ideas",
  finance: "Finance resources",
  exam: "Study guide",
  career: "Career resources",
  tools: "Tools & workflows",
  style: "Style guide",
  question: "Conversation starters",
  make: "Ideas to recreate",
  words: "Themes & moments",
  mix: "Collection overview",
};
const groups = {
  watch:
    "Thriller:thriller|suspense;Romance:romance|romantic|romcom|rom com;Comedy:comedy|comedies;Sci-fi:sci fi|science fiction;Drama:drama;Horror:horror|scary;Animation:anime|animation|animated;Sports:motor sport|racing|football|f1;Business:finance|business|investing",
  dining:
    "Street food:street food|chaat|puchka|phuchka|chop|stall|gupchup;Biryani & kebabs:biryani|kebab|kabab|mughlai|awadhi;Cafés:caf[eé]|coffee|latte|matcha;Desserts:cookie|ice cream|dessert|chocolate|mishti|cake|sweet;Momos & noodles:momo|noodle|chinese|ramen|dumpling;Pizza & burgers:pizza|burger|sandwich;Seafood:prawn|fish|seafood|crab|ilish;Meals:thali|lunch|dinner|buffet|meal|breakfast",
  recipe:
    "Dessert:cake|donut|cookie|brulee|brownie|biscoff|chocolate|sweet|dessert|pudding|ice cream;Pasta & noodles:pasta|spaghetti|macaroni|noodle;Paneer:paneer|cottage cheese;Rice:biryani|pulao|fried rice;Chicken:chicken|murgh;Snacks:snack|crispy|pakora|sandwich|kebab|tikki|roll|burger;Curries:curry|gravy|masala|butter|dal;Drinks:smoothie|shake|coffee|drink",
  tools:
    "Video & audio:video|music|audio|voice|subtitle|film;Design:design|photo|image|presentation|slide|logo|figma|animation;Development:code|coding|github|developer|programming|host|web dev|terminal|api;Research:research|papers|pdf|study|essay|summar|notebooklm;Automation:automat|workflow|agent|n8n;Jobs:resume|interview|hiring|job|linkedin;Productivity:mac|windows|shortcut|productiv|excel|organize|storage;AI models:chatgpt|gemini|claude|models|llm|gpt",
  career:
    "Interviews:interview|case study|guesstimate;CV & profile:resume|linkedin|portfolio|\\bcv\\b|cover letter;Openings:apply|vacanc|intern|job opening|hiring|recruit;Skills:excel|course|certifi|training|power bi|skill|project;Networking:network|cold mail|cold email|referral;Career paths:consult|analyst|salary|career|role",
  build:
    "Finance:financ|trade|stock|quant|bank|portfolio optimi;Data:dataset|dashboard|data |analysis|analytics|power bi|excel;AI:machine learning|\\bai\\b|llm|agent;Engineering:engineer|mechanic|design|formula 1;Development:code|github|web|build|app",
  study:
    "Fees & funding:tuition|fees|scholar|stipend|cost|afford;Applications:admission|apply|gmat|eligib|deadline;Programmes:mba|msc|university|college|degree;Studying abroad:international|europe|abroad|country|countries",
  finance:
    "Quant & coding:quant|algo|python|github|machine learning;Valuation:valuation|dcf|modeling|modelling|balance sheet;Markets:market|stock|trading|invest|options|funds;Courses:course|certifi|seminar|study|class;Careers:intern|banking|analyst|career|job|interview",
  exam: "Reading:comprehension|varc|verbal|reading|vocab;Reasoning:dilr|logical|reasoning|lrdi|puzzle;Quant:quant|math|algebra|geometry|arithmetic;Practice:mock|questions|test|practice;Study plans:cat|plan|prep|strategy|syllabus|cheat sheet",
  listen:
    "Mashups:mashup|remix|medley|mix of;Soundtracks:soundtrack|cinema|film|movie|marvel|bollywood;Performances:concert|acoustic|live|cover|guitar|piano|singing;Lyrics:lyrics|lines|verse;Recommendations:playlist|recommend|songs|best|rank",
  play: "Strategy:strategy|empire|simulation|simulator|business;Finance:financ|trading|investment|bank;Multiplayer:multiplayer|co op|mmo|friends;Action:action|combat|shooter|fight|war;Free games:free|no cost",
  words:
    "Support:comfort|care|support|safe|effort|reassur|presence;Distance:distance|missing|miss you|longing|apart|absence;Heartbreak:heartbreak|loss|goodbye|breakup|past relationship|pain|regret|leaving;Healing:healing|growth|self love|self worth|moving on|letting go;Affection:love|romantic|partner|valentine|appreciat|girlfriend|boyfriend;Communication:communicat|trust|understand|listen|conflict;Poetry:poem|poetry|letter|shayari",
  question:
    "Couples:couple|partner|boyfriend|girlfriend|relationship|dating;Games:game|quiz|would you rather|challenge;Conversation:conversation|deep|ask|questions|prompt",
  books:
    "Romance:romance|love|romantic|spicy;Fiction:novel|fantasy|fiction;Editions:edition|handpainted|cover",
  make: "DIY:craft|painting|artwork|diy|handmade|snowman;Couples:couple|love|girlfriend|boyfriend|romantic;Friends:friend|group|tag;Video ideas:recreate|edit|dance|transition|trend|photo",
  style:
    "Tops:shirt|pullover|sweater|jacket|hoodie;Shoes:shoe|sneaker;Outfits:outfit|look|fashion|style",
};
const compiled = Object.fromEntries(
  Object.entries(groups).map(([k, v]) => [
    k,
    v.split(";").map((pair) => {
      const [tag, re] = pair.split(":");
      return [tag, new RegExp(re, "i")];
    }),
  ]),
);
const bland =
  /^(?:comment|save this|follow|like |share|tag |dm |send |link in|which |have you|credits|disclaimer|check out|watch now|subscribe)/i;
export function describe(row, kind) {
  const text = [row.title, row.summary, row.caption?.slice(0, 800)]
    .filter(Boolean)
    .join(" ");
  const normalized = normalize(text);
  const tags = (compiled[kind] || [])
    .filter(([, r]) => r.test(normalized))
    .map(([t]) => t)
    .slice(0, 3);
  const lines = unique(
    (row.caption || "")
      .split(/[\n\r\u2028]/)
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length >= 3 &&
          !s.startsWith("#") &&
          !bland.test(s) &&
          !/^(?:[^\w]*#|https?:)/.test(s) &&
          s.length < 250,
      ),
  );
  const facts = [];
  function add(k, v) {
    if (v && !facts.some((f) => f[1] === v)) facts.push([k, v]);
  }
  const grab = (re) => lines.find((l) => re.test(l));
  const cost = unique(
    text.match(
      /(?:₹|€|\$|£|\bRs\.?|\bINR)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:lakh|crore|k)\b)?|\d+\s?(?:rupees|inr|taka)\b/gi,
    ) || [],
  )
    .slice(0, 4)
    .join(" · ");
  const list = lines.filter((l) =>
    /^(?:\d{1,2}[.)\s️⃣]|[-*•▪✔✅🔸🔹🎬📚🎵])/.test(l),
  );
  const quoted = unique(
    [
      ...text.matchAll(
        /(?:^|[\s(])["“‘']([^"”’'\n]{3,64})["”’'](?=[\s.,:!?)\]]|$)/g,
      ),
    ].map((x) => x[1]),
  )
    .slice(0, 4)
    .filter(
      (l) => !/^(link|guide|yes|info|tools?|more|send|code|free)$/i.test(l),
    );
  const missing = !row.caption && !row.notes && !row.summary;
  if (kind === "dining") {
    add(
      "Where",
      grab(/📍|location[ :]|address|opposite|near |next to|beside/i),
    );
    add(
      "Tagged",
      unique((row.caption || "").match(/@[a-z0-9_.]{3,}/gi) || [])
        .filter((n) => !/^@(partner|friends?|everyone)$/i.test(n))
        .slice(0, 4)
        .join(" · "),
    );
    add(
      "Food mentioned",
      unique(
        text
          .match(
            /\b(?:biryan[iy]|momos?|kebabs?|pakora|fish fry|pizza|burgers?|cutlet|mutton|prawns?|chicken|chops?|cookies?|cheesecake|pasta|thali|rolls?|chaat|coffee|dosa|idli|ramen|noodles?|chowmein|ice cream|rasgulla|sandwich|phuchka|paneer|manchurian|litti|chocolate|cake)\b/gi,
          )
          ?.map((x) => x.toLowerCase()) || [],
      )
        .slice(0, 5)
        .join(", "),
    );
    add(
      "Plan ahead",
      grab(
        /pre.book|prebook|reservation|timing|opening|closed|open from|[0-9]\s*(am|pm)\b/i,
      ),
    );
  }
  if (kind === "recipe") {
    const items = lines.filter(
      (l) =>
        /^[-•\s]*(?:[0-9½¼¾⅓⅔]|[^\d]{2,27}[-:]\s*\d)/.test(l) &&
        !/^\d+\.\s/.test(l),
    );
    if (items.length > 1)
      add("Ingredients", items.slice(0, 5).join(" · ").slice(0, 245));
    add(
      "Method",
      grab(
        /\b(?:stir|cook|fry|chill|bake|blend|saute|roast|marinate|knead)\b/i,
      ),
    );
  }
  if (
    ["dining", "study", "tools", "career", "style", "play", "finance"].includes(
      kind,
    )
  )
    add("Price mentioned", cost);
  if (kind === "question") add("From the caption", grab(/\?$/));
  if (["listen", "books", "play"].includes(kind))
    add(
      kind === "listen" ? "Track or lyric" : "Quoted names",
      quoted.join(" · "),
    );
  if (kind === "listen")
    add(
      "Credits",
      grab(/singer|artist|composer|vocals|written by|performed by|music by/i),
    );
  if (kind === "play")
    add(
      "Platform",
      unique(
        text.match(
          /\b(?:Steam|Xbox|iOS|Android|PlayStation|Windows|PC|Epic Games|Nintendo Switch)\b/gi,
        ) || [],
      ).join(", "),
    );
  if (["tools", "build", "career", "exam", "study", "finance"].includes(kind)) {
    const tools = unique(
      text
        .match(
          /\b(?:Claude(?: Code)?|Perplexity|Figma|Excel|GitHub|Copilot|Kimi|Python|Tableau|ChatGPT|Google Sheets|Notion|Canva|Gemini|Power BI|SQL|JavaScript|Hugging Face|Cursor|n8n|React|Pandas|Bloomberg|NotebookLM|CapCut|OpenAI|Matlab|RStudio|Zotero|Docker|LangChain|Llama|DeepSeek|GitLab|PowerPoint)\b/gi,
        )
        ?.map((x) => x.toLowerCase()) || [],
    );
    add("Tools named", tools.slice(0, 7).join(" · "));
    add(
      kind === "study" ? "Admissions" : "Requirements",
      grab(
        /deadline|eligibility|eligible|apply by|prerequisite|requirement|experience required|gmat|gre score|intake/i,
      ),
    );
    if (kind === "build" || kind === "finance")
      add("Build with", grab(/stack:|dataset:|data source|tech stack/i));
  }
  if (list.length >= 2 && kind !== "recipe" && kind !== "watch")
    add("In the list", list.slice(0, 4).join(" · ").slice(0, 230));
  const gate = (row.caption || "").match(
    /(?:comment|type|dm(?: me)?)[\s:]*["“‘']([^\n"”’']{1,25})["”’']/i,
  );
  if (
    gate &&
    [
      "tools",
      "build",
      "style",
      "study",
      "play",
      "finance",
      "career",
      "exam",
    ].includes(kind)
  )
    add("Creator’s keyword", gate[1]);
  if (
    !row.links.length &&
    /(?:link in (?:my )?bio|dm you the link|link via dm)/i.test(text)
  )
    add("Access", "The creator refers to a bio or a DM. No URL was included.");
  if (!facts.length && kind !== "watch" && row.summary) {
    const line = lines.find(
      (l) =>
        l.length >= 13 &&
        l.length <= 175 &&
        !/^(the |a )?(post|video|reel)\b/i.test(l) &&
        !l.endsWith(":") &&
        normalize(l) !== normalize(row.title || "") &&
        !normalize(row.summary).includes(normalize(l)) &&
        (l.match(/#/g) || []).length < 2,
    );
    if (line)
      add(kind === "words" ? "In their words" : "From the caption", line);
  }
  const vague =
    missing ||
    (!facts.length && !row.links.length && text.length < 85) ||
    (kind === "tools" &&
      !row.links.length &&
      !facts.some(([k]) => k === "Tools named") &&
      /(?:unnamed|unspecified|prompt to|no name|a website|an app|a tool|an ai tool|a platform|a free app|via google|a resource)/i.test(
        row.summary,
      )) ||
    /unspecified|not (?:provided|specified|mention|explicit)|no (?:specific|explicit)|unnamed|general (?:post|social)|a vague|short video clip|brief mention|generic (?:post|video)/i.test(
      row.summary || "",
    );
  return {
    tags: unique([
      ...tags,
      ...(!tags.length && row.topic !== "Other" ? [row.topic] : []),
    ]),
    facts: facts.slice(0, 4),
    missing,
    vague,
  };
}
export function screenFor(row) {
  const saved = row.screen || [];
  const present = new Set(
    saved.flatMap((p) => [normalize(p.name), normalize(p.aka)]),
  );
  const rest = (row.films || []).filter(
    (t) =>
      !present.has(normalize(t)) &&
      !saved.some((p) => normalize(p.name) === "the " + normalize(t)),
  );
  if (saved.length && !rest.length) return saved;
  return saved.concat(
    rest
      .filter((s) => s.length <= 125 && !/^https?:/i.test(s))
      .map((name) => ({
        name,
        type: "Title",
        genres: describe(row, "watch").tags,
        hook: row.summary || row.heading,
        note: "From save",
      })),
  );
}
export function titleIndex(rows) {
  const data = new Map();
  for (const row of rows)
    for (const p of screenFor(row)) {
      const k = normalize(p.name);
      if (!k) continue;
      if (!data.has(k)) data.set(k, { ...p, saves: [] });
      const item = data.get(k);
      if (!item.saves.includes(row)) item.saves.push(row);
    }
  return [...data.values()];
}
export function counts(arrays) {
  const map = new Map();
  for (const a of arrays)
    for (const x of unique(a)) map.set(x, (map.get(x) || 0) + 1);
  return [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
