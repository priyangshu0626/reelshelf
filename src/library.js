export const categories = [
  "Websites",
  "Movies & TV",
  "Travel",
  "Food",
  "Tech",
  "Design",
  "Fitness",
  "Learning",
  "Other",
  "Music",
  "Career",
  "Finance",
  "Gaming",
  "Sports",
  "Style",
  "Relationships",
  "Humor",
  "AI tools",
];
export const unique = (a) => [...new Set(a.filter(Boolean))];
export function websites(text) {
  const links =
    text.match(
      /(?:https?:\/\/|www\.)[^\s<>"'“”]+|(?<![\w@.])(?:[a-z0-9-]+\.)+(?:com|net|org|co|in|ai|app|io|dev|tools|xyz|design|me|so|edu|gov|tech|site|tv|uk|us|ly|gg|cc|store|info|online|to|it|sh|world|pro|page|space|cloud|art|link)\b(?:\/[^\s<>"'“”]*)?/gi,
    ) || [];
  return unique(
    links.map((link) => {
      try {
        const u = new URL(
          (/^https?:/i.test(link) ? "" : "https://") +
            link.replace(/[.,!?;:)\]}…]+$/g, ""),
        );
        if (
          !/^https?:$/.test(u.protocol) ||
          u.username ||
          u.password ||
          !u.hostname.includes(".") ||
          /(^|\.)instagram\.com$/i.test(u.hostname)
        )
          return "";
        return u.href;
      } catch {
        return "";
      }
    }),
  );
}
const extraRules = [
  [
    "Music",
    /\b(songs?|music|singer|lyrics?|concert|guitar|piano|playlist|spotify|melody|vocals?|gaana)\b/i,
  ],
  [
    "Career",
    /\b(career|job[s]?|interns?|internships?|resume|interviews?|hiring|linkedin|salary|recruitment|placement[s]?|cv)\b/i,
  ],
  [
    "Finance",
    /\b(finance|stocks?|investing|investment[s]?|mutual funds?|markets?|money|tax|equity|ipo|trading|credit cards?|banking|loan|budgeting)\b/i,
  ],
  [
    "Gaming",
    /\b(game[s]?|gameplay|gaming|steam|gta|playstation|xbox|minecraft|far cry)\b/i,
  ],
  [
    "Sports",
    /\b(sport[s]?|cricket|ipl|football|soccer|formula ?1|f1|racing|motorsport|tennis|olympics)\b/i,
  ],
  [
    "Style",
    /\b(clothes|clothing|style|fashion|outfits?|sneakers|shoes|skincare|makeup|haircut|jewell?ery)\b/i,
  ],
  [
    "Relationships",
    /\b(relationships?|couples?|dating|love|wife|husband|girlfriend|boyfriend|marriage|heartbreak|friendship|bestie)\b/i,
  ],
  [
    "Humor",
    /\b(comedy|funny|humou?r|jokes?|memes?|satire|relatable|standup|skits?|parody)\b/i,
  ],
  [
    "AI tools",
    /\b(ai|artificial intelligence|chatgpt|claude|grok|gemini|llm[s]?|kimi|antigravity|prompts?|midjourney|agents?|perplexity)\b/i,
  ],
];
const rules = [
  [
    "Movies & TV",
    /\b(films?|movies?|cinema|netflix|thrillers?|sci-fi|watchlist|anime|series|drama|imdb|documentary|bollywood|hollywood|tv show|season \d+|romcom|webseries|kdrama|ott|movie[s]?recommendations|filmy|imdb\w*)\b/i,
  ],
  ...extraRules,
  [
    "Food",
    /\b(caf[eé]|restaurants?|cook\w*|food\w*|recipes?|pasta|bake|baking|latte|dinner|snacks?|breakfast|lunch|kitchen|ingredients|dessert|coffee|sushi|pizza|paneer|veg|biryani|curry|dosa)\b/i,
  ],
  [
    "Travel",
    /\b(travel\w*|trips?|tours?|hotels?|flights?|beach\w*|itinerary|destinations?|vacation|holiday|backpacking|places to visit|hikes?|trek\w*)\b/i,
  ],
  [
    "Fitness",
    /\b(gym|workouts?|yoga|pilates|running|cardio|fitness|muscle|exercises?)\b/i,
  ],
  [
    "Design",
    /\b(design\w*|typography|figma|ux|ui|interior|photography|decor|architecture|fonts?)\b/i,
  ],
  ["Websites", /\b(websites?|sites?|online tools?|web apps?|urls?)\b/i],
  [
    "Tech",
    /\b(tech\w*|coding|gadgets?|apps?|ai|python|laptop|headphones|camera|iphone|software|programming|github|mac|apple|macbook|finder|android|windows|shortcuts?|chrome|extension|computers?|webdev|excel|powerpoint)\b/i,
  ],
  [
    "Learning",
    /\b(books?|study|learning|courses?|tutorials?|education|mba|college[s]?|student[s]?|academics?|university|scholarship[s]?|exam[s]?|skills?|productivity|tips)\b/i,
  ],
];
export function enrich(record) {
  const r = { ...record };
  const text = [r.title, r.caption, r.summary, r.notes, r.tags]
    .filter(Boolean)
    .join("\n");
  r.links = websites([r.sites, text].join("\n"));
  const names = [
    ...text.matchAll(
      /(?:^|\n|\b)(?:movie|film|series|show|watch|documentary|anime)(?:\s+(?:name|title))?\s*[:=–—-]\s*([^\n|#;.!?]{2,85})/gi,
    ),
  ].map((m) => m[1].trim());
  for (const m of text.matchAll(
    /(?:^|\n)(?:[•*-]|\d+[.)])?\s*([^\n|#]{2,64}?)\s+\((?:19|20)\d{2}\)/g,
  ))
    if (rules[0][1].test(text + " " + r.folders.join(" "))) names.push(m[1]);
  if (rules[0][1].test(text))
    for (const m of text.matchAll(/["“]([^"”\n]{2,65})[”"]/g)) names.push(m[1]);
  r.films = unique(
    (r.movies ? r.movies.split(/[;\n]/) : names).map((n) =>
      n.trim().replace(/^[“"']|[”"']$/g, ""),
    ),
  );
  const infer = (t) =>
    rules.find(([, re]) => re.test(t.replaceAll("_", " ")))?.[0];
  const inFolder = infer(r.folders.join(" "));
  const lead = (r.caption || "").split(/[#\n]/)[0];
  r.topic = categories.includes(r.category)
    ? r.category
    : r.films.length
      ? "Movies & TV"
      : inFolder ||
        infer(lead) ||
        infer(text) ||
        infer(r.author || "") ||
        (r.links.length ? "Websites" : infer(r.folders.join(" "))) ||
        "Other";
  r.topics = unique([
    r.topic,
    r.links.length || /\bwebsites?\b/i.test(text) ? "Websites" : "",
    r.films.length ? "Movies & TV" : "",
  ]);
  r.missing = !(text || r.links.length || r.films.length);
  r.heading =
    r.title ||
    r.films[0] ||
    r.summary ||
    r.caption?.split("\n")[0]?.trim() ||
    r.links[0]?.split("/")[2] ||
    (r.kind === "reel" ? "Reel" : "Post") +
      (r.author ? " by @" + r.author : " · " + r.id);
  r.search = normalize(
    [
      r.id,
      r.author,
      r.heading,
      text,
      ...r.folders,
      ...r.films,
      ...r.links,
      ...r.topics,
    ].join(" "),
  );
  return r;
}
export function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
const stop = new Set(
  "a an the about any can could me please my saved saves save i did do that show find tell give what whatever is are was were of there those for from watch with on at and to you which in list how many all some recommendations have want has where who by reel reels posts post called name names recommended remember this it mentioned mention related suggest suggestions get use using used good best top saw shared through again need".split(
    " ",
  ),
);
const alias = {
  films: "movies",
  film: "movies",
  movie: "movies",
  movies: "movies",
  site: "websites",
  sites: "websites",
  website: "websites",
  web: "websites",
  urls: "websites",
  links: "websites",
  link: "websites",
  recipes: "recipe",
  tools: "tool",
  apps: "app",
  trips: "trip",
  places: "place",
  favorites: "favorite",
  favourites: "favorite",
  favourite: "favorite",
};
export function find(rows, q) {
  const tokens = unique(
    normalize(q)
      .split(" ")
      .filter((s) => !stop.has(s))
      .map((s) => alias[s] || s),
  );
  const match = (r, t) =>
    t === "favorite"
      ? r.star
      : t === "movies"
        ? r.topics.includes("Movies & TV")
        : t === "websites"
          ? r.topics.includes("Websites")
          : r.search.includes(t) ||
            (t.length > 4 &&
              t.endsWith("s") &&
              r.search.includes(t.slice(0, -1))) ||
            (t.length > 5 &&
              t.endsWith("ing") &&
              r.search.includes(t.slice(0, -3))) ||
            (t === "recipe" && r.topic === "Food") ||
            (t === "trip" && r.topic === "Travel");
  return rows.filter((r) => tokens.every((t) => match(r, t)));
}
export function answer(rows, q) {
  const matches = find(rows, q);
  const sites = unique(matches.flatMap((r) => r.links)),
    movies = unique(matches.flatMap((r) => r.films));
  let summary =
    matches.length + " matching save" + (matches.length === 1 ? "" : "s") + ".";
  if (!matches.length)
    summary =
      "No matching saves. Try a shorter phrase, a creator or a collection name.";
  else if (/\b(websites?|sites?|links?|urls?)\b/i.test(q))
    summary += sites.length
      ? " I found " +
        sites.length +
        " distinct web link" +
        (sites.length === 1 ? "" : "s") +
        "."
      : " No explicit website URLs were found in the matching text.";
  else if (/\b(films?|movies?|series|shows?)\b/i.test(q))
    summary += movies.length
      ? " Titles found include " + movies.slice(0, 12).join(", ") + "."
      : " No titles were clearly labeled. Check the matching captions.";
  return { summary, matches, sites };
}
export const demo = [
  [
    "A weekend on the Amalfi Coast",
    "via.lucia",
    "Travel",
    "Dream trips",
    "A two-day itinerary through Positano, Amalfi and Ravello, Italy. Take the ferry between towns and visit the lemon groves.",
  ],
  [
    "3 free websites for designers",
    "pixelbrief",
    "Websites",
    "Creative tools",
    "Find color palettes on coolors.co, free fonts at fonts.google.com and illustrations at undraw.co.",
  ],
  [
    "Sci-fi movies worth watching",
    "framebyframe",
    "Movies & TV",
    "Watchlist",
    "A movie night for fans of space exploration.\nMovie: Interstellar\nFilm: The Martian\nMovie: Arrival",
  ],
  [
    "Creamy tomato rigatoni",
    "pastaclub",
    "Food",
    "Recipes",
    "Dinner in 20 minutes. Toast garlic in olive oil, stir in tomato paste and cream, then toss with rigatoni, basil and Parmesan.",
  ],
  [
    "Neon nights in Tokyo",
    "lensnotes",
    "Design",
    "Inspiration",
    "Street photography in Tokyo, Japan. Use wet pavement to catch reflections and lower exposure to preserve the neon signs.",
  ],
  [
    "Iced matcha at home",
    "dailywhisk",
    "Food",
    "Recipes",
    "Sift matcha, whisk with warm water and pour over ice and oat milk.",
  ],
  [
    "A train trip through the Alps",
    "slowroutes",
    "Travel",
    "Dream trips",
    "Travel by train from Interlaken to Lauterbrunnen, Switzerland. Plan rail connections at sbb.ch.",
  ],
  [
    "How to compare headphones",
    "techminute",
    "Tech",
    "Creative tools",
    "Check noise cancellation, battery life and comfort. Compare listening measurements at rtings.com.",
  ],
  [
    "Road movies for a quiet evening",
    "cutscene",
    "Movies & TV",
    "Watchlist",
    "Movie: Paris, Texas\nMovie: The Straight Story",
  ],
  [
    "A simpler weekly reset",
    "deskdiary",
    "Learning",
    "Inspiration",
    "Write down three priorities for next week. Block time on your calendar and review last week’s notes.",
  ],
  [
    "Salmon sushi rolls",
    "riceandroll",
    "Food",
    "Recipes",
    "A homemade sushi recipe with seasoned rice, cooked salmon, cucumber and avocado.",
  ],
  [
    "Dumbbell basics",
    "formfirst",
    "Fitness",
    "Training",
    "A beginner gym workout with rows, curls and presses.",
  ],
  [
    "Bali beyond the beaches",
    "slowroutes",
    "Travel",
    "Dream trips",
    "Visit the rice terraces of Ubud at sunrise, then explore the morning market.",
  ],
  [
    "Warm minimalist interiors",
    "softspaces",
    "Design",
    "Inspiration",
    "Use linen, oak and indirect lighting to soften a neutral living room.",
  ],
  [
    "Film camera buying guide",
    "lensnotes",
    "Tech",
    "Creative tools",
    "Check the light seals and shutter. Look up vintage cameras at camera-wiki.org.",
  ],
  [
    "Aerial views of the coast",
    "oceanview",
    "Travel",
    "Dream trips",
    "A quiet beach walk on the coast of Portugal.",
  ],
].map(([title, author, category, folder, caption], ix) => ({
  id: "sample" + ix,
  ix,
  title,
  author,
  category,
  caption,
  folders: [folder],
  star: [1, 4, 8, 12].includes(ix),
  date: Date.now() - (ix * 1.8 + 1) * 86400000,
  kind: "reel",
  url: "",
}));

export function sortSaves(list, sort) {
  const byName = (a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  return list.sort((a, b) => {
    if (sort === "A–Z") return byName(a.heading, b.heading);
    if (sort === "Creator")
      return byName(a.author || "~", b.author || "~") || b.date - a.date;
    if (sort === "Collection")
      return (
        byName(a.folders[0] || "~", b.folders[0] || "~") || b.date - a.date
      );
    if (sort === "Topic") return byName(a.topic, b.topic) || b.date - a.date;
    if (sort === "Most links")
      return b.links.length - a.links.length || b.date - a.date;
    if (sort === "Favorites first")
      return Number(b.star) - Number(a.star) || b.date - a.date;
    if (!a.date || !b.date) return Number(!!b.date) - Number(!!a.date);
    return sort === "Oldest" ? a.date - b.date : b.date - a.date;
  });
}
