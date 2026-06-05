"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Zap, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useJourneyStream } from "@/hooks/use-journey-stream";
import { JourneyLayout, FormField } from "@/components/journey-layout";

function FormTextarea({
  value,
  onChange,
  placeholder,
  rows = 5,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      className="w-full glass-input rounded-xl px-3 py-2 text-xs font-semibold text-foreground outline-none resize-y border border-border bg-background focus:ring-2 focus:ring-primary/20 transition-all leading-relaxed"
    />
  );
}

export default function SkillExecutionPage() {
  const { agentId }   = useParams<{ agentId: string }>();
  const searchParams  = useSearchParams();
  const skillName     = searchParams.get("skill") ?? "";

  const { state, execute, reset } = useJourneyStream();
  const [message, setMessage] = useState("");
  const [title,   setTitle]   = useState(skillName || "Run Skill");

  // Set page title from skill name
  useEffect(() => {
    if (skillName) setTitle(skillName);
  }, [skillName]);

  function handleExecute() {
    if (!message.trim()) return;
    // Include the skill name so the agent knows which skill to activate
    const fullMessage = skillName
      ? `Use the "${skillName}" skill.\n\n${message}`
      : message;
    execute(agentId, { message: fullMessage });
  }

  const placeholder = skillName
    ? `Describe what you need from "${skillName}"…\n\nExample: provide your current information and what you'd like to achieve.`
    : `Describe your task…`;

  return (
    <div className="flex flex-col h-full">
      {/* Back nav */}
      <div className="px-5 py-2 border-b border-border/50 flex items-center gap-2 bg-card/50 flex-shrink-0">
        <Link
          href="/tools/skills"
          className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => reset()}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Skills Library
        </Link>
      </div>

      <div className="flex-1 min-h-0">
        <JourneyLayout
          title={title}
          subtitle={`Powered by ${agentId.slice(0, 8)}… · Type your input and run the skill`}
          icon={Zap}
          state={state}
          onExecute={handleExecute}
          executeLabel="Run Skill"
          executeDisabled={!message.trim()}
          formContent={
            <FormField label="Your input" required>
              <FormTextarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder={placeholder}
              />
            </FormField>
          }
        />
      </div>
    </div>
  );
}
