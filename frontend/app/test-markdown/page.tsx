"use client";

import MarkdownRenderer from "@/components/iNEWS/MarkdownRenderer";

export default function TestMarkdownPage() {
  const testContent = `# Test Markdown

## Plain Code Block (no language):

\`\`\`
This is a plain code block
No language specified
Should show "CODE" badge
\`\`\`

## Language-Specific Block:

\`\`\`javascript
console.log("This will show the EPIC modal!");
function test() {
  return true;
}
\`\`\`

## Another Language Block:

\`\`\`python
def hello():
    print("Hello World!")
\`\`\`

Regular text here with **bold text** and *italic text*.

Testing mentions: @{interchained} and hashtags #crypto #blockchain

Inline code test: \`console.log('hello')\`

[Link test](https://interchained.org)`;

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0a0a, #1a1a1a)",
      padding: "2rem"
    }}>
      <div style={{
        maxWidth: "800px",
        margin: "0 auto",
        background: "rgba(20, 20, 20, 0.9)",
        border: "1px solid rgba(132, 204, 22, 0.3)",
        borderRadius: "16px",
        padding: "2rem"
      }}>
        <h1 style={{ color: "#84cc16", marginBottom: "2rem" }}>
          Markdown Renderer Test
        </h1>
        
        <MarkdownRenderer content={testContent} />
      </div>
    </div>
  );
}
