// Narration script: the single source for spoken lines, captions (SRT) and narration.md.
// `text` is what the viewer reads as a caption; `say` (optional) is a pronunciation hint for the speech engine only.
// Scenes are recorded in order; the sim scene's pacing follows each line's spoken length.
export const scenes = [
  { id: "hook", title: "Hook", segs: [
    { id: "hook1", text: "One family, one weekend. A parent can't drive Saturday morning, and rain is coming." },
    { id: "hook2", text: "That one change ripples through a ride, a refill and dinner. THREAD keeps every commitment alive." },
  ] },
  { id: "boot", title: "One command", segs: [
    { id: "boot1", text: "One command, npm run demo, starts everything." },
  ] },
  { id: "sim", title: "The simulation", segs: [
    { id: "sim1", text: "This is our simulated Alexa+ experience: an Echo Show for Maya, a phone for Sam. Real MCP clients, real server." },
    { id: "sim2", text: "Maya asks what's on this weekend." },
    { id: "sim3", text: "She can't drive Saturday morning. What does this change affect? The tournament and the refill. Dinner is fine." },
    { id: "sim4", text: "Under the hood, a real JSON-RPC call: POST slash mcp, tools call, report change." },
    { id: "sim5", text: "Maya asks Sam to take the ride. THREAD shares only what Sam needs, and labels what it withheld." },
    { id: "sim6", text: "On Sam's phone, signed in with his own OAuth token, he accepts. The plan is secured, not done." },
    { id: "sim7", text: "For the refill, THREAD offers pharmacy delivery. Nothing is ordered until Maya approves." },
    { id: "sim8", text: "She approves. The pharmacy is simulated; nothing is really ordered." },
    { id: "sim9", text: "Saturday: rain moves the departure." },
    { id: "sim10", text: "Sam arrives and says so, and only then does the tournament resolve." },
  ] },
  { id: "inspector", title: "Inspector proof", segs: [
    { id: "ins1", text: "Proof it's real: the official MCP Inspector, against the same server." },
    { id: "ins2", text: "Initialize negotiates protocol 2025-11-25." },
    { id: "ins3", text: "Exactly eight tools." },
    { id: "ins4", text: "And a real tool call, returning the ripple." },
  ] },
  { id: "auth", title: "OAuth checks", segs: [
    { id: "auth1", text: "OAuth is enforced: no token, 401. A service token can list tools, never call them. And Maya can't answer Sam's handoff." },
  ] },
  { id: "code", title: "Code tour", segs: [
    { id: "code1", text: "The official MCP SDK, with Streamable HTTP." },
    { id: "code2", text: "Tool schemas come straight from thread-core." },
    { id: "code3", text: "The simulator's own MCP client." },
    { id: "code4", text: "And the Agent Skill that says when to call each tool." },
  ] },
  { id: "arch", title: "Architecture", segs: [
    { id: "arch1", text: "The simulator calls a Hono MCP server with OAuth, over thread-core, our open-source engine, and simulated connectors." },
  ] },
  { id: "cdk", title: "AWS CDK stack", segs: [
    { id: "arch2", text: "The AWS stack is a CDK app: Lambda, DynamoDB, Bedrock access. Deployment-ready, synthesized, not deployed." },
  ] },
  { id: "honest", title: "Real versus simulated", segs: [
    { id: "arch3", text: "Real versus simulated: the server, OAuth and engine are real. The Alexa+ device and the connectors are simulated." },
    { id: "arch4", text: "thread-core is Apache 2.0, with a published release." },
  ] },
  { id: "close", title: "Close", segs: [
    { id: "close1", text: "Something changes. THREAD knows what it affects, moves the responsibility, protects the context, and stays until it's done." },
    { id: "close2", text: "Open source, and ready for AWS." },
  ] },
];

// Optional AI story shots (see references/ai-video.md). A scene becomes AI footage with kind "ai-video" and shots, e.g.
//   { id: "hook", title: "Hook", kind: "ai-video",
//     shots: [{ id: "hook-rain", seconds: 8, cast: ["maya"], prompt: "Medium shot. She stands at a rain-streaked kitchen window at dawn, phone in hand, and lets out a slow breath. Slow push-in." }],
//     segs: [{ id: "hook1", text: "..." }] }
// `aiVideo.cast` holds one fixed description per person, pasted unchanged into every prompt and used for one reference still
// per person (a Flow Ingredient, or video/ai-video/cast/<name>.png for the API route), so people stay consistent.
// `seconds` is 4-15 (Omni Flash 1.2 makes 3-15 s clips).
// AI footage shows the story world only, never the product, its UI or its results.
export const aiVideo = {
  // realism: describe real footage (camera, lens, motivated light, lived-in detail, real-time motion), not "cinematic, 8K, hyperrealistic"
  style: "Observational documentary footage, handheld at eye level on a 35mm lens with slight natural sway. Motivated natural light from the window, muted colors, soft contrast, subtle film grain. A lived-in, slightly untidy real home. Natural skin texture. Real-time motion; people are absorbed in the moment and never look at the camera.",
  cast: {
    maya: "Maya, a woman in her late thirties with shoulder-length dark curly hair, wearing a mustard cardigan over a grey t-shirt",
  },
};

// Speech-engine pronunciation hints (caption text is never altered).
const say = [
  [/Alexa\+/g, "Alexa plus"], [/\bMCP\b/g, "M C P"], [/\bnpm\b/g, "N P M"], [/\bOAuth\b/g, "Oh Auth"],
  [/JSON-RPC/g, "JSON R P C"], [/\bPOST\b/g, "post"], [/slash mcp/g, "slash M C P"],
  [/\b401\b/g, "four oh one"], [/2025-11-25/g, "twenty twenty five, eleven, twenty five"],
  [/thread-core/g, "thread core"], [/Apache 2\.0/g, "Apache two point oh"], [/\bAWS\b/g, "A W S"], [/\bCDK\b/g, "C D K"],
  [/\bHono\b/g, "Hono"], [/DynamoDB/g, "Dynamo D B"], [/\bAPI\b/g, "A P I"],
];
export const spoken = (seg) => seg.say ?? say.reduce((t, [re, to]) => t.replace(re, to), seg.text);

// Pronunciation hints for the neural voice (spell out acronyms; caption text is never altered).
const sayHuman = [
  [/Alexa\+/g, "Alexa plus"], [/\bMCP\b/g, "M-C-P"], [/\bnpm\b/g, "N-P-M"], [/\bOAuth\b/g, "O-Auth"],
  [/JSON-RPC/g, "JSON-R-P-C"], [/slash mcp/g, "slash M-C-P"], [/\b401\b/g, "four-oh-one"],
  [/2025-11-25/g, "twenty twenty-five, eleven, twenty-five"], [/Apache 2\.0/g, "Apache two point oh"],
  [/\bAWS\b/g, "A-W-S"], [/\bCDK\b/g, "C-D-K"], [/thread-core/g, "thread core"],
];
export const spokenHuman = (seg) => sayHuman.reduce((t, [re, to]) => t.replace(re, to), seg.text);
