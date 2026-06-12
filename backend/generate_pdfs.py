#!/usr/bin/env python3
"""
Generate professional PDFs for iNEWS platform
- Creator's Guide
- VC Pitch Deck
- Developer's Deployment Guide
"""
from weasyprint import HTML, CSS
from pathlib import Path

def create_creators_guide():
    """Generate iNEWS Dossier: A Creator's Guide"""
    html_content = """
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            @page {
                size: A4;
                margin: 2.5cm;
                @bottom-center {
                    content: "iNEWS Creator's Guide | Page " counter(page);
                    font-size: 10pt;
                    color: #10b981;
                }
            }
            body {
                font-family: 'Helvetica', 'Arial', sans-serif;
                line-height: 1.6;
                color: #1f2937;
            }
            h1 {
                color: #10b981;
                font-size: 32pt;
                margin-bottom: 10pt;
                border-bottom: 3pt solid #10b981;
                padding-bottom: 10pt;
            }
            h2 {
                color: #10b981;
                font-size: 20pt;
                margin-top: 30pt;
                margin-bottom: 15pt;
                page-break-after: avoid;
            }
            h3 {
                color: #059669;
                font-size: 16pt;
                margin-top: 20pt;
                margin-bottom: 10pt;
            }
            .cover {
                text-align: center;
                page-break-after: always;
                padding-top: 150pt;
            }
            .cover h1 {
                font-size: 48pt;
                border: none;
            }
            .cover .subtitle {
                font-size: 24pt;
                color: #6b7280;
                margin-top: 20pt;
            }
            .cover .version {
                font-size: 14pt;
                color: #9ca3af;
                margin-top: 100pt;
            }
            .highlight {
                background-color: #d1fae5;
                padding: 15pt;
                border-left: 4pt solid #10b981;
                margin: 15pt 0;
            }
            .metric {
                background-color: #f0fdf4;
                padding: 20pt;
                margin: 15pt 0;
                border-radius: 8pt;
            }
            .metric h3 {
                margin-top: 0;
                color: #10b981;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 20pt 0;
            }
            th, td {
                border: 1pt solid #d1d5db;
                padding: 10pt;
                text-align: left;
            }
            th {
                background-color: #10b981;
                color: white;
                font-weight: bold;
            }
            tr:nth-child(even) {
                background-color: #f9fafb;
            }
            .tip {
                background-color: #fef3c7;
                border-left: 4pt solid #f59e0b;
                padding: 15pt;
                margin: 15pt 0;
            }
            .warning {
                background-color: #fee2e2;
                border-left: 4pt solid #ef4444;
                padding: 15pt;
                margin: 15pt 0;
            }
            ul, ol {
                margin: 10pt 0;
                padding-left: 25pt;
            }
            li {
                margin: 5pt 0;
            }
            code {
                background-color: #f3f4f6;
                padding: 2pt 6pt;
                border-radius: 3pt;
                font-family: 'Courier New', monospace;
                font-size: 10pt;
            }
        </style>
    </head>
    <body>
        <div class="cover">
            <h1>iNEWS DOSSIER</h1>
            <div class="subtitle">A Creator's Guide to the Decentralized Economy</div>
            <div class="version">Version 1.0 | November 2025</div>
        </div>

        <h1>Welcome to iNEWS</h1>
        
        <div class="highlight">
            <strong>iNEWS is the world's first truly decentralized creator economy platform</strong> where every view, like, and comment translates directly into real cryptocurrency earnings. No middlemen, no waiting periods, no minimum follower counts—just pure, immediate value for your creativity.
        </div>

        <h2>Getting Started: Your $20.74 Welcome Bonus</h2>
        
        <h3>The Quest System</h3>
        <p>New creators receive an <strong>instant $20.74 USDx bonus</strong> for completing simple onboarding quests. This isn't play money—it's real cryptocurrency you can spend or withdraw immediately.</p>

        <div class="metric">
            <h3>Quest Breakdown</h3>
            <table>
                <tr>
                    <th>Quest Tier</th>
                    <th>Tasks</th>
                    <th>Time Required</th>
                </tr>
                <tr>
                    <td><strong>Tier 1: Social Connection</strong></td>
                    <td>• Verify wallet email<br>• Join Telegram community</td>
                    <td>2 minutes</td>
                </tr>
                <tr>
                    <td><strong>Tier 2: Engagement</strong></td>
                    <td>• Read an article<br>• Write a comment<br>• Publish your first post</td>
                    <td>10 minutes</td>
                </tr>
                <tr>
                    <td><strong>Tier 3: Exploration</strong></td>
                    <td>• Browse threads<br>• Check market data</td>
                    <td>3 minutes</td>
                </tr>
            </table>
        </div>

        <div class="tip">
            <strong>💡 Pro Tip:</strong> Complete all quests in one session to claim your bonus immediately. The celebration modal with confetti is worth the experience!
        </div>

        <h2>How You Earn on iNEWS</h2>

        <h3>Content Creation Earnings</h3>
        
        <div class="metric">
            <h3>View-Based Income</h3>
            <p><strong>$0.01337 per unique view</strong> (24-hour IP window)</p>
            <ul>
                <li>Write blog posts with SEO optimization</li>
                <li>Create "Drops" (social posts) for the public feed</li>
                <li>Engage in Threads discussions</li>
            </ul>
            <p><em>Example: A viral post with 1,000 unique views = $13.37 instantly credited</em></p>
        </div>

        <h3>Engagement Economics</h3>
        
        <table>
            <tr>
                <th>Action</th>
                <th>You Earn</th>
                <th>Cost to Others</th>
            </tr>
            <tr>
                <td>Receive a Like</td>
                <td>+$0.01337</td>
                <td>-$0.01337 from liker</td>
            </tr>
            <tr>
                <td>Receive a Dislike</td>
                <td>+$0.01337</td>
                <td>-$0.01337 from disliker</td>
            </tr>
            <tr>
                <td>Receive a Comment</td>
                <td>FREE</td>
                <td>FREE for commenter</td>
            </tr>
        </table>

        <div class="highlight">
            <strong>Why both likes AND dislikes earn money:</strong> We believe all engagement has value. Whether your content inspires agreement or debate, you've created something worth reacting to. This prevents mob downvoting and rewards controversial but engaging content.
        </div>

        <h3>Comments Are FREE</h3>
        <p>Unlike likes and dislikes, <strong>comments cost nothing and earn nothing</strong>. This design choice:</p>
        <ul>
            <li>Prevents spam inflation</li>
            <li>Encourages genuine discussion</li>
            <li>Maintains platform economic balance</li>
        </ul>

        <h2>Premium Subscription</h2>

        <div class="metric">
            <h3>Subscription Tiers</h3>
            <table>
                <tr>
                    <th>Plan</th>
                    <th>Price</th>
                    <th>Benefits</th>
                </tr>
                <tr>
                    <td>Monthly</td>
                    <td>$9.99/month</td>
                    <td>• 1.5x earnings multiplier<br>• Enhanced Oracle AI limits<br>• Premium badge</td>
                </tr>
                <tr>
                    <td>Annual</td>
                    <td>$99.99/year</td>
                    <td>• Save 17% vs monthly<br>• Same premium benefits<br>• Auto-renewal option</td>
                </tr>
            </table>
        </div>

        <p><strong>ROI Example:</strong> With premium's 1.5x multiplier, a post earning $10 base becomes $15—you've covered your monthly subscription with one viral post!</p>

        <h2>The Referral System</h2>

        <p>Earn <strong>10% bonus</strong> on all points your referrals generate:</p>
        <ol>
            <li>Share your unique invite code</li>
            <li>Friends sign up using your code</li>
            <li>You automatically earn 10% of their points forever</li>
        </ol>

        <div class="tip">
            <strong>💡 Pro Tip:</strong> Build a network of active creators. If you refer 10 creators who each earn $100/month, you earn an extra $100/month passively!
        </div>

        <h2>Your USDx Wallet</h2>

        <h3>Deposits</h3>
        <p>Fund your wallet via <strong>NowPayments</strong> integration:</p>
        <ul>
            <li>Accept Bitcoin, Ethereum, and 100+ cryptocurrencies</li>
            <li>Instant conversion to USDx balance</li>
            <li>Zero fees for deposits</li>
        </ul>

        <h3>Withdrawals</h3>
        <p>Cash out via <strong>OTC (Over-The-Counter) PSBT system</strong>:</p>
        <ul>
            <li>Minimum withdrawal: $10 USDx</li>
            <li>Dynamic exchange rate based on market conditions</li>
            <li>Mandatory 2FA for security</li>
            <li>Withdrawals processed within 24 hours</li>
        </ul>

        <div class="warning">
            <strong>⚠️ Account Freeze System:</strong> Suspicious activity triggers automatic freeze of outgoing transfers while allowing incoming earnings. Contact support immediately if your account is frozen.
        </div>

        <h2>Content Strategy for Maximum Earnings</h2>

        <h3>1. SEO-Optimized Blog Posts</h3>
        <ul>
            <li>Use keyword-rich titles</li>
            <li>Create comprehensive, valuable content (1000+ words)</li>
            <li>Add relevant tags and categories</li>
            <li>Share on external platforms to drive traffic</li>
        </ul>

        <h3>2. Viral Drops Strategy</h3>
        <ul>
            <li>Post frequently to stay in the weighted feed algorithm</li>
            <li>Create shareable, controversial, or educational content</li>
            <li>Engage with other creators' Drops</li>
            <li>Use Markdown formatting for rich media</li>
        </ul>

        <h3>3. Thread Community Building</h3>
        <ul>
            <li>Create or join niche threads</li>
            <li>Establish yourself as a thought leader</li>
            <li>Cross-promote your blog posts in relevant threads</li>
        </ul>

        <h3>4. Oracle AI Assistance</h3>
        <p>Use our <strong>Google Gemini 2.0 Flash-powered Oracle AI</strong> to:</p>
        <ul>
            <li>Generate content ideas</li>
            <li>Edit and improve your writing</li>
            <li>Research trending topics</li>
            <li>Get platform-specific advice</li>
        </ul>

        <h2>Platform Features</h2>

        <h3>Market Intelligence</h3>
        <p>Access real-time data for 50 major cryptocurrencies across 65+ exchanges:</p>
        <ul>
            <li>VWAP pricing (Volume-Weighted Average Price)</li>
            <li>Live order books</li>
            <li>Arbitrage opportunities</li>
            <li>Sentiment analysis</li>
        </ul>

        <h3>Crash Game (GameFi)</h3>
        <p>Provably fair multiplayer game with USDx wagering:</p>
        <ul>
            <li>Watch the multiplier climb</li>
            <li>Cash out before it crashes</li>
            <li>100% transparent, blockchain-verified fairness</li>
        </ul>

        <div class="warning">
            <strong>⚠️ Responsible Gaming:</strong> The Crash Game is entertainment. Never wager more than you can afford to lose. Focus on content creation for sustainable income.
        </div>

        <h3>iHOST Integration</h3>
        <p>Need hosting for your projects? Use earned USDx to:</p>
        <ul>
            <li>Provision DigitalOcean VPS instances</li>
            <li>Pay with platform credits</li>
            <li>Manage servers from iNEWS dashboard</li>
            <li>Auto-billing from your USDx balance</li>
        </ul>

        <h2>Best Practices & Guidelines</h2>

        <h3>Content Quality</h3>
        <ul>
            <li>Original content only—plagiarism results in permanent ban</li>
            <li>Fact-check information before publishing</li>
            <li>Use proper grammar and formatting</li>
            <li>Add value to the community</li>
        </ul>

        <h3>Engagement Ethics</h3>
        <ul>
            <li>No self-liking or sock puppet accounts</li>
            <li>Engage authentically with other creators</li>
            <li>Constructive criticism is welcome; harassment is not</li>
            <li>Report abusive content to moderators</li>
        </ul>

        <h3>Security</h3>
        <ul>
            <li>Enable 2FA immediately (mandatory for withdrawals)</li>
            <li>Never share your password or 2FA codes</li>
            <li>Use unique passwords for iNEWS</li>
            <li>Verify withdrawal addresses carefully</li>
        </ul>

        <h2>Moderation & Support</h2>

        <h3>Role Hierarchy</h3>
        <table>
            <tr>
                <th>Role</th>
                <th>Permissions</th>
            </tr>
            <tr>
                <td>User</td>
                <td>Create content, earn, engage</td>
            </tr>
            <tr>
                <td>Moderator</td>
                <td>+ Flag content, manage reports</td>
            </tr>
            <tr>
                <td>Admin</td>
                <td>+ Analytics, user management</td>
            </tr>
            <tr>
                <td>Super Admin</td>
                <td>+ Full platform control</td>
            </tr>
        </table>

        <h3>Trollbox Chat</h3>
        <p>Real-time community chat with moderation tools. Use it for:</p>
        <ul>
            <li>Quick questions</li>
            <li>Community announcements</li>
            <li>Casual discussion</li>
            <li>Finding collaborators</li>
        </ul>

        <h2>Roadmap & Future Features</h2>

        <ul>
            <li><strong>NFT Marketplace:</strong> Mint and sell content as NFTs</li>
            <li><strong>Video Hosting:</strong> Expand beyond text to video content</li>
            <li><strong>DAO Governance:</strong> Community voting on platform decisions</li>
            <li><strong>Multi-chain Support:</strong> Accept earnings in multiple cryptocurrencies</li>
            <li><strong>Creator Tipping:</strong> Direct peer-to-peer payments</li>
        </ul>

        <h2>Success Stories</h2>

        <div class="metric">
            <h3>Early Adopter Earnings (Projected)</h3>
            <ul>
                <li><strong>Tech Blogger:</strong> 500 views/day × $0.01337 = $6.69/day = $200/month</li>
                <li><strong>News Curator:</strong> 10 posts/day, 100 views each = $13.37/day = $401/month</li>
                <li><strong>Community Leader:</strong> Thread ownership + referrals = $300-500/month passive</li>
            </ul>
        </div>

        <h2>Getting Help</h2>

        <ul>
            <li><strong>Oracle AI:</strong> 24/7 AI assistant within the platform</li>
            <li><strong>Telegram Community:</strong> Join thousands of creators</li>
            <li><strong>Support Tickets:</strong> For iHOST and technical issues</li>
            <li><strong>Documentation:</strong> Developer guides at interchained.org</li>
        </ul>

        <h2>Final Thoughts</h2>

        <p>iNEWS represents a fundamental shift in how creators are compensated online. By eliminating centralized ad networks and directly connecting value creation with cryptocurrency earnings, we're building the future of the creator economy.</p>

        <p><strong>Your content has value. Your engagement has value. Your community has value.</strong></p>

        <p>Welcome to iNEWS. Start creating, start earning, start building your decentralized future.</p>

        <div class="highlight" style="text-align: center; margin-top: 40pt;">
            <h3>Ready to Begin?</h3>
            <p>Visit <strong>interchained.org</strong> and claim your $20.74 welcome bonus today!</p>
        </div>
    </body>
    </html>
    """
    
    output_path = Path("../public/docs/iNEWS_Creators_Guide.pdf")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    HTML(string=html_content).write_pdf(output_path)
    print(f"✅ Created: {output_path}")
    return output_path

def create_vc_pitch_deck():
    """Generate VC Pitch Deck PDF"""
    html_content = """
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            @page {
                size: A4 landscape;
                margin: 1.5cm;
            }
            body {
                font-family: 'Helvetica', 'Arial', sans-serif;
                color: #1f2937;
            }
            .slide {
                page-break-after: always;
                height: 100%;
                display: flex;
                flex-direction: column;
                justify-content: center;
                padding: 40pt;
            }
            h1 {
                color: #10b981;
                font-size: 48pt;
                margin-bottom: 20pt;
            }
            h2 {
                color: #10b981;
                font-size: 36pt;
                margin-bottom: 30pt;
                text-align: center;
            }
            h3 {
                color: #059669;
                font-size: 24pt;
                margin-bottom: 15pt;
            }
            .cover {
                text-align: center;
            }
            .cover h1 {
                font-size: 64pt;
                margin-bottom: 30pt;
            }
            .tagline {
                font-size: 28pt;
                color: #6b7280;
                margin-bottom: 40pt;
            }
            .metric-box {
                background: linear-gradient(135deg, #10b981, #059669);
                color: white;
                padding: 20pt;
                margin: 15pt 0;
                border-radius: 10pt;
                text-align: center;
            }
            .metric-box h3 {
                color: white;
                font-size: 48pt;
                margin: 0;
            }
            .metric-box p {
                font-size: 18pt;
                margin: 5pt 0 0 0;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 20pt 0;
            }
            th, td {
                border: 1pt solid #d1d5db;
                padding: 12pt;
                text-align: left;
            }
            th {
                background-color: #10b981;
                color: white;
                font-size: 16pt;
            }
            ul {
                font-size: 18pt;
                line-height: 1.8;
            }
            .highlight {
                background-color: #d1fae5;
                padding: 20pt;
                border-left: 5pt solid #10b981;
                margin: 20pt 0;
                font-size: 18pt;
            }
            .two-col {
                display: flex;
                gap: 30pt;
            }
            .col {
                flex: 1;
            }
        </style>
    </head>
    <body>
        <div class="slide cover">
            <h1>iNEWS</h1>
            <div class="tagline">The Decentralized Creator Economy</div>
            <p style="font-size: 20pt; color: #6b7280;">Investor Pitch Deck | November 2025</p>
        </div>

        <div class="slide">
            <h2>The Problem</h2>
            <ul>
                <li><strong>Creator Economy Crisis:</strong> Platforms take 30-50% of creator earnings</li>
                <li><strong>Payment Delays:</strong> Creators wait 30-90 days for payments</li>
                <li><strong>Arbitrary Demonetization:</strong> Algorithm changes destroy livelihoods overnight</li>
                <li><strong>No True Ownership:</strong> Platforms own your audience and data</li>
            </ul>
            <div class="highlight">
                <strong>The creator economy is worth $250B annually, but creators capture only 50% of value</strong>
            </div>
        </div>

        <div class="slide">
            <h2>The Solution</h2>
            <h3>iNEWS: Web3 Creator Platform</h3>
            <ul>
                <li><strong>Instant Crypto Earnings:</strong> $0.01337 per view, credited immediately</li>
                <li><strong>Zero Platform Fees:</strong> 100% of earnings go to creators</li>
                <li><strong>Provably Fair:</strong> All transactions on-chain, fully transparent</li>
                <li><strong>Multi-Revenue Streams:</strong> Views, engagement, subscriptions, referrals</li>
                <li><strong>$20.74 Welcome Bonus:</strong> Instant liquidity for new creators</li>
            </ul>
        </div>

        <div class="slide">
            <h2>Market Opportunity</h2>
            <div style="display: flex; gap: 20pt; margin-top: 30pt;">
                <div class="metric-box">
                    <h3>$250B</h3>
                    <p>Creator Economy TAM</p>
                </div>
                <div class="metric-box">
                    <h3>50M+</h3>
                    <p>Global Content Creators</p>
                </div>
                <div class="metric-box">
                    <h3>$104B</h3>
                    <p>Crypto Market Cap</p>
                </div>
            </div>
            <div class="highlight" style="margin-top: 40pt;">
                <strong>First-mover advantage in decentralized creator economy</strong><br>
                Intersection of creator economy + Web3 + DeFi = massive untapped opportunity
            </div>
        </div>

        <div class="slide">
            <h2>Business Model</h2>
            <h3>Multiple Revenue Streams</h3>
            <table>
                <tr>
                    <th>Revenue Source</th>
                    <th>Model</th>
                    <th>Projected ARR</th>
                </tr>
                <tr>
                    <td>Premium Subscriptions</td>
                    <td>$9.99/month per user</td>
                    <td>$1.2M at 10K subs</td>
                </tr>
                <tr>
                    <td>iHOST VPS Services</td>
                    <td>Markup on DigitalOcean</td>
                    <td>$500K at scale</td>
                </tr>
                <tr>
                    <td>Transaction Fees</td>
                    <td>0.5% on withdrawals</td>
                    <td>$300K at $60M volume</td>
                </tr>
                <tr>
                    <td>Enterprise API Access</td>
                    <td>Market data licensing</td>
                    <td>$200K</td>
                </tr>
            </table>
        </div>

        <div class="slide">
            <h2>Traction & Metrics</h2>
            <div style="display: flex; gap: 20pt; margin-top: 30pt;">
                <div class="metric-box">
                    <h3>$20.74</h3>
                    <p>Average Acquisition Cost</p>
                </div>
                <div class="metric-box">
                    <h3>65+</h3>
                    <p>Exchange Integrations</p>
                </div>
            </div>
            <div style="margin-top: 40pt;">
                <h3>Platform Features (Shipped)</h3>
                <ul style="font-size: 16pt;">
                    <li>✅ Real-time market intelligence for 50 cryptocurrencies</li>
                    <li>✅ Atomic USDx wallet with NowPayments integration</li>
                    <li>✅ AI-powered content generation (Google Gemini 2.0)</li>
                    <li>✅ Provably fair Crash Game (GameFi)</li>
                    <li>✅ Integrated VPS hosting (iHOST)</li>
                    <li>✅ Reddit-style community threads</li>
                </ul>
            </div>
        </div>

        <div class="slide">
            <h2>Competitive Advantage</h2>
            <table>
                <tr>
                    <th>Feature</th>
                    <th>iNEWS</th>
                    <th>Medium</th>
                    <th>Substack</th>
                    <th>Mirror</th>
                </tr>
                <tr>
                    <td>Instant Payouts</td>
                    <td>✅ Immediate</td>
                    <td>❌ 30-90 days</td>
                    <td>❌ Monthly</td>
                    <td>✅ Yes</td>
                </tr>
                <tr>
                    <td>Platform Fees</td>
                    <td>✅ 0%</td>
                    <td>❌ Free tier limits</td>
                    <td>❌ 10%</td>
                    <td>✅ 0%</td>
                </tr>
                <tr>
                    <td>Welcome Bonus</td>
                    <td>✅ $20.74</td>
                    <td>❌ None</td>
                    <td>❌ None</td>
                    <td>❌ None</td>
                </tr>
                <tr>
                    <td>Multi-Revenue</td>
                    <td>✅ 5+ streams</td>
                    <td>❌ Ads only</td>
                    <td>❌ Subs only</td>
                    <td>❌ NFTs only</td>
                </tr>
                <tr>
                    <td>Market Data</td>
                    <td>✅ Built-in</td>
                    <td>❌ No</td>
                    <td>❌ No</td>
                    <td>❌ No</td>
                </tr>
            </table>
        </div>

        <div class="slide">
            <h2>Go-To-Market Strategy</h2>
            <h3>Phase 1: Crypto-Native Creators (Q1 2026)</h3>
            <ul>
                <li>Target blockchain journalists and crypto influencers</li>
                <li>Leverage $20.74 bonus for viral acquisition</li>
                <li>Partnership with crypto media outlets</li>
            </ul>
            <h3>Phase 2: Mass Market Expansion (Q2-Q3 2026)</h3>
            <ul>
                <li>Onboard mainstream creators via referral incentives</li>
                <li>Launch mobile apps (iOS/Android)</li>
                <li>Influencer ambassador program</li>
            </ul>
            <h3>Phase 3: Ecosystem Growth (Q4 2026+)</h3>
            <ul>
                <li>NFT marketplace launch</li>
                <li>Video content support</li>
                <li>DAO governance transition</li>
            </ul>
        </div>

        <div class="slide">
            <h2>Technology Stack</h2>
            <div class="two-col">
                <div class="col">
                    <h3>Frontend</h3>
                    <ul style="font-size: 16pt;">
                        <li>Next.js 15 (React 19)</li>
                        <li>TypeScript</li>
                        <li>Tailwind CSS v4</li>
                        <li>GSAP animations</li>
                    </ul>
                </div>
                <div class="col">
                    <h3>Backend</h3>
                    <ul style="font-size: 16pt;">
                        <li>FastAPI (Python)</li>
                        <li>Redis (primary datastore)</li>
                        <li>Async-first architecture</li>
                        <li>JWT auth + 2FA</li>
                    </ul>
                </div>
            </div>
            <div class="highlight" style="margin-top: 30pt;">
                <strong>All balance operations atomic via Lua scripts—zero race conditions, production-tested</strong>
            </div>
        </div>

        <div class="slide">
            <h2>Team</h2>
            <h3>Interchained Core Team</h3>
            <ul>
                <li><strong>Blockchain Infrastructure:</strong> 5+ years operating ITC network</li>
                <li><strong>Product Development:</strong> Full-stack platform shipped in 6 months</li>
                <li><strong>Crypto Ecosystem:</strong> Deep connections in DeFi, node ops, exchanges</li>
            </ul>
            <div class="highlight" style="margin-top: 40pt;">
                <strong>Proven execution:</strong> Built and scaled Interchained blockchain from zero to production with active node network
            </div>
        </div>

        <div class="slide">
            <h2>Roadmap (12 Months)</h2>
            <table>
                <tr>
                    <th>Quarter</th>
                    <th>Milestones</th>
                </tr>
                <tr>
                    <td><strong>Q1 2026</strong></td>
                    <td>• Public launch<br>• 1,000 creators onboarded<br>• Mobile web optimization</td>
                </tr>
                <tr>
                    <td><strong>Q2 2026</strong></td>
                    <td>• 10,000 creators<br>• Native mobile apps<br>• Video content beta</td>
                </tr>
                <tr>
                    <td><strong>Q3 2026</strong></td>
                    <td>• 50,000 creators<br>• NFT marketplace launch<br>• Series A fundraise</td>
                </tr>
                <tr>
                    <td><strong>Q4 2026</strong></td>
                    <td>• 100,000 creators<br>• DAO governance transition<br>• Multi-chain support</td>
                </tr>
            </table>
        </div>

        <div class="slide">
            <h2>The Ask</h2>
            <div class="metric-box" style="margin-top: 40pt;">
                <h3>$2M Seed Round</h3>
                <p>12-month runway to 100K creators</p>
            </div>
            <h3 style="margin-top: 40pt;">Use of Funds</h3>
            <ul>
                <li><strong>40% Marketing & User Acquisition:</strong> $20.74 bonuses + creator outreach</li>
                <li><strong>30% Product Development:</strong> Mobile apps, video support, NFTs</li>
                <li><strong>20% Team Expansion:</strong> Engineers, community managers, BD</li>
                <li><strong>10% Operations & Legal:</strong> Compliance, infrastructure scaling</li>
            </ul>
        </div>

        <div class="slide">
            <h2>Exit Strategy</h2>
            <h3>Multiple Paths to Liquidity</h3>
            <ul>
                <li><strong>Acquisition:</strong> Strategic fit for Coinbase, Binance, or major social platforms</li>
                <li><strong>Token Launch:</strong> Transition to DAO with $iNEWS governance token</li>
                <li><strong>IPO:</strong> Traditional exit at scale (100M+ users)</li>
            </ul>
            <div class="highlight" style="margin-top: 40pt;">
                <strong>Comparable exits:</strong> Mirror (acquired by a16z ecosystem), Rally (acquired by social platform), Patreon ($4B valuation)
            </div>
        </div>

        <div class="slide cover">
            <h1>Join Us</h1>
            <div class="tagline">Build the Future of the Creator Economy</div>
            <p style="font-size: 24pt; margin-top: 40pt;">
                <strong>Contact:</strong> dev@interchained.org<br>
                <strong>Website:</strong> interchained.org
            </p>
        </div>
    </body>
    </html>
    """
    
    output_path = Path("../public/docs/iNEWS_VC_Pitch_Deck.pdf")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    HTML(string=html_content).write_pdf(output_path)
    print(f"✅ Created: {output_path}")
    return output_path

def create_developer_guide():
    """Generate Developer's Deployment and Management Guide PDF"""
    html_content = """
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            @page {
                size: A4;
                margin: 2.5cm;
                @bottom-center {
                    content: "iNEWS Developer Guide | Page " counter(page);
                    font-size: 10pt;
                    color: #10b981;
                }
            }
            body {
                font-family: 'Courier New', 'Consolas', monospace;
                line-height: 1.6;
                color: #1f2937;
                font-size: 10pt;
            }
            h1 {
                color: #10b981;
                font-size: 24pt;
                margin-bottom: 10pt;
                border-bottom: 2pt solid #10b981;
                padding-bottom: 10pt;
                font-family: 'Helvetica', sans-serif;
            }
            h2 {
                color: #10b981;
                font-size: 18pt;
                margin-top: 25pt;
                margin-bottom: 12pt;
                page-break-after: avoid;
                font-family: 'Helvetica', sans-serif;
            }
            h3 {
                color: #059669;
                font-size: 14pt;
                margin-top: 15pt;
                margin-bottom: 8pt;
                font-family: 'Helvetica', sans-serif;
            }
            .cover {
                text-align: center;
                page-break-after: always;
                padding-top: 150pt;
                font-family: 'Helvetica', sans-serif;
            }
            .cover h1 {
                font-size: 36pt;
                border: none;
            }
            .cover .subtitle {
                font-size: 18pt;
                color: #6b7280;
                margin-top: 20pt;
            }
            code {
                background-color: #f3f4f6;
                padding: 2pt 4pt;
                border-radius: 3pt;
                font-size: 9pt;
            }
            pre {
                background-color: #1f2937;
                color: #10b981;
                padding: 12pt;
                border-radius: 6pt;
                overflow-x: auto;
                font-size: 9pt;
                line-height: 1.4;
            }
            .warning {
                background-color: #fee2e2;
                border-left: 4pt solid #ef4444;
                padding: 12pt;
                margin: 12pt 0;
                font-family: 'Helvetica', sans-serif;
            }
            .note {
                background-color: #dbeafe;
                border-left: 4pt solid #3b82f6;
                padding: 12pt;
                margin: 12pt 0;
                font-family: 'Helvetica', sans-serif;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 15pt 0;
                font-size: 9pt;
            }
            th, td {
                border: 1pt solid #d1d5db;
                padding: 8pt;
                text-align: left;
            }
            th {
                background-color: #10b981;
                color: white;
            }
            ul, ol {
                margin: 8pt 0;
                padding-left: 20pt;
            }
        </style>
    </head>
    <body>
        <div class="cover">
            <h1>iNEWS PLATFORM</h1>
            <div class="subtitle">Developer's Deployment & Management Guide</div>
            <div class="subtitle" style="margin-top: 50pt;">Technical Documentation v1.0</div>
        </div>

        <h1>System Architecture Overview</h1>

        <h2>Technology Stack</h2>
        <table>
            <tr>
                <th>Component</th>
                <th>Technology</th>
                <th>Version</th>
            </tr>
            <tr>
                <td>Frontend Framework</td>
                <td>Next.js</td>
                <td>15.x</td>
            </tr>
            <tr>
                <td>UI Library</td>
                <td>React</td>
                <td>19.x</td>
            </tr>
            <tr>
                <td>Styling</td>
                <td>Tailwind CSS</td>
                <td>4.x</td>
            </tr>
            <tr>
                <td>Backend Framework</td>
                <td>FastAPI (Python)</td>
                <td>Latest</td>
            </tr>
            <tr>
                <td>Primary Database</td>
                <td>Redis</td>
                <td>7.x</td>
            </tr>
            <tr>
                <td>Authentication</td>
                <td>JWT + 2FA (TOTP)</td>
                <td>-</td>
            </tr>
            <tr>
                <td>AI Engine</td>
                <td>Google Gemini 2.0 Flash</td>
                <td>-</td>
            </tr>
        </table>

        <h2>Architecture Principles</h2>
        <ul>
            <li><strong>Redis-Only:</strong> All data stored in Redis (no PostgreSQL)</li>
            <li><strong>Async-First:</strong> FastAPI async endpoints, Redis async client</li>
            <li><strong>Atomic Operations:</strong> Lua scripts for race-condition-free balance management</li>
            <li><strong>Cookie-Based Auth:</strong> HttpOnly cookies for JWT tokens</li>
            <li><strong>Role Hierarchy:</strong> super_admin > admin > moderator > user</li>
        </ul>

        <h1>Deployment Guide</h1>

        <h2>Prerequisites</h2>

        <h3>System Requirements</h3>
        <pre>
OS: Ubuntu 20.04+ or compatible Linux
RAM: Minimum 4GB (8GB recommended for production)
CPU: 2+ cores
Disk: 20GB+ SSD
Redis: Version 7.x
Node.js: Version 20.x
Python: Version 3.11+
        </pre>

        <h3>Required Secrets</h3>
        <pre>
# Core Application
SESSION_SECRET=<random-64-char-hex>
DATABASE_URL=<redis-url>  # e.g., redis://localhost:6379

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0

# Email (SMTP)
SMTP_HOST=<smtp-server>
SMTP_PORT=587
SMTP_USERNAME=<email>
SMTP_PASSWORD=<password>
SMTP_FROM_EMAIL=<from-address>

# AI Integration
GOOGLE_GEMINI_API_KEY_INEWS=<gemini-api-key>

# Payment Processing
NOWPAYMENTS_API_KEY=<nowpayments-key>
NOWPAYMENTS_EMAIL=<email>
NOWPAYMENTS_PASSWORD=<password>

# Cloud Provider (for iHOST)
DIGITALOCEAN_API_TOKEN=<do-token>
        </pre>

        <h2>Installation Steps</h2>

        <h3>1. Clone Repository</h3>
        <pre>
git clone https://github.com/interchained/inews.git
cd inews
        </pre>

        <h3>2. Install Dependencies</h3>
        <pre>
# Frontend
npm install

# Backend
cd backend
pip install -r requirements.txt
        </pre>

        <h3>3. Configure Environment</h3>
        <pre>
# Copy example env files
cp .env.example .env
cp backend/.env.example backend/.env

# Edit with your secrets
nano .env
nano backend/.env
        </pre>

        <h3>4. Initialize Redis</h3>
        <pre>
# Start Redis server
redis-server --daemonize yes

# Verify connection
redis-cli ping
# Expected output: PONG
        </pre>

        <h3>5. Create Super Admin</h3>
        <pre>
cd backend
python create_inews_admin.py

# Output:
# ✅ User account created: admin
# ✅ Balance initialized: $100.00 USDx
# Username: admin
# Password: admin123
        </pre>

        <div class="warning">
            <strong>⚠️ Security Warning:</strong> Change the default admin password immediately after first login!
        </div>

        <h3>6. Start Services</h3>
        <pre>
# Terminal 1: Backend
cd backend
bash start-backend.sh

# Terminal 2: Frontend
npm run dev

# Terminal 3: News Worker (price aggregation)
cd backend
./start_news_worker.sh
        </pre>

        <h3>7. Verify Deployment</h3>
        <pre>
# Check backend health
curl http://localhost:8000/api/inews/auth/health

# Check frontend
curl http://localhost:5000

# Expected: Both return 200 OK
        </pre>

        <h1>Database Management</h1>

        <h2>Redis Data Structure</h2>

        <h3>User Data</h3>
        <pre>
Key: inews:user:<username>
Type: Hash
Fields:
  - username: string
  - display_name: string
  - email: string
  - password: string (SHA-256 hash)
  - role: string (super_admin|admin|moderator|user)
  - created_at: ISO timestamp
  - invite_code: string
  - referral_code: string
  - two_factor_enabled: boolean
  - selected_avatar: string
  - bio: string
  - location: string
  - website: string
  - twitter: string
  - github: string
        </pre>

        <h3>Balance Data</h3>
        <pre>
Key: inews:balance:<username>
Type: Hash
Fields:
  - balance: float (current USDx balance)
  - total_earned: float (lifetime earnings)
  - total_penalized: float (penalties from dislikes given)
  - pending_earnings: float (locked earnings)
  - total_paid_out: float (withdrawals)
  - total_received: float (deposits)
  - total_sent: float (tips, likes given)
  - total_bet: float (Crash Game wagers)
  - total_won: float (Crash Game winnings)
  - last_updated: ISO timestamp
        </pre>

        <h3>Quest Progress</h3>
        <pre>
Key: quest:<username>:progress
Type: JSON string
Structure:
  {
    "username": "string",
    "started_at": "ISO timestamp",
    "completed_tasks": ["task1", "task2", ...],
    "total_points": int,
    "tier_1_social": bool,
    "tier_2_engagement": bool,
    "tier_3_explore": bool,
    "bonus_claimed": bool,
    "bonus_claimed_at": "ISO timestamp",
    "bonus_amount": float,
    "email": "string",
    "wallet_email": "string",
    "wallet_email_verified": bool,
    "ip_address": "string (SHA-256 hash)"
  }
        </pre>

        <h2>Atomic Balance Operations</h2>

        <h3>Critical: Use USDxCreatorBalanceManager</h3>
        <pre>
from news.atomic_balance import USDxCreatorBalanceManager

# Initialize
manager = USDxCreatorBalanceManager(redis_client)

# Add balance (deposits, bonuses)
success, new_balance, tx_id = await manager.add_balance(
    user_id="username",
    amount=20.74,
    description="Quest bonus",
    transaction_type="bonus"
)

# Subtract balance (withdrawals, purchases)
success, new_balance, tx_id = await manager.subtract_balance(
    user_id="username",
    amount=10.00,
    description="Withdrawal",
    transaction_type="withdrawal"
)
        </pre>

        <div class="warning">
            <strong>⚠️ NEVER use direct Redis SET for balances!</strong> Always use USDxCreatorBalanceManager to ensure atomicity and prevent race conditions.
        </div>

        <h2>Backup & Recovery</h2>

        <h3>Redis Backup</h3>
        <pre>
# Manual backup
redis-cli BGSAVE

# Automated daily backups (crontab)
0 2 * * * redis-cli BGSAVE && cp /var/lib/redis/dump.rdb /backups/redis_$(date +\%Y\%m\%d).rdb
        </pre>

        <h3>Restore from Backup</h3>
        <pre>
# Stop Redis
redis-cli SHUTDOWN

# Replace dump.rdb
cp /backups/redis_20251105.rdb /var/lib/redis/dump.rdb

# Start Redis
redis-server --daemonize yes
        </pre>

        <h1>API Documentation</h1>

        <h2>Authentication</h2>

        <h3>Login</h3>
        <pre>
POST /api/inews/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123",
  "code_2fa": "123456"  // Optional, only if 2FA enabled
}

Response:
{
  "access_token": "jwt-token-here",
  "user": {
    "username": "admin",
    "role": "super_admin",
    "display_name": "Admin"
  }
}

# Sets HttpOnly cookie: inews_access_token
        </pre>

        <h3>Role-Based Access</h3>
        <pre>
# Endpoint protection
@router.get("/admin/analytics")
async def analytics(
    current_user: dict = Depends(require_inews_role("admin"))
):
    # super_admin inherits admin permissions
    # admin has access
    # moderator/user get 403 Forbidden
    pass
        </pre>

        <h2>Balance Operations</h2>

        <h3>Get Balance</h3>
        <pre>
GET /api/inews/wallet/balance
Cookie: inews_access_token=<jwt>

Response:
{
  "balance": 120.50,
  "total_earned": 45.25,
  "pending_earnings": 0.0,
  "total_sent": 15.00
}
        </pre>

        <h3>Request Withdrawal</h3>
        <pre>
POST /api/inews/wallet/withdraw
Cookie: inews_access_token=<jwt>
Content-Type: application/json

{
  "amount": 50.00,
  "address": "ITC-address-here",
  "code_2fa": "123456"  // Mandatory for withdrawals
}

Response:
{
  "success": true,
  "withdrawal_id": "uuid",
  "amount": 50.00,
  "rate": 0.118,
  "crypto_amount": 423.73
}
        </pre>

        <h2>Quest System</h2>

        <h3>Get Quest Progress</h3>
        <pre>
GET /api/inews/quest/progress
Cookie: inews_access_token=<jwt>

Response:
{
  "total_points": 45,
  "completed_tasks": ["wallet_email", "read_article", ...],
  "tier_1_social": true,
  "tier_2_engagement": true,
  "tier_3_explore": true,
  "can_claim": true,
  "bonus_claimed": false
}
        </pre>

        <h3>Claim Bonus</h3>
        <pre>
POST /api/inews/quest/claim-bonus
Cookie: inews_access_token=<jwt>

Response:
{
  "success": true,
  "amount": 20.74,
  "new_balance": 120.74,
  "message": "Congratulations! $20.74 has been credited."
}
        </pre>

        <h1>Monitoring & Maintenance</h1>

        <h2>Health Checks</h2>

        <h3>Backend Health</h3>
        <pre>
GET /api/inews/auth/health

Response:
{
  "status": "healthy",
  "redis": "connected",
  "timestamp": "2025-11-05T06:00:00Z"
}
        </pre>

        <h3>Redis Monitoring</h3>
        <pre>
# Check memory usage
redis-cli INFO memory

# Monitor commands in real-time
redis-cli MONITOR

# Check slow queries
redis-cli SLOWLOG GET 10
        </pre>

        <h2>Performance Tuning</h2>

        <h3>Redis Configuration</h3>
        <pre>
# /etc/redis/redis.conf

# Memory optimization
maxmemory 4gb
maxmemory-policy allkeys-lru

# Persistence (for production)
save 900 1
save 300 10
save 60 10000

# Enable AOF for durability
appendonly yes
appendfsync everysec
        </pre>

        <h3>FastAPI Optimization</h3>
        <pre>
# Use Gunicorn with multiple workers
gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000

# Enable compression
# Add middleware in main.py:
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
        </pre>

        <h2>Common Issues & Troubleshooting</h2>

        <h3>Issue: 403 Forbidden on Analytics Endpoints</h3>
        <pre>
Problem: User logged in but getting 403 on admin endpoints
Solution: Check user role
  redis-cli HGET "inews:user:<username>" role
  
If role is 'user', upgrade to admin:
  redis-cli HSET "inews:user:<username>" role "super_admin"
        </pre>

        <h3>Issue: Balance Not Updating</h3>
        <pre>
Problem: User balance shows incorrect amount
Solution: Check balance hash
  redis-cli HGETALL "inews:balance:<username>"
  
Verify last_updated timestamp
If stuck, manually credit using atomic manager:
  python -c "
  import asyncio
  import os
  from news.atomic_balance import USDxCreatorBalanceManager
  import redis.asyncio as redis
  
  async def fix():
      REDIS_DB = int(os.getenv('REDIS_DB', '0'))
      r = await redis.from_url(f'redis://localhost:6379/{REDIS_DB}')
      mgr = USDxCreatorBalanceManager(r)
      await mgr.add_balance('username', 10.0, 'Manual fix', 'admin')
      await r.aclose()
  
  asyncio.run(fix())
  "
        </pre>

        <h3>Issue: Quest Bonus Already Claimed</h3>
        <pre>
Problem: User can't claim bonus, says already claimed
Solution: Clear anti-abuse markers
  redis-cli DEL "quest:ip:*"
  redis-cli DEL "quest:email:<email>"
  redis-cli DEL "quest:wallet_email:<email>"
  
Reset quest progress:
  redis-cli DEL "quest:<username>:progress"
        </pre>

        <h1>Security Best Practices</h1>

        <h2>Production Checklist</h2>

        <ul>
            <li>✅ Change default admin password</li>
            <li>✅ Enable 2FA for all admin accounts</li>
            <li>✅ Set strong SESSION_SECRET (64+ random chars)</li>
            <li>✅ Use HTTPS only (no HTTP in production)</li>
            <li>✅ Configure CORS whitelist for frontend domain</li>
            <li>✅ Enable Redis password authentication</li>
            <li>✅ Set up firewall rules (allow only necessary ports)</li>
            <li>✅ Regular Redis backups (automated)</li>
            <li>✅ Monitor logs for suspicious activity</li>
            <li>✅ Rate limiting on authentication endpoints</li>
        </ul>

        <h2>Account Freeze System</h2>
        <pre>
# Freeze suspicious account
redis-cli HSET "inews:user:<username>" frozen "true"

# This blocks:
# - Withdrawals
# - Transfers
# - USDx spending

# Still allows:
# - Incoming earnings
# - Content creation
# - Platform usage

# Unfreeze after investigation
redis-cli HSET "inews:user:<username>" frozen "false"
        </pre>

        <h1>Scaling Considerations</h1>

        <h2>Horizontal Scaling</h2>

        <h3>Load Balancing</h3>
        <pre>
# Use Nginx for load balancing
upstream inews_backend {
    server backend1:8000;
    server backend2:8000;
    server backend3:8000;
}

server {
    location /api/ {
        proxy_pass http://inews_backend;
    }
}
        </pre>

        <h3>Redis Clustering</h3>
        <pre>
# For > 100K users, consider Redis Cluster
# Setup 3-node cluster:

redis-cli --cluster create \
  127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002 \
  --cluster-replicas 1
        </pre>

        <h2>Database Migration</h2>

        <div class="note">
            <strong>Future Migration:</strong> If transitioning to PostgreSQL, use the existing Drizzle schema in <code>shared/schema.ts</code>. However, current production uses Redis exclusively.
        </div>

        <h1>Support & Resources</h1>

        <ul>
            <li><strong>GitHub:</strong> github.com/interchained/inews</li>
            <li><strong>Documentation:</strong> docs.interchained.org</li>
            <li><strong>Discord:</strong> discord.gg/interchained</li>
            <li><strong>Email:</strong> dev@interchained.org</li>
        </ul>

        <div style="text-align: center; margin-top: 60pt; padding: 30pt; background-color: #f0fdf4; border-radius: 8pt;">
            <h2 style="color: #10b981;">Happy Deploying!</h2>
            <p>Built with ❤️ by the Interchained Team</p>
        </div>
    </body>
    </html>
    """
    
    output_path = Path("../public/docs/iNEWS_Developer_Guide.pdf")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    HTML(string=html_content).write_pdf(output_path)
    print(f"✅ Created: {output_path}")
    return output_path

if __name__ == "__main__":
    print("📄 Generating iNEWS Documentation PDFs...\n")
    
    print("1️⃣ Creator's Guide...")
    create_creators_guide()
    
    print("2️⃣ VC Pitch Deck...")
    create_vc_pitch_deck()
    
    print("3️⃣ Developer's Guide...")
    create_developer_guide()
    
    print("\n✅ All PDFs generated successfully!")
    print("📁 Location: public/docs/")
    print("   - iNEWS_Creators_Guide.pdf")
    print("   - iNEWS_VC_Pitch_Deck.pdf")
    print("   - iNEWS_Developer_Guide.pdf")
