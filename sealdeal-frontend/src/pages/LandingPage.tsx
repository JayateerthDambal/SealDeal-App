import React, { useState, useEffect } from 'react';
import { ArrowRight, Menu, X, ChevronDown, CheckCircle2, Sparkles, Database, MessageSquare, Scale, Rss, Upload, Zap, Clock, Shield, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- Re-usable UI Components (Internal to this file) ---

// Feature Card for Section 6
const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  reverse?: boolean;
}> = ({ icon, title, subtitle, description, imageUrl, reverse = false }) => (
  <div className={`grid md:grid-cols-2 gap-12 items-center ${reverse ? 'md:grid-flow-dense' : ''}`}>
    <div className={reverse ? 'md:col-start-2' : ''}>
      <div className="bg-amber-500/10 w-16 h-16 rounded-xl flex items-center justify-center mb-6 text-amber-400">
        {icon}
      </div>
      <h3 className="text-3xl md:text-4xl font-bold mb-3">{title}</h3>
      <h4 className="text-xl text-amber-400 font-semibold mb-4">{subtitle}</h4>
      <p className="text-lg text-slate-300 leading-relaxed">{description}</p>
    </div>
    <div className={reverse ? 'md:col-start-1 md:row-start-1' : ''}>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-4 rounded-2xl border border-slate-700 hover:border-amber-500/50 transition-all duration-300 transform hover:scale-[1.02] shadow-2xl shadow-amber-900/10">
        <img 
          src={imageUrl} 
          alt={`${title} Screenshot`} 
          className="aspect-video w-full rounded-lg object-cover object-top"
          onError={(e) => (e.currentTarget.src = 'https://placehold.co/600x400/0f172a/f59e0b?text=App+Screenshot')} 
        />
      </div>
    </div>
  </div>
);

// How It Works Card for Section 5
const HowItWorksCard: React.FC<{
  step: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}> = ({ step, icon, title, description }) => (
  <div className="relative group">
    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
    <div className="relative bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-amber-500/50 transition-all duration-300 h-full">
      <div className="text-6xl font-bold text-amber-500/20 mb-4">{step}</div>
      <div className="bg-amber-500/10 w-14 h-14 rounded-xl flex items-center justify-center mb-4 text-amber-400 group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-2xl font-bold mb-3">{title}</h3>
      <p className="text-slate-400">{description}</p>
    </div>
  </div>
);

// Benefit Card for Section 7
const BenefitCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
}> = ({ icon, title, description }) => (
  <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-amber-500/50 transition-all duration-300 group">
    <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 w-16 h-16 rounded-xl flex items-center justify-center mb-6 text-amber-400 group-hover:scale-110 transition-transform duration-300">
      {icon}
    </div>
    <h3 className="text-2xl font-bold mb-3">{title}</h3>
    <p className="text-slate-400 leading-relaxed">{description}</p>
  </div>
);

// --- Main Landing Page Component ---

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  // --- 1. SET YOUR GOOGLE FORM URL HERE ---
  const demoFormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSdLEc-nzxHTSNyI9UgbHntB1o_smscni0fTYX1BgMCYxCj_JA/viewform?usp=header";

  // --- 2. UPDATED Image URLs ---
  // (Assuming you have added the correct access tokens)
  const featureImages = {
    hero: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fdashboardoverview.png?alt=media&token=aafe4bd0-f4ed-42d1-8523-36a94d663afd",
    commandCenter: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fbulkactionstagging.png?alt=media&token=61c551ee-4a2a-4b3c-b031-0d8d70984bd9",
    analysis: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fextractionanalysis.png?alt=media&token=73f0be41-18f8-4a22-894e-3d2bd39bf221",
    comparison: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fcomparedeals.png?alt=media&token=23fbf197-cb69-4476-b2c9-989f5f5aeb85",
    marketFeed: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fmarketintelligencefeed.png?alt=media&token=32bd57ea-947e-43c3-8a9e-f30069bf5e4f",
    chatAgent: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Fagentsealsearch.png?alt=media&token=f270fefa-e719-460d-8cd3-c6358c0c8608"
  };
  
  const teamImages = {
    arnold: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FArnold.jpg?alt=media&token=6f829b61-a5ce-42fb-9400-3821cd915e23",
    shakthi: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FShakthi.jpg?alt=media&token=8274304c-84cd-40bd-96d3-ed88908e728f",
    jayateerth: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FJayateerth.jpg?alt=media&token=832a0dab-f582-44c5-8198-f3fabeeb782f",
    madhushree: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FMadhushree.jpg?alt=media&token=02ffc119-4de1-4f7c-93d1-2af8e423cdff",
    rachana: "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FRachana.jpg?alt=media&token=3cff8f60-96e8-472e-9de3-534c2c54e802",
  };
  
  const logoUrl = "https://firebasestorage.googleapis.com/v0/b/sunlit-setup-470516-q3.firebasestorage.app/o/public_assets%2FLogo%2Ficon.png?alt=media&token=5c94136a-1751-46c5-bfb0-2a613482f00b";


  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white font-sans">
      
      {/* --- 1. Navigation Bar --- */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/95 backdrop-blur-lg shadow-lg shadow-amber-500/5' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              {/* --- 3. UPDATED LOGO --- */}
              <img src={logoUrl} alt="SealDeal.ai Logo" className="w-10 h-10 rounded-lg transform group-hover:scale-110 transition-transform duration-300" />
              <span className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-200 bg-clip-text text-transparent">SealDeal.ai</span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <button onClick={() => scrollToSection('features')} className="text-slate-300 hover:text-amber-400 transition-colors duration-200">Features</button>
              <button onClick={() => scrollToSection('how-it-works')} className="text-slate-300 hover:text-amber-400 transition-colors duration-200">How It Works</button>
              <button onClick={() => scrollToSection('industries')} className="text-slate-300 hover:text-amber-400 transition-colors duration-200">Industries</button>
              <button onClick={() => scrollToSection('team')} className="text-slate-300 hover:text-amber-400 transition-colors duration-200">Team</button>
              <button onClick={() => navigate('/login')} className="text-slate-300 hover:text-amber-400 transition-colors duration-200 border border-slate-700 hover:border-amber-400 px-4 py-2 rounded-lg">Sign In</button>
              <a
                href={demoFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-6 py-2 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg shadow-amber-500/25"
              >
                Request a Demo
              </a>
            </div>

            {/* Mobile Menu Button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-amber-400">
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4 space-y-3">
              <button onClick={() => scrollToSection('features')} className="block w-full text-left px-4 py-2 text-slate-300 hover:text-amber-400 hover:bg-slate-800/50 rounded-lg transition-all">Features</button>
              <button onClick={() => scrollToSection('how-it-works')} className="block w-full text-left px-4 py-2 text-slate-300 hover:text-amber-400 hover:bg-slate-800/50 rounded-lg transition-all">How It Works</button>
              <button onClick={() => scrollToSection('industries')} className="block w-full text-left px-4 py-2 text-slate-300 hover:text-amber-400 hover:bg-slate-800/50 rounded-lg transition-all">Industries</button>
              <button onClick={() => scrollToSection('team')} className="block w-full text-left px-4 py-2 text-slate-300 hover:text-amber-400 hover:bg-slate-800/50 rounded-lg transition-all">Team</button>
              <button onClick={() => navigate('/login')} className="block w-full text-center px-4 py-2 border border-slate-700 rounded-lg text-slate-300 hover:border-amber-400 hover:text-amber-400 transition-all">Sign In</button>
              <a
                href={demoFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center px-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 rounded-lg font-semibold"
              >
                Request a Demo
              </a>
            </div>
          )}
        </div>
      </nav>

      {/* --- 2. Hero Section --- */}
      <section className="pt-40 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-block">
                <span className="px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-full text-amber-400 text-sm font-medium">AI-Powered Investment Intelligence</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tighter">
                From Data Chaos to{' '}
                <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">Deal Clarity</span>
                . Instantly.
              </h1>
              <p className="text-xl text-slate-300 leading-relaxed">
                SealDeal.ai is the AI-powered operations center for investment teams. Stop drowning in documents and start sealing deals.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href={demoFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 transform hover:scale-105 shadow-2xl shadow-amber-500/25 flex items-center justify-center"
                >
                  Request a Demo
                  <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
                </a>
                <button onClick={() => scrollToSection('features')} className="px-8 py-4 rounded-xl font-semibold text-lg border-2 border-slate-700 hover:border-amber-400 hover:text-amber-400 transition-all duration-200 flex items-center justify-center">
                  View Features
                  <ChevronDown className="ml-2" size={20} />
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl blur-3xl opacity-20 -z-10"></div>
              <img 
                src={featureImages.hero} // <-- UPDATED
                alt="SealDeal.ai Dashboard" 
                className="relative w-full rounded-2xl border border-slate-700 shadow-2xl transform hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* --- 3. Social Proof / "Trusted By" Bar --- */}
      {/*
      <section className="py-12 px-6 border-y border-slate-800">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-slate-400 mb-8">Trusted by forward-thinking analysts at</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-50 grayscale hover:opacity-75 transition-all duration-300">
            {['Partner A', 'Partner B', 'Partner C', 'Partner D'].map((partner, i) => (
              <div key={i} className="text-2xl font-bold text-slate-600">{partner}</div>
            ))}
          </div>
        </div>
      </section>
      */}

      {/* --- 4. The Problem & Our Vision --- */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Your Best Deals are Buried in Your Pipeline.</h2>
            <p className="text-xl text-slate-300 max-w-4xl mx-auto leading-relaxed">
              Analysts spend 80% of their time on manual data extraction and 20% on high-value analysis. By the time you've manually processed a data room, the opportunity has shifted. <span className="text-amber-400 font-semibold">You're missing insights, and you're missing deals.</span>
            </p>
          </div>
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 md:p-12 border border-slate-700 shadow-2xl">
            <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
              <div className="bg-amber-500/10 p-3 rounded-lg flex-shrink-0">
                <Target className="text-amber-400" size={32} />
              </div>
              <div>
                <h3 className="text-3xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-amber-200 bg-clip-text text-transparent">Our Vision: The One-Minute Diligence Report.</h3>
                <p className="text-lg text-slate-300 leading-relaxed">
                  We believe AI should augment analyst intuition, not replace it. Our platform ingests, processes, and analyzes an entire deal room—pitch decks, financials, and memos—in minutes. This frees your team to focus on what matters: <span className="text-amber-400 font-semibold">making the right call.</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 5. "How It Works" Section --- */}
      <section id="how-it-works" className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-slate-400">Three simple steps to transform your deal flow</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <HowItWorksCard
              step="01"
              icon={<Upload size={24} />}
              title="Upload Your Data Room"
              description="Drag & drop pitch decks (.pdf, .pptx), financials (.xlsx, .csv), and memos (.docx)."
            />
            <HowItWorksCard
              step="02"
              icon={<Zap size={24} />}
              title="AI Processes & Analyzes"
              description="Our AI performs OCR, extracts all text, parses metrics, and generates a comprehensive report: SWOT, Risk Flags, and a full Investment Memo."
            />
            <HowItWorksCard
              step="03"
              icon={<MessageSquare size={24} />}
              title="Query & Compare"
              description="Ask natural language questions to your new AI Chat Agent. Instantly compare the deal against your benchmarks or other deals in your pipeline."
            />
          </div>
        </div>
      </section>

      {/* --- 6. Features Section --- */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Powerful Features, Zero Friction</h2>
            <p className="text-xl text-slate-400">Everything you need to accelerate deal flow</p>
          </div>
          <div className="space-y-20">
            <FeatureCard
              icon={<Database size={28} />}
              title="The AI Command Center"
              subtitle="Manage Your Entire Pipeline from One View."
              description="Move beyond spreadsheets. Our dashboard is a full operations center. Filter deals by status or custom tags (Hot Lead, Watching). Run bulk processing and analysis jobs with our intelligent task queue. Never let a good deal fall through the cracks."
              imageUrl={featureImages.commandCenter}
            />
            <FeatureCard
              icon={<Sparkles size={28} />}
              title="AI-Powered Analysis (RAG)"
              subtitle="A Diligence Report in Minutes, Not Weeks."
              description="Our core AI reads 100% of your documents. It generates a full SWOT analysis, identifies key risks, extracts historical metrics, and writes a draft investment memo. It even cross-references claims between documents to check for consistency."
              imageUrl={featureImages.analysis}
              reverse
            />
            <FeatureCard
              icon={<Scale size={28} />}
              title="AI Deal Comparison"
              subtitle="Compare Opportunities, Instantly."
              description="Select any two deals and get an instant, AI-generated report on their relative strengths, weaknesses, and a final recommendation. See all key metrics side-by-side in visual charts to make data-driven decisions."
              imageUrl={featureImages.comparison}
            />
            <FeatureCard
              icon={<Rss size={28} />}
              title="Real-Time Market Feed"
              subtitle="Your Automated Research Assistant."
              description="Stop searching for competitor news. Our AI scans the web for real-time news relevant to your deals. Get a curated feed of competitor funding, market shifts, and valuation trends that affect your portfolio."
              imageUrl={featureImages.marketFeed}
              reverse
            />
            <FeatureCard
              icon={<MessageSquare size={28} />}
              title="Conversational AI Chat Agent"
              subtitle="Ask Questions. Get Answers."
              description="Query your entire portfolio in plain English. Our agent is connected to your database. Ask 'What's the average ARR of my 'Hot Lead' deals?' or 'List all deals with a 'Pass' recommendation' and get an instant answer."
              imageUrl={featureImages.chatAgent}
            />
          </div>
        </div>
      </section>

      {/* --- 7. Benefits Section --- */}
      <section className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Transform Your Deal Flow</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <BenefitCard
              icon={<Clock size={28} />}
              title="Increase Deal Velocity"
              description="Cut due diligence time from weeks to hours. Analyze 10x more deals without burning out your team."
            />
            <BenefitCard
              icon={<Shield size={28} />}
              title="Never Miss an Insight"
              description="AI reads every word, including the fine print. Surface critical risks and inconsistencies that human eyes miss."
            />
            <BenefitCard
              icon={<Target size={28} />}
              title="Make Data-Driven Decisions"
              description="Instantly benchmark new deals against your internal data and real-time market trends. Stop relying on gut feeling alone."
            />
          </div>
        </div>
      </section>

      {/* --- 8. Industries / Use Cases --- */}
      <section id="industries" className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Built for the Modern Investment Team</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'Venture Capital', description: 'Manage high-volume deal flow from Seed to Series C. Instantly triage new pitches, track your pipeline, and monitor the market for competitor moves.' },
              { title: 'Private Equity', description: 'Accelerate diligence on mature companies. Ingest complex data rooms, analyze historical financials, and identify key operational risks and opportunities.' },
              { title: 'Investment Banking & M&A', description: 'Streamline the M&A process. Quickly analyze target company data, generate consistency reports, and benchmark potential acquisitions.' }
            ].map((industry, i) => (
              <div key={i} className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 rounded-2xl border border-slate-700 hover:border-amber-500/50 transition-all duration-300 group">
                <div className="flex items-center mb-4">
                  <CheckCircle2 className="text-amber-400 mr-3 group-hover:scale-110 transition-transform" size={24} />
                  <h3 className="text-2xl font-bold">{industry.title}</h3>
                </div>
                <p className="text-slate-400 leading-relaxed">{industry.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- 9. Team Section --- */}
      <section id="team" className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Meet the AICommanders</h2>
            <p className="text-xl text-slate-400">The team building the future of investment intelligence</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
            {/* Arnold Andrade */}
            <div className="text-center group">
              <a href="https://www.linkedin.com/in/arnold-andrade" target="_blank" rel="noopener noreferrer">
                <img className="w-24 h-24 mx-auto rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 scale-100 group-hover:scale-110 transition-all duration-300" 
                     src={teamImages.arnold}
                     alt="Arnold Andrade" />
              </a>
              <h4 className="mt-4 font-semibold">Arnold Andrade</h4>
              <p className="text-xs text-amber-400">Team Leader & Data Scientist</p>
            </div>
            {/* Shakthi Shivani G A */}
            <div className="text-center group">
              <a href="https://www.linkedin.com/in/shakthishivani" target="_blank" rel="noopener noreferrer">
                <img className="w-24 h-24 mx-auto rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 scale-100 group-hover:scale-110 transition-all duration-300" 
                     src={teamImages.shakthi}
                     alt="Shakthi Shivani G A" />
              </a>
              <h4 className="mt-4 font-semibold">Shakthi Shivani G A</h4>
              <p className="text-xs text-amber-400">Product & Cloud AI Engineer</p>
            </div>
            {/* Jayateerth Dambal */}
            <div className="text-center group">
              <a href="https://www.linkedin.com/in/jayateerth-dambal" target="_blank" rel="noopener noreferrer">
                <img className="w-24 h-24 mx-auto rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 scale-100 group-hover:scale-110 transition-all duration-300" 
                     src={teamImages.jayateerth}
                     alt="Jayateerth Dambal" />
              </a>
              <h4 className="mt-4 font-semibold">Jayateerth Dambal</h4>
              <p className="text-xs text-amber-400">Backend Architect & Developer</p>
            </div>
            {/* Madhushree S R */}
            <div className="text-center group">
              <a href="https://www.linkedin.com/in/madhushree-s-r-025353262" target="_blank" rel="noopener noreferrer">
                <img className="w-24 h-24 mx-auto rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 scale-100 group-hover:scale-110 transition-all duration-300" 
                     src={teamImages.madhushree}
                     alt="Madhushree S R" />
              </a>
              <h4 className="mt-4 font-semibold">Madhushree S R</h4>
              <p className="text-xs text-amber-400">Cloud Database Engineer</p>
            </div>
            {/* Rachana C K */}
            <div className="text-center group">
              <a href="https://www.linkedin.com/in/rachana-c-k-15141b280" target="_blank" rel="noopener noreferrer">
                <img className="w-24 h-24 mx-auto rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 scale-100 group-hover:scale-110 transition-all duration-300" 
                     src={teamImages.rachana}
                     alt="Rachana C K" />
              </a>
              <h4 className="mt-4 font-semibold">Rachana C K</h4>
              <p className="text-xs text-amber-400">Cloud Infra Engineer</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- 10. Final Call to Action (CTA) --- */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 p-12 md:p-16 rounded-3xl border border-amber-500/20">
            <h2 className="text-4xl md:text-6xl font-bold mb-6">Stop Analyzing. Start Sealing.</h2>
            <p className="text-xl text-slate-300 mb-8">See what your pipeline is *really* telling you. Get in touch for a personalized demo with our team today.</p>
            <a
              href={demoFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-12 py-5 rounded-xl font-bold text-xl transition-all duration-200 transform hover:scale-105 shadow-2xl shadow-amber-500/25 inline-flex items-center"
            >
              Request a Demo
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={24} />
            </a>
          </div>
        </div>
      </section>

      {/* --- 11. Footer & Contact --- */}
      <footer className="border-t border-slate-800 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h4 className="font-bold text-lg mb-4 text-amber-400">Contact</h4>
              <div className="space-y-2 text-slate-400">
                {/* --- 4. UPDATED CONTACT INFO --- */}
                <p>shakthishivaniga@gmail.com</p>
                <p>+91 9342955181</p>
                <p>Coimbatore, Tamil Nadu, India</p>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4 text-amber-400">Quick Links</h4>
              <div className="space-y-2">
                <button onClick={() => scrollToSection('features')} className="block text-slate-400 hover:text-amber-400 transition-colors">Features</button>
                <button onClick={() => scrollToSection('team')} className="block text-slate-400 hover:text-amber-400 transition-colors">Team</button>
                <a href={demoFormUrl} target="_blank" rel="noopener noreferrer" className="block text-slate-400 hover:text-amber-400 transition-colors">
                  Request Demo
                </a>
                <button onClick={() => navigate('/manual')} className="block text-slate-400 hover:text-amber-400 transition-colors">User Manual</button>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4 text-amber-400">Legal & Social</h4>
              <div className="space-y-2">
                <button className="block text-slate-400 hover:text-amber-400 transition-colors">Privacy Policy</button>
                <button className="block text-slate-400 hover:text-amber-400 transition-colors">Terms of Service</button>
                <button className="block text-slate-400 hover:text-amber-400 transition-colors">LinkedIn</button>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-center text-slate-500">
            <p>&copy; 2025 SealDeal.ai. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* CSS-in-JS for animations (Tailwind JIT friendly) */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.3; }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-fade-in-delayed {
          animation: fade-in 0.8s ease-out 0.2s both;
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
        .animate-pulse-slow {
          animation: pulse-slow 4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

