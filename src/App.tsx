import React, { useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProjectGrid } from './components/ProjectGrid';
import { ProjectDetailView } from './components/ProjectDetailView';
import { BranchSwitcherMatrix } from './components/BranchSwitcherMatrix';
import { LiveSimulator } from './components/LiveSimulator';
import { ObsidianKnowledgeSync } from './components/ObsidianKnowledgeSync';
import { LeadershipSection } from './components/LeadershipSection';
import { Footer } from './components/Footer';
import { InteractiveTerminal } from './components/InteractiveTerminal';
import { Headquarters } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [terminalOpen, setTerminalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<Headquarters | null>(null);

  const scrollToSection = (sectionId: string) => {
    setActiveTab(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-obsidian-950 bg-grid-pattern">
      {/* Sticky Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'overview') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            scrollToSection(tab);
          }
        }}
        onOpenTerminal={() => setTerminalOpen(true)}
      />

      {/* Main Content Areas */}
      <main className="flex-1">
        {/* Hero Section */}
        <HeroSection
          onExploreHQ={() => scrollToSection('projects-grid')}
          onExploreBranches={() => scrollToSection('branches')}
          onViewPortals={() => scrollToSection('simulator')}
        />

        {/* The Project Logos Grid (Main Requested Feature!) */}
        <ProjectGrid
          onSelectProject={(hq) => setSelectedProject(hq)}
        />

        {/* Multi-Cabang Live Telemetry & Switcher Matrix */}
        <BranchSwitcherMatrix />

        {/* Live Engine Interactive Simulator */}
        <LiveSimulator />

        {/* Obsidian Knowledge Vault (Single Source of Truth) */}
        <ObsidianKnowledgeSync />

        {/* Executive Governance & About RIUPH */}
        <LeadershipSection />
      </main>

      {/* Enterprise Footer */}
      <Footer
        onOpenTerminal={() => setTerminalOpen(true)}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'overview') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            scrollToSection(tab);
          }
        }}
      />

      {/* Project Detail Modal / View (Opens when any Project Logo is clicked) */}
      <ProjectDetailView
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      {/* Interactive CLI Console Terminal */}
      <InteractiveTerminal
        isOpen={terminalOpen}
        onClose={() => setTerminalOpen(false)}
      />
    </div>
  );
};

export default App;
