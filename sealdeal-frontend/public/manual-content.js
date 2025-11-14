// SealDeal.ai User Manual Content
const manualContent = {
    welcome: `
        <h1 class="text-4xl font-bold text-gray-800 mb-6">Welcome, Analyst.</h1>
        <p class="text-lg text-gray-600">Welcome to the <strong>SealDeal.ai</strong> operations manual. This comprehensive guide details every feature of your AI-powered deal flow and analysis platform with step-by-step instructions for each workflow.</p>
        <div class="highlight-box">
            <p><strong>🎯 Your Workflow:</strong> The app is built on a 5-stage pipeline, from <code>Create Deal</code> to <code>Analyzed</code>. This manual follows that same logical flow. Use the sidebar to navigate to any feature and learn the exact steps to accomplish your tasks.</p>
        </div>
        <p>This manual is organized to mirror your actual workflow - start with creating deals, move through processing and analysis, and then leverage advanced features like comparison and market intelligence.</p>
    `,

    dashboard: `
        <h2>The Dashboard</h2>
        <p>The Dashboard is your portfolio's command center. It provides three specialized views of your deal pipeline, each optimized for different tasks.</p>
        
        <h3>1. Overview Tab - Portfolio Summary</h3>
        <p>This tab gives you instant visibility into your entire portfolio's health and status.</p>
        
        <h4>Step-by-Step: Accessing Overview</h4>
        <div class="step-box">
            <ol>
                <li>Log into SealDeal.ai</li>
                <li>You'll land on the Dashboard by default</li>
                <li>The <strong>Overview</strong> tab is selected automatically</li>
                <li>Scroll down to view all metrics cards</li>
            </ol>
        </div>

        <h4>Key Metrics Displayed</h4>
        <ul>
            <li><strong>Total Deals:</strong> Count of all deals in your pipeline, regardless of status</li>
            <li><strong>Average ARR:</strong> Calculated only from deals with status <code>5_Analyzed</code> that have ARR data</li>
            <li><strong>Portfolio Health:</strong> An aggregate score based on AI recommendations:
                <ul>
                    <li><code>Strong</code>: Majority of deals have "Strong Candidate" recommendations</li>
                    <li><code>Caution</code>: Mixed recommendations across portfolio</li>
                    <li><code>Pass</code>: Majority show concerning metrics</li>
                </ul>
            </li>
            <li><strong>Deals by Status:</strong> Breakdown showing how many deals are at each pipeline stage</li>
        </ul>

        <div class="info-box">
            <p><strong>💡 Pro Tip:</strong> Check the Overview tab first thing each morning to see which deals need attention (stuck in <code>1_AwaitingUpload</code> or ready for analysis).</p>
        </div>
        
        <h3>2. Analytics Tab - Market Intelligence</h3>
        <p>This tab answers the question: "How does my pipeline compare to the market and our benchmarks?"</p>

        <h4>Step-by-Step: Using Analytics</h4>
        <div class="step-box">
            <ol>
                <li>Click the <strong>Analytics</strong> tab in the Dashboard</li>
                <li>Wait 2-3 seconds for AI to generate market trends (first load only)</li>
                <li>Scroll through three main sections:
                    <ul>
                        <li><strong>Market Trends</strong>: AI-curated news for your dominant industry</li>
                        <li><strong>Benchmark Summary</strong>: Your uploaded benchmark statistics</li>
                        <li><strong>Benchmark Charts</strong>: Visual distribution of key metrics</li>
                    </ul>
                </li>
                <li>Click on any chart to see detailed breakdowns</li>
            </ol>
        </div>

        <h4>Understanding Market Trends</h4>
        <ul>
            <li>The AI identifies your most common industry (e.g., "SaaS", "Fintech")</li>
            <li>It performs real-time Google searches for recent news</li>
            <li>Results are summarized with key takeaways</li>
            <li><strong>Refresh frequency:</strong> Updates every 6 hours automatically</li>
        </ul>

        <h3>3. Deals Tab - Command Center</h3>
        <p>This is your primary workspace for managing all deals.</p>

        <h4>Step-by-Step: Creating a New Deal</h4>
        <div class="step-box">
            <ol>
                <li>Click the <strong>+ New Deal</strong> button (top-right of Deals tab)</li>
                <li>A modal popup appears with a form</li>
                <li>Fill in the required field:
                    <ul>
                        <li><strong>Deal Name</strong> (Required): e.g., "Acme Inc. - Series A"</li>
                    </ul>
                </li>
                <li>Optionally add:
                    <ul>
                        <li><strong>Contact Name</strong>: e.g., "Jane Doe"</li>
                        <li><strong>Contact Email</strong>: e.g., "jane@acme.com"</li>
                        <li><strong>Tags</strong>: Type and press Enter (e.g., "Hot Lead", "SaaS")</li>
                    </ul>
                </li>
                <li>Click <strong>Create Deal</strong></li>
                <li>You're automatically redirected to the Deal Analysis Page</li>
                <li>The deal starts with status <code>1_AwaitingUpload</code></li>
            </ol>
        </div>

        <h4>Using Filters</h4>
        <div class="step-box">
            <p><strong>Filter by Status:</strong></p>
            <ol>
                <li>Locate the <strong>Status Filter</strong> dropdown above the table</li>
                <li>Click and select a status (e.g., <code>1_AwaitingUpload</code>)</li>
                <li>Table instantly filters to show only deals with that status</li>
                <li>Select <code>All</code> to clear the filter</li>
            </ol>
        </div>

        <h4>Step-by-Step: Bulk Processing Deals</h4>
        <div class="step-box">
            <ol>
                <li>Check the checkbox next to each deal you want to process</li>
                <li>A bulk action bar appears at the top</li>
                <li>Click <strong>Process Selected</strong> or <strong>Analyze Selected</strong></li>
                <li>The system queues jobs and processes them in the background</li>
                <li>Refresh the page after a few minutes to see updated statuses</li>
            </ol>
        </div>
    `,

    pipeline: `
        <h2>The 5-Stage Deal Pipeline</h2>
        <p>Every deal follows a linear 5-stage workflow. The <code>Status</code> field tells you exactly where it is and what action to take next.</p>
        
        <div class="highlight-box">
            <p><strong>🔄 Pipeline Flow:</strong> Create → Upload Documents → Process → Analyze → Review Results</p>
        </div>

        <h3>Stage 1: Create Deal</h3>
        <p><strong>Status:</strong> Deal Created (not yet uploaded)</p>
        <p><strong>Goal:</strong> Add a new investment opportunity to your pipeline</p>

        <h4>Step-by-Step: Creating a Deal</h4>
        <div class="step-box">
            <ol>
                <li><strong>Navigate to Dashboard</strong>
                    <ul>
                        <li>Click "Dashboard" in the main navigation</li>
                        <li>Go to the <strong>Deals</strong> tab</li>
                    </ul>
                </li>
                <li><strong>Click "New Deal" Button</strong>
                    <ul>
                        <li>Located at top-right of the Deals table</li>
                        <li>A modal form will appear</li>
                    </ul>
                </li>
                <li><strong>Enter Deal Information</strong>
                    <ul>
                        <li><strong>Deal Name (Required):</strong> "Acme Inc. - Series A"</li>
                        <li><strong>Contact Name (Optional):</strong> "Jane Doe, CEO"</li>
                        <li><strong>Contact Email (Optional):</strong> "jane.doe@acme.com"</li>
                        <li><strong>Tags (Optional):</strong> Type and press Enter</li>
                    </ul>
                </li>
                <li><strong>Submit the Form</strong>
                    <ul>
                        <li>Click <strong>Create Deal</strong> button</li>
                        <li>Status becomes <code>1_AwaitingUpload</code></li>
                    </ul>
                </li>
                <li><strong>Automatic Redirect</strong>
                    <ul>
                        <li>You're taken to the Deal Analysis Page</li>
                        <li>Ready for Stage 2</li>
                    </ul>
                </li>
            </ol>
        </div>

        <h3>Stage 2: Awaiting Upload</h3>
        <p><strong>Status:</strong> <code>1_AwaitingUpload</code></p>
        <p><strong>Goal:</strong> Upload all relevant documents for AI analysis</p>

        <h4>Supported File Types</h4>
        <ul>
            <li><strong>Pitch Decks:</strong> .pdf, .pptx (PowerPoint)</li>
            <li><strong>Financials:</strong> .xlsx (Excel), .csv</li>
            <li><strong>Documents:</strong> .docx (Word), .txt</li>
        </ul>

        <h4>Step-by-Step: Uploading Documents</h4>
        <div class="step-box">
            <ol>
                <li><strong>Navigate to Deal Analysis Page</strong>
                    <ul>
                        <li>From Dashboard → Deals tab → Click the deal name</li>
                    </ul>
                </li>
                <li><strong>Ensure Documents Tab is Selected</strong>
                    <ul>
                        <li>Click <strong>Documents</strong> if not already selected</li>
                    </ul>
                </li>
                <li><strong>Upload Files</strong>
                    <p><strong>Method A: Drag and Drop</strong></p>
                    <ul>
                        <li>Drag files from your computer into the upload area</li>
                        <li>Release to upload</li>
                    </ul>
                    <p><strong>Method B: Click to Browse</strong></p>
                    <ul>
                        <li>Click <strong>Click to upload</strong> button</li>
                        <li>Select files and click Open</li>
                    </ul>
                </li>
                <li><strong>Monitor Upload Progress</strong>
                    <ul>
                        <li>Each file shows a progress bar</li>
                        <li>Wait for "Upload Complete" message</li>
                    </ul>
                </li>
            </ol>
        </div>

        <div class="warning-box">
            <p><strong>⚠️ Important:</strong> Upload all relevant documents before proceeding to Stage 3.</p>
        </div>

        <h4>Managing Uploaded Documents</h4>
        <div class="step-box">
            <p><strong>To Preview:</strong> Click the eye icon next to the file</p>
            <p><strong>To Delete:</strong> Click the trash icon → Confirm deletion</p>
        </div>

        <h3>Stage 3: Start Processing</h3>
        <p><strong>Status:</strong> <code>2_Processing</code> → <code>3_ProcessingComplete</code></p>
        <p><strong>Goal:</strong> Extract text and data from documents using AI/OCR</p>

        <h4>Step-by-Step: Starting Processing</h4>
        <div class="step-box">
            <ol>
                <li>Verify all files are uploaded</li>
                <li>Locate <strong>Start Processing</strong> button (top-right)</li>
                <li>Click the button</li>
                <li>Status changes to <code>2_Processing</code></li>
                <li>Wait 1-3 minutes for completion</li>
                <li>Status updates to <code>3_ProcessingComplete</code></li>
            </ol>
        </div>

        <h3>Stage 4: Run Analysis</h3>
        <p><strong>Status:</strong> <code>4_Analyzing</code> → <code>5_Analyzed</code></p>
        <p><strong>Goal:</strong> Generate comprehensive AI-powered report</p>

        <h4>Step-by-Step: Running Analysis</h4>
        <div class="step-box">
            <ol>
                <li>Verify status is <code>3_ProcessingComplete</code></li>
                <li>Click <strong>Run Analysis</strong> button (top-right)</li>
                <li>Confirm in dialog if prompted</li>
                <li>Status changes to <code>4_Analyzing</code></li>
                <li>Wait 2-5 minutes for AI analysis</li>
                <li>Status becomes <code>5_Analyzed</code></li>
                <li>Page auto-switches to <strong>Analysis Results</strong> tab</li>
            </ol>
        </div>

        <div class="warning-box">
            <p><strong>⚠️ Analysis Cost:</strong> Each analysis consumes AI credits. Use "Re-run Analysis" only when you've added new documents.</p>
        </div>

        <h3>Stage 5: Analyzed - Review Results</h3>
        <p><strong>Status:</strong> <code>5_Analyzed</code></p>

        <h4>Step-by-Step: Navigating the Report</h4>
        <div class="step-box">
            <ol>
                <li>Access Analysis Results tab</li>
                <li>Review three sub-tabs:
                    <ul>
                        <li><strong>Summary:</strong> Quick overview</li>
                        <li><strong>Benchmark:</strong> Comparison to industry</li>
                        <li><strong>Detailed:</strong> Comprehensive analysis</li>
                    </ul>
                </li>
            </ol>
        </div>
    `,

    'analysis-page': `
        <h2>Deal Analysis Page</h2>
        <p>The Deal Analysis Page is the central hub for everything related to a single deal.</p>

        <h3>Page Layout Overview</h3>
        <ul>
            <li><strong>Top Bar:</strong> Deal name, status badge, action buttons</li>
            <li><strong>Main Tabs:</strong> Documents | Analysis Results</li>
            <li><strong>Left Sidebar:</strong> Deal Contact card</li>
            <li><strong>Right Sidebar:</strong> Analysis History</li>
        </ul>

        <h3>Step-by-Step: Accessing Deal Page</h3>
        <div class="step-box">
            <ol>
                <li>Go to <strong>Dashboard</strong></li>
                <li>Click <strong>Deals</strong> tab</li>
                <li>Click the deal name (blue hyperlink)</li>
            </ol>
        </div>

        <h3>Documents Tab - File Management</h3>

        <h4>Step-by-Step: Previewing a Document</h4>
        <div class="step-box">
            <ol>
                <li>In Documents tab, find the file</li>
                <li>Click the <strong>eye icon</strong> (Preview)</li>
                <li>Document opens in modal viewer</li>
                <li>Use zoom controls as needed</li>
                <li>Click X to close</li>
            </ol>
        </div>

        <h4>Step-by-Step: Downloading a Document</h4>
        <div class="step-box">
            <ol>
                <li>Locate the file in Documents tab</li>
                <li>Click <strong>download icon</strong></li>
                <li>File downloads to your default location</li>
            </ol>
        </div>

        <h4>Step-by-Step: Deleting a Document</h4>
        <div class="step-box">
            <ol>
                <li>Find file in Documents tab</li>
                <li>Click <strong>trash icon</strong></li>
                <li>Confirm deletion in dialog</li>
                <li>File is permanently removed</li>
            </ol>
        </div>

        <h3>Analysis Results Tab</h3>

        <h4>Report Sub-Tabs Explained</h4>
        <div class="step-box">
            <p><strong>1. Summary Sub-Tab</strong></p>
            <ul>
                <li>Investment Memo (1-2 paragraph overview)</li>
                <li>AI Recommendation (Strong/Caution/Pass)</li>
                <li>Key Metrics (ARR, Growth, Margins)</li>
                <li>Top 3-5 Risks</li>
            </ul>
        </div>

        <div class="step-box">
            <p><strong>2. Benchmark Sub-Tab</strong></p>
            <ul>
                <li>Comparison Table (Deal vs. Industry)</li>
                <li>Visual indicators (Green/Yellow/Red)</li>
                <li>Percentile rankings</li>
            </ul>
        </div>

        <div class="step-box">
            <p><strong>3. Detailed Sub-Tab</strong></p>
            <ul>
                <li>Market Analysis (TAM/SAM/SOM)</li>
                <li>Financial Deep Dive</li>
                <li>Team Assessment</li>
                <li>SWOT Analysis</li>
                <li>Growth Strategy</li>
            </ul>
        </div>

        <h3>Deal Contact Card - Quick Actions</h3>

        <h4>Step-by-Step: Sending Email</h4>
        <div class="step-box">
            <ol>
                <li>Locate <strong>Deal Contact</strong> card (left sidebar)</li>
                <li>Click <strong>Send Email</strong> button</li>
                <li>Your email client opens with pre-filled details</li>
                <li>Compose and send message</li>
            </ol>
        </div>

        <h4>Step-by-Step: Scheduling Meeting</h4>
        <div class="step-box">
            <ol>
                <li>Click <strong>Schedule Meeting</strong> button</li>
                <li>Google Calendar opens with pre-filled event</li>
                <li>Adjust date, time, duration</li>
                <li>Click Save to send invitation</li>
            </ol>
        </div>

        <h3>Analysis History Sidebar</h3>

        <h4>Step-by-Step: Viewing Historical Analysis</h4>
        <div class="step-box">
            <ol>
                <li>On Analysis Results tab, find right sidebar</li>
                <li>See list of past analyses with timestamps</li>
                <li>Click <strong>View</strong> on any entry</li>
                <li>That version loads in main area</li>
                <li>Click <strong>View Latest</strong> to return</li>
            </ol>
        </div>
    `,

    compare: `
        <h2>Comparing Deals</h2>
        <p>The Compare Deals feature helps you identify differences between multiple opportunities using AI insights.</p>

        <h3>Prerequisites</h3>
        <div class="warning-box">
            <p><strong>⚠️ Important:</strong> You can only compare deals with status <code>5_Analyzed</code>.</p>
        </div>

        <h3>Step-by-Step: Comparing Deals</h3>
        <div class="step-box">
            <ol>
                <li><strong>Navigate to Compare Page</strong>
                    <ul>
                        <li>Click <strong>Compare Deals</strong> in navigation</li>
                    </ul>
                </li>
                <li><strong>Select Deals</strong>
                    <ul>
                        <li>Click multi-select dropdown</li>
                        <li>Click deal names to select (2-5 deals)</li>
                        <li>Selected deals appear as tags</li>
                        <li>Click X on tag to remove</li>
                    </ul>
                </li>
                <li><strong>Generate Comparison</strong>
                    <ul>
                        <li>Click <strong>Compare</strong> button</li>
                        <li>Wait 5-10 seconds for AI processing</li>
                    </ul>
                </li>
                <li><strong>Review Report</strong>
                    <ul>
                        <li>AI Insights Card (top)</li>
                        <li>Visual Chart Comparison</li>
                        <li>Side-by-Side Detail Cards</li>
                    </ul>
                </li>
            </ol>
        </div>

        <h3>Understanding the Comparison Report</h3>

        <h4>Section 1: AI Insights Card</h4>
        <ul>
            <li><strong>Relative Strengths:</strong> Which deal is strongest and why</li>
            <li><strong>Comparative Risks:</strong> Deal-specific risk differences</li>
            <li><strong>Key Metrics Summary:</strong> Quick comparison</li>
            <li><strong>Final Recommendation:</strong> Which deal to prioritize</li>
        </ul>

        <h4>Section 2: Visual Charts</h4>
        <div class="step-box">
            <p>Charts display:</p>
            <ul>
                <li>Annual Recurring Revenue (ARR)</li>
                <li>LTV / CAC Ratio</li>
                <li>Gross Margin %</li>
                <li>YoY Growth Rate %</li>
            </ul>
        </div>

        <h4>Section 3: Side-by-Side Cards</h4>
        <p>Vertical cards show qualitative data for easy comparison:</p>
        <ul>
            <li>Executive Summaries</li>
            <li>Strengths and Opportunities</li>
            <li>Risks and Weaknesses</li>
            <li>Team Assessments</li>
        </ul>

        <h3>Step-by-Step: Analyzing Charts</h3>
        <div class="step-box">
            <ol>
                <li>Look for the tallest bars (best performance)</li>
                <li>Identify outliers (very high or low values)</li>
                <li>Compare against benchmark lines if shown</li>
                <li>Note deals that excel in multiple metrics</li>
                <li>Flag deals weak in critical areas</li>
            </ol>
        </div>

        <div class="info-box">
            <p><strong>💡 Pro Tip:</strong> Use comparison when you need to choose between 2-3 similar opportunities. More than 3 deals can be overwhelming.</p>
        </div>
    `,

    'market-feed': `
        <h2>Market Intelligence Feed</h2>
        <p>Your automated research assistant that finds and summarizes relevant market news for your portfolio.</p>

        <h3>How It Works</h3>
        <ul>
            <li>AI scans your analyzed deals to identify key industries</li>
            <li>Performs targeted Google searches for latest news</li>
            <li>Summarizes most relevant articles with key takeaways</li>
            <li>Updates every 6 hours automatically</li>
        </ul>

        <h3>Step-by-Step: Using Market Feed</h3>
        <div class="step-box">
            <ol>
                <li><strong>Access the Feed</strong>
                    <ul>
                        <li>Click <strong>Market Feed</strong> in navigation</li>
                    </ul>
                </li>
                <li><strong>View General Feed</strong>
                    <ul>
                        <li>Default view shows news for all industries in your portfolio</li>
                        <li>Scroll through article cards</li>
                        <li>Each card shows: headline, source, summary, date</li>
                    </ul>
                </li>
                <li><strong>Filter by Deal (Optional)</strong>
                    <ul>
                        <li>Use dropdown at top to select specific deal</li>
                        <li>Feed refreshes with hyper-specific news for that deal</li>
                        <li>Focuses on deal's industry and competitors</li>
                    </ul>
                </li>
                <li><strong>Read Articles</strong>
                    <ul>
                        <li>Click article card to expand full summary</li>
                        <li>Click "Read Full Article" link to open source</li>
                    </ul>
                </li>
            </ol>
        </div>

        <h3>Understanding Article Cards</h3>
        <div class="step-box">
            <p>Each card contains:</p>
            <ul>
                <li><strong>Headline:</strong> Article title</li>
                <li><strong>Source:</strong> Publication name (e.g., TechCrunch)</li>
                <li><strong>Published:</strong> Date of publication</li>
                <li><strong>AI Summary:</strong> 2-3 sentence overview</li>
                <li><strong>Key Takeaways:</strong> Bullet points of main insights</li>
                <li><strong>Relevance:</strong> Why this matters to your portfolio</li>
            </ul>
        </div>

        <h3>Use Cases</h3>
        <ul>
            <li><strong>Morning Briefing:</strong> Check daily for industry updates</li>
            <li><strong>Meeting Prep:</strong> Get latest news before founder calls</li>
            <li><strong>Market Monitoring:</strong> Track macro trends affecting investments</li>
            <li><strong>Competitive Intel:</strong> Stay informed on competitor moves</li>
        </ul>

        <div class="info-box">
            <p><strong>💡 Pro Tip:</strong> Filter by deal before important meetings to get hyper-relevant talking points.</p>
        </div>
    `,

    'chat-agent': `
        <h2>Chat Agent</h2>
        <p>Your conversational AI partner for querying data and getting insights.</p>

        <h3>Two Operating Modes</h3>

        <div class="step-box">
            <p><strong>1. Data Query Mode (Internal Data)</strong></p>
            <ul>
                <li>Ask questions about YOUR portfolio data</li>
                <li>AI writes and executes SQL queries</li>
                <li>Returns data from your database</li>
            </ul>
            <p><strong>Good Examples:</strong></p>
            <ul>
                <li>"What is the ARR for Acme Inc?"</li>
                <li>"List all deals with Strong Candidate recommendation"</li>
                <li>"Show me deals with ARR over $1M"</li>
            </ul>
        </div>

        <div class="step-box">
            <p><strong>2. Insights Query Mode (External Data)</strong></p>
            <ul>
                <li>Ask for general knowledge or market insights</li>
                <li>AI uses Google Search for real-time answers</li>
                <li>Returns current market information</li>
            </ul>
            <p><strong>Good Examples:</strong></p>
            <ul>
                <li>"What are latest SaaS valuation trends in 2025?"</li>
                <li>"Explain the LTV/CAC ratio"</li>
                <li>"Who are main competitors to Lenskart in India?"</li>
            </ul>
        </div>

        <h3>Step-by-Step: Using Chat Agent</h3>
        <div class="step-box">
            <ol>
                <li><strong>Open Chat</strong>
                    <ul>
                        <li>Click <strong>Chat Agent</strong> in navigation</li>
                        <li>Or click floating chat icon (bottom-right)</li>
                    </ul>
                </li>
                <li><strong>Type Your Question</strong>
                    <ul>
                        <li>Use natural language</li>
                        <li>Be specific for better results</li>
                        <li>Example: "What's the average ARR of my SaaS deals?"</li>
                    </ul>
                </li>
                <li><strong>Select Query Type</strong>
                    <ul>
                        <li>Toggle between Data Query / Insights Query</li>
                        <li>Or AI auto-detects based on your question</li>
                    </ul>
                </li>
                <li><strong>Submit Question</strong>
                    <ul>
                        <li>Press Enter or click Send</li>
                        <li>Wait 2-5 seconds for response</li>
                    </ul>
                </li>
                <li><strong>Review Answer</strong>
                    <ul>
                        <li>Read AI response</li>
                        <li>For data queries: See table of results</li>
                        <li>For insights: See text explanation with sources</li>
                    </ul>
                </li>
                <li><strong>Ask Follow-ups</strong>
                    <ul>
                        <li>Type additional questions</li>
                        <li>AI maintains conversation context</li>
                    </ul>
                </li>
            </ol>
        </div>

        <h3>Tips for Better Results</h3>
        <ul>
            <li><strong>Be Specific:</strong> "What's the ARR for Acme Inc in Q4 2024?" vs. "What's the revenue?"</li>
            <li><strong>Use Deal Names:</strong> Reference exact deal names from your dashboard</li>
            <li><strong>Ask One Thing:</strong> Break complex questions into multiple simple ones</li>
            <li><strong>Include Timeframes:</strong> Specify dates when relevant</li>
        </ul>

        <div class="warning-box">
            <p><strong>⚠️ Verification:</strong> Always verify critical data points from original source documents.</p>
        </div>
    `,

admin: `
    <h2>Admin Panel</h2>
    <p>The Admin Panel is a restricted area, visible only to users with the <code>admin</code> or <code>benchmarking_admin</code> role. This is where you manage the app's core data and user permissions.</p>
    
    <h3>Access Requirements</h3>
    <div class="warning-box">
        <p><strong>⚠️ Admin Only:</strong> This page is only visible if your user account has admin privileges. Contact your system administrator if you need access.</p>
    </div>

    <h3>User Role Management</h3>
    <p>Assign roles to different users. This controls who can access what, including this Admin Panel.</p>

    <h4>Step-by-Step: Adding a New User</h4>
    <div class="step-box">
        <ol>
            <li>Navigate to <strong>Admin Panel</strong>.</li>
            <li>Click the <strong>User Management</strong> tab.</li>
            <li>Click the <strong>+ Add User</strong> button.</li>
            <li>Fill in the form:
                <ul>
                    <li><strong>Email:</strong> The user's login email.</li>
                    <li><strong>Role:</strong> Choose <code>user</code>, <code>admin</code>, or <code>benchmarking_admin</code>.</li>
                </ul>
            </li>
            <li>Click <strong>Save</strong> to grant access.</li>
        </ol>
    </div>

    <h3>Benchmark Data Manager</h3>
    <p>This is a critical feature. The data you add here is used in two places:</p>
    <ol>
        <li><strong>Deal Analysis Page:</strong> The AI uses this data to benchmark a <em>single deal</em> against its peers.</li>
        <li><strong>Dashboard Analytics Tab:</strong> The charts and statistics on the Analytics tab are generated from this benchmark data.</li>
    </ol>
    <p>Adding high-quality, relevant benchmark data will significantly improve the accuracy and value of all AI-generated insights.</p>
`};
