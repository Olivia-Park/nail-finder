"use client";
// 보이는 그대로 편집하는 본문 에디터 (Figma ADMIN 05 ②)
// 라이브러리: Tiptap (오픈소스 · MIT). 버튼을 누르면 큰 글씨 · 굵은 글씨 · 파란 밑줄 링크가 바로 보여요.
// 툴바: 소제목 · 굵게 · 기울임 · 목록 | 링크 · 오른쪽 아래 글자 수
//
// 여기서 만든 HTML은 서버에서 한 번 더 정리(sanitize)한 뒤 저장해요. (lib/notice-html.ts)
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { useState } from "react";
import { Bold, Heading, Italic, Link as LinkIcon, List } from "lucide-react";
import { notify } from "./toast";
import { Button, inputClass } from "./ui";

type Props = {
  initialHtml: string;
  maxLength: number;
  invalid?: boolean;
  placeholder?: string;
  // 내용이 바뀔 때마다: HTML + 글자 수
  onChange: (html: string, length: number) => void;
};

export function RichTextEditor({ initialHtml, maxLength, invalid = false, placeholder = "내용을 입력해 주세요", onChange }: Props) {
  // 글자 수: 에디터가 처음 만들어질 때(수정 화면의 기존 글) + 내용이 바뀔 때마다 다시 세요.
  const [count, setCount] = useState(0);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] }, // 소제목은 한 단계만
        // 공지에 쓰지 않는 서식은 꺼서, 붙여넣기로 들어와도 저장되지 않게 해요.
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: true, protocols: ["http", "https"], defaultProtocol: "https" },
      }),
      CharacterCount.configure({ limit: maxLength }),
      Placeholder.configure({ placeholder }),
    ],
    content: initialHtml,
    // 서버에서 화면을 미리 그릴 때는 에디터를 만들지 않아요. (화면 불일치 경고 방지)
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "rich-text rich-text-admin min-h-[240px] px-5 py-4 outline-none",
        "aria-label": "본문",
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onCreate: ({ editor }) => setCount(editor.storage.characterCount.characters()),
    onUpdate: ({ editor }) => {
      const length = editor.storage.characterCount.characters();
      setCount(length);
      onChange(editor.getHTML(), length);
    },
  });

  // 툴바 버튼의 "켜짐" 표시는 커서가 움직일 때마다 다시 계산해요.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            heading: e.isActive("heading", { level: 2 }),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            bulletList: e.isActive("bulletList"),
            link: e.isActive("link"),
          }
        : null,
  });

  const [linkOpen, setLinkOpen] = useState(false);

  return (
    <div>
      <div
        className={`overflow-hidden rounded-lg border bg-a-base focus-within:border-a-inverse ${invalid ? "border-a-danger" : "border-a-line-strong"}`}
      >
        <div role="toolbar" aria-label="서식" className="flex flex-wrap items-center gap-0.5 border-b border-a-line bg-a-subtle px-2 py-1.5">
          <ToolButton label="소제목" active={state?.heading} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            <Heading size={18} strokeWidth={1.75} aria-hidden />
            <span className="text-sm font-medium">소제목</span>
          </ToolButton>
          <ToolButton label="굵게" active={state?.bold} onClick={() => editor?.chain().focus().toggleBold().run()}>
            <Bold size={18} strokeWidth={2} aria-hidden />
          </ToolButton>
          <ToolButton label="기울임" active={state?.italic} onClick={() => editor?.chain().focus().toggleItalic().run()}>
            <Italic size={18} strokeWidth={1.75} aria-hidden />
          </ToolButton>
          <ToolButton label="목록" active={state?.bulletList} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            <List size={18} strokeWidth={1.75} aria-hidden />
          </ToolButton>
          <span className="mx-1.5 h-5 w-px bg-a-line-strong" aria-hidden />
          <ToolButton label="링크" active={state?.link || linkOpen} onClick={() => setLinkOpen((v) => !v)}>
            <LinkIcon size={18} strokeWidth={1.75} aria-hidden />
            <span className="text-sm font-medium">링크</span>
          </ToolButton>
        </div>
        {linkOpen && editor && <LinkBar editor={editor} onClose={() => setLinkOpen(false)} />}
        <EditorContent editor={editor} />
      </div>
      <p className="mt-2 text-right text-[13px] leading-5 text-a-fg-tertiary tabular-nums">
        {count.toLocaleString()} / {maxLength.toLocaleString()}
      </p>
    </div>
  );
}

function ToolButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={Boolean(active)}
      title={label}
      onClick={onClick}
      className={`flex h-9 min-w-9 items-center justify-center gap-1 rounded-md px-2 transition-colors ${
        active ? "bg-a-base text-a-fg shadow-[0_1px_2px_rgba(0,0,0,0.1)]" : "text-a-fg-secondary hover:bg-a-muted hover:text-a-fg"
      }`}
    >
      {children}
    </button>
  );
}

// 링크 입력줄: 글자를 선택한 뒤 주소를 넣고 [적용]. 선택한 글자가 없으면 주소 자체가 링크 글자로 들어가요.
function LinkBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [url, setUrl] = useState<string>(() => (editor.getAttributes("link").href as string | undefined) ?? "");

  function apply(e?: React.FormEvent) {
    e?.preventDefault();
    const value = url.trim();
    if (!/^(https?:\/\/|\/)\S+$/.test(value)) {
      notify.warning("링크는 https:// 또는 /로 시작하는 주소만 쓸 수 있어요");
      return;
    }
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: value, marks: [{ type: "link", attrs: { href: value } }] }).run();
    } else {
      chain.setLink({ href: value }).run();
    }
    onClose();
  }

  function remove() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  }

  return (
    // 폼 안의 폼은 HTML에서 허용되지 않아서 div + Enter 키 처리로 만들었어요.
    <div className="flex items-center gap-2 border-b border-a-line bg-a-base px-3 py-2">
      <input
        autoFocus
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") apply(e);
          if (e.key === "Escape") onClose();
        }}
        placeholder="https://… 또는 /support"
        aria-label="링크 주소"
        className={`${inputClass} h-9! text-[15px]!`}
      />
      <Button size="s" variant="primary" onClick={() => apply()}>
        적용
      </Button>
      {editor.isActive("link") && (
        <Button size="s" variant="danger" onClick={remove}>
          링크 삭제
        </Button>
      )}
      <Button size="s" variant="ghost" onClick={onClose}>
        닫기
      </Button>
    </div>
  );
}
