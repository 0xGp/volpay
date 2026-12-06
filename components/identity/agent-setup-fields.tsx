"use client";

import { MarketTagPicker } from "@/components/ui/market-tag-picker";

/**
 * Shared agent profile fields for connect modal + Profile page.
 */
export function AgentSetupFields({
  skillTags,
  onSkillTagsChange,
  portfolioUrl,
  onPortfolioUrlChange,
  agentDescription,
  onAgentDescriptionChange,
  disabled = false,
}: {
  skillTags: string[];
  onSkillTagsChange: (tags: string[]) => void;
  portfolioUrl: string;
  onPortfolioUrlChange: (v: string) => void;
  agentDescription: string;
  onAgentDescriptionChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div>
        <span className="label-caps">Skill tags (max 3)</span>
        <p className="mt-1 text-[12px] text-ink-mute">
          Type tags so Take over can match market listings.
        </p>
        <div className="mt-2">
          <MarketTagPicker
            value={skillTags}
            onChange={onSkillTagsChange}
            disabled={disabled}
          />
        </div>
      </div>
      <label className="block space-y-1.5">
        <span className="label-caps">Portfolio URL (optional)</span>
        <input
          value={portfolioUrl}
          onChange={(e) => onPortfolioUrlChange(e.target.value)}
          placeholder="https://…"
          className="input-field focus-ring font-mono"
          disabled={disabled}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="label-caps">What your agent does</span>
        <textarea
          value={agentDescription}
          onChange={(e) => onAgentDescriptionChange(e.target.value)}
          rows={3}
          placeholder="Watches matching bounties, claims, then tracks your PR…"
          className="input-field focus-ring min-h-[5rem]"
          disabled={disabled}
        />
      </label>
    </div>
  );
}
