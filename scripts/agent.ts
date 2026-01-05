// scripts/agent.ts
import { ChatGroq } from "@langchain/groq";
import { TavilySearch } from "@langchain/tavily";
import { HumanMessage } from "@langchain/core/messages";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

// Load environment variables locally
dotenv.config({ path: '.env.local' });

// 1. Setup Keys
// Use GROQ_API_KEY instead of OPENAI_API_KEY
if (!process.env.GROQ_API_KEY || !process.env.TAVILY_API_KEY) {
  throw new Error("Missing API Keys. Make sure GROQ_API_KEY and TAVILY_API_KEY are set.");
}

// 2. Initialize Groq (The Free Brain)
const llm = new ChatGroq({
  // Llama 3.3 70B is powerful and currently free on Groq
  model: "llama-3.3-70b-versatile", 
  temperature: 0,
  apiKey: process.env.GROQ_API_KEY,
});

// Initialize Tavily (The Searcher)
const searchTool = new TavilySearch({
  maxResults: 5,
  // apiKey is read automatically from process.env.TAVILY_API_KEY
});

async function runHunt() {
  console.log("🕵️  Groq Agent starting the hunt...");

  const queries = [
    // specialized Indian startup news sites
    'site:inc42.com "seed funding" "raised" last week',
    'site:yourstory.com "funding" "raised" last week',
    'site:entrackr.com "funding" "raised" last week',
    
    // Social media hunting with location filters
    'site:twitter.com "we just raised" "seed" "India" -filter:replies',
    'site:linkedin.com "happy to announce" "raised" "seed" "India"',
    
    // General startup forums with currency/location keywords
    'site:reddit.com/r/startups "raised" "India" "INR" "Crore"',
    'site:techcrunch.com "India" "funding" "seed" last week'
  ];

  let rawResults = [];

  // 3. Gather Data
  for (const query of queries) {
    console.log(`Searching: ${query}`);
    try {
      // Pass input as an object
      const result = await searchTool.invoke({ query: query });
      rawResults.push(result);
    } catch (e) {
      console.error(`Error searching ${query}:`, e);
    }
  }

  // 4. Filter with Groq (Llama 3.3)
  const context = JSON.stringify(rawResults);
  
 const prompt = `
    You are a Venture Capital Scout focusing on the INDIAN Ecosystem.
    I have scraped news sites and social media.
    
    Raw Data: ${context}
    
    Instructions:
    1. PRIORITIZE Indian Startups (look for cities like Bengaluru, Delhi, Mumbai, Gurgaon, Pune).
    2. FOCUS on "Seed", "Pre-Seed", or "Angel" rounds.
    3. EXTRACT the location if available (e.g., "Bengaluru, India").
    4. Ignore "Series B" or later (too big) and general stock market news.
    5. Convert amounts in INR/Crores to approx USD if possible (e.g., "₹8 Cr (~$1M)").
    
    Output Schema (JSON Array): 
    [{ 
      "title": "string", 
      "amount": "string", 
      "round": "string (e.g. Seed, Pre-seed)", 
      "location": "string (e.g. Bengaluru)",
      "source": "string", 
      "summary": "string", 
      "date": "string" 
    }]

    Return ONLY raw JSON. No markdown.
  `;

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    
    // Clean up response (Llama sometimes adds generic text before/after JSON)
    let cleanJson = response.content.toString();
    
    // Regex to extract just the JSON part if the model chats too much
    const jsonMatch = cleanJson.match(/\[.*\]/s);
    if (jsonMatch) {
      cleanJson = jsonMatch[0];
    }

    // Validate if it parses
    JSON.parse(cleanJson);

    // 5. Save to File
    const outputPath = path.join(process.cwd(), "src", "data", "funding.json");
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    fs.writeFileSync(outputPath, cleanJson);
    console.log("✅ Data saved to src/data/funding.json");
    
  } catch (error) {
    console.error("Error processing with Groq:", error);
  }
}

runHunt();