import type { NoteBlock } from "@/lib/types";
import type { ReactNode } from "react";

type HighlightState = {
  keyword?: string;
  regex?: RegExp;
  firstMarked: boolean;
};

function hasKeyword(text: string, keyword?: string): boolean {
  const q = (keyword || "").trim().toLowerCase();
  if (!q) return false;
  return text.toLowerCase().includes(q);
}

const CODE_KEYWORDS = [
  "class", "struct", "enum", "typedef", "template", "typename",
  "int", "float", "double", "char", "bool", "void", "string", "auto",
  "const", "static", "public", "private", "protected", "namespace", "using",
  "if", "else", "for", "while", "switch", "case", "break", "continue", "return",
  "new", "delete", "try", "catch", "throw", "include",
  "def", "import", "from", "lambda", "None", "True", "False",
  "and", "as", "assert", "async", "await", "del", "elif", "except", "finally",
  "for", "global", "in", "is", "nonlocal", "not", "or", "pass", "raise",
  "with", "yield", "match", "case",
  "nullptr", "true", "false",
];

const KEYWORD_RE = new RegExp(`\\b(${CODE_KEYWORDS.join("|")})\\b`, "g");

function renderCodeKeywords(text: string): ReactNode {
  const parts = text.split(KEYWORD_RE);
  return parts.map((part, idx) => {
    if (!part) return <span key={idx}></span>;
    if (CODE_KEYWORDS.includes(part)) {
      return (
        <span key={idx} className="text-[#2f9e44]">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderCodeWithCommentTint(code: string): ReactNode {
  const lines = code.split("\n");
  let inBlockComment = false;

  return lines.map((line, idx) => {
    let content: ReactNode = line;

    if (inBlockComment) {
      const endIdx = line.indexOf("*/");
      if (endIdx >= 0) {
        inBlockComment = false;
        content = (
          <>
            <span className="text-[#6b7280]">{line.slice(0, endIdx + 2)}</span>
            {renderCodeKeywords(line.slice(endIdx + 2))}
          </>
        );
      } else {
        content = <span className="text-[#6b7280]">{line}</span>;
      }
    } else {
      const blockStart = line.indexOf("/*");
      const lineComment = line.indexOf("//");
      const hashComment = line.indexOf("#");
      let singleCommentIdx = -1;
      if (lineComment >= 0 && hashComment >= 0) {
        singleCommentIdx = Math.min(lineComment, hashComment);
      } else {
        singleCommentIdx = lineComment >= 0 ? lineComment : hashComment;
      }

      if (blockStart >= 0 && (singleCommentIdx < 0 || blockStart < singleCommentIdx)) {
        const endIdx = line.indexOf("*/", blockStart + 2);
        if (endIdx >= 0) {
          content = (
            <>
              {renderCodeKeywords(line.slice(0, blockStart))}
              <span className="text-[#6b7280]">{line.slice(blockStart, endIdx + 2)}</span>
              {renderCodeKeywords(line.slice(endIdx + 2))}
            </>
          );
        } else {
          inBlockComment = true;
          content = (
            <>
              {renderCodeKeywords(line.slice(0, blockStart))}
              <span className="text-[#6b7280]">{line.slice(blockStart)}</span>
            </>
          );
        }
      } else if (singleCommentIdx >= 0) {
        content = (
          <>
            {renderCodeKeywords(line.slice(0, singleCommentIdx))}
            <span className="text-[#6b7280]">{line.slice(singleCommentIdx)}</span>
          </>
        );
      } else {
        content = renderCodeKeywords(line);
      }
    }

    return (
      <span key={idx}>
        {content}
        {idx < lines.length - 1 ? "\n" : ""}
      </span>
    );
  });
}

function renderHighlightedText(text: string, state: HighlightState): ReactNode {
  const q = (state.keyword || "").trim();
  if (!q) return text;
  if (!state.regex) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    state.regex = new RegExp(`(${escaped})`, "ig");
  }
  const parts = text.split(state.regex);
  return parts.map((part, idx) => {
    if (part.toLowerCase() !== q.toLowerCase()) return <span key={idx}>{part}</span>;
    if (!state.firstMarked) {
      state.firstMarked = true;
      return (
        <mark key={idx} id="search-match-target" className="rounded bg-yellow-200/80 px-0.5 text-yellow-900">
          {part}
        </mark>
      );
    }
    return <mark key={idx} className="rounded bg-yellow-200/80 px-0.5 text-yellow-900">{part}</mark>;
  });
}

function renderBlock(block: NoteBlock, idx: number, state: HighlightState): React.ReactNode {
  if (block.type === "heading") {
    const Tag = block.level === 2 ? "h2" : "h3";
    return <Tag id={block.id} key={idx} className="mt-6 text-xl font-bold">{renderHighlightedText(block.text, state)}</Tag>;
  }
  if (block.type === "paragraph") return <p key={idx} className="mt-3 leading-7">{renderHighlightedText(block.text, state)}</p>;
  if (block.type === "code") {
    const markThisCodeBlock = !state.firstMarked && hasKeyword(block.code, state.keyword);
    if (markThisCodeBlock) state.firstMarked = true;
    return (
      <div
        key={idx}
        id={markThisCodeBlock ? "search-match-target" : undefined}
        className="mt-4 overflow-hidden rounded-lg border border-[#e9e7e3] bg-[#f7f6f3]"
      >
        <pre className="overflow-x-auto px-4 py-3 text-[14px] leading-7 text-[#37352f] whitespace-pre [tab-size:4]">
          <code className="font-mono whitespace-pre">{renderCodeWithCommentTint(block.code)}</code>
        </pre>
      </div>
    );
  }
  if (block.type === "image") {
    return (
      <figure key={idx} className="mt-4">
        <img src={block.src} alt={block.alt || "note image"} className="max-w-full rounded border border-zinc-200" />
      </figure>
    );
  }
  if (block.type === "list") return <ul key={idx} className="mt-2 list-disc pl-6 text-[15px] leading-7">{block.items.map((it, i) => <li key={i}>{renderHighlightedText(it, state)}</li>)}</ul>;
  if (block.type === "toggle") {
    return (
      <details key={idx} className="mt-1">
        <summary className="cursor-pointer rounded px-1 py-1 text-[15px] text-zinc-800 hover:bg-zinc-100/70">
          <span className="text-[15px] font-medium text-zinc-800">{renderHighlightedText(block.title, state)}</span>
        </summary>
        <div className="ml-5 border-l border-zinc-200 pl-3">
          {(block.children || []).map((c, i) => <div key={i}>{renderBlock(c, i, state)}</div>)}
        </div>
      </details>
    );
  }
  return null;
}

export function NoteContent({ blocks, highlight }: { blocks: NoteBlock[]; highlight?: string }) {
  const state: HighlightState = { keyword: highlight, firstMarked: false };
  return <div>{blocks.map((b, i) => renderBlock(b, i, state))}</div>;
}
