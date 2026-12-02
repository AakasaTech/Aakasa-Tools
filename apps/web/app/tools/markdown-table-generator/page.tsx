import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { MarkdownTableGenerator } from './MarkdownTableGenerator';

const TITLE = 'Markdown Table Generator - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Build Markdown tables in a spreadsheet-style grid, set column alignment, paste data straight from Excel, Google Sheets or CSV, and copy neatly aligned GitHub-flavored Markdown. Runs entirely in your browser.';
const CANONICAL_URL = 'https://aakasa.dev/tools/markdown-table-generator';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL_URL,
    siteName: 'Aakasa Toolbox',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function MarkdownTableGeneratorPage() {
  return (
    <ToolShell
      title="Markdown Table Generator"
      description="Build and format Markdown tables visually, without hand-aligning pipes."
      category="text-writing"
      tier="free"
      relatedTools={['markdown-to-html', 'csv-json-converter', 'readme-generator']}
      faq={[
        {
          question: 'How does Markdown table syntax work?',
          answer:
            'A Markdown table (a GitHub-flavored Markdown feature, also supported by most Markdown renderers) is made of lines of cells separated by pipe characters. The first line is the header row, and it must be followed by a separator row made of dashes — that second line is what tells the renderer it is a table. Every following line is a body row. For example: "| Name | Role |" then "| --- | --- |" then "| Ada | Engineer |". The pipes do not have to line up for the table to render, but aligning them makes the raw source far easier to read and edit, which is what this tool does for you. A literal pipe inside a cell has to be written as \\| — the tool escapes it automatically, and turns line breaks inside a cell into <br>.',
        },
        {
          question: 'How do I align table columns?',
          answer:
            'Colons in the separator row set each column\'s alignment: "---" leaves it at the default, ":---" aligns left, ":---:" centers, and "---:" aligns right. Choose Left, Center or Right from the dropdown above any column and the matching separator is generated, with the column still padded to a consistent width. Without a header row Markdown has nowhere to put the separator, so if you turn "First row is a header" off, the tool writes an empty header line and treats every row as body content.',
        },
        {
          question: 'Can I paste data from Excel, Google Sheets or a CSV file?',
          answer:
            'Yes — that is usually the fastest way to build a table. Copy cells from a spreadsheet and paste into any cell of the grid: tab-separated data (what Excel, Google Sheets and Numbers produce) or multi-line data fills the grid with the right number of rows and columns, starting at the cell you pasted into, and an empty grid is replaced outright. Commas inside spreadsheet cells do not split them, and multi-line cells become <br>. For CSV, semicolon- or pipe-separated text, or a single line of comma-separated values, use "Import pasted data": it auto-detects the delimiter (or lets you choose one) and parses quoted fields properly. Pasted data is limited to 300 rows and 20 columns to keep the editor responsive.',
        },
        {
          question: 'Is the data I enter stored or uploaded?',
          answer:
            'No. The grid, the pasted data and the generated Markdown are all handled entirely in your browser: nothing is sent to a server, logged or saved, and the live preview is rendered locally. Reloading or closing the page clears everything, so copy your Markdown before you leave.',
        },
      ]}
    >
      <MarkdownTableGenerator />
    </ToolShell>
  );
}
