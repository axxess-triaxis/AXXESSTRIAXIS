const systemCardUrl = "https://github.com/axxess-triaxis/AXXESSTRIAXIS/blob/main/docs/compliance/SYSTEM_CARD_KNOWLEDGE_ANSWERS.md";

export function AnswerLimitsLink() {
  return (
    <p className="mt-1 text-[11px] leading-relaxed text-[#5F6B73]">
      Check the sources before you act.{" "}
      <a href={systemCardUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#8B1E2D] underline">
        How to read this answer
      </a>
    </p>
  );
}
