// 1. The Blacklist
// Add any words here that you want to flag as distractions.
// We use lowercase to make matching easier.
export const BANNED_WORDS = [
  // Social Media
  "facebook", "instagram", "twitter", "tiktok", "reddit", "snapchat", "whatsapp",
  
  // Entertainment
  "netflix", "youtube", "prime video", "hulu", "disney+", "twitch", "spotify",
  
  // Cheating / AI Tools
  "chatgpt", "openai", "bard", "claude", "perplexity", "stack overflow", "quora", "brainly", "chegg",
  
  // Gaming keywords (can be expanded)
  "steam", "discord", "game pass", "roblox"
];

// 2. The Analysis Logic
export function scanTextForDistractions(text: string): { found: boolean; keyword?: string } {
  // Convert text to lowercase so "Netflix" matches "netflix"
  const lowerText = text.toLowerCase();

  // Check if any banned word exists in the text
  const foundWord = BANNED_WORDS.find((word) => lowerText.includes(word));

  if (foundWord) {
    return { found: true, keyword: foundWord };
  }

  return { found: false };
}