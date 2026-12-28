export const topics = [
  "AI research",
  "Machine learning",
  "Computer science",
  "Systems",
  "Gaming tech",
  "Hackathons",
  "AI news",
];
export const seeds = [
  [
    "Serve language models with vLLM",
    "https://docs.vllm.ai/",
    3,
    "InferenceForge",
  ],
  [
    "Train agents in Unity ML-Agents",
    "https://github.com/Unity-Technologies/ml-agents",
    4,
    "GameMind",
  ],
  [
    "Explore the Raft consensus algorithm",
    "https://raft.github.io/",
    2,
    "MiniDynamo",
  ],
  [
    "Track objects across video frames",
    "https://docs.ultralytics.com/modes/track/",
    1,
    "Volley AI",
  ],
  ["Browse student hackathons", "https://mlh.io/", 5, ""],
  ["Discover daily research papers", "https://huggingface.co/papers", 0, ""],
  [
    "Read Google DeepMind announcements",
    "https://deepmind.google/blog/",
    6,
    "",
  ],
].map(([title, url, i, project]: any) => ({
  title,
  url,
  topic: topics[i],
  project,
}));
