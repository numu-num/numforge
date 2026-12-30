/*
  ============================================================
  SITE CONTENT
  All the text on the site lives here. Edit this file, commit,
  and the site updates within a minute or two.
  Text may contain small bits of HTML, e.g. <em>word</em>
  (shown in the accent colour).
  ============================================================
*/
const SITE = {

  tagline: "Games forged from the machine down.",
  intro: "NumForge is an independent game studio building worlds where the systems <em>mean something</em>.",

  // ---------- games ----------
  // Nothing about the games is public: the name, details and art are encrypted in vault/ (see README).
  // title: null shows the game as "unnamed project" until the password is typed.
  games: [
    { id: "project-1", title: null }
  ],

  // ---------- devlog ----------
  // Put NEW entries at the TOP. Dates as YYYY-MM-DD.
  // game: optional, "project-1" (shows a tag).
  // locked: true hides the title and text until the password is typed (the words never go in this file).
  devlog: [
    { id: "log-4", date: "2026-12-30", game: "project-1", locked: true },
    { id: "log-3", date: "2026-12-29", game: "project-1", locked: true },
    { id: "log-2", date: "2026-12-28", game: "project-1", locked: true },
    { date: "2026-12-17", title: "NumForge goes online", text: "The studio finally has a home on the web. From now on, progress on the game gets logged here." },
    { id: "log-1", date: "2026-12-16", game: "project-1", locked: true }
  ],

  // ---------- about ----------
  about: {
    lead: "NumForge is a one-person indie studio run by <em>numnum</em>.",
    // link to the founder's personal portfolio (shown as a button under the text)
    portfolio: { label: "visit numnum's portfolio", url: "https://numnum.dev" },
    text: [
      "The studio is working on its first project. The name and details are locked behind a password for now.",
      "Everything is made in-house with Unreal Engine 5 and Blender."
    ],
    principles: [
      { title: "Mechanics mean something", text: "A system should say something about the world it lives in, not just fill a menu." },
      { title: "Small scope, finished", text: "One complete level teaches more than ten half-built ones." }
    ],
    tools: ["Unreal Engine 5", "Blender", "Daz 3D"]
  }
};
