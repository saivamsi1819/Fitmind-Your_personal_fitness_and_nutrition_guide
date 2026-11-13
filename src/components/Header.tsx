import React, { useState } from 'react';
import {
  RotateCcw,
  Menu,
  X,
  ArrowRight,
} from 'lucide-react';
import { ActiveTab, FitnessProfile } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  profile: FitnessProfile;
  onOpenResetModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  profile,
  onOpenResetModal,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[#e8e1d3] bg-[#fbf8f2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8">
        {/* Brand Zone (SeatSync style clean mark + serif title) */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setActiveTab('chat')}
            className="flex items-center space-x-2.5 text-left transition-opacity hover:opacity-90"
            aria-label="FitMind Home"
          >
            {/* Elegant deep green icon container matching screenshot icon */}
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1f4d36] text-[#fbf8f2] shadow-sm">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 18v-7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v7" />
                <path d="M8 11V7" />
                <path d="M16 11V7" />
                <rect x="3" y="18" width="18" height="3" rx="1" />
              </svg>
            </div>
            <span className="font-serif-editorial text-2xl font-bold tracking-tight text-[#19211c]">
              FitMind
            </span>
          </button>
        </div>

        {/* Clean Editorial Navigation (Text links with subtle bottom border on active) */}
        <nav className="hidden md:flex items-center space-x-7" aria-label="Main Navigation">
          {[
            { id: 'chat', label: 'Overview & Chat' },
            { id: 'plan', label: 'Workout Plan' },
            { id: 'nlp-lab', label: 'NLP Lab' },
            { id: 'library', label: 'Library' },
            { id: 'evaluation', label: 'Evaluation' },
            { id: 'demo', label: 'Demo Mode' },
            { id: 'test-suite', label: 'Test Suite' },
            { id: 'profile', label: 'Profile' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`relative py-1 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#19211c] font-semibold'
                    : 'text-[#576159] hover:text-[#19211c]'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[#1f4d36] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action: Clean Forest Green Button & Reset */}
        <div className="flex items-center space-x-3">
          {/* User initials pill like "SV sai vamsi" in screenshot */}
          <button
            onClick={() => setActiveTab('profile')}
            className="hidden sm:flex items-center space-x-2 text-xs text-[#576159] hover:text-[#19211c] transition-colors"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#eef4f0] text-[11px] font-semibold text-[#1f4d36]">
              {profile.primaryGoal ? profile.primaryGoal.slice(0, 2).toUpperCase() : 'FM'}
            </span>
            <span className="text-xs font-medium">
              {profile.primaryGoal ? profile.primaryGoal.replace(/_/g, ' ') : 'My fitness'}
            </span>
          </button>

          {/* New Session button */}
          <button
            onClick={onOpenResetModal}
            className="flex items-center space-x-1.5 rounded-lg border border-[#e8e1d3] bg-[#ffffff] px-2.5 py-1.5 text-xs font-medium text-[#576159] hover:border-[#ad5733] hover:text-[#ad5733] transition-colors"
            title="Reset conversation and start fresh session"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          {/* Primary Action Button (Matches "Open dashboard ->" from screenshot) */}
          <button
            onClick={() => setActiveTab(activeTab === 'chat' ? 'plan' : 'chat')}
            className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-4 py-2 text-xs font-medium text-[#ffffff] shadow-sm hover:bg-[#173b29] transition-all whitespace-nowrap"
          >
            <span>{activeTab === 'chat' ? 'View plan' : 'Ask coach'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex md:hidden items-center justify-center rounded-lg p-2 text-[#576159] hover:bg-[#f4efe4] hover:text-[#19211c]"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#e8e1d3] bg-[#fbf8f2] px-4 pt-3 pb-4 md:hidden space-y-1.5">
          {[
            { id: 'chat', label: 'Overview & Coach Chat' },
            { id: 'plan', label: 'Workout Plan' },
            { id: 'nlp-lab', label: 'NLP Laboratory' },
            { id: 'library', label: 'Document Library' },
            { id: 'evaluation', label: 'Evaluation Dashboard' },
            { id: 'demo', label: 'Demonstration Mode' },
            { id: 'test-suite', label: 'Validation Test Suite' },
            { id: 'profile', label: 'Fitness Profile' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as ActiveTab);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#1f4d36] text-white font-semibold'
                  : 'text-[#576159] hover:bg-[#f4efe4]'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
