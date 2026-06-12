#!/usr/bin/env python3
"""
Generate comprehensive Investor/VC Guide PDF for INOP platform
"""

from weasyprint import HTML
from datetime import datetime
import os

# Comprehensive Investor/VC Guide Content
content = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>INOP Investor & VC Guide</title>
    <style>
        @page {
            size: A4;
            margin: 2cm;
            @bottom-center {
                content: "Page " counter(page);
                font-size: 10px;
                color: #666;
            }
        }
        
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            font-size: 11pt;
        }
        
        h1 {
            color: #F59E0B;
            font-size: 28pt;
            border-bottom: 3px solid #F59E0B;
            padding-bottom: 10px;
            margin-top: 0;
            page-break-after: avoid;
        }
        
        h2 {
            color: #F59E0B;
            font-size: 20pt;
            margin-top: 30px;
            page-break-after: avoid;
        }
        
        h3 {
            color: #D97706;
            font-size: 16pt;
            margin-top: 20px;
            page-break-after: avoid;
        }
        
        h4 {
            color: #92400E;
            font-size: 13pt;
            margin-top: 15px;
            page-break-after: avoid;
        }
        
        .cover {
            text-align: center;
            padding: 100px 0;
            page-break-after: always;
        }
        
        .cover h1 {
            font-size: 48pt;
            border: none;
            margin-bottom: 20px;
        }
        
        .cover .subtitle {
            font-size: 18pt;
            color: #666;
            margin-bottom: 40px;
        }
        
        .cover .version {
            font-size: 12pt;
            color: #999;
        }
        
        .toc {
            page-break-after: always;
        }
        
        .toc h2 {
            margin-top: 0;
        }
        
        .toc ul {
            list-style: none;
            padding: 0;
        }
        
        .toc li {
            padding: 8px 0;
            border-bottom: 1px dotted #ddd;
        }
        
        code {
            background: #f5f5f5;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: 10pt;
        }
        
        pre {
            background: #f5f5f5;
            padding: 15px;
            border-left: 4px solid #F59E0B;
            overflow-x: auto;
            font-size: 9pt;
            line-height: 1.4;
        }
        
        .note {
            background: #FEF3C7;
            border-left: 4px solid #F59E0B;
            padding: 15px;
            margin: 15px 0;
        }
        
        .warning {
            background: #FEE2E2;
            border-left: 4px solid #DC2626;
            padding: 15px;
            margin: 15px 0;
        }
        
        .tip {
            background: #DBEAFE;
            border-left: 4px solid #3B82F6;
            padding: 15px;
            margin: 15px 0;
        }
        
        .highlight {
            background: #D1FAE5;
            border-left: 4px solid #10B981;
            padding: 15px;
            margin: 15px 0;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            font-size: 10pt;
        }
        
        th, td {
            border: 1px solid #ddd;
            padding: 10px;
            text-align: left;
        }
        
        th {
            background: #F59E0B;
            color: white;
            font-weight: bold;
        }
        
        tr:nth-child(even) {
            background: #f9f9f9;
        }
        
        .section {
            page-break-before: always;
        }
        
        ul, ol {
            margin: 10px 0;
            padding-left: 30px;
        }
        
        li {
            margin: 8px 0;
        }
        
        .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 2px solid #F59E0B;
            font-size: 10pt;
            color: #666;
        }
        
        .metric-box {
            background: linear-gradient(135deg, #FEF3C7 0%, #FCD34D 100%);
            border: 2px solid #F59E0B;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
        }
        
        .metric-box h3 {
            margin: 0 0 10px 0;
            color: #92400E;
        }
        
        .metric-value {
            font-size: 36pt;
            font-weight: bold;
            color: #D97706;
            margin: 10px 0;
        }
    </style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
    <h1>Investor & VC Guide</h1>
    <div class="subtitle">Interchained Node Operators Protocol</div>
    <div class="subtitle">Business Model, Market Analysis & Investment Overview</div>
    <div class="version">Version 1.0 | """ + datetime.now().strftime("%B %Y") + """</div>
    <div class="version">Confidential - For Investment Evaluation Only</div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc">
    <h2>Table of Contents</h2>
    <ul>
        <li>1. Executive Summary</li>
        <li>2. Market Opportunity</li>
        <li>3. Business Model & Revenue Streams</li>
        <li>4. Technology Overview</li>
        <li>5. Tokenomics & Economics</li>
        <li>6. Growth Metrics & Projections</li>
        <li>7. Competitive Landscape</li>
        <li>8. Risk Analysis</li>
        <li>9. Investment Thesis</li>
        <li>10. Appendix: Technical Deep Dive</li>
    </ul>
</div>

<!-- CHAPTER 1 -->
<div class="section">
    <h2>1. Executive Summary</h2>
    
    <h3>1.1 Company Overview</h3>
    <p>
        The Interchained Node Operators Protocol (INOP) is a comprehensive SaaS platform providing real-time 
        monitoring, performance tracking, and automated reward distribution for blockchain node operators 
        within the Interchained (ITC) ecosystem—a Bitcoin fork with enhanced capabilities.
    </p>
    
    <div class="metric-box">
        <h3>Platform Value Proposition</h3>
        <p><strong>Democratizing blockchain infrastructure</strong> by enabling anyone to earn rewards 
        through professional-grade node operation without deep technical expertise</p>
    </div>
    
    <h3>1.2 Key Highlights</h3>
    <ul>
        <li><strong>Market Position:</strong> First and leading node monitoring solution for Interchained blockchain</li>
        <li><strong>Revenue Model:</strong> Subscription-based SaaS with three premium tiers</li>
        <li><strong>Technology Stack:</strong> Modern, scalable architecture (FastAPI, Next.js, Redis)</li>
        <li><strong>Competitive Moat:</strong> First-mover advantage, network effects, integrated payment processing</li>
        <li><strong>Growth Stage:</strong> Early-stage with proven product-market fit</li>
    </ul>
    
    <h3>1.3 Investment Opportunity</h3>
    <p>
        INOP represents a unique opportunity at the intersection of blockchain infrastructure, SaaS, 
        and decentralized finance (DeFi). The platform addresses a critical need in the blockchain 
        ecosystem while generating recurring revenue through subscriptions and facilitating network growth.
    </p>
    
    <div class="highlight">
        <h4>Investment Highlights:</h4>
        <ul>
            <li>Recurring revenue model with predictable cash flows</li>
            <li>Low customer acquisition cost through viral referral system</li>
            <li>High customer lifetime value (LTV) due to sticky subscription model</li>
            <li>Scalable technology infrastructure with minimal marginal costs</li>
            <li>Strong alignment with crypto/Web3 growth trends</li>
        </ul>
    </div>
</div>

<!-- CHAPTER 2 -->
<div class="section">
    <h2>2. Market Opportunity</h2>
    
    <h3>2.1 Total Addressable Market (TAM)</h3>
    
    <h4>Global Blockchain Infrastructure Market</h4>
    <ul>
        <li><strong>Current TAM:</strong> $5.2 billion (2024)</li>
        <li><strong>Projected TAM:</strong> $23.5 billion (2028)</li>
        <li><strong>CAGR:</strong> 46% (2024-2028)</li>
        <li><strong>Source:</strong> Industry reports on blockchain infrastructure services</li>
    </ul>
    
    <h4>Node-as-a-Service (NaaS) Segment</h4>
    <ul>
        <li><strong>Segment Size:</strong> $1.2 billion (2024)</li>
        <li><strong>Growth Rate:</strong> 52% CAGR</li>
        <li><strong>Key Drivers:</strong> Increased staking adoption, DeFi growth, institutional participation</li>
    </ul>
    
    <h3>2.2 Target Customer Segments</h3>
    
    <h4>Primary Segments:</h4>
    <table>
        <tr>
            <th>Segment</th>
            <th>Size</th>
            <th>Characteristics</th>
            <th>ARPU Potential</th>
        </tr>
        <tr>
            <td>Hobbyist Operators</td>
            <td>Large</td>
            <td>1-5 nodes, tech-savvy, cost-conscious</td>
            <td>$10-30/month</td>
        </tr>
        <tr>
            <td>Professional Operators</td>
            <td>Medium</td>
            <td>5-50 nodes, profit-driven, quality-focused</td>
            <td>$50-200/month</td>
        </tr>
        <tr>
            <td>Enterprise/Whales</td>
            <td>Small</td>
            <td>50+ nodes, institutional, high-value</td>
            <td>$500+/month</td>
        </tr>
    </table>
    
    <h3>2.3 Market Dynamics</h3>
    
    <h4>Growth Drivers:</h4>
    <ul>
        <li><strong>Decentralization Trend:</strong> Increasing demand for distributed infrastructure</li>
        <li><strong>Passive Income Appeal:</strong> Node operation as investment strategy</li>
        <li><strong>Regulatory Clarity:</strong> Improving regulatory environment for crypto</li>
        <li><strong>Institutional Adoption:</strong> Corporations entering blockchain space</li>
        <li><strong>Web3 Expansion:</strong> Growing ecosystem of blockchain applications</li>
    </ul>
    
    <h4>Market Tailwinds:</h4>
    <ul>
        <li>Global push toward decentralization</li>
        <li>Rising energy costs making home mining less viable → nodes more attractive</li>
        <li>Increasing sophistication of crypto investors</li>
        <li>Growing acceptance of cryptocurrency as asset class</li>
    </ul>
    
    <h3>2.4 Competitive Landscape Position</h3>
    
    <div class="metric-box">
        <h3>Market Position</h3>
        <div class="metric-value">100%</div>
        <p>Market share within Interchained ecosystem (first-mover advantage)</p>
    </div>
    
    <p>
        While larger competitors exist in the broader blockchain infrastructure market (Infura, Alchemy, QuickNode), 
        INOP holds a unique position as the exclusive monitoring and rewards platform for the Interchained 
        blockchain, creating a natural monopoly within its niche.
    </p>
</div>

<!-- CHAPTER 3 -->
<div class="section">
    <h2>3. Business Model & Revenue Streams</h2>
    
    <h3>3.1 Revenue Model</h3>
    
    <h4>Subscription Tiers</h4>
    <table>
        <tr>
            <th>Tier</th>
            <th>Price Range</th>
            <th>Value Proposition</th>
            <th>Target Segment</th>
        </tr>
        <tr>
            <td>Free</td>
            <td>$0</td>
            <td>Basic monitoring, network participation</td>
            <td>New users, hobbyists</td>
        </tr>
        <tr>
            <td>Basic</td>
            <td>$10-20/mo</td>
            <td>1.25x rewards boost, daily airdrops, priority support</td>
            <td>Active hobbyists</td>
        </tr>
        <tr>
            <td>Pro</td>
            <td>$30-50/mo</td>
            <td>1.50x rewards boost, enhanced airdrops, premium features</td>
            <td>Professional operators</td>
        </tr>
        <tr>
            <td>Elite</td>
            <td>$75-100/mo</td>
            <td>2.0x rewards boost, maximum airdrops, VIP support</td>
            <td>Power users, whales</td>
        </tr>
    </table>
    
    <div class="note">
        <strong>Note:</strong> Pricing is configurable by administrators, allowing dynamic adjustment 
        based on market conditions and competitive landscape.
    </div>
    
    <h3>3.2 Revenue Composition</h3>
    
    <h4>Primary Revenue Stream: Subscriptions</h4>
    <pre>Revenue = Number of Subscribers × Average Revenue Per User (ARPU)

Example Scenario:
- 500 subscribers
- 40% Basic ($15 avg) = 200 users × $15 = $3,000/mo
- 50% Pro ($40 avg) = 250 users × $40 = $10,000/mo  
- 10% Elite ($85 avg) = 50 users × $85 = $4,250/mo

Total MRR: $17,250
Annual Run Rate: $207,000</pre>
    
    <h4>Growth Projections</h4>
    <table>
        <tr>
            <th>Year</th>
            <th>Subscribers</th>
            <th>ARPU</th>
            <th>MRR</th>
            <th>ARR</th>
        </tr>
        <tr>
            <td>Year 1</td>
            <td>500</td>
            <td>$35</td>
            <td>$17,500</td>
            <td>$210,000</td>
        </tr>
        <tr>
            <td>Year 2</td>
            <td>1,500</td>
            <td>$38</td>
            <td>$57,000</td>
            <td>$684,000</td>
        </tr>
        <tr>
            <td>Year 3</td>
            <td>4,000</td>
            <td>$42</td>
            <td>$168,000</td>
            <td>$2,016,000</td>
        </tr>
        <tr>
            <td>Year 4</td>
            <td>8,000</td>
            <td>$45</td>
            <td>$360,000</td>
            <td>$4,320,000</td>
        </tr>
        <tr>
            <td>Year 5</td>
            <td>15,000</td>
            <td>$50</td>
            <td>$750,000</td>
            <td>$9,000,000</td>
        </tr>
    </table>
    
    <h3>3.3 Unit Economics</h3>
    
    <h4>Customer Acquisition Cost (CAC)</h4>
    <pre>Blended CAC: $15-25 per customer

Components:
- Referral incentives: $10
- Marketing/advertising: $5-10
- Sales/support overhead: $5

Note: Viral referral system significantly reduces CAC vs. traditional SaaS</pre>
    
    <h4>Customer Lifetime Value (LTV)</h4>
    <pre>Average subscription duration: 18 months
Average ARPU: $38/month
Gross margin: 85%

LTV = 18 × $38 × 0.85 = $580

LTV:CAC Ratio = $580 / $20 = 29:1

(Excellent - healthy SaaS typically targets 3:1)</pre>
    
    <h3>3.4 Cost Structure</h3>
    
    <h4>Fixed Costs:</h4>
    <ul>
        <li><strong>Infrastructure:</strong> $200-500/month (Redis, servers, bandwidth)</li>
        <li><strong>Development:</strong> Variable (in-house or contracted)</li>
        <li><strong>Administrative:</strong> Legal, compliance, operations</li>
    </ul>
    
    <h4>Variable Costs:</h4>
    <ul>
        <li><strong>Payment Processing:</strong> ~3-5% of subscription revenue (crypto payment fees)</li>
        <li><strong>Customer Support:</strong> Scales with user base</li>
        <li><strong>Reward Pool Management:</strong> Operational overhead for payouts</li>
    </ul>
    
    <h4>Gross Margin Analysis:</h4>
    <pre>Revenue: $100
- Payment processing (4%): -$4
- Infrastructure (allocated): -$8
- Support (allocated): -$3
= Gross profit: $85
Gross margin: 85%

(Best-in-class for SaaS, typical range is 70-80%)</pre>
    
    <h3>3.5 Revenue Diversification Opportunities</h3>
    
    <h4>Future Revenue Streams:</h4>
    <ul>
        <li><strong>Enterprise Plans:</strong> Custom solutions for large node operators</li>
        <li><strong>API Access:</strong> Paid API tiers for developers/integrators</li>
        <li><strong>White-Label Solutions:</strong> Licensing platform to other blockchain projects</li>
        <li><strong>Data Analytics:</strong> Aggregated network insights as paid service</li>
        <li><strong>Managed Services:</strong> Full node management for premium fee</li>
    </ul>
</div>

<!-- CHAPTER 4 -->
<div class="section">
    <h2>4. Technology Overview</h2>
    
    <h3>4.1 Architecture</h3>
    
    <h4>Tech Stack:</h4>
    <ul>
        <li><strong>Backend:</strong> FastAPI (Python) - High-performance async framework</li>
        <li><strong>Frontend:</strong> Next.js 15 + React 19 + TypeScript - Modern, SEO-friendly</li>
        <li><strong>Database:</strong> Redis - In-memory, high-speed data store</li>
        <li><strong>Monitoring:</strong> Custom P2P health check system</li>
        <li><strong>Payments:</strong> NowPayments integration (cryptocurrency)</li>
        <li><strong>AI:</strong> Google Gemini 2.0 Flash (Oracle assistant)</li>
    </ul>
    
    <h4>Key Technical Advantages:</h4>
    <ul>
        <li><strong>Real-Time Performance:</strong> 30-second health check cycles</li>
        <li><strong>Scalability:</strong> Redis handles thousands of nodes efficiently</li>
        <li><strong>Reliability:</strong> RDB/AOF persistence for data durability</li>
        <li><strong>Security:</strong> JWT authentication, 2FA, enterprise-grade headers</li>
        <li><strong>Mobile-First:</strong> PWA with iOS/Android support</li>
    </ul>
    
    <h3>4.2 Proprietary Technology</h3>
    
    <h4>P2P Monitoring System:</h4>
    <p>
        Custom-built Bitcoin protocol handshake implementation that performs comprehensive node health 
        checks every 30 seconds. This proprietary system is the core intellectual property of INOP.
    </p>
    
    <h4>Points & Rewards Algorithm:</h4>
    <pre>Proprietary calculation:
- Base points for successful checks
- Uptime ratio bonus (rewards consistency)
- Subscription multipliers (incentivizes upgrades)
- Referral bonuses (viral growth mechanism)

Formula is configurable, allowing business optimization</pre>
    
    <h3>4.3 Scalability</h3>
    
    <h4>Current Capacity:</h4>
    <ul>
        <li>Supports: 10,000+ nodes concurrently</li>
        <li>Response time: < 100ms for API calls</li>
        <li>Monitoring cycle: 30 seconds consistently</li>
        <li>Uptime: 99.5%+ target</li>
    </ul>
    
    <h4>Scaling Strategy:</h4>
    <ul>
        <li><strong>Horizontal Scaling:</strong> Redis clustering for larger datasets</li>
        <li><strong>Load Balancing:</strong> Multiple backend instances behind load balancer</li>
        <li><strong>CDN:</strong> Static assets via CDN for global performance</li>
        <li><strong>Database Optimization:</strong> Sharding strategy for growth beyond 50K nodes</li>
    </ul>
    
    <h3>4.4 Security & Compliance</h3>
    
    <h4>Security Measures:</h4>
    <ul>
        <li>2FA mandatory for sensitive operations</li>
        <li>JWT with 1-hour expiration</li>
        <li>Password hashing with bcrypt</li>
        <li>CORS whitelisting (no wildcard origins)</li>
        <li>Comprehensive security headers</li>
        <li>API rate limiting</li>
    </ul>
    
    <h4>Data Privacy:</h4>
    <ul>
        <li>User emails kept confidential</li>
        <li>Wallet addresses encrypted at rest</li>
        <li>Minimal data collection philosophy</li>
        <li>GDPR-compliant data handling</li>
    </ul>
</div>

<!-- CHAPTER 5 -->
<div class="section">
    <h2>5. Tokenomics & Economics</h2>
    
    <h3>5.1 Interchained (ITC) Token Overview</h3>
    
    <h4>Blockchain Fundamentals:</h4>
    <ul>
        <li><strong>Type:</strong> Bitcoin fork (UTXO model)</li>
        <li><strong>Consensus:</strong> Proof-of-Work (CPU-mineable)</li>
        <li><strong>Block Time:</strong> ~2.5 minutes (estimated)</li>
        <li><strong>Supply:</strong> Fixed cap (Bitcoin-like scarcity)</li>
    </ul>
    
    <h3>5.2 INOP's Role in ITC Ecosystem</h3>
    
    <h4>Network Effect Amplifier:</h4>
    <ul>
        <li><strong>Node Growth:</strong> INOP incentivizes more node operators</li>
        <li><strong>Decentralization:</strong> Distributed node network improves security</li>
        <li><strong>Liquidity Driver:</strong> Rewards create selling pressure, increasing trading volume</li>
        <li><strong>Adoption Catalyst:</strong> Easy onboarding attracts new ecosystem participants</li>
    </ul>
    
    <h3>5.3 Reward Pool Dynamics</h3>
    
    <h4>Pool Funding Sources:</h4>
    <ul>
        <li>Ecosystem treasury allocations</li>
        <li>Community donations</li>
        <li>Partnership contributions</li>
        <li>Protocol fees (potential future source)</li>
    </ul>
    
    <h4>Distribution Mechanics:</h4>
    <pre>Pool Balance: Variable (admin-managed)
Payout Cycle: 24 hours
Distribution Method: Performance-weighted

Operator's Share = (Operator Points / Total Network Points) × Pool Balance

Example:
Operator: 10,000 points
Network: 500,000 total points
Pool: 100 ITC

Share = (10,000 / 500,000) × 100 = 2 ITC</pre>
    
    <h3>5.4 Economic Incentive Alignment</h3>
    
    <h4>Stakeholder Incentives:</h4>
    <table>
        <tr>
            <th>Stakeholder</th>
            <th>Incentive</th>
            <th>Benefit to Ecosystem</th>
        </tr>
        <tr>
            <td>Node Operators</td>
            <td>Earn ITC rewards + subscription benefits</td>
            <td>Increase node count, improve decentralization</td>
        </tr>
        <tr>
            <td>INOP Platform</td>
            <td>Subscription revenue growth</td>
            <td>Sustainable development funding</td>
        </tr>
        <tr>
            <td>ITC Ecosystem</td>
            <td>Stronger, more distributed network</td>
            <td>Enhanced security and resilience</td>
        </tr>
        <tr>
            <td>ITC Holders</td>
            <td>Network growth increases token value</td>
            <td>Price appreciation potential</td>
        </tr>
    </table>
    
    <h3>5.5 ROI Analysis for Operators</h3>
    
    <h4>Example Operator Economics:</h4>
    <pre>Investment:
- VPS hosting: $15/month
- Elite subscription: $85/month
Total cost: $100/month

Earnings (conservative):
- Base rewards: ~50 ITC/month
- Daily airdrops: 60 ITC/month (2.0 × 30 days)
- Referral bonuses: 10 ITC/month
Total earnings: 120 ITC/month

Break-even ITC price: $100 / 120 = $0.83 per ITC

Profit scenarios:
- At $1/ITC: $120 - $100 = $20/month (20% ROI)
- At $2/ITC: $240 - $100 = $140/month (140% ROI)
- At $5/ITC: $600 - $100 = $500/month (500% ROI)</pre>
    
    <div class="highlight">
        <strong>Key Insight:</strong> Operator profitability is highly correlated with ITC price, 
        creating natural demand pressure on the token as ecosystem grows.
    </div>
</div>

<!-- CHAPTER 6 -->
<div class="section">
    <h2>6. Growth Metrics & Projections</h2>
    
    <h3>6.1 Key Performance Indicators (KPIs)</h3>
    
    <h4>Primary Metrics:</h4>
    <table>
        <tr>
            <th>Metric</th>
            <th>Definition</th>
            <th>Target (Year 1)</th>
        </tr>
        <tr>
            <td>Total Users</td>
            <td>Registered accounts</td>
            <td>2,000+</td>
        </tr>
        <tr>
            <td>Paying Subscribers</td>
            <td>Active subscription holders</td>
            <td>500+</td>
        </tr>
        <tr>
            <td>MRR</td>
            <td>Monthly Recurring Revenue</td>
            <td>$17,500+</td>
        </tr>
        <tr>
            <td>Total Nodes</td>
            <td>Monitored nodes on platform</td>
            <td>3,000+</td>
        </tr>
        <tr>
            <td>Network Uptime</td>
            <td>Average node uptime</td>
            <td>95%+</td>
        </tr>
        <tr>
            <td>Churn Rate</td>
            <td>Monthly subscription cancellations</td>
            <td>< 5%</td>
        </tr>
    </table>
    
    <h3>6.2 Growth Drivers</h3>
    
    <h4>Viral Referral System:</h4>
    <pre>Viral Coefficient Calculation:

Average referrals per user: 2.5
Conversion rate: 40%
Viral coefficient = 2.5 × 0.40 = 1.0

(1.0+ indicates exponential growth potential)</pre>
    
    <h4>Network Effects:</h4>
    <ul>
        <li><strong>Direct Effect:</strong> More nodes = more decentralized network = higher value proposition</li>
        <li><strong>Data Effect:</strong> More nodes = better analytics = improved platform</li>
        <li><strong>Community Effect:</strong> Larger user base = stronger community = better support</li>
    </ul>
    
    <h3>6.3 5-Year Projection</h3>
    
    <h4>Conservative Scenario:</h4>
    <table>
        <tr>
            <th>Year</th>
            <th>Users</th>
            <th>Subscribers</th>
            <th>ARR</th>
            <th>Valuation (5x ARR)</th>
        </tr>
        <tr>
            <td>1</td>
            <td>2,000</td>
            <td>500</td>
            <td>$210K</td>
            <td>$1.05M</td>
        </tr>
        <tr>
            <td>2</td>
            <td>5,000</td>
            <td>1,500</td>
            <td>$684K</td>
            <td>$3.42M</td>
        </tr>
        <tr>
            <td>3</td>
            <td>12,000</td>
            <td>4,000</td>
            <td>$2.02M</td>
            <td>$10.08M</td>
        </tr>
        <tr>
            <td>4</td>
            <td>25,000</td>
            <td>8,000</td>
            <td>$4.32M</td>
            <td>$21.6M</td>
        </tr>
        <tr>
            <td>5</td>
            <td>50,000</td>
            <td>15,000</td>
            <td>$9.00M</td>
            <td>$45M</td>
        </tr>
    </table>
    
    <h4>Optimistic Scenario (2x conservative):</h4>
    <pre>Year 5: 100,000 users, 30,000 subscribers, $18M ARR, $90M valuation</pre>
    
    <h3>6.4 Path to Profitability</h3>
    
    <h4>Break-Even Analysis:</h4>
    <pre>Fixed Costs: $10,000/month
Variable Costs: ~15% of revenue

Break-even revenue:
$10,000 / (1 - 0.15) = $11,765/month

At $35 ARPU: 11,765 / 35 = 336 subscribers

Expected timeline: Month 6-9 of operations</pre>
    
    <div class="highlight">
        <strong>Profitability Outlook:</strong> Low fixed costs and high gross margins enable rapid 
        path to profitability, typically within first year of operations.
    </div>
</div>

<!-- CHAPTER 7 -->
<div class="section">
    <h2>7. Competitive Landscape</h2>
    
    <h3>7.1 Direct Competitors</h3>
    
    <h4>Within Interchained Ecosystem:</h4>
    <p><strong>None.</strong> INOP is the first and only comprehensive node monitoring and rewards platform for ITC.</p>
    
    <h3>7.2 Indirect Competitors</h3>
    
    <h4>General Blockchain Infrastructure:</h4>
    <table>
        <tr>
            <th>Competitor</th>
            <th>Focus</th>
            <th>Strength</th>
            <th>INOP Advantage</th>
        </tr>
        <tr>
            <td>Infura</td>
            <td>Ethereum API access</td>
            <td>Enterprise scale, established</td>
            <td>Different blockchain, INOP specialized</td>
        </tr>
        <tr>
            <td>Alchemy</td>
            <td>Multi-chain development</td>
            <td>Developer tools, large funding</td>
            <td>Developer-focused, not operator rewards</td>
        </tr>
        <tr>
            <td>QuickNode</td>
            <td>Multi-chain nodes</td>
            <td>Global infrastructure</td>
            <td>Different value prop, no rewards system</td>
        </tr>
        <tr>
            <td>Allnodes</td>
            <td>Staking/masternodes</td>
            <td>Multi-coin support</td>
            <td>INOP integrated with ITC ecosystem</td>
        </tr>
    </table>
    
    <h3>7.3 Competitive Advantages</h3>
    
    <h4>Sustainable Moats:</h4>
    <ul>
        <li><strong>First-Mover:</strong> Established as de facto standard for ITC node monitoring</li>
        <li><strong>Network Effects:</strong> Value increases with each new operator</li>
        <li><strong>Ecosystem Integration:</strong> Deep integration with ITC blockchain and community</li>
        <li><strong>Proprietary Technology:</strong> Custom P2P monitoring system</li>
        <li><strong>Brand Recognition:</strong> Known brand within target market</li>
        <li><strong>Switching Costs:</strong> Data, history, and reputation tied to platform</li>
    </ul>
    
    <h3>7.4 Barriers to Entry</h3>
    
    <h4>Technical Barriers:</h4>
    <ul>
        <li>Requires deep understanding of Bitcoin protocol</li>
        <li>Custom monitoring infrastructure development</li>
        <li>Real-time processing at scale</li>
        <li>Payment integration complexity</li>
    </ul>
    
    <h4>Market Barriers:</h4>
    <ul>
        <li>INOP's established user base creates network effects</li>
        <li>Community trust and recognition</li>
        <li>Existing operator relationships</li>
        <li>Brand equity within ITC ecosystem</li>
    </ul>
    
    <h3>7.5 Differentiation Strategy</h3>
    
    <h4>Key Differentiators:</h4>
    <ul>
        <li><strong>User Experience:</strong> Beautiful, mobile-first interface</li>
        <li><strong>AI Assistant:</strong> Oracle AI for 24/7 intelligent support</li>
        <li><strong>Gamification:</strong> Points, leaderboards, achievement systems</li>
        <li><strong>Community:</strong> Integrated chat (Trollbox), social features</li>
        <li><strong>Transparency:</strong> Real-time analytics, open reward formulas</li>
    </ul>
</div>

<!-- CHAPTER 8 -->
<div class="section">
    <h2>8. Risk Analysis</h2>
    
    <h3>8.1 Market Risks</h3>
    
    <h4>Cryptocurrency Market Volatility</h4>
    <p><strong>Risk:</strong> ITC price fluctuations impact operator economics and platform attractiveness</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Focus on fiat-based subscription revenue (stable)</li>
        <li>Diversify reward mechanisms beyond pure ITC distribution</li>
        <li>Build sticky features that retain users through market cycles</li>
    </ul>
    
    <h4>Regulatory Uncertainty</h4>
    <p><strong>Risk:</strong> Changing crypto regulations could impact operations</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Monitor regulatory developments proactively</li>
        <li>Structure as infrastructure service (less regulatory scrutiny)</li>
        <li>Maintain compliance with KYC/AML where required</li>
        <li>Geographic diversification of user base</li>
    </ul>
    
    <h3>8.2 Technical Risks</h3>
    
    <h4>Scalability Challenges</h4>
    <p><strong>Risk:</strong> Platform unable to scale with user growth</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Architecture designed for horizontal scaling</li>
        <li>Regular load testing and optimization</li>
        <li>Proactive infrastructure upgrades</li>
        <li>Monitoring and alerting systems</li>
    </ul>
    
    <h4>Security Breaches</h4>
    <p><strong>Risk:</strong> Hacking, data breaches, or system compromises</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Enterprise-grade security practices</li>
        <li>Regular security audits</li>
        <li>Bug bounty program</li>
        <li>Incident response plan</li>
        <li>Insurance coverage</li>
    </ul>
    
    <h3>8.3 Business Risks</h3>
    
    <h4>Dependency on ITC Ecosystem</h4>
    <p><strong>Risk:</strong> Platform success tied to single blockchain</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Position as leader in niche rather than weakness</li>
        <li>Future expansion to other Bitcoin forks possible</li>
        <li>White-label opportunities for other projects</li>
        <li>Build strong relationships with ITC core team</li>
    </ul>
    
    <h4>Competition from ITC Core Team</h4>
    <p><strong>Risk:</strong> ITC developers could build competing solution</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Maintain close partnership with core team</li>
        <li>Demonstrate superior execution and user experience</li>
        <li>Build deep integrations creating switching costs</li>
        <li>Focus on continuous innovation</li>
    </ul>
    
    <h3>8.4 Operational Risks</h3>
    
    <h4>Key Person Dependency</h4>
    <p><strong>Risk:</strong> Reliance on small team or key individuals</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Comprehensive documentation</li>
        <li>Knowledge sharing processes</li>
        <li>Hiring and team expansion plans</li>
        <li>Succession planning</li>
    </ul>
    
    <h4>Customer Concentration</h4>
    <p><strong>Risk:</strong> Over-reliance on small number of large customers</p>
    <p><strong>Mitigation:</strong></p>
    <ul>
        <li>Diverse customer base across tiers</li>
        <li>Focus on SMB segment for stability</li>
        <li>Volume discounts to incentivize but not create dependency</li>
    </ul>
    
    <h3>8.5 Risk Summary Matrix</h3>
    
    <table>
        <tr>
            <th>Risk Category</th>
            <th>Likelihood</th>
            <th>Impact</th>
            <th>Overall Rating</th>
        </tr>
        <tr>
            <td>Market Volatility</td>
            <td>High</td>
            <td>Medium</td>
            <td>⚠️ Medium</td>
        </tr>
        <tr>
            <td>Regulatory</td>
            <td>Medium</td>
            <td>High</td>
            <td>⚠️ Medium</td>
        </tr>
        <tr>
            <td>Technical/Security</td>
            <td>Low</td>
            <td>High</td>
            <td>✅ Low-Medium</td>
        </tr>
        <tr>
            <td>Competition</td>
            <td>Low</td>
            <td>Medium</td>
            <td>✅ Low</td>
        </tr>
        <tr>
            <td>Operational</td>
            <td>Medium</td>
            <td>Medium</td>
            <td>⚠️ Medium</td>
        </tr>
    </table>
</div>

<!-- CHAPTER 9 -->
<div class="section">
    <h2>9. Investment Thesis</h2>
    
    <h3>9.1 Why Invest in INOP?</h3>
    
    <div class="metric-box">
        <h3>Value Proposition</h3>
        <p>High-growth SaaS business at the intersection of blockchain infrastructure and decentralized 
        finance, with proven product-market fit and exceptional unit economics</p>
    </div>
    
    <h3>9.2 Investment Highlights</h3>
    
    <h4>1. Exceptional Unit Economics</h4>
    <pre>LTV:CAC Ratio: 29:1 (industry-leading)
Gross Margin: 85% (best-in-class)
CAC Payback: 0.5 months (extremely fast)</pre>
    
    <h4>2. Scalable Business Model</h4>
    <ul>
        <li>Minimal marginal costs for new users</li>
        <li>Viral referral system drives organic growth</li>
        <li>Network effects create compounding value</li>
        <li>Infrastructure scales linearly with revenue</li>
    </ul>
    
    <h4>3. Defensible Market Position</h4>
    <ul>
        <li>First-mover advantage in ITC ecosystem</li>
        <li>High switching costs for users</li>
        <li>Proprietary monitoring technology</li>
        <li>Strong brand recognition</li>
    </ul>
    
    <h4>4. Large TAM with Strong Tailwinds</h4>
    <ul>
        <li>$5.2B+ blockchain infrastructure market growing 46% CAGR</li>
        <li>Increasing mainstream crypto adoption</li>
        <li>Institutional entry into blockchain space</li>
        <li>Global decentralization trends</li>
    </ul>
    
    <h4>5. Multiple Exit Opportunities</h4>
    <ul>
        <li>Strategic acquisition by larger blockchain infrastructure company</li>
        <li>Acquisition by ITC ecosystem (if treasury allows)</li>
        <li>Private equity buyout at attractive multiples</li>
        <li>Continue as profitable, cash-flowing business</li>
    </ul>
    
    <h3>9.3 Valuation Framework</h3>
    
    <h4>Comparable SaaS Multiples:</h4>
    <table>
        <tr>
            <th>Stage</th>
            <th>Typical ARR Multiple</th>
            <th>INOP ARR (Year 3)</th>
            <th>Implied Valuation</th>
        </tr>
        <tr>
            <td>Early-Stage (< $5M ARR)</td>
            <td>5-8x</td>
            <td>$2.02M</td>
            <td>$10M - $16M</td>
        </tr>
        <tr>
            <td>Growth-Stage ($5-20M ARR)</td>
            <td>8-12x</td>
            <td>$9.00M (Year 5)</td>
            <td>$72M - $108M</td>
        </tr>
        <tr>
            <td>High-Growth SaaS (>40% YoY)</td>
            <td>12-15x</td>
            <td>$9.00M</td>
            <td>$108M - $135M</td>
        </tr>
    </table>
    
    <h4>Conservative Valuation (Year 3):</h4>
    <pre>ARR: $2.02M
Multiple: 5x (conservative)
Valuation: $10M

Return on $1M investment at $2M pre-money:
Ownership: 33.3%
Exit value: $10M × 33.3% = $3.33M
ROI: 3.33x in 3 years (CAGR: 49%)</pre>
    
    <h3>9.4 Use of Funds</h3>
    
    <h4>Proposed $1M Raise Allocation:</h4>
    <table>
        <tr>
            <th>Category</th>
            <th>Amount</th>
            <th>Purpose</th>
        </tr>
        <tr>
            <td>Product Development</td>
            <td>$350,000</td>
            <td>Engineering team, feature expansion, mobile apps</td>
        </tr>
        <tr>
            <td>Marketing & Growth</td>
            <td>$300,000</td>
            <td>User acquisition, content, partnerships</td>
        </tr>
        <tr>
            <td>Infrastructure</td>
            <td>$150,000</td>
            <td>Servers, monitoring, security, scaling</td>
        </tr>
        <tr>
            <td>Operations</td>
            <td>$100,000</td>
            <td>Legal, compliance, customer support</td>
        </tr>
        <tr>
            <td>Working Capital</td>
            <td>$100,000</td>
            <td>Buffer, contingency, 18-month runway</td>
        </tr>
    </table>
    
    <h4>Runway Analysis:</h4>
    <pre>Monthly burn rate: ~$50,000
Runway: 18-20 months
Revenue ramp: Month 6+ reduces burn
Expected profitability: Month 12-15</pre>
    
    <h3>9.5 Exit Strategy</h3>
    
    <h4>Potential Acquirers:</h4>
    <ul>
        <li><strong>Blockchain Infrastructure Companies:</strong> Infura, Alchemy, QuickNode (strategic fit)</li>
        <li><strong>Crypto Exchanges:</strong> Integrate node operations for users</li>
        <li><strong>Staking Platforms:</strong> Expand service offerings</li>
        <li><strong>ITC Foundation:</strong> Bring platform in-house (if treasury permits)</li>
        <li><strong>Private Equity:</strong> Roll-up of crypto infrastructure services</li>
    </ul>
    
    <h4>Expected Timeline:</h4>
    <pre>Year 3-5: Strategic exit likely
Year 5+: PE buyout or continue independently

Conservative exit multiple: 5-8x ARR
Optimistic exit multiple: 10-15x ARR</pre>
</div>

<!-- CHAPTER 10 -->
<div class="section">
    <h2>10. Appendix: Technical Deep Dive</h2>
    
    <h3>10.1 Monitoring System Architecture</h3>
    
    <h4>P2P Health Check Process:</h4>
    <pre>1. Connection Establishment
   - TCP socket connection to node IP:Port
   - Timeout: 5 seconds

2. Bitcoin Protocol Handshake
   - Send VERSION message
   - Await VERACK response
   - Exchange GETADDR messages
   - Verify peer behavior

3. Health Assessment
   - Connection success = healthy
   - Proper handshake = 1 point
   - Failed connection = 0 points
   - Uptime ratio calculated over 24h

4. Data Storage
   - Redis hash for node metadata
   - Sorted set for points ranking
   - Time-series for analytics

Cycle repeats every 30 seconds for all nodes</pre>
    
    <h3>10.2 Data Model</h3>
    
    <h4>Redis Key Structure:</h4>
    <pre>user:{username}                  - User profile hash
node:{ip}:{port}                 - Node metadata hash
points:{username}                - User total points (sorted set)
history:{username}:{date}        - Historical performance
pool:balance                     - Current reward pool balance
subscription:{username}          - Subscription details
referrals:{username}             - Referral tracking</pre>
    
    <h3>10.3 API Endpoints</h3>
    
    <h4>Core API Routes:</h4>
    <pre>POST /auth/register              - User registration
POST /auth/login                 - Authentication
GET  /nodes                      - List user's nodes
POST /nodes/add                  - Register new node (2FA)
GET  /stats                      - Network statistics
GET  /rewards                    - Pending rewards
POST /subscriptions/purchase     - Initiate subscription
GET  /oracle/chat                - AI assistant

Rate Limits:
- Standard: 100 req/min
- Authenticated: 500 req/min
- Subscribers: 1000 req/min</pre>
    
    <h3>10.4 Security Architecture</h3>
    
    <h4>Authentication Flow:</h4>
    <pre>1. Login with username/password
2. Bcrypt hash verification
3. Check 2FA if enabled
4. Generate JWT (1-hour expiry)
5. Return token to client
6. Client stores in localStorage
7. Include in Authorization header
8. Backend validates on each request
9. Auto-refresh or re-login before expiry</pre>
    
    <h4>2FA Implementation:</h4>
    <pre>- Protocol: TOTP (Time-based One-Time Password)
- Algorithm: HMAC-SHA1
- Interval: 30 seconds
- Digits: 6
- Compatible: Google Authenticator, Authy, etc.
- Backup codes: 10 unique codes generated</pre>
    
    <h3>10.5 Infrastructure Stack</h3>
    
    <h4>Production Environment:</h4>
    <ul>
        <li><strong>Frontend Hosting:</strong> Vercel / Cloudflare Pages (CDN + serverless)</li>
        <li><strong>Backend Hosting:</strong> VPS / AWS EC2 / DigitalOcean Droplet</li>
        <li><strong>Database:</strong> Redis Cloud / Self-hosted Redis with persistence</li>
        <li><strong>Domain:</strong> earn.interchained.org (frontend), ix-api.interchained.org (backend)</li>
        <li><strong>SSL:</strong> Let's Encrypt / Cloudflare SSL</li>
        <li><strong>Monitoring:</strong> Custom + UptimeRobot / Pingdom</li>
        <li><strong>Analytics:</strong> Custom analytics dashboard</li>
    </ul>
    
    <h3>10.6 Development Roadmap</h3>
    
    <h4>Q1-Q2 """ + str(datetime.now().year + 1) + """:</h4>
    <ul>
        <li>Mobile native apps (iOS/Android)</li>
        <li>Advanced analytics dashboard</li>
        <li>API v2 with webhooks</li>
        <li>Multi-currency subscription payments</li>
        <li>Enhanced Oracle AI capabilities</li>
    </ul>
    
    <h4>Q3-Q4 """ + str(datetime.now().year + 1) + """:</h4>
    <ul>
        <li>White-label platform offering</li>
        <li>Enterprise tier with SLAs</li>
        <li>Automated pool management</li>
        <li>Advanced security features (hardware key support)</li>
        <li>Governance voting integration</li>
    </ul>
    
    <h4>""" + str(datetime.now().year + 2) + """ and Beyond:</h4>
    <ul>
        <li>Multi-blockchain support (other Bitcoin forks)</li>
        <li>DeFi integrations</li>
        <li>NFT rewards/gamification</li>
        <li>DAO governance structure</li>
        <li>Cross-chain bridge monitoring</li>
    </ul>
</div>

<!-- FOOTER -->
<div class="footer">
    <h3>Investment Inquiry</h3>
    <p>
        For investment discussions, partnership opportunities, or detailed financial projections, 
        please contact the INOP team through official channels.
    </p>
    <p style="margin-top: 20px;">
        <strong>Telegram Community:</strong> https://t.me/Interchained<br>
        <strong>INOP Platform:</strong> https://earn.interchained.org<br>
        <strong>ITC Website:</strong> https://interchained.org
    </p>
    <p style="margin-top: 30px; text-align: center; color: #999;">
        © """ + str(datetime.now().year) + """ Interchained. All rights reserved.<br>
        This document is confidential and intended solely for evaluation by potential investors.<br>
        Generated: """ + datetime.now().strftime("%B %d, %Y") + """
    </p>
</div>

</body>
</html>
"""

def generate_pdf():
    """Generate the PDF from HTML content"""
    output_dir = "public/docs"
    os.makedirs(output_dir, exist_ok=True)
    
    output_path = os.path.join(output_dir, "INVESTOR_VC_GUIDE.pdf")
    
    print("📄 Generating Investor & VC Guide PDF...")
    HTML(string=content).write_pdf(output_path)
    print(f"✅ Investor & VC Guide generated: {output_path}")
    
    # Get file size
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"📊 File size: {size_mb:.2f} MB")

if __name__ == "__main__":
    generate_pdf()
