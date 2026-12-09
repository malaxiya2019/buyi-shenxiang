import { Fragment, type ReactNode } from 'react';

function inline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={`${keyBase}-${i}`}>{part.slice(2, -2)}</strong>
    ) : (
      <Fragment key={`${keyBase}-${i}`}>{part}</Fragment>
    ),
  );
}

/** 极简 Markdown：标题、列表、粗体、代码块、段落（不解析 HTML） */
export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const nodes: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let code: string[] | null = null;
  let key = 0;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const content = paragraph.join('');
    nodes.push(<p key={`p-${key++}`}>{inline(content, `p-${key}`)}</p>);
    paragraph = [];
  };

  const flushList = () => {
    if (list.length === 0) return;
    const items = list.map((item, i) => (
      <li key={`li-${i}`}>{inline(item, `li-${key}-${i}`)}</li>
    ));
    nodes.push(<ul key={`ul-${key++}`}>{items}</ul>);
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (code !== null) {
      if (line.startsWith('```')) {
        nodes.push(
          <pre key={`pre-${key++}`}>
            <code>{code.join('\n')}</code>
          </pre>,
        );
        code = null;
      } else {
        code.push(raw);
      }
      continue;
    }

    if (line.startsWith('```')) {
      flushParagraph();
      flushList();
      code = [];
      continue;
    }

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const content = inline(heading[2], `h-${key}`);
      nodes.push(
        heading[1].length <= 2 ? (
          <h3 key={`h-${key++}`}>{content}</h3>
        ) : (
          <h4 key={`h-${key++}`}>{content}</h4>
        ),
      );
      continue;
    }

    const item = line.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
    if (item) {
      flushParagraph();
      list.push(item[1]);
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  if (code !== null) {
    nodes.push(
      <pre key={`pre-${key++}`}>
        <code>{code.join('\n')}</code>
      </pre>,
    );
  }
  flushParagraph();
  flushList();

  return <div className="md">{nodes}</div>;
}
